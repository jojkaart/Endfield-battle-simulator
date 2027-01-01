// A change to the guided rule search (packages/cli/src/guided.ts) measured by whole searches: each list searched at two
// commits' code, both final lists on the same fresh seeds of both starts, paired by seed, by the whole fight's DPS, and
// what each asks of a player (its complexity, as this checkout counts it). A finished example list tells of a search only
// what is left in it, so lists it has more to do on are among them (round 84: weakened ones; round 113: bare ones).
//
// And how much of what a search ends with is luck: the same lists searched with other seeds (--luck), how far apart the ends
// are (--spread).
//
// Usage: node scripts/probes/planning/guided-ab.ts --out <file.jsonl> --cases <name part>,… [--label tree]
//          [--player tight|casual] [--rounds n] [--lists <folder>] [--first 40001] [--luck 0,1,2] [--from-nothing]
//        node scripts/probes/planning/guided-ab.ts --read <file.jsonl> [<file.jsonl>…]
//        node scripts/probes/planning/guided-ab.ts --before <file.jsonl> [<file.jsonl>…]
//        node scripts/probes/planning/guided-ab.ts --spread <file.jsonl> [<file.jsonl>…]
//        node scripts/probes/planning/guided-ab.ts --found <file.jsonl> [<file.jsonl>…] [--write <folder>] [--first 180001]
//        node scripts/probes/planning/guided-ab.ts --list
//   --cases   lists whose name has one of these parts (`=<name>`: that one alone): <team>, "<team> weak" (its example list with
//             a rule weakened, scripts/probes/planning/weak), "<team> bare" (with each press's own cue alone) or a variant's
//             file name; --list prints them all
//   --lists   a folder of rule lists to search from instead (an earlier commit's; each named as its team's is)
//   --rounds  a quick search of so many (efsim slot's first ones: 12); without it the one of efsim rules, which walks on
//   --first   the first of the 96 seeds both lists are scored on
//   --label   what --read calls these rows
//   --luck    a search for each of these numbers, each on seeds of its own (GuidedOptions.luck; 0: the ones it always has)
//   --from-nothing  the team's search without a list, as efsim rules --guided makes it; the case is named so
//   --read    each label's searches against the first label's, of the same luck
//   --before  each search against itself without the stage it ends with: one side to search, where a change only adds rounds
//             after the last of the search as it was and marks them (guided.ts GuidedRound.trial). A search or two at the base
//             show whether nothing before them differs.
//   --spread  per list, player and label how far apart the lucks end, the quick search each walk goes on from as well
//   --found   each other list the rows end with against today's of its team and that one's -stronger, by the rows' player on
//             200 seeds a start that chose nothing, with the example checks (a minute a team, no lock); --write puts those
//             better than today's beyond twice the error into the folder, the numbers in their description
// One to four minutes a list, one thread: under node scripts/with-lock.ts --kind single. The other commit's code:
// node scripts/at-commit.ts <base> --run scripts/probes/planning/guided-ab.ts -- --label base --out <an absolute path> …
// (round 141 or later; an earlier one with the script it has itself).
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { loadGameData } from "@efsim/data";
import { readRules, readScenario } from "@efsim/cli";
import { COMPLEXITY_PRICE, learnability, pairedGain, resolveRuleList, startsObjective, stepsOf, type GameData, type PolicyCue, type PolicyRule, type ResolvedRuleList, type RuleList, type TimelineScenario } from "@efsim/engine";
import { playOptionsOf, playSettings } from "../../../packages/cli/src/diagnose.ts";
import { guidedOutList, guidedSearch, type GuidedOptions, type GuidedResult } from "../../../packages/cli/src/guided.ts";
import { readPlayer } from "../../../packages/cli/src/player.ts";
import { table } from "../../../packages/cli/src/format.ts";
import { SearchRuns, exampleChecks } from "../../../packages/cli/src/ruleruns.ts";
import { writeRuleList } from "../../../packages/cli/src/rules.ts";
import { searchFromEach, simpleStarts } from "../../../packages/cli/src/searchstarts.ts";
import { printHelp } from "../../usage.ts";

