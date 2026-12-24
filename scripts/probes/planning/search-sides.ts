// Whole guided searches with and without the old engine's analysis of what a list misses (round 113,
// docs/design/rules.md "The search without the old engine"): from each list the search as it is (`today`) and as planned
// (`plan`: nobody looks at the list's fights on the old engine; the rollouts' edits in every round, from other fights each
// time; the last rule that spends spare SP tried whatever the fights show); then the input and the final lists on fresh seeds
// of both starts, the finals' gains and the difference paired by seed. The CPU is each search's own.
//
// Usage: node scripts/probes/planning/search-sides.ts --out <file.jsonl> --cases <name part>,… [--player tight|casual]
//          [--sides today,plan] [--rounds 6]
//        node scripts/probes/planning/search-sides.ts --read <file.jsonl> [<file.jsonl>…]
//   --cases   as edit-sources.ts's (its --cases-only prints them; `=<name>`: that one alone)
//   --sides   `same` too: the plan with the same fights' rollouts each time
//   --read    the table from kept rows: each side against `today`
// 3 to 10 minutes a list. Under node scripts/with-lock.ts --kind single --at worktree.
import { appendFileSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { readScenario } from "@efsim/cli";
import { pairedGain, rulesScenario, type GameData, type GuideRun, type RuleList } from "@efsim/engine";
import { RuleFight } from "@efsim/lean";
import { guidedOutList, guidedSearch } from "../../../packages/cli/src/guided.ts";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { SearchRuns } from "../../../packages/cli/src/ruleruns.ts";
import { commandPool } from "../../../packages/cli/src/rulespool.ts";
import { printHelp } from "../../usage.ts";
import { Judge, casesNamed, listOf, meanAndError, type Case } from "./edit-sources.ts";

const FRESH = { first: 40_001, seeds: 96 };
const SIDES = ["today", "same", "plan"] as const;
type Side = (typeof SIDES)[number];

/** What the search is told of fights nobody looked at: no window, no loss, no cue, and SP to spare. */
const NOT_LOOKED_AT: GuideRun = { seconds: 300, frames: 1, sustainedDps: 1, total: 1, windows: [], multipliers: {}, cues: [], cueFrames: [], spAtCapSeconds: 300, visibleGivers: {} };

/** Rollouts of other fights for every list that is asked for them again. */
function otherFightsEachTime(): () => void {
  const { rollouts } = SearchRuns.prototype;
  const asked = new Map<object, number>();
  SearchRuns.prototype.rollouts = function (start, list, cues, fights, first) {
    const before = asked.get(start) ?? 0;
    asked.set(start, before + 1);
    return rollouts.call(this, start, list, cues, fights, first + before * fights);
  };
  return () => {
    SearchRuns.prototype.rollouts = rollouts;
  };
}

interface Row {
  readonly case: string;
  readonly player: string;
  readonly side: Side;
  readonly cpu: number;
  readonly fights: number;
  readonly analysed: number;
  readonly kept: readonly string[];
  /** The mean of the starts' DPS on each fresh seed, the input list's and the final one's. */
  readonly input: readonly number[];
  readonly final: readonly number[];
  readonly list: RuleList;
}

const cpuSeconds = () => {
  const { user, system } = process.cpuUsage();
  return (user + system) / 1e6;
};

async function search(data: GameData, one: Case, playerName: string, side: Side, rounds: number): Promise<Row> {
  const player = readPlayer(playerName);
  const [scenario, zero] = [`${one.scenario}.scenario.json`, `${one.scenario}-zero.scenario.json`].map((file) => readScenario(file)) as [ReturnType<typeof readScenario>, ReturnType<typeof readScenario>];
  const list = listOf(data, one, scenario.team);
  const pool = commandPool(data, 1) as { run: (jobs: readonly unknown[]) => Promise<unknown[]> };
  const analysis = pool.run;
  if (side !== "today") pool.run = (jobs) => Promise.resolve(jobs.map(() => ({ guide: NOT_LOOKED_AT })));
  const asBefore = side === "plan" ? otherFightsEachTime() : undefined;
  const before = cpuSeconds();
  try {
    const result = await guidedSearch(data, scenario, list, { workers: 1, rounds, checkSeeds: 0, verifySeeds: 0, also: { scenario: zero, label: "zero" }, ...(player && { player }), ...(side !== "today" && { rollouts: "every" }) });
    const cpu = cpuSeconds() - before;
    const judge = new Judge([scenario, zero].map((start) => new RuleFight(data, rulesScenario(data, start))), player);
    const final = guidedOutList(result);
    const kept = result.rounds.flatMap((round) => (round.kept ? [`${round.kept.kind}: ${round.kept.text}`] : []));
    return { case: one.name, player: playerName, side, cpu, fights: result.runs, analysed: side === "today" ? result.analysed : 0, kept, input: judge.dps(result.start.list, FRESH.seeds, FRESH.first) as number[], final: judge.dps(final, FRESH.seeds, FRESH.first) as number[], list: final };
  } finally {
    pool.run = analysis;
    asBefore?.();
  }
}

const percent = ({ gain, se }: { readonly gain: number; readonly se: number }) => `${(100 * gain).toFixed(2)} ± ${(100 * se).toFixed(2)}`;

function table(rows: readonly Row[]): void {
  const print = (line: string) => process.stdout.write(`${line}\n`);
  const today = rows.filter((row) => row.side === "today");
  for (const side of SIDES.filter((name) => name !== "today" && rows.some((row) => row.side === name))) {
    print(`\n${side} against today; gains on ${FRESH.seeds} fresh seeds of both starts, %`);
    print(`${"list, player".padEnd(52)}${"today".padStart(15)}${side.padStart(15)}${"difference".padStart(15)}  CPU s: today, ${side}`);
    const pairs = today.flatMap((a) => rows.filter((b) => b.side === side && b.case === a.case && b.player === a.player).map((b) => ({ a, b, apart: pairedGain(a.final, b.final) })));
    for (const { a, b, apart } of pairs) print(`${`${a.case}, ${a.player}`.padEnd(52)}${percent(pairedGain(a.input, a.final)).padStart(15)}${percent(pairedGain(b.input, b.final)).padStart(15)}${percent(apart).padStart(15)}  ${a.cpu.toFixed(0)}, ${b.cpu.toFixed(0)}`);
    const { mean, error } = meanAndError(pairs.map(({ apart }) => apart.gain));
    const total = (xs: readonly Row[]) => xs.reduce((sum, row) => sum + row.cpu, 0);
    print(`mean of ${pairs.length}: ${percent({ gain: mean, se: error })}; worst ${percent(pairs.map(({ apart }) => apart).sort((x, y) => x.gain - y.gain)[0] ?? { gain: 0, se: 0 })}; CPU ${total(pairs.map(({ a }) => a)).toFixed(0)} s against ${total(pairs.map(({ b }) => b)).toFixed(0)} s`);
  }
  print("\nKept:");
  for (const row of rows) print(`  ${row.case}, ${row.player}, ${row.side}: ${row.kept.map((text) => text.slice(0, 110)).join(" | ") || "nothing"}`);
}

async function main(): Promise<void> {
  const text = (value: string) => ({ type: "string", default: value }) as const;
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { out: { type: "string" }, read: { type: "string" }, cases: text(""), player: text("tight"), sides: text("today,plan"), rounds: text("6") } });
  if (values.read !== undefined) return table([values.read, ...positionals].flatMap((file) => readFileSync(file, "utf8").trim().split("\n").map((line) => JSON.parse(line) as Row)));
  if (values.out === undefined) throw new Error("search-sides: --out <file.jsonl> for the rows, or --read");
  const sides = values.sides.split(",").map((name) => {
    const side = SIDES.find((known) => known === name);
    if (!side) throw new Error(`search-sides: --sides ${name}: one of ${SIDES.join(", ")}`);
    return side;
  });
  const data = loadGameData();
  for (const one of casesNamed(values.cases))
    for (const side of sides) {
      const row = await search(data, one, values.player, side, Number(values.rounds));
      appendFileSync(values.out, `${JSON.stringify(row)}\n`);
      process.stdout.write(`${one.name}, ${values.player}, ${side}: ${percent(pairedGain(row.input, row.final))}, ${row.kept.length} kept, ${row.cpu.toFixed(0)} s\n`);
    }
  process.stdout.write("EFSIM-DONE search-sides pass\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  await main();
}
