// How a guided search without a list best spends its time (docs/design/rules.md "How much of it is luck"): quick searches from a
// team's best simple lists, each with several lucks (GuidedOptions.luck), and walks on from the best of some of them. Every
// quick search and walk is kept, so that --read can put together what any mix of them would have ended with and cost.
//
// Usage: node scripts/probes/planning/restarts.ts --team <name in examples/> [--player casual] [--starts 6] [--lucks 3] --out <file.jsonl>
//          (15 to 30 min, one thread: under node scripts/with-lock.ts --kind single)
//        node scripts/probes/planning/restarts.ts --read <file.jsonl> [<file.jsonl>…]
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { COMPLEXITY_PRICE, learnability, type ResolvedRuleList, type RuleList } from "@efsim/engine";
import { playOptionsOf, playSettings } from "../../../packages/cli/src/diagnose.ts";
import { guidedSearch, keptList, objectiveOf, type GuidedOptions, type GuidedResult } from "../../../packages/cli/src/guided.ts";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { SearchRuns } from "../../../packages/cli/src/ruleruns.ts";
import { bestStarts, plainLists } from "../../../packages/cli/src/searchstarts.ts";
import { readScenario } from "../../../packages/cli/src/simulate.ts";
import { printHelp } from "../../usage.ts";

/** What an end is chosen by, and what it is told on. */
const [CHOICE, FRESH] = [[48, 3001], [96, 40001]] as const;

export interface Row {
  readonly of: string;
  readonly luck: number;
  /** Which of the simple lists it began with, the best 0. */
  readonly start: number;
  readonly walked: boolean;
  /** Its own; a walk's without the quick search it goes on from. */
  readonly cpu: number;
  /** What it is worth on the seeds of the choice: DPS, less the points' price. */
  readonly choice: number;
  readonly dps: number;
  readonly complexity: number;
  readonly list: RuleList;
}

const mean = (xs: readonly number[]) => xs.reduce((sum, x) => sum + x, 0) / xs.length;
const cpuSeconds = () => process.cpuUsage().user / 1e6 + process.cpuUsage().system / 1e6;

function play(team: string, playerName: string | undefined, most: number, lucks: number, out: string): void {
  const data = loadGameData();
  const of = `${team}, ${playerName ?? "tight"}`;
  const fights = [readScenario(`examples/${team}.scenario.json`), readScenario(`examples/${team}-zero.scenario.json`)] as const;
  const player = readPlayer(playerName);
  const options: GuidedOptions = { checkSeeds: 0, verifySeeds: 0, also: { scenario: fights[1], label: "zero" }, ...(player && { player }) };
  const runs = new SearchRuns(data, playSettings(data, fights[0], playOptionsOf(options)).settings);
  const deals = (list: ResolvedRuleList, [seeds, first]: readonly [number, number]) => mean(objectiveOf(fights.map((fight) => runs.play(fight, list, seeds, first))));
  const simple = plainLists(data, fights[0].team.map(({ operator }) => operator)).map((list) => ({ list, fights, words: "" }));
  /** A search that ends, kept. */
  const keep = (luck: number, start: number, walked: boolean, search: () => GuidedResult): { readonly g: GuidedResult; readonly row: Row } => {
    const before = cpuSeconds();
    const g = search();
    const cpu = cpuSeconds() - before;
    const list = keptList(g);
    const { complexity } = learnability(list);
    const row: Row = { of, luck, start, walked, cpu, choice: deals(list, CHOICE) * (1 - COMPLEXITY_PRICE * complexity), dps: deals(list, FRESH), complexity, list };
    appendFileSync(out, `${JSON.stringify(row)}\n`);
    console.log(`${of}: luck ${luck}, start ${start}${walked ? ", walked" : ""}: ${Math.round(row.dps)} DPS, complexity ${complexity}, ${cpu.toFixed(0)} s`);
    return { g, row };
  };
  for (let luck = 0; luck < lucks; luck++) {
    const starts = bestStarts(runs, simple, most, undefined, luck);
    const quick = starts.map(({ list }, i) => keep(luck, i, false, () => guidedSearch(data, fights[0], list, { ...options, luck })));
    // On from the best of the first half and of them all.
    const best = [quick.slice(0, Math.ceil(most / 2)), quick].map((some) => some.reduce((a, b) => (b.row.choice > a.row.choice ? b : a)));
    for (const { g, row } of new Set(best)) keep(luck, row.start, true, () => guidedSearch(data, fights[0], g.start.list, { ...options, luck, walk: true, from: g }));
  }
}