const FRESH_SEEDS = 96;
/** What --found plays a list on: other seeds than its row, which may be why it was picked. */
const FOUND_SEEDS = 200;
const FOUND_FIRST = 180001;
/** A point's price, in %. */
const POINT = 100 * COMPLEXITY_PRICE;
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

/** What a search ended with. */
interface End {
  /** Its own. */
  readonly cpu: number;
  /** The mean of the starts' DPS on each fresh seed. */
  readonly final: readonly number[];
  readonly list: RuleList;
}

interface Row extends End {
  readonly case: string;
  readonly player: string;
  readonly side: string;
  readonly luck?: number;
  /** Of a walk from a list: the quick search it goes on from. */
  readonly quick?: End;
  /** The search without the rounds of a stage under trial, where it had any. */
  readonly before?: End & { readonly kept: readonly string[] };
  readonly fights: number;
  readonly kept: readonly string[];
  /** As `final`, of the list it began with. */
  readonly input: readonly number[];
  readonly given: RuleList;
}

/** The mean of the starts' DPS on each seed. */
const dpsOf = (runs: SearchRuns, starts: readonly TimelineScenario[], list: ResolvedRuleList, seeds: number, first: number): number[] =>
  startsObjective(starts.map((start) => runs.play(start, list, seeds, first).map(({ total }) => total / runs.settings.seconds)));

const cpuSeconds = () => process.cpuUsage().user / 1e6 + process.cpuUsage().system / 1e6;

const keptIn = (result: GuidedResult): string[] => result.rounds.flatMap(({ kept }) => (kept ? [`${kept.kind}: ${kept.text}`] : []));

/** What a search said, and its CPU seconds then. */
export type Said = readonly (readonly [line: string, cpu: number])[];

/** The CPU seconds a search had taken when it came to a round: of several searches in a row, the last one that has it. */
export function cpuBefore(said: Said, round: number): number {
  const of = (i: number) => said[i]?.[0].startsWith(`round ${round}:`) === true;
  const at = said.findLastIndex((_, i) => of(i) && !of(i - 1));
  return said[at - 1]?.[1] ?? 0;
}

interface Search {
  readonly player: string;
  readonly side: string;
  readonly rounds?: number;
  readonly fromNothing: boolean;
  /** The first of the seeds its ends are played on. */
  readonly first: number;
}

function search(data: GameData, one: Case, { player: playerName, side, rounds, fromNothing, first }: Search, luck: number): Row {
  const player = readPlayer(playerName);
  const [scenario, zero] = [readScenario(`${one.scenario}.scenario.json`), readScenario(`${one.scenario}-zero.scenario.json`)];
  const began = cpuSeconds();
  const said: [string, number][] = [];
  const options: GuidedOptions = { progress: (line) => said.push([line, cpuSeconds() - began]), checkSeeds: 0, verifySeeds: 0, also: { scenario: zero, label: "zero" }, luck, ...(player && { player }), ...(rounds !== undefined && { rounds }) };
  const walk = rounds === undefined;
  const nothing = () => simpleStarts(data, new SearchRuns(data, playSettings(data, scenario, playOptionsOf(options)).settings), [scenario, zero], luck);
  // The walk alone would end the same: it costs one more quick round to know both ends.
  const quick = fromNothing ? undefined : guidedSearch(data, scenario, listOf(data, one, scenario.team), options);
  const quickCpu = cpuSeconds() - began;
  const result = !quick ? searchFromEach(data, scenario, nothing(), { ...options, walk }).g : walk ? guidedSearch(data, scenario, quick.start.list, { ...options, walk, from: quick }) : quick;
  const cpu = cpuSeconds() - began;
  const runs = new SearchRuns(data, result.settings);
  const dps = (list: ResolvedRuleList) => dpsOf(runs, [scenario, zero], list, FRESH_SEEDS, first);
  const list = guidedOutList(result);
  const earlier = quick && walk && guidedOutList(quick);
  const trial = result.rounds.findIndex((round) => round.trial);
  // From those rounds without a walk it plays none, and ends as it would have there.
  const before = trial < 0 ? undefined : guidedSearch(data, scenario, result.start.list, { ...options, walk: false, from: { ...result, rounds: result.rounds.slice(0, trial) } });
  const beforeList = before && guidedOutList(before);
  return {
    case: `${one.name}${fromNothing ? " from nothing" : ""}`,
    player: playerName,
    side,
    luck,
    cpu,
    fights: result.runs,
    kept: keptIn(result),
    input: dps(result.start.list),
    final: dps(list),
    given: result.start.list,
    list,
    ...(earlier && { quick: { cpu: quickCpu, final: dps(earlier), list: earlier } }),
    ...(before && beforeList && { before: { cpu: cpuBefore(said, result.rounds[trial]?.round ?? 0), final: dps(beforeList), list: beforeList, kept: keptIn(before) } }),
  };
}

