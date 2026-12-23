// What other gear changes of a compiled fight, and what compiling it costs (round 108, docs/design/gear.md "A gear search
// that plays less"). Every set build and single-piece swap the gear search would propose is compiled and set against the
// team's own gear, part by part of the core's model. A loadout that changes only the damage classes (what a hit's zones
// start at) can't move a press unless a crit that is rolled does; one that also brings buffs or triggers may.
//
//   node scripts/probes/gear/what-gear-changes.ts <scenario.json>:<rules.json>:<player>… [--seeds 3]
//
// Each loadout is played on --seeds seeds as well, to see whether the same presses come at the same frames: the check on
// the split. About a minute a team, one thread. Ends with `EFSIM-DONE what-gear-changes pass`.
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { readRules } from "@efsim/cli";
import { Attr, createContext, resolveRuleList, type Build, type GameData, type GearData, type TimelineScenario } from "@efsim/engine";
import { LeanCore, compileFight, compileRules, type CompiledFight, type Run } from "@efsim/lean";
import { gearProbes, playSettings, seedJobs } from "../../../packages/cli/src/diagnose.ts";
import { describeGear } from "../../../packages/cli/src/gear.ts";
import { setProposals, swapProposals } from "../../../packages/cli/src/gearrules.ts";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { readScenario } from "../../../packages/cli/src/simulate.ts";
import { printHelp } from "../../usage.ts";

type Fight = Omit<TimelineScenario, "rotation">;
type Model = Readonly<Record<string, unknown>>;

const mean = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;
const FULL = [3, 3, 3] as const;

/** Where two values differ, by the names on the way there, list places left out. */
function differences(a: unknown, b: unknown, at: string, into: Set<string>): void {
  if (Object.is(a, b)) return;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) {
    into.add(at);
    return;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) into.add(`${at}.length`);
    else a.forEach((x, i) => { differences(x, b[i], at, into); });
    return;
  }
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) differences((a as Model)[key], (b as Model)[key], at ? `${at}.${key}` : key, into);
}

/** Marginal values that make every line worth its size alike: only what the proposals are made of matters here. */
function evenValues(data: GameData, operator: string) {
  return new Map(gearProbes(data).map((probe) => [probe.key, { operator, probe, gain: 0.01, se: 0, seeds: 1 }]));
}

function scenarioOf(data: GameData, scenario: Fight): TimelineScenario {
  const { settings } = playSettings(data, scenario, { seconds: 300 });
  const [job] = seedJobs(scenario, { opener: [], rules: [] }, settings, 1);
  return { ...(job as { scenario: Fight }).scenario, rotation: [] };
}

interface Kind {
  readonly text: string;
  readonly is: (changed: ReadonlySet<string>, rolls: boolean) => boolean;
}
const START = /^classes\.(start\.|againstStaggered)/;
const RESOURCE = /^(operators|skills|enemy|hits\.(sp|energy|stagger))\b/;
const KINDS: readonly Kind[] = [
  { text: "only what zones start at", is: (changed, rolls) => [...changed].every((x) => START.test(x) && !(rolls && x.endsWith("critRate"))) },
  { text: "that, with rolled crits", is: (changed) => [...changed].every((x) => START.test(x)) },
  { text: "those, and buffs and triggers", is: (changed) => ![...changed].some((x) => RESOURCE.test(x)) },
  { text: "energy, SP, cooldowns or Stagger", is: () => true },
];