/** Every way to take so many of these. */
function choose<T>(from: readonly T[], count: number): T[][] {
  if (count === 0) return [[]];
  return from.flatMap((one, i) => choose(from.slice(i + 1), count - 1).map((rest) => [one, ...rest]));
}

/** What so many starts with so many lucks each end with, on average over the lucks there are: % against the best list any search found, by how much that varies, and the time. */
export function mixLines(rows: readonly Row[]): string[] {
  const teams = [...new Set(rows.map(({ of }) => of))];
  const [starts, lucks] = [Math.max(...rows.map(({ start }) => start)) + 1, [...new Set(rows.map(({ luck }) => luck))]];
  const mixes = [Math.ceil(starts / 2), starts].flatMap((most) => lucks.map((_, i) => ({ most, count: i + 1 }))).flatMap((mix) => [{ ...mix, walked: false }, { ...mix, walked: true }]);
  const lines = [`${"starts x lucks".padEnd(22)}${teams.map((of) => of.slice(0, 26).padStart(28)).join("")}${"mean".padStart(8)}${"CPU s".padStart(8)}`, `${"best found, DPS".padEnd(22)}${teams.map((of) => Math.max(...rows.filter((row) => row.of === of).map(({ dps }) => dps)).toFixed(0).padStart(28)).join("")}`];
  for (const { most, count, walked } of mixes) {
    const cells = teams.map((of) => {
      const its = rows.filter((row) => row.of === of);
      const top = Math.max(...its.map(({ dps }) => dps));
      const ends = choose(lucks, count).map((some) => {
        const quick = its.filter((row) => !row.walked && row.start < most && some.includes(row.luck));
        const best = quick.reduce((a, b) => (b.choice > a.choice ? b : a));
        const on = its.find((row) => row.walked && row.luck === best.luck && row.start === best.start);
        const end = walked && on ? on : best;
        return { short: 100 * (end.dps / top - 1), cpu: quick.reduce((sum, row) => sum + row.cpu, 0) + (walked && on ? on.cpu : 0) };
      });
      const shorts = ends.map(({ short }) => short);
      return { short: mean(shorts), worst: Math.min(...shorts), cpu: mean(ends.map(({ cpu }) => cpu)) };
    });
    lines.push(`${`${most} x ${count}${walked ? ", a walk" : ""}`.padEnd(22)}${cells.map(({ short, worst }) => `${short.toFixed(1)} (worst ${worst.toFixed(1)})`.padStart(28)).join("")}${mean(cells.map(({ short }) => short)).toFixed(1).padStart(8)}${mean(cells.map(({ cpu }) => cpu)).toFixed(0).padStart(8)}`);
  }
  return lines;
}

function main(): void {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { team: { type: "string" }, player: { type: "string" }, starts: { type: "string", default: "6" }, lucks: { type: "string", default: "3" }, out: { type: "string" }, read: { type: "string" } } });
  if (values.read !== undefined) {
    const rows = [values.read, ...positionals].flatMap((file) => readFileSync(file, "utf8").trim().split("\n").map((line) => JSON.parse(line) as Row));
    return mixLines(rows).forEach((line) => console.log(line));
  }
  if (values.team === undefined || values.out === undefined || !existsSync(`examples/${values.team}.scenario.json`)) throw new Error("restarts: --team <name in examples/> and --out <file.jsonl>, or --read <file.jsonl>");
  play(values.team, values.player, Number(values.starts), Number(values.lucks), values.out);
  console.log("EFSIM-DONE restarts pass");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url) && !printHelp(process.argv.slice(2), import.meta.url)) main();
