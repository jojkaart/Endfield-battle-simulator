// efsim slot: who fits a slot of a team (docs/design/rules.md "Who fits this slot"). Everyone who could take it, the
// incumbent and nobody among them, gets the same: starting lists made from the ones there are, a guided search from the
// best of them, and once more when all have found a list; whoever could still be the best, two more. Then the lists on
// seeds that chose nothing.
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import {
  PLAYER_PROFILES,
  learnability,
  resolveRuleList,
  stepsOf,
  type Build,
  type GameData,
  type PlayerProfile,
  type PolicyCue,
  type PolicyRule,
  type PolicyStep,
  type ResolvedRuleList,
  type RuleList,
  type TimelineScenario,
} from "@efsim/engine";
import { readBuild } from "./commands.ts";
import { playOptionsOf, playSettings, type PlayOptions } from "./diagnose.ts";
import { num } from "./format.ts";
import { COMPARE_SEED, keptList, luckSeeds, objectiveOf } from "./guided.ts";
import { codeProvenance } from "./provenance.ts";
import { SearchRuns, exampleChecks, type Fight } from "./ruleruns.ts";
import { buildProblem, readRules, rulesTable, teamOperator, writeRuleList } from "./rules.ts";
import { SECOND_START, bestStart, plainLists, searchFrom, startDps, type Start } from "./searchstarts.ts";
import { readScenario, scenarioDoc } from "./simulate.ts";

/**
 * What a gap between two rows has to exceed to say which is ahead: twice what the same gap moves by when the searches run
 * again with other luck, 2.7% for the casual player and 5.4% without a profile (docs/design/rules.md "How much of it is
 * luck"); no other player was measured, so they get the wider one. The seeds' own error is a tenth of it.
 */
export const marginFor = (player?: PlayerProfile): number => (player === PLAYER_PROFILES.casual ? 0.05 : 0.1);

/** Seeds, from COMPARE_SEED, one of several found lists is chosen on. */
const CHOICE_SEEDS = 32;
/**
 * A row's searches: from the lists handed in, then from everybody's. The last two only of those who are close: from the
 * simple ones, whatever they deal beside the others (started among those, one that dealt more kept Gilberta's search from the
 * list that ends 14% higher), and from the row's best list by then, which walks (GuidedOptions.walk).
 */
const PASSES = ["given", "all", "simple", "walk"] as const;
type Pass = (typeof PASSES)[number];
const PASS_WORDS: Readonly<Record<Pass, string>> = { given: "a search", all: "another", simple: "a third", walk: "a walk" };
/** What each takes of a row's time. */
const COST: Readonly<Record<Pass, number>> = { given: 1, all: 1, simple: 1, walk: 3 };
/** How far behind the incumbent, against whom the rows are judged, one can be after two searches and still be close: what more of them bring is mostly less. */
export const REACH = 0.1;
/** Up to here it was more now and then (Si, from 15.3 to 7.4% behind in Arcane's slot, round 153): the report says how to ask. */
const WORTH_A_LOOK = 0.2;
/** The table's seeds, which nothing was chosen on. */
const TABLE_SEEDS = 64;
const TABLE_SEED = 9001;

/** Whoever is in the slot: an operator's id, or nobody. */
type Who = string | null;

const mean = (xs: readonly number[]) => xs.reduce((sum, x) => sum + x, 0) / xs.length;

// --- The roster ---------------------------------------------------------------------------------------------------

/** What of a build the owner has to name; level, skills and potentials follow their rule for everyone (tests/slot.test.ts). */
const PARTS = ["weapon", "gear"] as const;

export interface Owned {
  readonly build: Build;
  /** What a reader should know of the build: that it's a default, say. */
  readonly note?: string;
  /** The parts the owner named: when, and the doc that says so. */
  readonly confirmed?: { readonly [part in (typeof PARTS)[number]]?: string };
  /** The owner has them and doesn't play them: when they said so, and why. */
  readonly notPlayed?: string;
}

/** What of the builds the owner never named, a line for each such part or parts: "weapon and gear: Liino, Typhoeus". */
export function notConfirmed(builds: readonly { readonly name: string; readonly own: Owned }[]): string[] {
  const lacking = new Map<string, string[]>();
  for (const { name, own } of builds) {
    const parts = PARTS.filter((part) => own.confirmed?.[part] === undefined).join(" and ");
    if (parts !== "") lacking.set(parts, [...(lacking.get(parts) ?? []), name]);
  }
  return [...lacking].map(([parts, names]) => `${parts} not confirmed by the owner: ${names.join(", ")}`);
}