async function team(data: GameData, [file, rules, playerName]: readonly [string, string, string], seeds: number): Promise<string[]> {
  const scenario = readScenario(file);
  const player = readPlayer(playerName);
  const list = resolveRuleList(data, scenario.team.map((b) => b.operator), readRules(rules, data, scenario.team));
  const times = { context: [] as number[], compile: [] as number[], text: [] as number[], load: [] as number[], fight: [] as number[] };
  const timed = <T>(into: number[], what: () => T): T => {
    const from = performance.now();
    const made = what();
    into.push(performance.now() - from);
    return made;
  };
  const make = (worn: Fight) => {
    const whole = scenarioOf(data, worn);
    timed(times.context, () => createContext(data, whole));
    const fight: CompiledFight = timed(times.compile, () => compileFight(data, whole));
    timed(times.text, () => JSON.stringify(fight.model));
    const core = new LeanCore(fight.model);
    const order = { rules: compileRules(fight.names, list, player ?? null) };
    timed(times.load, () => core.playOne(1, { presses: [[0, null, null]] }));
    const reports = Array.from({ length: seeds }, (_, i) => timed(times.fight, () => core.playOne(i + 1, order)));
    const presses = reports.map(({ run }) => (run as Run).presses);
    const again = (made: readonly Run["presses"][]) => made.map((x, i) => core.playOne(i + 1, { presses: x }).statistics.damage);
    return { model: fight.model as Model, presses, damage: reports.map(({ statistics }) => statistics.damage), again };
  };
  const base = make(scenario);
  const rolls = (base.model.hits as readonly { readonly rolls: boolean; readonly operator: number }[]).filter((x) => x.rolls);
  const out = [`${file} by ${rules}, ${playerName}: ${rolls.length} hits with a rolled crit`];
  const line = Attr.UltimateSpGainScalar;
  const efficiency = (gear: readonly string[]) => gear.flatMap((id) => (data.gear[id] as GearData).lines).filter((l) => l.line > 0 && l.attr === line).reduce((a, l) => a + (l.values.at(-1) as number), 0);
  for (const [number, build] of scenario.team.entries()) {
    const now = build.gear.map((g) => g.id);
    const mv = evenValues(data, build.operator);
    const lists = { sets: setProposals(data, build.operator, mv), swaps: swapProposals(data, build, mv, 12) };
    for (const [what, proposals] of Object.entries(lists)) {
      const counts = KINDS.map(() => ({ all: 0, same: 0, off: 0, efficiency: 0, examples: [] as string[] }));
      for (const { gear } of proposals) {
        const worn: Build = { ...build, gear: gear.map((id) => ({ id, artifice: FULL })) };
        const made = make({ ...scenario, team: scenario.team.map((b) => (b === build ? worn : b)) });
        const changed = new Set<string>();
        differences(base.model, made.model, "", changed);
        const kind = counts[KINDS.findIndex(({ is }) => is(changed, rolls.some((x) => x.operator === number)))] as (typeof counts)[number];
        kind.all++;
        if (JSON.stringify(made.presses) === JSON.stringify(base.presses)) {
          kind.same++;
          if (JSON.stringify(made.again(base.presses)) !== JSON.stringify(made.damage)) kind.off++;
        }
        if (Math.abs(efficiency(gear) - efficiency(now)) > 1e-6) kind.efficiency++;
        if (kind.examples.length < 2) kind.examples.push(`${describeGear(data, gear)}: ${[...changed].filter((x) => !START.test(x)).slice(0, 6).join(", ")}`);
      }
      out.push(`  ${data.operators[build.operator]?.name}, ${proposals.length} ${what}`);
      counts.forEach(({ all, same, off, efficiency: other, examples }, i) => {
        if (all > 0) out.push(`    ${KINDS[i]?.text}: ${all}, of which ${same} press the same on ${seeds} seeds (${off} deal another damage with the presses made again), ${other} have other efficiency`, ...examples.map((x) => `      ${x}`));
      });
    }
  }
  out.push(`  milliseconds: ${Object.entries(times).map(([what, taken]) => `${what} ${mean(taken).toFixed(1)}`).join(", ")} (compile includes a context of its own)`);
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { seeds: { type: "string", default: "3" } } });
  const data = loadGameData();
  for (const one of positionals) process.stdout.write(`${(await team(data, one.split(":") as [string, string, string], Number(values.seeds))).join("\n")}\n`);
  process.stdout.write("EFSIM-DONE what-gear-changes pass\n");
}