/** Each search as a side of its own without the stage under trial, before the rows themselves. */
export function withBefore(rows: readonly Row[]): Row[] {
  if (rows.every(({ before }) => before === undefined)) throw new Error("no search here has a stage marked as on trial (guided.ts GuidedRound.trial)");
  if (new Set(rows.map(({ side }) => side)).size > 1) throw new Error("--before takes one side's rows");
  return [...rows.map((row): Row => ({ ...row, ...row.before, side: "before" })), ...rows];
}

const percent = ({ gain, se }: { readonly gain: number; readonly se: number }) => `${(100 * gain).toFixed(2)} ± ${(100 * se).toFixed(2)}`;

/** Each other side against the first; "worth": the difference and the price of the points it is plainer by. */
export function tableLines(rows: readonly Row[]): string[] {
  const [base, ...others] = [...new Set(rows.map((row) => row.side))];
  const lines: string[] = [];
  for (const side of others) {
    const pairs = rows.filter((row) => row.side === base).flatMap((a) => rows.filter((b) => b.side === side && b.case === a.case && b.player === a.player && (b.luck ?? 0) === (a.luck ?? 0)).map((b) => ({ a, b, apart: pairedGain(a.final, b.final) })));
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

const mean = (xs: readonly number[]) => xs.reduce((sum, x) => sum + x, 0) / xs.length;
/** The root of the mean square over so many less than there are. */
const rootSquare = (xs: readonly number[], free: number) => Math.sqrt(xs.reduce((sum, x) => sum + x ** 2, 0) / free);

/**
 * How far apart the lucks of each search end, by DPS and by worth (the DPS less the points' price), and over all of them. The
 * two ends' gap is what a comparison of two searched teams has in it beside what the teams are worth.
 */
export function spreadLines(rows: readonly Row[]): string[] {
  const ends = rows.flatMap((row) => [{ of: `${row.case}, ${row.player}, ${row.side}`, kind: "", ...row }, ...(row.quick ? [{ of: `${row.case}, ${row.player}, ${row.side}`, kind: "quick", ...row.quick }] : [])]);
  const lines: string[] = [];
  for (const kind of new Set(ends.map((end) => end.kind))) {
    lines.push(kind === "" ? `The whole searches' ends on ${FRESH_SEEDS} fresh seeds of both starts, % of their mean` : "The quick searches they go on from", `${"list, player, label".padEnd(64)}${["lucks", "mean DPS", "spread", "of worth", "widest", "CPU s"].map((word) => word.padStart(10)).join("")}  each: % from the mean (complexity)`);
    const off: number[][] = [];
    const worthOff: number[][] = [];
    for (const name of new Set(ends.map(({ of }) => of))) {
      const its = ends.filter((end) => end.of === name && end.kind === kind);
      if (its.length < 2) continue;
      const dps = its.map(({ final }) => mean(final));
      const from = (xs: readonly number[]) => xs.map((x) => x - mean(xs));
      const apart = from(dps.map((x) => (100 * x) / mean(dps)));
      const hard = its.map(({ list }) => learnability(list).complexity);
      const worth = from(apart.map((x, i) => x - POINT * (hard[i] as number)));
      off.push(apart);
      worthOff.push(worth);
      const cells = [String(its.length), mean(dps).toFixed(0), ...[rootSquare(apart, its.length - 1), rootSquare(worth, its.length - 1), Math.max(...apart) - Math.min(...apart)].map((x) => x.toFixed(2)), mean(its.map(({ cpu }) => cpu)).toFixed(0)];
      lines.push(`${name.padEnd(64)}${cells.map((cell) => cell.padStart(10)).join("")}  ${apart.map((x, i) => `${x.toFixed(1)} (${hard[i]})`).join(", ")}`);
    }
    const pooled = (sets: readonly (readonly number[])[]) => rootSquare(sets.flat(), sets.reduce((sum, set) => sum + set.length - 1, 0));
    const gaps = off.flatMap((set) => set.flatMap((a, i) => set.slice(i + 1).map((b) => Math.abs(a - b)))).sort((a, b) => a - b);
    const at = (share: number) => (gaps[Math.min(gaps.length - 1, Math.floor(share * gaps.length))] ?? NaN).toFixed(1);
    lines.push(`all ${off.length}: spread ${pooled(off).toFixed(2)}, of worth ${pooled(worthOff).toFixed(2)}; two ends of one search are ${at(0.5)} apart in half of ${gaps.length} pairs, over ${at(0.9)} in a tenth, at most ${at(1)}`, "");
  }
  return lines;
}

type FoundRow = Pick<Row, "case" | "player" | "side" | "luck" | "list">;

/** The lists rows end with, each once, by the list and the player they were searched for; `whose`: the searches that ended with it. */
export function endsOf(rows: readonly FoundRow[]): { readonly name: string; readonly player: string; readonly ends: readonly { readonly list: RuleList; readonly whose: string }[] }[] {
  const teams = new Map<string, { readonly name: string; readonly player: string; readonly ends: Map<string, { readonly list: RuleList; whose: string }> }>();
  for (const { case: from, player, side, luck = 0, list } of rows) {
    const name = from.replace(/( from nothing| weak| bare)+$/, "");
    const team = teams.get(`${name} ${player}`) ?? { name, player, ends: new Map() };
    teams.set(`${name} ${player}`, team);
    const [key, whose] = [playedPart(list), `${from.slice(name.length + 1)}${from === name ? "" : " "}${side} ${luck}`];
    const same = team.ends.get(key);
    if (same) same.whose += `, ${whose}`;
    else team.ends.set(key, { list, whose });
  }
  return [...teams.values()].map(({ name, player, ends }) => ({ name, player, ends: [...ends.values()] }));
}

/** A list without its words. */
const playedPart = ({ opener, rules, sets, filler }: RuleList) => JSON.stringify([opener, rules, sets ?? [], filler ?? null]);

function foundLines(data: GameData, rows: readonly FoundRow[], cases: readonly Case[], first: number, folder?: string): string[] {
  return endsOf(rows).flatMap(({ name, player: playerName, ends }) => {
    const today = cases.find((one) => one.name === name);
    if (!today) return [`${name}: no such list today (--lists <folder>, as the search had it?)`, ""];
    const player = readPlayer(playerName);
    const starts = ["", "-zero"].map((start) => readScenario(`${today.scenario}${start}.scenario.json`)) as [TimelineScenario, TimelineScenario];
    const [given] = starts;
    const runs = new SearchRuns(data, playSettings(data, given, playOptionsOf({ ...(player && { player }) })).settings);
    const played = (list: ResolvedRuleList) => ({ list, dps: dpsOf(runs, starts, list, FOUND_SEEDS, first), hard: learnability(list).complexity });
    const base = played(listOf(data, today, given.team));
    const strong = cases.find((one) => one.name === `${name}-stronger`);
    const stronger = strong && played(listOf(data, strong, given.team));
    const others = ends.filter(({ list }) => [base, stronger].every((known) => !known || playedPart(known.list) !== playedPart(list)));
    const cells = others.map(({ list: found, whose }) => {
      const it = played(resolveRuleList(data, given.team.map(({ operator }) => operator), found));
      // As the ladder's: the examples' own player, and the one the list is for.
      const failing = [undefined, ...(player ? [player] : [])].flatMap((by) => exampleChecks(data, ...starts, it.list, { player: by })).filter((cuts) => cuts.length > 0).length;
      const gain = pairedGain(base.dps, it.dps);
      const better = gain.gain > 2 * gain.se;
      const path = join(folder ?? "", `${name}-${playerName.replace(/\.json$/, "").replace(/\W+/g, "-")}-${whose.split(",")[0]?.replace(/\W+/g, "-")}${RULES}`);
      if (better && folder !== undefined) {
        const than = stronger ? `; ${percent(pairedGain(stronger.dps, it.dps))}% on ${name}-stronger` : "";
        writeRuleList(data, path, found, `Found by efsim rules --guided (guided-ab.ts, ${whose}) for player ${playerName}: ${mean(it.dps).toFixed(0)} DPS on ${today.scenario} over ${runs.settings.seconds} s, both starts, ${percent(gain)}% on ${today.rules} as it was then, on ${FOUND_SEEDS} seeds from ${first} that chose nothing${than}; complexity ${base.hard} to ${it.hard}; ${failing > 0 ? `fails the example checks in ${failing} runs` : "passes the example checks"}.`);
      }
      return [whose, mean(it.dps).toFixed(0), percent(gain), stronger ? percent(pairedGain(stronger.dps, it.dps)) : "", String(it.hard), failing > 0 ? `${failing} failed` : "pass", better ? (folder !== undefined ? path : "better") : ""];
    });
    const known = [["today's", mean(base.dps).toFixed(0), "", "", String(base.hard)], ...(stronger ? [["-stronger", mean(stronger.dps).toFixed(0), percent(pairedGain(base.dps, stronger.dps)), "", String(stronger.hard)]] : [])];
    return [`${name}, ${playerName}: ${others.length} other list${others.length === 1 ? "" : "s"}${ends.length > others.length ? " beside today's" : ""}`, table(["search", "DPS", "on today's, %", "on -stronger, %", "complexity", "checks", ""], [...known, ...cells], ["l", "r", "r", "r", "r", "l", "l"]), ""];
  });
}

function main(): void {
  const text = (value: string) => ({ type: "string", default: value }) as const;
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { out: { type: "string" }, read: { type: "string" }, before: { type: "string" }, spread: { type: "string" }, found: { type: "string" }, write: { type: "string" }, luck: text("0"), "from-nothing": { type: "boolean", default: false }, list: { type: "boolean" }, cases: text(""), lists: { type: "string" }, player: text("tight"), label: text("tree"), rounds: { type: "string" }, first: { type: "string" } } });
  const print = (line: string) => process.stdout.write(`${line}\n`);
  if (values.list) return allCases().forEach(({ name }) => print(name));
  const rowsOf = (first: string) => [first, ...positionals].flatMap((file) => readFileSync(file, "utf8").trim().split("\n").map((line) => JSON.parse(line) as Row));
  if (values.read !== undefined) return tableLines(rowsOf(values.read)).forEach(print);
  if (values.before !== undefined) return tableLines(withBefore(rowsOf(values.before))).forEach(print);
  if (values.spread !== undefined) return spreadLines(rowsOf(values.spread)).forEach(print);
  if (values.found !== undefined) {
    if (values.write !== undefined) mkdirSync(values.write, { recursive: true });
    return foundLines(loadGameData(), rowsOf(values.found), allCases(values.lists), Number(values.first ?? FOUND_FIRST), values.write).forEach(print);
  }
  if (values.out === undefined) throw new Error("guided-ab: --out <file.jsonl> for the rows, or --read, --before, --spread or --found");
  const named = allCases(values.lists).filter(({ name }) => values.cases.split(",").some((part) => (part.startsWith("=") ? name === part.slice(1) : name.includes(part))));
  const data = loadGameData();
  const how: Search = { player: values.player, side: values.label, fromNothing: values["from-nothing"], first: Number(values.first ?? 40001), ...(values.rounds !== undefined && { rounds: Number(values.rounds) }) };
  for (const [one, luck] of named.flatMap((it) => values.luck.split(",").map((k) => [it, Number(k)] as const))) {
    const row = search(data, one, how, luck);
    appendFileSync(values.out, `${JSON.stringify(row)}\n`);
    print(`${row.case}, ${values.player}, ${values.label}, luck ${luck}: ${percent(pairedGain(row.input, row.final))}, complexity ${learnability(row.given).complexity} to ${learnability(row.list).complexity}, ${row.kept.length} kept, ${row.cpu.toFixed(0)} s`);
  }
  print("EFSIM-DONE guided-ab pass");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (printHelp(process.argv.slice(2), import.meta.url)) process.exit(0);
  main();
}