/** Whom a sweep of the roster leaves out, in a line for each reason. */
export function notPlayedLines(data: GameData, roster: ReadonlyMap<string, Owned>): string[] {
  const names = new Map<string, string[]>();
  for (const [operator, { notPlayed }] of roster) if (notPlayed !== undefined) names.set(notPlayed, [...(names.get(notPlayed) ?? []), data.operators[operator]?.name ?? operator]);
  return [...names].map(([why, who]) => `Left out (${why}): ${who.join(", ")}. --with <operator> asks for one.`);
}

/** The operators of a roster file by id: `{"<name>": {"from": "<scenario or build file beside it>"} | {"build": {…}}}`, each with a `note` or none, what the owner `confirmed` of it, and why they are `notPlayed`. */
export function readRoster(data: GameData, file: string): Map<string, Owned> {
  const entries = Object.entries(JSON.parse(readFileSync(file, "utf8")) as Record<string, { from?: string; build?: Build } & Omit<Owned, "build">>);
  return new Map(
    entries.map(([name, { from, build, note, confirmed, notPlayed }]) => {
      if ((from === undefined) === (build === undefined)) throw new Error(`${file}: ${name}: give "from" (a file with the build) or "build"`);
      if (notPlayed !== undefined && !/^\d{4}-\d\d-\d\d, \S/.test(notPlayed)) throw new Error(`${file}: ${name}: "notPlayed" is the day and why: "2026-12-28, the owner …"`);
      const problem = build && buildProblem(build);
      if (problem) throw new Error(`${file}: ${name}: ${problem}`);
      const there = from === undefined ? "" : resolve(dirname(file), from);
      if (from !== undefined && !existsSync(there)) throw new Error(`${file}: ${name}: there is no file ${there}`);
      const builds = build ? [build] : there.endsWith(".scenario.json") ? readScenario(there).team : [readBuild(there)];
      const id = teamOperator(data, builds.map(({ operator }) => operator), name);
      return [id, { build: builds.find(({ operator }) => operator === id) as Build, ...(note === undefined ? {} : { note }), ...(confirmed === undefined ? {} : { confirmed }), ...(notPlayed === undefined ? {} : { notPlayed }) }];
    }),
  );
}

// --- Another in the slot ------------------------------------------------------------------------------------------

/** The fight with another build in an operator's slot, who has the start energy and the control the operator had; null: nobody, and the first who is left is controlled. */
export function inSlot<S extends Fight>(fight: S, from: string, build: Build | null): S {
  const swapped = (operator: string): string[] => (operator !== from ? [operator] : build ? [build.operator] : []);
  const byOperator = <T>(of: Readonly<Record<string, T>>) => Object.fromEntries(Object.entries(of).flatMap(([operator, x]) => swapped(operator).map((id) => [id, x])));
  const { startEnergy, startStacks, comboPriority, enemyActions } = fight;
  const team = fight.team.flatMap((one) => (one.operator !== from ? [one] : build ? [build] : []));
  const first = (team[0] as Build).operator;
  return {
    ...fight,
    team,
    controlled: swapped(fight.controlled ?? (fight.team[0] as Build).operator)[0] ?? first,
    ...(startEnergy && { startEnergy: byOperator(startEnergy) }),
    // A stack is its operator's own.
    ...(startStacks && { startStacks: Object.fromEntries(Object.entries(startStacks).filter(([operator]) => operator !== from || build?.operator === from)) }),
    ...(comboPriority && { comboPriority: comboPriority.flatMap(swapped) }),
    ...(enemyActions && { enemyActions: enemyActions.map((action) => (action.target === from ? { ...action, target: build?.operator ?? first } : action)) }),
  };
}

/** When the operator in the slot casts the battle skill. */
export type BattleSkill = "as the list has it" | "never" | "at 200 SP" | "once in 20 s";
export const BATTLE_SKILL: readonly BattleSkill[] = ["as the list has it", "never", "at 200 SP", "once in 20 s"];

/** A cue with `to` in `from`'s place; null: crossed out, for nobody has what it asks for. */
function cueFor(cue: PolicyCue, from: string, to: Who): PolicyCue | null {
  if ("all" in cue || "any" in cue) {
    const parts = ("all" in cue ? cue.all : cue.any).flatMap((part) => cueFor(part, from, to) ?? []);
    if (parts.length < 2) return parts[0] ?? null;
    return "all" in cue ? { all: parts } : { any: parts };
  }
  if ("not" in cue) {
    const not = cueFor(cue.not, from, to);
    return not && { not };
  }
  const [[kind, asked]] = Object.entries(cue) as [[string, string | { readonly operator?: string }]];
  const operator = typeof asked === "object" ? asked.operator : asked;
  if (operator !== from) return cue;
  if (to === null || kind === "buff" || kind === "stacks") return null;
  return { [kind]: typeof asked === "object" ? { ...asked, operator: to } : to } as unknown as PolicyCue;
}

