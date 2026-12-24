// The gear loop's gear step alone (gearrules.ts gearOnRules as gearloop.ts calls it): what it costs by phase, and whose
// gear is better when two versions of it start from the same gear and list (round 108, docs/design/gear.md "A gear
// search that plays less").
//
//   node scripts/probes/gear/gear-step.ts run <scenario.json> <zero.json> <rules.json> <player> <out.json> [--wear <piece>,<piece>,<piece>,<piece>]
//   node scripts/probes/gear/gear-step.ts compare <old.json> <new.json> [--seeds 256]
//
// `run`: fights, compiled teams and CPU seconds between the step's progress lines, and the gear it ends in. `--wear`:
// everyone starts in these pieces instead of the scenario's, a poor start on purpose. Another commit's code: `node
// scripts/at-commit.ts <ref> --run` this script. `compare`: both ends and the start (doing nothing) on seeds from
// 200001, where nothing was chosen, both starts' mean, 64 seeds first and twice as many while the difference isn't
// known to 0.3 points or beyond twice its error. One thread. Ends with `EFSIM-DONE gear-step pass`.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { readRules } from "@efsim/cli";
import type { Build } from "@efsim/engine";
import { logFixtureFiles } from "@efsim/logs";
import { beyondNoise, paired, playSettings } from "../../../packages/cli/src/diagnose.ts";
import { describeGear, gearCandidates } from "../../../packages/cli/src/gear.ts";
import { gearOnRules } from "../../../packages/cli/src/gearrules.ts";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { SearchRuns } from "../../../packages/cli/src/ruleruns.ts";
import { readScenario } from "../../../packages/cli/src/simulate.ts";
import { printHelp } from "../../usage.ts";

const REPORT_FROM = 200001;
const FEW = 64;
/** A difference known this well is known well enough. */
const CLOSE = 0.0015;
const FULL = [3, 3, 3] as const;

interface Spent {
  fights: number;
  compiles: number;
  cpu: number;
}

export interface Step {
  readonly scenario: string;
  readonly zero: string;
  readonly rules: string;
  readonly player: string;
  readonly from: readonly Build[];
  readonly to: readonly Build[];
  readonly spent: Readonly<Record<string, Spent>>;
}

const PHASES: readonly (readonly [RegExp, string])[] = [
  [/^diagnosis/, "diagnosis"],
  [/marginal values|noisy steps/, "marginal values"],
  [/^screening/, "screen"],
  [/^pass \d/, "race: every loadout's first seeds"],
  [/may still be the best/, "race: more seeds, and deciding"],
];

const wearing = (team: readonly Build[], wear: string | undefined): readonly Build[] => (wear ? team.map((b) => ({ ...b, gear: wear.split(",").map((id) => ({ id, artifice: FULL })) })) : team);

async function run([file, zero, rules, playerName, out]: readonly [string, string, string, string, string], wear: string | undefined): Promise<void> {
  const data = loadGameData();
  const scenario = readScenario(file);
  const team = wearing(scenario.team, wear);
  const [given, fromZero] = [{ ...scenario, team }, { ...readScenario(zero), team }];
  const player = readPlayer(playerName);
  const candidates = gearCandidates(data, given, { files: logFixtureFiles(resolve(import.meta.dirname, "../../..")) });
  const spent: Record<string, Spent> = {};
  const cpu = () => { const { user, system } = process.cpuUsage(); return (user + system) / 1e6; };
  let phase = "start";
  let from = cpu();
  const at = (name: string) => (spent[name] ??= { fights: 0, compiles: 0, cpu: 0 });
  const mark = (next: string) => {
    const now = cpu();
    at(phase).cpu += now - from;
    [phase, from] = [next, now];
  };
  // A team compiled is one the search's player didn't have among those it keeps (ruleruns.ts CorePlayer).
  const kept = (runs: SearchRuns) => (runs as unknown as { readonly core: { readonly fights: ReadonlyMap<string, unknown> } }).core.fights;
  const { play, lacks } = SearchRuns.prototype;
  const counted = <T>(runs: SearchRuns, fights: number, what: () => T): T => {
    const before = new Set(kept(runs).keys());
    const result = what();
    at(phase).fights += fights;
    if ([...kept(runs).keys()].some((k) => !before.has(k))) at(phase).compiles++;
    return result;
  };
  SearchRuns.prototype.play = function (this: SearchRuns, ...args) { return counted(this, args[2], () => play.apply(this, args)); };
  SearchRuns.prototype.lacks = function (this: SearchRuns, ...args) { return counted(this, 0, () => lacks.apply(this, args)); };
  const progress = (line: string) => {
    mark(PHASES.find(([is]) => is.test(line.trim()))?.[1] ?? phase);
    process.stderr.write(`${line}\n`);
  };
  const result = await gearOnRules(data, given, readRules(rules, data, team), candidates, { ...(player ? { player } : {}), seeds: 6, passes: 2, noAfter: true, noConfirm: true, also: { scenario: fromZero, label: zero }, progress });
  mark("over");
  delete spent["over"];
  Object.assign(SearchRuns.prototype, { play, lacks });
  writeFileSync(out, `${JSON.stringify({ scenario: file, zero, rules, player: playerName, from: team, to: result.team, spent } satisfies Step, null, 1)}\n`);
  process.stdout.write(`${told(file, { from: team, to: result.team, spent }).join("\n")}\n`);
}

