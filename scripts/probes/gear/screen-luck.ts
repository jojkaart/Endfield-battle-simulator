// How good a pick the gear search's screen of set builds makes (round 104, docs/design/gear.md "Candidates per slot from
// the whole game"): every build setProposals gives an operator, played on 96 seeds from 1 and judged on 64 others from
// 6001; what the best two by 2, 6, 16 or 32 seeds fall short of the best there is, in points of team DPS, and what they
// would with one build a set, the best by the marginal values.
//
//   node scripts/probes/gear/screen-luck.ts <scenario.json>:<rules.json>… [--player <name>]
//
// The given start alone. Lean core, one thread, no lock; about 5 min a team. Ends with `EFSIM-DONE screen-luck pass`.
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { readRules } from "@efsim/cli";
import { diagnose, paired, playSettings } from "../../../packages/cli/src/diagnose.ts";
import { describeGear } from "../../../packages/cli/src/gear.ts";
import { setProposals } from "../../../packages/cli/src/gearrules.ts";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { SearchRuns } from "../../../packages/cli/src/ruleruns.ts";
import { readScenario } from "../../../packages/cli/src/simulate.ts";
import { printHelp } from "../../usage.ts";
import { mean, pct } from "./fights.ts";

const PLAYED = 96;
const JUDGED = 64;
const JUDGED_FROM = 6001;
const COUNTS = [2, 6, 16, 32];

/** A build's seeds to pick by, and what it is worth on the others. */
export interface Screened {
  readonly dps: readonly number[];
  readonly worth: number;
}

/** What the best `top` by `n` seeds are worth at best, the mean over every block of n seeds. */
export function pickedWorth(base: readonly number[], builds: readonly Screened[], n: number, top: number): number {
  const blocks = Array.from({ length: Math.floor(base.length / n) }, (_, k) => [k * n, (k + 1) * n] as const);
  return mean(blocks.map(([from, to]) => {
    const gain = (b: Screened) => paired(base.slice(from, to), b.dps.slice(from, to)).gain;
    return Math.max(...[...builds].sort((a, b) => gain(b) - gain(a)).slice(0, top).map((b) => b.worth));
  }));
}

async function main(argv: readonly string[]): Promise<number> {
  const { values, positionals } = parseArgs({ args: [...argv], allowPositionals: true, options: { player: { type: "string" } } });
  const data = loadGameData();
  const player = readPlayer(values.player);
  for (const pair of positionals) {
    const [file, rules] = pair.split(":") as [string, string];
    const scenario = readScenario(file);
    const list = readRules(rules, data, scenario.team);
    const o = { seeds: 6, marginalSeeds: 4, workers: 1, ...(player ? { player } : {}) };
    const { marginal } = await diagnose(data, scenario, list, o);
    const core = new SearchRuns(data, playSettings(data, scenario, o).settings);
    const base = core.dps(scenario, list, PLAYED);
    const judge = core.dps(scenario, list, JUDGED, JUDGED_FROM);
    process.stdout.write(`${file} with ${rules}: points lost by the best two on ${COUNTS.join(" / ")} seeds\n`);
    for (const { operator } of scenario.team) {
      const mv = new Map(marginal.filter((m) => m.operator === operator).map((m) => [m.probe.key, m]));
      const sets = new Set<string>();
      const builds = setProposals(data, operator, mv).map((p) => {
        const team = scenario.team.map((b) => (b.operator === operator ? { ...b, gear: p.gear.map((id) => ({ id, artifice: [3, 3, 3] as const })) } : b));
        // A set's first build is its best by the marginal values.
        const set = p.why.replace(/ set:.*/, "");
        const first = !sets.has(set);
        sets.add(set);
        return { gear: p.gear, first, dps: core.dps({ ...scenario, team }, list, PLAYED), worth: paired(judge, core.dps({ ...scenario, team }, list, JUDGED, JUDGED_FROM)).gain };
      });
      const best = builds.reduce((a, b) => (b.worth > a.worth ? b : a));
      const lost = (of: readonly Screened[]) => COUNTS.map((n) => (100 * (best.worth - pickedWorth(base, of, n, 2))).toFixed(2)).join(" / ");
      process.stdout.write(`  ${data.operators[operator]?.name}: ${lost(builds)} of ${builds.length} builds, ${lost(builds.filter((b) => b.first))} of one a set; the best ${pct(best.worth, 2)}, ${best.first ? "its set's first" : "not its set's first"}: ${describeGear(data, best.gear)}\n`);
    }
  }
  process.stdout.write("EFSIM-DONE screen-luck pass\n");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  process.exitCode = await main(process.argv.slice(2));
}