/** When a press is made that no condition is left for: as soon as its button is ready. */
function whenReady({ operator, cast }: PolicyStep): PolicyCue {
  if (cast === "ultimate") return { ultimate: operator };
  if (cast === "combo") return { combo: operator };
  return { sp: { atLeast: cast === "battle" ? 100 : 0 } };
}

/**
 * A list for the team with `to` in `from`'s place, as a start for a search: `from`'s presses and conditions are `to`'s, but
 * for what only `from` has, which is crossed out. With what every list needs added where it is missing: `to`'s ultimate,
 * and each combo of the team, for one nobody presses blocks the newer ones.
 */
export function carried(list: ResolvedRuleList, team: readonly string[], from: Who, to: Who, battle: BattleSkill = "as the list has it"): ResolvedRuleList {
  const cue = (when: PolicyCue) => (from === null || from === to ? when : cueFor(when, from, to));
  const step = (press: PolicyStep): PolicyStep[] => {
    const its = from === null || press.operator !== from || from === to ? press : to === null ? null : { operator: to, cast: press.cast };
    return its === null || (its.operator === to && its.cast === "battle" && battle !== "as the list has it") ? [] : [its];
  };
  const rules = list.rules.flatMap((rule): PolicyRule[] => {
    const steps = stepsOf(rule).flatMap(step);
    const [first] = steps;
    return first ? [{ ...rule, when: cue(rule.when) ?? whenReady(first), do: steps }] : [];
  });
  const casts = (cast: PolicyStep["cast"], operator?: string) => (rule: PolicyRule) => stepsOf(rule).some((press) => press.cast === cast && press.operator === (operator ?? press.operator));
  const afterLast = (cast: PolicyStep["cast"]) => rules.findLastIndex(casts(cast)) + 1;
  const press = (operator: string, cast: PolicyStep["cast"]): PolicyRule => ({ when: whenReady({ operator, cast }), do: { operator, cast } });
  if (to !== null && !rules.some(casts("ultimate", to))) rules.splice(afterLast("ultimate"), 0, press(to, "ultimate"));
  for (const operator of team) if (!rules.some(casts("combo", operator))) rules.splice(afterLast("combo") || afterLast("ultimate"), 0, press(operator, "combo"));
  if (to !== null && battle === "at 200 SP") rules.push({ ...press(to, "battle"), when: { sp: { atLeast: 200 } } });
  if (to !== null && battle === "once in 20 s") {
    const first = rules.findIndex((rule) => stepsOf(rule)[0]?.cast === "battle");
    rules.splice(first < 0 ? rules.length : first, 0, { ...press(to, "battle"), when: { since: { operator: to, cast: "battle", atLeast: 20 } } });
  }
  const { description: _ofAnotherTeam, ...its } = list;
  return {
    ...its,
    opener: list.opener.flatMap(step),
    rules,
    ...(list.sets && { sets: list.sets.map((set) => ({ ...set, when: cue(set.when) ?? { sp: { atLeast: 0 } } })) }),
  };
}

// --- The run ------------------------------------------------------------------------------------------------------

/** What is asked; a folder of found lists is one question's. */
export interface SlotQuestion {
  readonly scenario: TimelineScenario;
  /** The same team from its other start. */
  readonly second?: TimelineScenario | undefined;
  /** For the team as it is. */
  readonly list: RuleList;
  /** Others to start from, each for whoever of the roster it names in the slot. */
  readonly lists: readonly RuleList[];
  /** Whose slot, and who else could take it: ids. */
  readonly slot: string;
  readonly candidates: readonly string[];
  readonly roster: ReadonlyMap<string, Owned>;
  readonly player?: PlayerProfile | undefined;
  /** The fights' length; not given, a list's own. */
  readonly seconds?: number | undefined;
  /** Another run of luck for all its searches and what they begin with (GuidedOptions.luck), for the probes; the table's seeds are the same. */
  readonly luck?: number;
}

/** A list, and who was in the slot. */
interface Known {
  readonly list: ResolvedRuleList;
  readonly who: Who;
  /** Whose list, in words. */
  readonly words: string;
}

/** One who could take the slot. */
interface Row {
  readonly who: Who;
  readonly name: string;
  /** What the files are called. */
  readonly file: string;
  /** The fight from each start; several of them where who is controlled is to be chosen, until a start was. */
  fights: readonly (readonly TimelineScenario[])[];
  /** What its searches began with, guarded where it cut an ultimate short: it can deal more than what was found, which may be plainer instead. */
  readonly starts: ResolvedRuleList[];
  /** What the lists a search began or ended with deal, seed by seed: one that deals the same is the same list in other words. */
  readonly searched: Set<string>;
  /** The most a list of its searches deals, on the seeds a start is chosen on. */
  dps: number;
  /** What its searches took. */
  seconds: number;
}