const sum = (spent: Step["spent"]): Spent => Object.values(spent).reduce((a, x) => ({ fights: a.fights + x.fights, compiles: a.compiles + x.compiles, cpu: a.cpu + x.cpu }), { fights: 0, compiles: 0, cpu: 0 });

function told(what: string, { to, from, spent }: Pick<Step, "to" | "from" | "spent">): string[] {
  const data = loadGameData();
  const words = ({ fights, compiles, cpu }: Spent) => `${String(fights).padStart(6)} fights ${String(compiles).padStart(5)} compiles ${cpu.toFixed(1).padStart(6)} s of CPU`;
  const gearOf = (b: Build | undefined) => describeGear(data, b?.gear.map((g) => g.id) ?? []);
  return [
    what,
    ...Object.entries(spent).map(([name, x]) => `  ${name.padEnd(36)} ${words(x)}`),
    `  ${"all".padEnd(36)} ${words(sum(spent))}`,
    ...to.map((b, i) => `  ${data.operators[b.operator]?.name ?? b.operator}: ${gearOf(b)}${gearOf(b) === gearOf(from[i]) ? "" : ` (was ${gearOf(from[i])})`}`),
  ];
}

function compare(files: readonly [string, string], most: number): void {
  const [old, now] = files.map((f) => JSON.parse(readFileSync(f, "utf8")) as Step) as [Step, Step];
  const worn = (x: readonly Build[]) => JSON.stringify(x.map((b) => b.gear.map((g) => g.id).sort()));
  if (old.scenario !== now.scenario || old.rules !== now.rules || old.player !== now.player || worn(old.from) !== worn(now.from)) throw new Error("the two steps don't start from the same gear, list and player");
  const data = loadGameData();
  const [given, fromZero] = [readScenario(old.scenario), readScenario(old.zero)];
  const starts = [given, fromZero];
  const player = readPlayer(old.player);
  const list = readRules(old.rules, data, old.from);
  const { settings } = playSettings(data, given, player ? { player } : {});
  const core = new SearchRuns(data, settings);
  const played = new Map<string, number[]>();
  const dps = (team: readonly Build[], n: number): number[] => {
    const have = played.get(worn(team)) ?? [];
    if (have.length < n) {
      const per = starts.map((start) => core.dps({ ...start, team: [...team] }, list, n - have.length, REPORT_FROM + have.length));
      have.push(...(per[0] as number[]).map((x, i) => (x + (per[1]?.[i] as number)) / 2));
      played.set(worn(team), have);
    }
    return have.slice(0, n);
  };
  let n = Math.min(FEW, most);
  const gain = (a: readonly Build[], b: readonly Build[]) => paired(dps(a, n), dps(b, n));
  const same = worn(old.to) === worn(now.to);
  while (n < most && !same) {
    const g = gain(old.to, now.to);
    if (beyondNoise(g) || g.se <= CLOSE) break;
    n = Math.min(2 * n, most);
  }
  const words = ({ gain: g, se }: { readonly gain: number; readonly se: number }) => `${g >= 0 ? "+" : ""}${(100 * g).toFixed(2)}% ± ${(100 * se).toFixed(2)}`;
  const [a, b] = [sum(old.spent), sum(now.spent)];
  process.stdout.write(`${old.scenario}, ${old.player}: new against old ${same ? "the same gear" : words(gain(old.to, now.to))}; over doing nothing the old ${words(gain(old.from, old.to))}, the new ${words(gain(old.from, now.to))}; ${n} seeds; fights ${a.fights} → ${b.fights}, compiles ${a.compiles} → ${b.compiles}, CPU ${a.cpu.toFixed(0)} → ${b.cpu.toFixed(0)} s\n`);
}

async function main(argv: readonly string[]): Promise<void> {
  const { values, positionals } = parseArgs({ args: [...argv], allowPositionals: true, options: { wear: { type: "string" }, seeds: { type: "string", default: "256" } } });
  const [what, ...rest] = positionals;
  if (what === "run" && rest.length === 5) await run(rest as unknown as [string, string, string, string, string], values.wear);
  else if (what === "compare" && rest.length === 2) compare(rest as unknown as [string, string], Number(values.seeds));
  else throw new Error("run <scenario> <zero> <rules> <player> <out>, or compare <old> <new>");
  process.stdout.write("EFSIM-DONE gear-step pass\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  await main(process.argv.slice(2));
}
