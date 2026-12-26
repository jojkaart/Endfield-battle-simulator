// A change to the guided rule search (packages/cli/src/guided.ts) measured by whole searches: each list searched at two
// commits' code, both final lists on the same fresh seeds of both starts, paired by seed, by the whole fight's DPS, and
// what each asks of a player (its complexity, as this checkout counts it). A finished example list tells of a search only
// what is left in it, so lists it has more to do on are among them (round 84: weakened ones; round 113: bare ones).
//
// Usage: node scripts/probes/planning/guided-ab.ts --out <file.jsonl> --cases <name part>,… [--label tree]
//          [--player tight|casual] [--rounds n] [--lists <folder>] [--first 40001]
//        node scripts/probes/planning/guided-ab.ts --read <file.jsonl> [<file.jsonl>…]
//        node scripts/probes/planning/guided-ab.ts --list
//   --cases   lists whose name has one of these parts (`=<name>`: that one alone): <team>, "<team> weak" (its example list with
//             a rule weakened, scripts/probes/planning/weak), "<team> bare" (with each press's own cue alone) or a variant's
//             file name; --list prints them all
//   --lists   a folder of rule lists to search from instead (an earlier commit's; each named as its team's is)
//   --rounds  a quick search of so many (efsim slot's first ones: 12); without it the one of efsim rules, which walks on
//   --first   the first of the 96 seeds both lists are scored on
//   --label   what --read calls these rows
//   --read    each label's searches against the first label's
// One to four minutes a list, one thread: under node scripts/with-lock.ts --kind single. The other commit's code:
// node scripts/at-commit.ts <base> --run scripts/probes/planning/guided-ab.ts -- --label base --out <an absolute path> …
import { appendFileSync, existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { readRules, readScenario } from "@efsim/cli";
import * as engine from "@efsim/engine";
import { learnability, pairedGain, resolveRuleList, startsObjective, stepsOf, type GameData, type PolicyCue, type PolicyRule, type ResolvedRuleList, type RuleList, type TimelineScenario } from "@efsim/engine";
import { guidedOutList, guidedSearch } from "../../../packages/cli/src/guided.ts";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { SearchRuns } from "../../../packages/cli/src/ruleruns.ts";
import { printHelp } from "../../usage.ts";

const FRESH_SEEDS = 96;
/** A point's price, in %; a commit before round 123, where a search but not a table is made, has none. */
const POINT = 100 * ((engine as Partial<typeof engine>).COMPLEXITY_PRICE ?? NaN);
/** What a list may lose beyond its price before it is counted, clear of twice the standard error. */
const MOST_LOST = 0.03;
const WEAK = "scripts/probes/planning/weak";
const RULES = ".rules.json";

export interface Case {
  readonly name: string;
  readonly scenario: string;
  readonly rules: string;
  readonly bare: boolean;
}

/** Every list there is with both its starts, or a folder's. */
export function allCases(lists?: string): Case[] {
  const listsIn = (folder: string) => readdirSync(folder).flatMap((file) => (file.endsWith(RULES) ? [file.slice(0, -RULES.length)] : []));
  const inFolder = (folder: string, bare = false) =>
    listsIn(folder).flatMap((name): Case[] => {
      const team = name.replace(/(-casual|-precise|-weak)?(-stronger)?$/, "");
      const scenario = [folder, "examples/variants", "examples"].map((at) => `${at}/${team}`).find((x) => existsSync(`${x}.scenario.json`) && existsSync(`${x}-zero.scenario.json`));
      return scenario ? [{ name: bare ? `${name} bare` : name, scenario, rules: `${folder}/${name}${RULES}`, bare }] : [];
    });
  if (lists !== undefined) return inFolder(lists);
  const weak = listsIn(WEAK).map((team): Case => ({ name: `${team} weak`, scenario: `examples/${team}`, rules: `${WEAK}/${team}${RULES}`, bare: false }));
  return [...inFolder("examples"), ...weak, ...inFolder("examples", true), ...inFolder("examples/variants")];
}

/** The list a search of the case starts from. */
export function listOf(data: GameData, { rules, bare }: Case, team: TimelineScenario["team"]): ResolvedRuleList {
  const read = readRules(rules, data, team);
  return resolveRuleList(data, team.map(({ operator }) => operator), bare ? bareList(read) : read);
}

/** Each press of a list once, asking for nothing but its own button; a battle skill from the SP its rule names. */
export function bareList(list: RuleList): RuleList {
  const seen = new Set<string>();
  const rules = list.rules.flatMap((rule): PolicyRule[] => {
    const [step] = stepsOf(rule);
    if (!step || step.cast === "basic" || seen.has(`${step.operator} ${step.cast}`)) return [];
    seen.add(`${step.operator} ${step.cast}`);
    const { operator, cast } = step;
    const sp = /"sp":\{"atLeast":(\d+)/.exec(JSON.stringify(rule.when))?.[1];
    const when: PolicyCue = cast === "ultimate" ? { ultimate: operator } : cast === "combo" ? { combo: operator } : { sp: { atLeast: Number(sp ?? 100) } };
    return [{ when, do: { operator, cast } }];
  });
  // Where the first battle skill takes all the SP the later ones never come: the ones that wait for more go first.
  const spOf = ({ when }: PolicyRule) => ("sp" in when ? (when.sp.atLeast ?? 0) : Infinity);
  return { opener: [], rules: rules.sort((a, b) => spOf(b) - spOf(a) || 0) };
}

interface Row {
  readonly case: string;
  readonly player: string;
  readonly side: string;
  /** The search's own. */
  readonly cpu: number;
  readonly fights: number;
  readonly kept: readonly string[];
  /** The mean of the starts' DPS on each fresh seed, the input list's and the final one's. */
  readonly input: readonly number[];
  readonly final: readonly number[];
  readonly given: RuleList;
  readonly list: RuleList;
}

const cpuSeconds = () => process.cpuUsage().user / 1e6 + process.cpuUsage().system / 1e6;

async function search(data: GameData, one: Case, playerName: string, side: string, options: { readonly rounds?: number; readonly walk?: boolean }, first: number): Promise<Row> {
  const player = readPlayer(playerName);
  const [scenario, zero] = [readScenario(`${one.scenario}.scenario.json`), readScenario(`${one.scenario}-zero.scenario.json`)];
  const before = cpuSeconds();
  // A commit before round 113 answers later.
  const result = await Promise.resolve(guidedSearch(data, scenario, listOf(data, one, scenario.team), { ...options, checkSeeds: 0, verifySeeds: 0, also: { scenario: zero, label: "zero" }, ...(player && { player }) }));
  const cpu = cpuSeconds() - before;
  const runs = new SearchRuns(data, result.settings);
  // A commit before round 123 counts the DPS from the opener's end.
  const dps = (list: ResolvedRuleList) => startsObjective([scenario, zero].map((start) => runs.play(start, list, FRESH_SEEDS, first).map(({ total }) => total / result.settings.seconds)));
  const list = guidedOutList(result);
  const kept = result.rounds.flatMap((round) => (round.kept ? [`${round.kept.kind}: ${round.kept.text}`] : []));
  return { case: one.name, player: playerName, side, cpu, fights: result.runs, kept, input: dps(result.start.list), final: dps(list), given: result.start.list, list };
}

const percent = ({ gain, se }: { readonly gain: number; readonly se: number }) => `${(100 * gain).toFixed(2)} ± ${(100 * se).toFixed(2)}`;

/** Each other side against the first; "worth": the difference and the price of the points it is plainer by. */
export function tableLines(rows: readonly Row[]): string[] {
  const [base, ...others] = [...new Set(rows.map((row) => row.side))];
  const lines: string[] = [];
  for (const side of others) {
    const pairs = rows.filter((row) => row.side === base).flatMap((a) => rows.filter((b) => b.side === side && b.case === a.case && b.player === a.player).map((b) => ({ a, b, apart: pairedGain(a.final, b.final) })));
    lines.push(`${side} against ${base}; gains on ${FRESH_SEEDS} fresh seeds of both starts, %`, `${"list, player".padEnd(52)}${(base ?? "").padStart(15)}${side.padStart(15)}${"difference".padStart(15)}${"points".padStart(8)}${"worth".padStart(8)}  complexity: input, ${base}, ${side}; CPU s: ${base}, ${side}`);
    const hard = (list: RuleList) => learnability(list).complexity;
    const saved = (a: RuleList, b: RuleList) => POINT * (hard(a) - hard(b));
    for (const { a, b, apart } of pairs) lines.push(`${`${a.case}, ${a.player}`.padEnd(52)}${percent(pairedGain(a.input, a.final)).padStart(15)}${percent(pairedGain(b.input, b.final)).padStart(15)}${percent(apart).padStart(15)}${saved(a.list, b.list).toFixed(1).padStart(8)}${(100 * apart.gain + saved(a.list, b.list)).toFixed(1).padStart(8)}  ${hard(a.given)}, ${hard(a.list)}, ${hard(b.list)}; ${a.cpu.toFixed(0)}, ${b.cpu.toFixed(0)}`);
    /** The mean over the lists and the standard error of their spread. */
    const over = (xs: readonly number[]) => {
      const gain = xs.reduce((sum, x) => sum + x, 0) / xs.length;
      return { gain, se: Math.sqrt(xs.reduce((sum, x) => sum + (x - gain) ** 2, 0) / Math.max(1, xs.length - 1) / xs.length) };
    };
    const worths = pairs.map(({ a, b, apart }) => ({ gain: apart.gain + saved(a.list, b.list) / 100, se: apart.se }));
    const dear = worths.filter(({ gain, se }) => gain + 2 * se < -MOST_LOST).length;
    const cpu = (of: (pair: (typeof pairs)[number]) => Row) => pairs.reduce((sum, pair) => sum + of(pair).cpu, 0).toFixed(0);
    const meanHard = (of: (pair: (typeof pairs)[number]) => RuleList) => (pairs.reduce((sum, pair) => sum + hard(of(pair)), 0) / pairs.length).toFixed(1);
    const worst = pairs.map(({ apart }) => apart).sort((x, y) => x.gain - y.gain)[0];
    lines.push(`mean of ${pairs.length}: ${percent(over(pairs.map(({ apart }) => apart.gain)))}${worst ? `; worst ${percent(worst)}` : ""}; worth ${percent(over(worths.map(({ gain }) => gain)))}, ${dear} worse by over ${100 * MOST_LOST}% beyond the price; complexity ${meanHard(({ a }) => a.given)}, ${meanHard(({ a }) => a.list)}, ${meanHard(({ b }) => b.list)}; CPU ${cpu(({ a }) => a)} s against ${cpu(({ b }) => b)} s`, "");
  }
  return [...lines, "Kept:", ...rows.map((row) => `  ${row.case}, ${row.player}, ${row.side}: ${row.kept.map((text) => text.slice(0, 110)).join(" | ") || "nothing"}`)];
}

async function main(): Promise<void> {
  const text = (value: string) => ({ type: "string", default: value }) as const;
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { out: { type: "string" }, read: { type: "string" }, list: { type: "boolean" }, cases: text(""), lists: { type: "string" }, player: text("tight"), label: text("tree"), rounds: { type: "string" }, first: text("40001") } });
  const print = (line: string) => process.stdout.write(`${line}\n`);
  if (values.list) return allCases().forEach(({ name }) => print(name));
  if (values.read !== undefined) return tableLines([values.read, ...positionals].flatMap((file) => readFileSync(file, "utf8").trim().split("\n").map((line) => JSON.parse(line) as Row))).forEach(print);
  if (values.out === undefined) throw new Error("guided-ab: --out <file.jsonl> for the rows, or --read");
  const named = allCases(values.lists).filter(({ name }) => values.cases.split(",").some((part) => (part.startsWith("=") ? name === part.slice(1) : name.includes(part))));
  const data = loadGameData();
  for (const one of named) {
    const row = await search(data, one, values.player, values.label, values.rounds === undefined ? { walk: true } : { rounds: Number(values.rounds) }, Number(values.first));
    appendFileSync(values.out, `${JSON.stringify(row)}\n`);
    print(`${one.name}, ${values.player}, ${values.label}: ${percent(pairedGain(row.input, row.final))}, complexity ${learnability(row.given).complexity} to ${learnability(row.list).complexity}, ${row.kept.length} kept, ${row.cpu.toFixed(0)} s`);
  }
  print("EFSIM-DONE guided-ab pass");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  await main();
}