/**
 * What is kept of a search beside the list it found, for a run that goes on from there: its starts aren't ranked again.
 * Lists, not what they dealt: another code's numbers would decide beside today's who is far behind.
 */
interface Searched {
  readonly code: string;
  /** Who was controlled. */
  readonly controlled: string | undefined;
  /** The best start and its words. */
  readonly start: ResolvedRuleList;
  readonly words: string;
  /** What the search made of it, guarded where it cut an ultimate short. */
  readonly given: ResolvedRuleList;
  /** The ranking of its starts and the search. */
  readonly seconds: number;
}
const recordOf = (path: string) => path.replace(/\.rules\.json$/, ".search.json");
/** What a row's files are called, and its list of a pass. */
const fileOf = (name: string) => name.toLowerCase().replaceAll(" ", "-");
const listPath = (out: string, file: string, pass: Pass) => join(out, `${file}.${PASSES.indexOf(pass) + 1}.rules.json`);
/** An earlier run's search, whatever changed in the code since; null where it had no start left for one, undefined where there was no such run. */
function searchedIn(path: string): Searched | null | undefined {
  const searched = existsSync(recordOf(path)) ? (JSON.parse(readFileSync(recordOf(path), "utf8")) as Searched | null) : undefined;
  return searched && !existsSync(path) ? undefined : searched;
}

/**
 * Who fits the slot, in words. The lists found and their scenarios are in `out`; a run that was stopped goes on from them, and
 * so does one with a wider `reach`: that chooses who is searched, not what, so it is no part of the question.
 */
export function slotTable(data: GameData, question: SlotQuestion, out: string, progress: (line: string) => void = () => {}, reach = REACH): string {
  const { scenario, second, slot, candidates, player, roster, seconds, luck } = question;
  const play: PlayOptions = { ...(player && { player }), ...(seconds !== undefined && { seconds }) };
  const nameOf = (id: Who) => (id === null ? "empty slot" : (data.operators[id]?.name ?? id));
  const controlled = scenario.controlled ?? (scenario.team[0] as Build).operator;
  const others = scenario.team.map(({ operator }) => operator).filter((operator) => operator !== slot);
  if (others.length === 0) throw new Error("a slot of a team: the scenario has one operator alone");
  const teamWith = (who: Who) => (who === null ? others : [...others, who]);
  const given = [scenario, ...(second ? [second] : [])];

  const core = new SearchRuns(data, playSettings(data, scenario, playOptionsOf(play)).settings);
  const dpsOf = (fights: readonly TimelineScenario[], list: ResolvedRuleList, seeds: number, first: number) => objectiveOf(fights.map((fight) => core.play(fight, list, seeds, first)));
  const plays = ([fight]: readonly TimelineScenario[], list: ResolvedRuleList) => core.lacks(fight as TimelineScenario, list).length === 0;

  const known: Known[] = [question.list, ...question.lists].map((list, i) => {
    const who = i === 0 ? slot : whoseList(data, others, [slot, ...roster.keys()], list);
    return { list: resolveRuleList(data, teamWith(who), list), who, words: i === 0 ? "the given list" : `the list handed in for ${nameOf(who)}` };
  });
  core.refuse(given, (known[0] as Known).list);
  openFolder(out, question);

  /** The list as it deals most with another of its team controlled; `as`: what it deals as it is, on the table's seeds. */
  const otherControlled = (label: string, fights: readonly TimelineScenario[], list: ResolvedRuleList, as: readonly number[]): Controlled[] => {
    const [first] = fights as readonly [TimelineScenario];
    const now = first.controlled ?? (first.team[0] as Build).operator;
    const gains = first.team.filter(({ operator }) => operator !== now).flatMap(({ operator }) => {
      const fought = fights.map((fight) => ({ ...fight, controlled: operator }));
      return plays(fought, list) ? [{ label, now: nameOf(now), other: nameOf(operator), gain: mean(dpsOf(fought, list, TABLE_SEEDS, TABLE_SEED)) / mean(as) - 1 }] : [];
    });
    return gains.sort((a, b) => b.gain - a.gain).slice(0, 1);
  };
  // Seconds, before an hour that may be about the wrong fight (round 154).
  const asked = (known[0] as Known).list;
  const better = otherControlled("the given list", given, asked, dpsOf(given, asked, TABLE_SEEDS, TABLE_SEED)).filter(({ gain }) => gain > marginFor(player));
  controlledLines(better, marginFor(player)).forEach((line) => progress(`slot: ${line}`));

  const rows = [slot, ...candidates, null].map((who): Row => {
    const build = who === null ? null : who === slot ? (scenario.team.find(({ operator }) => operator === who) as Build) : (roster.get(who) as Owned).build;
    const fights = given.map((fight) => inSlot(fight, slot, build));
    const chosenLater = controlled === slot && who !== slot;
    return { who, name: nameOf(who), file: fileOf(nameOf(who)), fights: chosenLater ? teamWith(who).map((operator) => fights.map((fight) => ({ ...fight, controlled: operator }))) : [fights], starts: [], searched: new Set(), dps: 0, seconds: 0 };
  });
  const foundIn = ({ file }: Row, pass: Pass) => listPath(out, file, pass);
  const earlier = earlierLists(out, rows.flatMap((row) => PASSES.map((pass) => foundIn(row, pass))));
  earlier.forEach(progress);

  /** A slower player can cut short what the one without a profile doesn't. */
  const passes = ([first, other]: readonly TimelineScenario[], list: ResolvedRuleList) =>
    [undefined, player].every((one) => exampleChecks(data, first as TimelineScenario, other, list, one).every((cuts) => cuts.length === 0));

  /** A row's starts for a search: every list there is, with the battle skill in each way; the simple ones; for the walk its own lists. */
  const startsOf = ({ who, name, fights }: Row, pass: Pass, lists: readonly Known[]): Start[] => {
    const team = teamWith(who);
    const its = lists.filter((one) => one.who === who);
    const from = lists.flatMap(({ list, who: whose, words }) => BATTLE_SKILL.map((battle) => ({ list: carried(list, team, whose, who, battle), words: `${words}${battle === BATTLE_SKILL[0] ? "" : `, ${name}'s battle skill ${battle}`}` })));
    const simple = plainLists(data, team).map((list) => ({ list, words: "a simple list" }));
    return (pass === "walk" ? its : pass === "simple" ? simple : from).flatMap((start) => fights.map((one) => ({ list: start.list, words: start.words, fights: one })));
  };

  const [began, code] = [performance.now(), codeProvenance()];
  let near: readonly Row[] = rows;
  let done = 0;
  /** A search for a row from the best of its starts; null where the core can play none, or none is left that wasn't searched from. */
  const searchFor = (row: Row, pass: Pass, lists: readonly Known[]): Searched | null => {
    const at = performance.now();
    const best = bestStart(core, startsOf(row, pass, lists), pass === "walk" ? new Set() : row.searched, luck);
    const path = foundIn(row, pass);
    if (best === null) {
      if (row.searched.size > 0) writeFileSync(recordOf(path), "null");
      return null;
    }
    const { fights, list: start, words } = best;
    const search = searchFrom(data, fights, start, { ...play, walk: pass === "walk", ...(luck !== undefined && { luck }) });
    writeRuleList(data, path, keptList(search), `efsim slot: ${row.name} in ${nameOf(slot)}'s slot, found from ${words}; ${code}.`);
    const searched: Searched = { code, controlled: fights[0]?.controlled, start, words, given: search.given, seconds: (performance.now() - at) / 1000 };
    // Whole or not there: a run stopped in the middle of it searches again.
    writeFileSync(`${recordOf(path)}.part`, JSON.stringify(searched));
    renameSync(`${recordOf(path)}.part`, recordOf(path));
    return searched;
  };
  /** The rows no further behind the incumbent by now. */
  const within = (behind: number) => rows.filter((row) => row.searched.size > 0 && row.dps >= (rows[0] as Row).dps * (1 - behind));
  /** What is left to search after a row's turn. Until it is known whose the last two passes are: those close by now, and as large a part of the rows without a list yet. */
  const left = (pass: Pass, turn: number): number => {
    const [close, searched] = [within(reach), rows.filter((row) => row.searched.size > 0).length];
    const share = searched > 1 ? (close.length - 1) / (searched - 1) : 0;
    const chance = (row: Row) => (close.includes(row) ? 1 : row.searched.size === 0 ? share : 0);
    const open = PASSES.slice(PASSES.indexOf(pass)).flatMap((later) =>
      near
        .slice(later === pass ? turn + 1 : 0)
        .filter((row) => searchedIn(foundIn(row, later)) === undefined)
        .map((row) => COST[later] * (near !== rows || later === "given" || later === "all" ? 1 : chance(row))),
    );
    return open.reduce((sum, cost) => sum + cost, 0);
  };
  let worthALook: readonly Row[] = [];
  for (const pass of PASSES) {
    if (pass === "simple") {
      near = within(reach);
      worthALook = within(WORTH_A_LOOK).filter((row) => !near.includes(row));
    }
    // Every row of a pass begins with the same lists: whose turn comes later has no more to choose from.
    const lists = [...known];
    for (const [turn, row] of near.entries()) {
      const path = foundIn(row, pass);
      const earlierOne = searchedIn(path);
      const searched = earlierOne === undefined ? searchFor(row, pass, lists) : earlierOne;
      if (searched === null) continue;
      row.fights = row.fights.filter(([fight]) => fight?.controlled === searched.controlled);
      const list = readRules(path, data, teamWith(row.who));
      const [before, after] = [searched.start, list].map((one) => startDps(core, row.fights[0] as readonly TimelineScenario[], one, luck)) as [number[], number[]];
      row.dps = Math.max(row.dps, mean(before), mean(after));
      row.starts.push(searched.given);
      row.searched.add(before.join()).add(after.join());
      row.seconds += searched.seconds;
      known.push({ list, who: row.who, words: `${row.name}'s list` });
      if (earlierOne !== undefined) continue;
      done += COST[pass];
      const minutes = ((performance.now() - began) / 60_000 / done) * left(pass, turn);
      progress(`slot: ${row.name}, ${PASS_WORDS[pass]} from ${searched.words}: ${n0(mean(before))} -> ${n0(mean(after))} DPS (${percent(mean(after) / mean(before) - 1)}, complexity ${learnability(searched.start).complexity} -> ${learnability(list).complexity}); about ${Math.ceil(minutes)} min left`);
    }
  }

  const played = rows.filter(({ searched }) => searched.size > 0).map((row): Played => {
    const fights = row.fights[0] as readonly TimelineScenario[];
    const [first] = fights as readonly [TimelineScenario];
    const its = [...row.starts, ...known.filter(({ who, list }) => who === row.who && plays(fights, list)).map(({ list }) => list)];
    const own = its.map((list) => ({ list, passes: passes(fights, list), dps: mean(dpsOf(fights, list, CHOICE_SEEDS, luckSeeds(luck) + COMPARE_SEED)) }));
    const { list } = own.reduce((best, one) => ((one.passes === best.passes ? one.dps > best.dps : one.passes) ? one : best));
    const label = controlled === slot && row.who !== slot ? `${row.name} (${nameOf(first.controlled ?? null)} controlled)` : row.name;
    return { row, fights, list, label, dps: dpsOf(fights, list, TABLE_SEEDS, TABLE_SEED) };
  });
  const [incumbent, ...rest] = played as [Played, ...Played[]];
  const ranked = [incumbent, ...rest.sort((a, b) => mean(b.dps) - mean(a.dps))];
  for (const { row, fights, list } of ranked) {
    const what = `efsim slot: ${row.name} in ${nameOf(slot)}'s slot, beside ${others.map(nameOf).join(", ")}`;
    writeRuleList(data, join(out, `${row.file}.rules.json`), list, `${what}; for the ${player?.name ?? "tight"} player.`);
    fights.forEach((fight, i) => {
      const doc = scenarioDoc(fight, [], fight.options.crit, fight.durationFrames, `${what}${i === 0 ? "" : `; ${SECOND_START}`}.`);
      writeFileSync(join(out, `${row.file}${i === 0 ? "" : "-zero"}.scenario.json`), JSON.stringify(doc, null, 2) + "\n");
    });
  }
  const table = rulesTable(
    data,
    scenario,
    ranked.map(({ label, list, fights: [one, two] }) => ({ label, list, scenario: one as TimelineScenario, ...(two && { alsoScenario: two }) })),
    { ...play, seeds: TABLE_SEEDS, firstSeed: TABLE_SEED, ...(second && { also: { scenario: second, label: SECOND_START } }) },
  );
  const behind = mean(incumbent.dps) * (1 - marginFor(player));
  const withOthers = ranked.filter(({ dps }) => mean(dps) >= behind).flatMap(({ row, fights, list, dps }) => otherControlled(row.name, fights, list, dps));
  const standIns = ranked.flatMap(({ row: { who, name } }) => (who === null || who === slot ? [] : [{ name, own: roster.get(who) as Owned }]));
  const noted = new Map<string, string[]>();
  for (const { name, own } of standIns) if (own.note !== undefined) noted.set(own.note, [...(noted.get(own.note) ?? []), name]);
  const notes = [...[...noted].map(([note, names]) => `${names.join(", ")}: ${note}`), ...notConfirmed(standIns)].map((line) => `  ${line}`);
  const minutes = (of: readonly Row[]) => (of.reduce((sum, { seconds: took }) => sum + took, 0) / 60).toFixed(1);
  const unplayed = rows.filter(({ searched }) => searched.size === 0).map(({ name }) => name);
  const far = rows.filter((row) => row.searched.size > 0 && !near.includes(row)).map(({ name }) => name);
  return [
    `Who fits ${nameOf(slot)}'s slot, beside ${others.map(nameOf).join(", ")}?`,
    "",
    ...verdictLines(ranked.map(({ label, dps }) => ({ label, dps })), marginFor(player)),
    ...controlledLines(withOthers, marginFor(player)),
    ...(unplayed.length > 0 ? [`Not played, for the simulator can't play any list of theirs: ${unplayed.join(", ")}.`] : []),
    ...(far.length > 0 ? [`Searched twice, not four times, for being over ${Math.round(100 * reach)}% behind ${nameOf(slot)} by then: ${far.join(", ")}.`] : []),
    ...(worthALook.length > 0 ? [`No more than ${100 * WORTH_A_LOOK}% behind, and maybe only for want of the other two searches: ${worthALook.map(({ name }) => name).join(", ")}. The same command with --reach ${100 * WORTH_A_LOOK} makes those alone.`] : []),
    ...earlier,
    ...(notes.length > 0 ? ["", "What to know of a build:", ...notes] : []),
    "",
    table,
    "",
    `The searches took ${minutes(rows)} min of one thread: ${played.map(({ row }) => `${row.name} ${minutes([row])}`).join(", ")}.`,
    `Each one's list and fight: ${out}/<who>.rules.json, <who>.scenario.json. Before playing one, efsim rules <who>.scenario.json <who>.rules.json --guided --rounds 0 --ladder with the same --player and --duration says it in words and finds its plainer versions.`,
  ].join("\n");
}

/** A row's best list, played on seeds nothing was chosen on. */
interface Played {
  readonly row: Row;
  readonly fights: readonly TimelineScenario[];
  readonly list: ResolvedRuleList;
  /** The name, and who is controlled where that was chosen. */
  readonly label: string;
  readonly dps: readonly number[];
}

const n0 = (x: number) => num(Math.round(x), 0);
const percent = (gain: number) => `${gain < 0 ? "−" : "+"}${Math.abs(100 * gain).toFixed(1)}%`;

/** Who is ahead of the first, the incumbent, and who could be the best, as far as the margin (marginFor) lets anyone say. */
export function verdictLines(rows: readonly { readonly label: string; readonly dps: readonly number[] }[], margin: number): string[] {
  const [first, ...others] = rows as [(typeof rows)[number], ...(typeof rows)[number][]];
  const gains = others.map(({ label, dps }) => ({ label, gain: mean(dps) / mean(first.dps) - 1 }));
  const line = (words: string, are: (gain: number) => boolean) => {
    const some = gains.filter(({ gain }) => are(gain)).map(({ label, gain }) => `${label} ${percent(gain)}`);
    return some.length > 0 ? [`${words} ${first.label}: ${some.join(", ")}.`] : [];
  };
  const best = rows.reduce((a, b) => (mean(b.dps) > mean(a.dps) ? b : a));
  const near = rows.filter((row) => row !== best && mean(row.dps) >= mean(best.dps) * (1 - margin)).map(({ label }) => label);
  return [
    ...line("Ahead of", (gain) => gain > margin),
    ...line("Can't tell from", (gain) => Math.abs(gain) <= margin),
    ...line("Behind", (gain) => gain < -margin),
    `Best: ${best.label}${near.length > 0 ? `; can't tell from ${near.join(", ")}` : ""}.`,
    `"Can't tell" is a gap of at most ${100 * margin}%, whatever the ± below says: searched again with other luck, a gap moves by about half of that. Rows go by DPS; the searches weigh what a list asks of a player, as always. Healing and shields count for nothing.`,
  ];
}

/** What a list gains with the best other of its team controlled in `now`'s place. */
interface Controlled {
  readonly label: string;
  readonly now: string;
  readonly other: string;
  readonly gain: number;
}

/** Which of these lists deal more, beyond the margin, with another controlled than the one the question has. */
function controlledLines(lists: readonly Controlled[], margin: number): string[] {
  const words = (some: readonly Controlled[]) => some.map(({ label, now, other, gain }) => `${label} ${percent(gain)} with ${other} controlled, not ${now}`).join("; ");
  const [more, rest] = [lists.filter(({ gain }) => gain > margin), lists.filter(({ gain }) => gain <= margin)];
  if (more.length > 0) return [`Another controlled deals more: ${words(more)}${rest.length > 0 ? ` (no more than ${100 * margin}%: ${words(rest)})` : ""}. For the slot in that fight, ask with a scenario whose "controlled" says so.`];
  return lists.length > 0 ? [`Nobody else controlled deals over ${100 * margin}% more with the list of ${lists.map(({ label }) => label).join(", ")}.`] : [];
}

/** Whom a list is for: the one operator it names who isn't of the rest of the team; nobody, if it names none. */
function whoseList(data: GameData, others: readonly string[], known: readonly string[], list: RuleList): Who {
  const words = (part: unknown): string[] => (typeof part === "string" ? [part.toLowerCase()] : typeof part === "object" && part !== null ? Object.values(part).flatMap(words) : []);
  const all = new Set(words([list.opener, list.rules, list.sets]));
  const named = [...new Set(known)].filter((id) => !others.includes(id) && (all.has(id) || all.has((data.operators[id]?.name ?? id).toLowerCase())));
  if (named.length > 1) throw new Error(`a list handed in names ${named.map((id) => data.operators[id]?.name ?? id).join(" and ")}: only one of them can be in the slot`);
  return named[0] ?? null;
}

/** What to say of the lists a run is to find that are there already: whatever changed in the code since, they aren't searched again. */
function earlierLists(out: string, files: readonly string[]): string[] {
  const codes = files.flatMap((file) => searchedIn(file)?.code ?? []);
  return codes.length > 0 ? [`${codes.length} of ${files.length} lists are from an earlier run (${[...new Set(codes)].join(", ")}); delete ${out} to search again.`] : [];
}

const askedPath = (out: string) => join(out, "asked.json");
const askedText = (question: SlotQuestion) => JSON.stringify({ ...question, roster: [...question.roster.values()].map(({ build }) => build) });

/** The folder of a question's lists, made or gone on with. */
function openFolder(out: string, question: SlotQuestion): void {
  const [path, asked] = [askedPath(out), askedText(question)];
  if (existsSync(path) && readFileSync(path, "utf8") !== asked) throw new Error(`${out} has the lists of another question (a file, an operator, a build or the player was another): --go-on goes on with that one, else delete it, or give another --out`);
  mkdirSync(out, { recursive: true });
  writeFileSync(path, asked);
}

/**
 * The question a folder's lists are of, asked with today's roster: who has another build there than then loses their lists,
 * and is searched again if the owner plays them; the others' stay, for to them such a list was only a start. What there is
 * to say of it, in words.
 */
export function goOn(data: GameData, out: string, roster: SlotQuestion["roster"]): { readonly question: SlotQuestion; readonly said: readonly string[] } {
  if (!existsSync(askedPath(out))) throw new Error(`${out} has no lists to go on with (no asked.json)`);
  const asked = JSON.parse(readFileSync(askedPath(out), "utf8")) as Omit<SlotQuestion, "roster"> & { readonly roster: readonly Build[] };
  const nameOf = (id: string) => data.operators[id]?.name ?? id;
  const player = Object.values(PLAYER_PROFILES).find((one) => JSON.stringify(one) === JSON.stringify(asked.player)) ?? asked.player;
  const changed = asked.candidates.filter((id) => JSON.stringify(roster.get(id)?.build) !== JSON.stringify(asked.roster.find(({ operator }) => operator === id)));
  const gone = changed.filter((id) => !roster.has(id) || roster.get(id)?.notPlayed !== undefined);
  const question: SlotQuestion = { ...asked, candidates: asked.candidates.filter((id) => !gone.includes(id)), roster, ...(player && { player }) };
  for (const id of changed) for (const pass of PASSES) for (const path of [listPath(out, fileOf(nameOf(id)), pass)].flatMap((list) => [list, recordOf(list)])) rmSync(path, { force: true });
  writeFileSync(askedPath(out), askedText(question));
  // Gear can differ on purpose; a weapon is the owner's one of its kind.
  const old = asked.scenario.team.filter(({ operator, weapon }) => JSON.stringify(roster.get(operator)?.build.weapon ?? weapon) !== JSON.stringify(weapon));
  const names = (ids: readonly string[]) => ids.map(nameOf).join(", ");
  return {
    question,
    said: [
      ...(changed.length > gone.length ? [`Searched again, for another build in the roster since: ${names(changed.filter((id) => !gone.includes(id)))}.`] : []),
      ...(gone.length > 0 ? [`Left out, for their build isn't the roster's any more and the owner doesn't play them: ${names(gone)}.`] : []),
      ...(old.length > 0 ? [`The team is the one asked about then: ${names(old.map(({ operator }) => operator))} with another weapon than in the roster now.`] : []),
    ],
  };
}
