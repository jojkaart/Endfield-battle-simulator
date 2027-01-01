// efsim rules --guided: the guided rule search (docs/design/rules.md "Rule-based rotations", the guided search; the
// owner, 2026-11-16: "seek to change the rules in directions that can get closer to achieving the optimal damage
// output"). Every round the edits the current list's own fights speak for, other decisions tried along them
// (rolloutedits.ts), those that come of the list and the kits alone (engine ruleedits.ts listEdits: what could be taken
// away from it among them) are screened on a few seeds, the best few played on more, and one is
// kept when its worth clears the bar (judgeEdit): its gain and COMPLEXITY_PRICE for each point of complexity it saves, or
// less that for each it adds. The same bar holds for the list as a whole against the input list (GuidedResult.verify). A round that
// keeps nothing is followed by one that reads other fights; the second in a row ends the search. Where the search walks
// (GuidedOptions.walk) that second one tries every list a step away too (nearbyEdits), on seeds of its own.
//
// The objective (docs/design/rules.md "The objective across starts", 2026-11-22): with a second start of the fight
// (the team's zero-energy companion), every list is played on both starts and scored per seed by the mean of the
// two (startsObjective): the team's DPS when half its fights start with full bars and half from zero. The
// old objective (the given start only, the second a veto) is `objective: "first"`.
//
// Every DPS and every check is the lean core's (ruleruns.ts SearchRuns), which refuses a team or an input list it can't
// play; an edit it can't play is left out and said so (GuidedResult.lacks).
//
// The example checks (round 71, the si-mimino-rossi-endmin-team report point 1: a confirmed list cut Rossi's own
// ultimate buff, which the example checks refused only after every number had been measured on it): a
// candidate is kept only when its runs on the screening seeds fail them (engine policydiag.ts CutUltimate) no more often
// than the current list's; one that fails more is tried with a guard on each rule whose presses cut their operator's
// own ultimate state (guardEdits: the rule read only while that state isn't on, or only so many seconds after that
// ultimate), judged as an edit. --out
// is written only when the list it writes fails exampleChecks (every example list's runs) no more than the input list, and the
// verify seeds' checks no more often. An input list that fails them itself gets the same guards before the first round
// (round 0, repairInput: round 84, the round-80-slot-swap report point 4: Akekuri's starting list cut her own ultimate in
// 4 runs of 6, no edit failed more often than that, and the search handed back a list still cutting it): the guards
// that take cuts away are kept whatever they cost, their cost said, since a list that fails would be refused anyway. A
// final list the verify seeds are the first to see cut gets them too, before it is confirmed (round 135: two searches'
// best lists were refused for a cut in 1 and 3 runs of 96).
//
// Scenario variants (round 71, the si-mimino-rossi-endmin-team report point 3: a team whose controlled operator is
// open needed one search per operator, and each found its own local optimum): GuidedOptions.variants adds each
// variant's starts (the scenario and its second start) to the starts every list is played on, the objective their
// mean, so one search scores a candidate under every controlled operator or build at once; the check's per-start
// lines say which variant a list wins on. Several start lists: searchstarts.ts.

import { existsSync, rmSync } from "node:fs";
import {
  describeCue,
  describeRule,
  describeStep,
  judgeEdit,
  listEdits,
  mergeEdits,
  nearbyEdits,
  learnability,
  pairedGain,
  resolveRuleList,
  rolloutCues,
  COMPLEXITY_PRICE,
  commonPairs,
  plainerBy,
  startsObjective,
  EngineError,
  checkProblems,
  guardEdits,
  type CutUltimate,
  type PolicyCue,
  type EditJudgement,
  type GameData,
  type Learnability,
  type ListEdit,
  type ResolvedRuleList,
  type RuleList,
  type TimelineScenario,
} from "@efsim/engine";
import { num, table } from "./format.ts";
import { DROP_Z, dropped, playOptionsOf, playSettings, type PlayOptions, type PlaySettings } from "./diagnose.ts";
import { describeRuleList, foundText, writeRuleList, type ScenarioVariant } from "./rules.ts";
import { EXAMPLE_CHECK_RUNS, SearchRuns, checksFight, cutsOf, exampleChecks, fightWords, type ListRun } from "./ruleruns.ts";
import { codeProvenance } from "./provenance.ts";
import { FIRST_SEED, fightsOf, rolloutEdits } from "./rolloutedits.ts";
import { ladderFrom, LADDER_SEED, MOST_LOST, PLAY_PRICE, type Ladder } from "./ladder.ts";
import { playerWords } from "./player.ts";
import { alternatives, gainText, holds, underAssume, verdict } from "./assume.ts";

/** The first seed of the guided search's confirmation (GuidedResult.verify): past the search's (1…) and the check's (1001…). */
export const VERIFY_SEED = 2001;
/** The confirmation's seeds by default. */
export const VERIFY_SEEDS = 48;
/** The delays a list found at one alone is held against its input at (GuidedOptions.delays): lists that led at 0.3 s have been behind at 0.45 s. */
const OTHER_DELAYS = [0.2, 0.3, 0.45];
/** Pairs of edits tried together each round, of those that ask more of a player and of the others. */
const MERGES = 3;
/**
 * The first seed of a search's first wide round (GuidedOptions.walk), which plays the hundred from there. The round after it,
 * where what it found is tried again, and the next wide round begin a new hundred each: the best of a thousand lists is in
 * part the one those seeds suit.
 */
const [WALK_SEED, HUNDRED] = [11001, 100];
/** The search's own seeds and those it chooses among several lists on, so much later by `luck` (GuidedOptions.luck): no two lucks share one. */
export const luckSeeds = (luck = 0) => 100_000 * luck;
/** What a wide round's lists are screened on: all on the first seeds, then the most promising few on more. */
const PICKED_SEEDS = 16;
const WALK_SCREEN = [{ seeds: 2, most: Infinity }, { seeds: 6, most: 150 }, { seeds: PICKED_SEEDS, most: 36 }] as const;

/**
 * How a list is scored over the fight's starts (docs/design/rules.md "The objective across starts"): `mean` (the
 * default when there is a second start) plays every list on every start and scores each seed by the starts' mean
 * DPS; `first` scores the given start only, the second start a veto on the confirm seeds (the search before
 * 2026-11-22).
 */
export type GuidedObjective = "mean" | "first";

/** The search's options; its PlayOptions (seconds, reaction, player) are what every list is played under. */
export interface GuidedOptions extends PlayOptions {
  /** Seeds every candidate is screened on (default 6). */
  readonly screenSeeds?: number;
  /**
   * Seeds every candidate is played on first (default 3; the screen seeds or more: none apart): one whose paired gain
   * there is below zero by more than twice its standard error (DROP_Z) isn't played on the rest of the screen seeds
   * (round 81 C, the lead's suspicion 4: on the Si team's search three candidates in four were so, none of which the
   * full screen sent on; docs/design/rules.md "The search's staged seeds").
   */
  readonly screenFirst?: number;
  /** Seeds the best screened candidates are played on before one is kept (default 32). */
  readonly confirmSeeds?: number;
  /** Seeds a close call (over 1.2 standard errors at the confirm seeds, not 2) is taken to (default 64). */
  readonly maxSeeds?: number;
  /**
   * Screened candidates taken on each round, tried in pairs and played on the confirm seeds (default 4): so many of those
   * that ask more of a player, and so many of the others.
   */
  readonly extend?: number;
  /** Rounds at most (default 12; the second in a row that keeps nothing is the last anyway). */
  readonly rounds?: number;
  /**
   * After a round that keeps nothing, one with every list a step away (engine nearbyEdits), and on from what that finds:
   * three to four times the search.
   */
  readonly walk?: boolean;
  /**
   * An earlier search of the same list by the same options but for `walk`: its rounds aren't played again. A search that
   * walks takes over at the first that kept nothing, where the two part, and ends where it would have ended alone.
   */
  readonly from?: GuidedResult;
  /** What a point of complexity is worth, as a share of the DPS (default COMPLEXITY_PRICE). */
  readonly price?: number;
  /** Seeds of the final check against the start, fresh (1001…; default the confirm seeds' count; 0: none). */
  readonly checkSeeds?: number;
  /**
   * Seeds of the confirmation (VERIFY_SEED…, which neither the search nor the check plays; default 48; 0: none): the
   * list --out writes against the input list, written to --out only when its worth clears twice its standard error.
   */
  readonly verifySeeds?: number;
  /**
   * Another whole number, another run of luck (default 0): all the search decides on is other fights, those of the check, the
   * confirmation and the ladder aren't. No option of a command: scripts/probes/planning/guided-ab.ts measures how far searches end apart by it.
   */
  readonly luck?: number;
  /** Whether what was found for one delay, by a player without a profile, is confirmed at others too (OTHER_DELAYS); it decides nothing. */
  readonly delays?: boolean;
  /** Rungs of the ladder of plainer lists at most (ladder.ts; default 0: none). */
  readonly ladder?: number;
  readonly out?: string;
  /**
   * A second start of the same fight (the team's zero-energy scenario). With `objective` `mean` (the default) every
   * list is played there too and scored by the mean of the two starts; with `first` the best screened edits are
   * played on it (the confirm seeds, paired), and an edit is kept only if it isn't worse there by more than one
   * standard error.
   */
  readonly also?: { readonly scenario: Omit<TimelineScenario, "rotation">; readonly label: string };
  /** The given scenario's label in reports (default "the given start"). */
  readonly label?: string;
  /**
   * Scenario variants (rules.ts controlledVariant, buildVariant, a --scenario-variant file): each variant's scenario,
   * and its second start when the search has one, are starts too, every list played on each and scored by the mean
   * over all starts (the `mean` objective only).
   */
  readonly variants?: readonly ScenarioVariant[];
  readonly objective?: GuidedObjective;
  /** The final list against the start, on the fresh seeds, under each other reading of the team's kits' open assumptions (assume.ts). */
  readonly assumptions?: boolean;
  readonly progress?: (line: string) => void;
}

/** A gain and its standard error. */
interface Gain {
  readonly gain: number;
  readonly se: number;
}

/** A list's runs on each start scored (the given one first), on the same seeds each. */
type Played = readonly (readonly ListRun[])[];

/** An edit of the current list. */
interface Edit {
  readonly text: string;
  readonly kind: ListEdit["kind"] | "rollout" | "merge" | "guard" | "near";
  readonly list: RuleList;
}

/** One to try. */
interface Candidate extends Edit {
  readonly list: ResolvedRuleList;
}

interface Tried extends Candidate {
  readonly learn: Learnability;
  /** What being plainer than the round's list is worth (engine plainerBy; less than 0: harder). */
  readonly credit: number;
  /** On the screening seeds (the objective). */
  readonly screen: Gain;
  /** The seeds `screen` is over: the screen seeds, or GuidedOptions.screenFirst for a candidate dropped there. */
  readonly screened: number;
  /** On the confirm seeds, when extended (the objective). */
  readonly judged?: EditJudgement;
  /** With the `mean` objective: each start's own paired gain on the confirm seeds (the given start first). */
  readonly perStart?: readonly Gain[];
  /** With the `first` objective: on the second start (GuidedOptions.also), paired on the confirm seeds. */
  readonly also?: Gain;
  readonly runs?: Played;
  readonly alsoRuns?: readonly number[];
}

export interface GuidedRound {
  /** From 1; 0: the guards on an input list that fails the example checks (GuidedResult.screenChecks), kept before the first. */
  readonly round: number;
  /** The first of the seeds it played. */
  readonly first: number;
  readonly base: number;
  /** A wide round's (GuidedOptions.walk): those left after the first two of its screens. */
  readonly tried: readonly Tried[];
  /** Of a wide round, how many lists it began with. */
  readonly wide?: number;
  /** For whoever tries out a stage at a search's end to set on its rounds: scripts/probes/planning/guided-ab.ts `--before`. */
  readonly trial?: true;
  readonly kept: Tried | null;
  /** Candidates that passed too but weren't chosen (another was worth more). */
  readonly alternatives: readonly Tried[];
  /**
   * Candidates that passed but failed the example checks on more of the screening seeds' runs than the current list,
   * each with its problems in words (checkProblems) and how many guarded versions were tried.
   */
  readonly refused: readonly { readonly text: string; readonly problems: readonly CheckProblem[]; readonly guards: number }[];
}

/** One problem of the example checks in words and the runs it was in (engine checkProblems). */
type CheckProblem = { readonly text: string; readonly runs: number };

export interface GuidedResult {
  readonly settings: PlaySettings;
  /** What a point of complexity was worth to the search (GuidedOptions.price). */
  readonly price: number;
  readonly screenSeeds: number;
  readonly confirmSeeds: number;
  /** The screen's first seeds (GuidedOptions.screenFirst) as played. */
  readonly screenFirst: number;
  readonly objective: GuidedObjective;
  /** The starts scored (the given one first); with the `first` objective only the given one. */
  readonly starts: readonly string[];
  /** The objective's per-seed values (startsObjective over `starts`), and each start's mean. */
  readonly start: { readonly list: ResolvedRuleList; readonly dps: readonly number[]; readonly perStart: readonly number[]; readonly learn: Learnability };
  /**
   * What the final list is held against, its DPS and its complexity both: the input list with the guards of round 0, which it
   * can't do without; the input list itself where it needs none.
   */
  readonly given: ResolvedRuleList;
  readonly final: { readonly list: ResolvedRuleList; readonly dps: readonly number[]; readonly perStart: readonly number[]; readonly learn: Learnability; readonly fired: readonly number[] };
  /**
   * The final list's rules that fired on no seed of any start (round 60, the round-57-teams report point 2: Ink Melt's
   * guided list kept a rule whose "shows" never holds, which read as a real hold), each with whether the list without
   * it played every run the same (`same`: writeGuided leaves it out of --out).
   */
  readonly unfired: readonly { readonly index: number; readonly same: boolean }[];
  readonly rounds: readonly GuidedRound[];
  /**
   * The example checks on the screening seeds' runs of every start: the runs the input list fails and
   * the final list, and the final list's problems. What the guards of round 0 answer.
   */
  readonly screenChecks: { readonly runs: number; readonly input: number; readonly final: number; readonly problems: readonly CheckProblem[] };
  /** The second start's label (GuidedOptions.also), if any. */
  readonly also?: string;
  /** Final against `given` on fresh seeds (1001…), paired: the objective, and each start's own. */
  readonly check: { readonly seeds: number; readonly gain: number; readonly se: number; readonly start: number; readonly final: number; readonly perStart: readonly (Gain & { readonly start: number; readonly final: number })[] } | null;
  /**
   * The list --out writes (guidedOutList) against `given` on seeds VERIFY_SEED…
   * (round 62, the round-61-teams report point 3: each guided keep was confirmed by hand on seeds from 2001, and one of
   * four lost there), paired on
   * the objective: `confirmed` when the gain and the `credit` for a plainer list clear twice the gain's standard error
   * (assume.ts verdict); null when nothing was kept or GuidedOptions.verifySeeds is 0.
   */
  readonly verify: { readonly seeds: number; readonly first: number; readonly gain: number; readonly se: number; readonly credit: number; readonly start: number; readonly final: number; readonly confirmed: boolean } | null;
  /** `verify`'s comparison at each other delay (GuidedOptions.delays); empty where it wasn't made. */
  readonly delays: readonly (Gain & { readonly delay: number; readonly start: number; readonly final: number })[];
  /**
   * The example checks of the list --out writes against the input list's (null when nothing was kept): `example` the
   * test's runs (exampleChecks), `verify` the verify runs (null without them), each list's failing runs
   * and the final list's problems; `pass` when the final list fails neither more often than the input list. --out is
   * written only when it passes (else <out>.unconfirmed).
   */
  readonly checks: {
    readonly example: { readonly runs: number; readonly input: number; readonly final: number; readonly problems: readonly CheckProblem[] };
    readonly verify: { readonly runs: number; readonly input: number; readonly final: number; readonly problems: readonly CheckProblem[] } | null;
    readonly pass: boolean;
  } | null;
  /** The plainer lists under the one --out writes, or under `given` where that one isn't written (`of`); null: not asked for. */
  readonly ladder: (Ladder & { readonly of: "final" | "input" }) | null;
  /** The check under each other reading of the team's kits' open assumptions (GuidedOptions.assumptions). */
  readonly assumptions?: readonly { readonly label: string; readonly gain: number; readonly se: number; readonly holds: "holds" | "flips" | "unclear" }[];
  /** What the lean core lacks for some of the cues and presses edits are made of, and the lists, as JSON, left out for it. */
  readonly lacks: { readonly features: readonly string[]; readonly lists: readonly string[] };
  /** Fights played, a rollout (a part of one) not counted. */
  readonly runs: number;
  readonly secondsTaken: number;
  /** The code the run used (provenance.ts codeProvenance). */
  readonly code: string;
}

const mean = (xs: readonly number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
/** A gain with the credit for a plainer list. */
const credited = ({ gain, se }: Gain, credit: number): Gain => ({ gain: gain + credit, se });

/** The objective's per-seed values of a list's runs on the starts (startsObjective), the first n seeds. */
export function objectiveOf(p: Played, n = Infinity): number[] {
  return startsObjective(p.map((rs) => rs.slice(0, n).map((r) => r.dps)));
}

/** Each start's paired gain of `b` over `a` (the first n seeds). */
function perStartGains(a: Played, b: Played, n = Infinity): Gain[] {
  return a.map((rs, s) => pairedGain(rs.slice(0, n).map((r) => r.dps), (b[s] as readonly ListRun[]).slice(0, n).map((r) => r.dps)));
}

/** A start a list is played on: a scenario and its label. */
type GuidedStart = { readonly scenario: Omit<TimelineScenario, "rotation">; readonly label: string };

/**
 * The starts a list is scored on: the given one, its second start (the `mean` objective), then each scenario variant's
 * scenario and second start (GuidedOptions.variants).
 */
function guidedStarts(scenario: Omit<TimelineScenario, "rotation">, o: GuidedOptions, objective: GuidedObjective): GuidedStart[] {
  if (o.variants?.length && objective !== "mean") throw new Error("scenario variants score a list by the mean over every start: not with --objective first");
  return [
    { scenario, label: o.label ?? "the given start" },
    ...(objective === "mean" && o.also ? [o.also] : []),
    ...(o.variants ?? []).flatMap((v) => [{ scenario: v.scenario, label: v.label }, ...(o.also && v.alsoScenario ? [{ scenario: v.alsoScenario, label: `${v.label}, ${o.also.label}` }] : [])]),
  ];
}

/** A list's example checks: each run's cuts, and the runs that have any. */
type ListChecks = { readonly fails: number; readonly cuts: readonly (readonly CutUltimate[])[] };
const checksIn = (runs: readonly ListRun[]): ListChecks => {
  const cuts = runs.map(cutsOf);
  return { fails: cuts.filter((x) => x.length > 0).length, cuts };
};

/**
 * The guards (guardEdits) that take a list's own cuts away, one at a time: of the current list's guarded
 * versions the one with the fewest cuts (the first offered, the cheapest, on a tie) that fails no more runs, until none
 * has fewer. `checksOf`: a list's checks on the runs `checks` are of.
 */
export function repairInput(data: GameData, list: ResolvedRuleList, checks: ListChecks, checksOf: (l: ResolvedRuleList) => ListChecks): { readonly list: ResolvedRuleList; readonly fails: number; readonly guards: ReturnType<typeof guardEdits<ResolvedRuleList>> } {
  const cuts = (c: ListChecks) => c.cuts.flat().length;
  const guards: ReturnType<typeof guardEdits<ResolvedRuleList>> = [];
  let at = { list, checks };
  while (at.checks.fails > 0) {
    let best: { g: ReturnType<typeof guardEdits<ResolvedRuleList>>[number]; checks: ListChecks } | null = null;
    for (const g of guardEdits(data, at.list, at.checks.cuts)) {
      const c = checksOf(g.list);
      if (c.fails <= at.checks.fails && cuts(c) < cuts(best?.checks ?? at.checks)) best = { g, checks: c };
    }
    if (!best) break;
    // A longer guard on a rule guarded before replaces that guard (guardEdits rewrites the rule's `since`).
    const same = guards.findIndex((x) => "since" in x.cue && "since" in best.g.cue && x.rule === best.g.rule && x.operator === best.g.operator);
    if (same >= 0) guards.splice(same, 1);
    guards.push(best.g);
    at = { list: best.g.list, checks: best.checks };
  }
  return { list: at.list, fails: at.checks.fails, guards };
}

/** A search's seeds: those every candidate is screened on, the confirm seeds and a close call's. */
function seedCounts(o: GuidedOptions): { readonly S: number; readonly C: number; readonly M: number } {
  const S = o.screenSeeds ?? 6;
  const C = Math.max(S, o.confirmSeeds ?? 32);
  return { S, C, M: Math.max(C, o.maxSeeds ?? 64) };
}

/** Throws where a search can't walk by its seeds, and what the lean core lacks to play a list on any start of it or under any reading it is checked with. */
export function refuseSearch(data: GameData, scenario: Omit<TimelineScenario, "rotation">, rawList: RuleList, o: GuidedOptions): void {
  const { C, M } = seedCounts(o);
  if (o.walk && (C < 2 * PICKED_SEEDS || M > HUNDRED))
    throw new Error(`a search that tries every list a step away takes ${2 * PICKED_SEEDS} to ${HUNDRED} seeds, not ${C} (--confirm-seeds) to ${M} (--max-seeds): it picks on ${PICKED_SEEDS} of them, and each such round has ${HUNDRED} of its own; --rounds <n> searches without those rounds`);
  const { settings } = playSettings(data, scenario, playOptionsOf(o));
  const starts = guidedStarts(scenario, o, "mean").map((start) => start.scenario);
  const readings = o.assumptions ? alternatives(data, scenario) : [];
  const under = readings.flatMap(({ assume }) => starts.map((start) => underAssume(start, assume)));
  new SearchRuns(data, settings).refuse([...starts, ...under], resolveRuleList(data, scenario.team.map((b) => b.operator), rawList));
}

/** The guided search (module comment). */
export function guidedSearch(data: GameData, scenario: Omit<TimelineScenario, "rotation">, rawList: RuleList, o: GuidedOptions = {}): GuidedResult {
  const t0 = performance.now();
  const team = scenario.team.map((b) => b.operator);
  const controlled = scenario.controlled ?? (team[0] as string);
  const { settings } = playSettings(data, scenario, playOptionsOf(o));
  const { S, C, M } = seedCounts(o);
  // The staged screen (GuidedOptions.screenFirst): at least 2 seeds (a standard error), the screen seeds or more: none.
  const F = Math.min(S, Math.max(2, o.screenFirst ?? 3));
  const price = o.price ?? COMPLEXITY_PRICE;
  const objective: GuidedObjective = o.also ? (o.objective ?? "mean") : "first";
  const starts = guidedStarts(scenario, o, objective);
  const veto = objective === "first" ? o.also : undefined;
  refuseSearch(data, scenario, rawList, o);
  const core = new SearchRuns(data, settings);
  const readings = o.assumptions ? alternatives(data, scenario) : [];
  const elapsed = () => `${((performance.now() - t0) / 1000).toFixed(0)} s`;
  /** The first of the search's own seeds (GuidedOptions.luck). */
  const own = 1 + luckSeeds(o.luck);
  /** A list on every start, seeds first…first + n − 1; `checked`: with the example checks. */
  const play = (list: ResolvedRuleList, n: number, first = own, checked = false): ListRun[][] => core.each(starts.map(({ scenario }) => ({ scenario, list, seeds: n, first, ...(checked && { checked: n }) })));
  /** A list's example checks on the screening seeds' runs (every start), kept per list. */
  const checked = new Map<string, ListChecks>();
  const checksOf = (list: ResolvedRuleList): ListChecks => {
    const k = JSON.stringify(list);
    const c = checked.get(k) ?? checksIn(play(list, S, own, true).flat());
    checked.set(k, c);
    return c;
  };
  const meanPerStart = (p: Played, n = Infinity) => p.map((rs) => mean(rs.slice(0, n).map((r) => r.dps)));
  const lacking = new Set<string>(o.from?.lacks.features);
  const leftOut = new Set<string>(o.from?.lacks.lists);
  /** Whether the core can play a list on every start; what it lacks is kept for the report. */
  const playable = (list: ResolvedRuleList): boolean => {
    const gaps = starts.flatMap((st) => core.lacks(st.scenario, list));
    gaps.forEach((gap) => lacking.add(gap));
    return gaps.length === 0;
  };
  const knownCue = (when: PolicyCue) => playable(resolveRuleList(data, team, { opener: [], rules: [{ when, do: { operator: controlled, cast: "basic" } }] }));
  const seenCues = rolloutCues(data, team).filter(knownCue);
  const input = resolveRuleList(data, team, rawList);
  const earlier = o.from?.rounds ?? [];
  const parts = o.walk ? earlier.findIndex(({ kept }) => kept === null) : -1;
  const rounds: GuidedRound[] = parts < 0 ? [...earlier] : earlier.slice(0, parts + 1);
  let cur = rounds.reduce((list, { kept }) => kept?.list ?? list, input);
  o.progress?.(`start: ${C} seeds of the list on ${starts.length === 1 ? "one start" : `${starts.length} starts (objective: their mean)`}`);
  let curRuns: Played = play(cur, C);
  const start = o.from?.start ?? { list: input, dps: objectiveOf(curRuns), perStart: meanPerStart(curRuns), learn: learnability(input) };
  const tried = new Set<string>([input, ...rounds.flatMap((rd) => rd.tried.map(({ list }) => list))].map((list) => JSON.stringify(list)));
  let stuck = rounds.at(-1)?.kept === null;
  /** The first of the seeds the current rounds play. */
  let seed = own;
  /** What a wide round found and didn't keep, as edits of the list it had: tried again on the lists after it. */
  let near: { readonly of: RuleList; readonly round: number; readonly edits: readonly Edit[] } | null = null;
  let alsoBase: number[] | null = null;
  /** A guarded list's runs on the confirm seeds as an edit of the current list. */
  const guardTry = (list: ResolvedRuleList, text: string, kind: Tried["kind"], curDps: readonly number[]): Tried => {
    const runs = play(list, C, seed);
    const credit = plainerBy(cur, list, price);
    return {
      text,
      kind,
      list,
      learn: learnability(list),
      credit,
      screen: pairedGain(curDps.slice(0, S), objectiveOf(runs, S)),
      screened: S,
      judged: judgeEdit(curDps, objectiveOf(runs), S, credit, price),
      ...(starts.length > 1 ? { perStart: perStartGains(curRuns, runs) } : {}),
      runs,
    };
  };
  const guardWords = (g: ReturnType<typeof guardEdits<ResolvedRuleList>>[number]) => `rule ${g.rule + 1} only when ${describeCue(data, g.cue)}`;
  /** Keeps the guards that take away the current list's cuts (`checks`, of the runs `checksOf` plays) as a round of their own; `whose`: the list in words. */
  const guardCurrent = (whose: string, checks: ListChecks, round: number, checksOf: (l: ResolvedRuleList) => ListChecks): void => {
    o.progress?.(`checks: ${whose} fails the example checks on ${checks.fails} of ${checks.cuts.length} runs: its rules' guards (${elapsed()})`);
    const repair = repairInput(data, cur, checks, checksOf);
    if (!repair.guards.length) return;
    const curDps = objectiveOf(curRuns);
    const kept = guardTry(repair.list, `Guards: ${repair.guards.map(guardWords).join("; ")}`, "guard", curDps);
    tried.add(JSON.stringify(kept.list));
    const { runs: _r, ...said } = kept;
    rounds.push({ round, first: seed, base: mean(curDps), tried: [said], kept: { ...kept, runs: [] }, alternatives: [], refused: [] });
    cur = kept.list;
    curRuns = kept.runs as Played;
    o.progress?.(`checks: ${repair.guards.map(guardWords).join("; ")}: ${repair.fails} of ${checks.cuts.length} runs fail now, ${pm(kept.judged as EditJudgement)} (${elapsed()})`);
    if (o.out) writeRuleList(data, partialPath(o.out), cur, `Partial result of efsim rules --guided (${whose}'s own cuts guarded, ${elapsed()}).`);
  };
  // Round 0: an input list that fails the example checks, guarded until no guard takes a cut away (module comment).
  const inputChecks = checksOf(input);
  if (inputChecks.fails > 0 && !o.from) guardCurrent("the input list", inputChecks, 0, checksOf);
  // The search doesn't pay for the guards the input can't do without. It is paid for doing without them after all.
  const given = o.from?.given ?? cur;
  const last = o.from && !o.walk ? 0 : (o.rounds ?? (o.walk ? 30 : 12));
  for (let round = (rounds.at(-1)?.round ?? 0) + 1; round <= last; round++) {
    const isWide = stuck && o.walk === true;
    if (isWide || near?.round === round - 1) {
      seed = seed === own ? luckSeeds(o.luck) + WALK_SEED : seed + HUNDRED;
      curRuns = play(cur, C, seed);
      alsoBase = null;
    }
    /** The seeds an edit is picked on. */
    const picked = isWide ? PICKED_SEEDS : S;
    let curDps = objectiveOf(curRuns);
    const cands: Candidate[] = [];
    /** Adds an edit whose list nobody has tried and the core can play. */
    const add = (c: Edit, to: Candidate[] = cands): void => {
      let list: ResolvedRuleList;
      try {
        list = resolveRuleList(data, team, c.list);
      } catch (e) {
        if (e instanceof EngineError) return;
        throw e;
      }
      const k = JSON.stringify(list);
      if (tried.has(k)) return;
      tried.add(k);
      if (playable(list)) to.push({ text: c.text, kind: c.kind, list });
      else leftOut.add(k);
    };
    listEdits(data, cur).forEach((edit) => add(edit));
    const e = rolloutEdits(data, core, starts.map((st) => st.scenario), cur, seenCues, luckSeeds(o.luck) + FIRST_SEED + fightsOf(settings) * (round - 1), price);
    o.progress?.(`round ${round}: ${e.rollouts} rollouts at ${e.moments} moments of ${e.fights} fights: ${e.proposals.length} edits (${elapsed()})`);
    e.proposals.forEach(({ list, text }) => add({ list, kind: "rollout", text }));
    for (const { list, text } of near?.edits ?? []) {
      const both = mergeEdits((near as NonNullable<typeof near>).of, cur, list);
      if (both) add({ list: both, kind: "near", text: `${text} (of round ${near?.round}'s list)` });
    }
    if (isWide) nearbyEdits(data, team, cur, seenCues, e.samples).forEach((edit) => add({ ...edit, kind: "near" }));
    const wide = isWide ? cands.length : 0;
    o.progress?.(`round ${round}: ${cands.length} candidates × ${isWide ? `${WALK_SCREEN[0].seeds} seeds, the best on more` : `${S} seeds`}${starts.length > 1 ? ` × ${starts.length} starts` : ""} (${elapsed()})`);
    /** Lists' runs on so many seeds: those they have, and the rest played. */
    const playEachOn = (ts: readonly { readonly list: ResolvedRuleList; readonly runs?: Played | undefined }[], to: number): Played[] => {
      const wanted = ts.flatMap(({ list, runs }) => {
        const from = runs?.[0]?.length ?? 0;
        return starts.map(({ scenario }) => ({ scenario, list, seeds: to - from, first: seed + from }));
      });
      const more = core.each(wanted);
      return ts.map(({ runs }) => more.splice(0, starts.length).map((rs, s) => [...(runs?.[s] ?? []), ...rs]));
    };
    const playOn = (list: ResolvedRuleList, runs: Played, to: number): Played => playEachOn([{ list, runs }], to)[0] as Played;
    // An edit that asks more of a player is weighed by its gain alone until the confirm seeds judge it, price and all: its
    // price is certain and its gain known to ± 2%, so by worth the edits that take away had every place (docs/design/rules.md
    // "What a point is worth").
    const promise = (gain: Gain, credit: number): Gain => credited(gain, Math.max(0, credit));
    const promised = (t: Tried) => promise(t.screen, t.credit).gain;
    /** The most promising few that ask more, and of the others as many. */
    const best = (ts: readonly Tried[], over: number): Tried[][] =>
      [ts.filter((t) => t.credit < 0), ts.filter((t) => t.credit >= 0)].map((kind) => kind.filter((t) => promised(t) > over).sort((a, b) => promised(b) - promised(a)).slice(0, o.extend ?? 4));
    // The screen in two stages (GuidedOptions.screenFirst): every candidate on the first seeds, then only those not
    // below the bar there (DROP_Z) on the rest. A dropped one promises less than nothing, so neither the merges nor the
    // confirm seeds would have taken it on its first seeds' numbers; on the full screen it could have (a false drop:
    // round 81's census found none).
    const screenedAs = (c: Candidate, runs: Played): Tried => {
      const screened = (runs[0] as readonly ListRun[]).length;
      return { ...c, learn: learnability(c.list), credit: plainerBy(cur, c.list, price), screen: pairedGain(curDps.slice(0, screened), objectiveOf(runs)), screened, runs };
    };
    const screen = (cs: readonly Candidate[]): Tried[] => {
      const glanced = playEachOn(cs, isWide ? picked : F).map((runs, i) => screenedAs(cs[i] as Candidate, runs));
      const left = isWide || F === S ? [] : glanced.filter(({ screen: gain, credit }) => !dropped(promise(gain, credit)));
      const whole = new Map(playEachOn(left, S).map((runs, i) => [left[i] as Tried, runs]));
      return glanced.map((t, i) => (whole.has(t) ? screenedAs(cs[i] as Candidate, whole.get(t) as Played) : t));
    };
    const screenWide = (cs: readonly Candidate[]): Tried[] =>
      WALK_SCREEN.reduce<readonly Tried[]>((left, { seeds, most }) => {
        const few = [...left].sort((a, b) => promised(b) - promised(a)).slice(0, most);
        return playEachOn(few, seeds).map((runs, i) => screenedAs(few[i] as Tried, runs));
      }, cs.map((c): Tried => ({ ...c, learn: learnability(c.list), credit: 0, screen: { gain: 0, se: Infinity }, screened: 0 }))) as Tried[];
    const triedRound: Tried[] = isWide ? screenWide(cands) : screen(cands);
    if (isWide) near = { of: cur, round, edits: triedRound.filter((t) => promised(t) > 0) };
    // Two edits of a kind that change different rules, together: two that add may each gain too little for their points alone.
    const merges = best(triedRound, price).flatMap((good) => {
      const pairs: Candidate[] = [];
      for (const [i, a] of good.entries())
        for (const b of good.slice(i + 1)) {
          const both = pairs.length < MERGES ? mergeEdits(cur, a.list, b.list) : null;
          if (both) add({ text: `Both: ${a.text}; and ${b.text}`, kind: "merge", list: both }, pairs);
        }
      return pairs;
    });
    triedRound.push(...screen(merges));
    const top = best(triedRound, 0).flat();
    const extendTo = (ts: readonly Tried[], to: number) => {
      const played = playEachOn(ts, to);
      ts.forEach((t, i) => {
        const all = played[i] as Played;
        const idx = triedRound.indexOf(t);
        triedRound[idx] = { ...t, judged: judgeEdit(curDps, objectiveOf(all), picked, t.credit, price), ...(starts.length > 1 ? { perStart: perStartGains(curRuns, all) } : {}), runs: all };
      });
    };
    // One stage (round 81: staged like the screen, after twice the screen seeds, no candidate sent on was below the bar
    // in the censuses, 0 of 13: docs/tried/2026-12-21-guided-confirm-first.diff).
    if (top.length && C > S) extendTo(top, C);
    if (veto && top.length) {
      alsoBase ??= core.dps(veto.scenario, cur, C, seed);
      for (const { list } of top) {
        const t = triedRound.find((x) => x.list === list) as Tried;
        const a = core.dps(veto.scenario, list, C, seed);
        triedRound[triedRound.indexOf(t)] = { ...t, also: pairedGain(alsoBase, a), alsoRuns: a };
      }
    }
    // Close calls (over 1.2 standard errors but not 2) get the max seeds, the base too.
    const close = triedRound.filter((t) => t.judged && !t.judged.pass && t.judged.worth > 1.2 * t.judged.se && t.judged.worth >= price);
    if (close.length && M > C) {
      o.progress?.(`round ${round}: ${close.length} close call${close.length === 1 ? "" : "s"}: ${M} seeds (${elapsed()})`);
      if ((curRuns[0] as readonly ListRun[]).length < M) curRuns = playOn(cur, curRuns, M);
      curDps = objectiveOf(curRuns);
      extendTo(close, M);
    }
    const passed = triedRound.filter((t) => t.judged?.pass && (!veto || (t.also !== undefined && t.also.gain > -t.also.se)));
    const score = (t: Tried) => (t.judged as EditJudgement).worth;
    // The one worth most whose runs fail the example checks no more often than the current list's; one that fails more is
    // tried with each guard (guardEdits) on the confirm seeds, a guarded version kept as an edit.
    let kept: Tried | null = null;
    const refused: GuidedRound["refused"][number][] = [];
    const baseFails = passed.length ? checksOf(cur).fails : 0;
    for (const t of [...passed].sort((a, b) => score(b) - score(a))) {
      const c = checksOf(t.list);
      if (c.fails <= baseFails) {
        kept = t;
        break;
      }
      const guards = veto ? [] : guardEdits(data, t.list, c.cuts).filter((g) => !tried.has(JSON.stringify(g.list)));
      refused.push({ text: t.text, problems: checkProblems(data, c.cuts), guards: guards.length });
      o.progress?.(`round ${round}: "${t.text.slice(0, 80)}" fails the example checks on ${c.fails} of ${c.cuts.length} runs (the current list on ${baseFails})${guards.length ? `: ${guards.length} guarded version${guards.length === 1 ? "" : "s"} on ${C} seeds` : ""} (${elapsed()})`);
      for (const g of guards) {
        tried.add(JSON.stringify(g.list));
        const gt = guardTry(g.list, `${t.text}; guarded: ${guardWords(g)}`, t.kind, curDps);
        triedRound.push(gt);
        if (!(gt.judged as EditJudgement).pass) continue;
        const gc = checksOf(g.list);
        if (gc.fails <= baseFails) {
          kept = gt;
          break;
        }
        refused.push({ text: gt.text, problems: checkProblems(data, gc.cuts), guards: 0 });
      }
      if (kept) break;
    }
    rounds.push({ round, first: seed, ...(isWide && { wide }), base: mean(curDps), tried: triedRound.map(({ runs: _r, ...t }) => t), kept: kept ? { ...kept, runs: [] } : null, alternatives: passed.filter((t) => t !== kept).map(({ runs: _r, ...t }) => t), refused });
    if (!kept) {
      o.progress?.(`round ${round}: nothing clears the bar (${elapsed()})`);
      // Once more with what other fights speak for, then stop.
      if (stuck) break;
      stuck = true;
      continue;
    }
    stuck = false;
    o.progress?.(`round ${round}: kept "${kept.text}" ${signed((kept.judged as EditJudgement).gain)} ± ${((kept.judged as EditJudgement).se * 100).toFixed(2)}${kept.perStart ? ` (${kept.perStart.map(pm).join(" / ")} by start)` : ""} (${elapsed()})`);
    cur = kept.list;
    curRuns = kept.runs as Played;
    alsoBase = kept.alsoRuns ? [...kept.alsoRuns] : null;
    // A long run's partial result: the list kept so far, saved as it goes beside --out (round 62: --out itself takes only
    // a confirmed final list, GuidedResult.verify; writeGuided removes the partial).
    if (o.out) writeRuleList(data, partialPath(o.out), cur, `Partial result of efsim rules --guided (after round ${round}, ${elapsed()}): the list kept so far.`);
  }
  const V = o.verifySeeds ?? VERIFY_SEEDS;
  /** A list's runs on the verify seeds, with the example checks. */
  const verifyRuns = new Map<string, ListRun[][]>();
  const verified = (list: ResolvedRuleList): ListRun[][] => {
    const k = JSON.stringify(list);
    const runs = verifyRuns.get(k) ?? play(list, V, VERIFY_SEED, true);
    verifyRuns.set(k, runs);
    return runs;
  };
  const verifiedChecks = (list: ResolvedRuleList) => checksIn(verified(list).flat());
  if (rounds.some((r) => r.kept)) {
    const checks = verifiedChecks(cur);
    if (checks.fails > verifiedChecks(given).fails) guardCurrent("the final list", checks, (rounds.at(-1)?.round ?? 0) + 1, verifiedChecks);
  }
  if (seed !== own) curRuns = play(cur, C);
  const fired = cur.rules.map((_, i) => curRuns.reduce((a, rs) => a + rs.slice(0, C).reduce((b, r) => b + (r.fired[i] ?? 0), 0), 0));
  const final = { list: cur, dps: objectiveOf(curRuns, C), perStart: meanPerStart(curRuns, C), learn: learnability(cur), fired };
  // Each rule that fired on no seed: the list without it on the same seeds and starts, the same run on every one?
  const unfired: { index: number; same: boolean }[] = [];
  const never = fired.flatMap((f, i) => (f === 0 ? [i] : []));
  if (never.length) {
    o.progress?.(`final: ${never.length} rule${never.length === 1 ? "" : "s"} never fired: each left out on ${C} seeds (${elapsed()})`);
    for (const i of never) {
      const p = play({ ...cur, rules: cur.rules.filter((_, j) => j !== i) }, C);
      unfired.push({ index: i, same: p.every((rs, s) => rs.every((r, n) => r.dps === ((curRuns[s] as readonly ListRun[])[n] as ListRun).dps)) });
    }
  }
  const finalChecks = checksOf(cur);
  let check: GuidedResult["check"] = null;
  const K = o.checkSeeds ?? C;
  if (K > 0 && rounds.some((r) => r.kept)) {
    o.progress?.(`check: start and final on ${K} fresh seeds (${elapsed()})`);
    const [a, b] = [play(given, K, 1001), play(cur, K, 1001)];
    const pa = objectiveOf(a);
    const pb = objectiveOf(b);
    const [from, to] = [meanPerStart(a), meanPerStart(b)];
    const perStart = perStartGains(a, b).map((g, s) => ({ ...g, start: from[s] as number, final: to[s] as number }));
    check = { seeds: K, ...pairedGain(pa, pb), start: mean(pa), final: mean(pb), perStart };
  }
  let verify: GuidedResult["verify"] = null;
  let checks: GuidedResult["checks"] = null;
  const drop = new Set(unfired.filter((u) => u.same).map((u) => u.index));
  const outList = drop.size ? { ...cur, rules: cur.rules.filter((_, i) => !drop.has(i)) } : cur;
  let verifyChecks: NonNullable<GuidedResult["checks"]>["verify"] = null;
  const delays: GuidedResult["delays"][number][] = [];
  let delayedFights = 0;
  if (V > 0 && rounds.some((r) => r.kept)) {
    o.progress?.(`verify: the input list and the list --out writes on ${V} seeds from ${VERIFY_SEED}, with the example checks (${elapsed()})`);
    const [a, b] = [verified(given), verified(outList)];
    const g = pairedGain(objectiveOf(a), objectiveOf(b));
    const credit = plainerBy(given, outList, price);
    verify = { seeds: V, first: VERIFY_SEED, ...g, credit, start: mean(objectiveOf(a)), final: mean(objectiveOf(b)), confirmed: verdict(credited(g, credit)) === "gain" };
    const [input, final] = [checksIn(a.flat()), checksIn(b.flat())];
    verifyChecks = { runs: a.flat().length, input: input.fails, final: final.fails, problems: checkProblems(data, final.cuts) };
    if (o.delays && !settings.player && !settings.reactions) {
      for (const delay of OTHER_DELAYS.filter((one) => one !== settings.reaction)) {
        o.progress?.(`verify: the same at a delay of ${delay} s (${elapsed()})`);
        const delayed = new SearchRuns(data, { ...settings, reaction: delay });
        const [from, to] = [given, outList].map((list) => objectiveOf(starts.map((st) => delayed.play(st.scenario, list, V, VERIFY_SEED)))) as [number[], number[]];
        delays.push({ delay, ...pairedGain(from, to), start: mean(from), final: mean(to) });
        delayedFights += delayed.count;
      }
    }
  }
  if (rounds.some((r) => r.kept)) {
    o.progress?.(`checks: the example checks' runs (exampleChecks) of the input list and the list --out writes (${elapsed()})`);
    const failing = (l: ResolvedRuleList) => exampleChecks(data, scenario, o.also?.scenario, l, { fight: settings }).filter((cuts) => cuts.length > 0);
    const [input, final] = [failing(start.list), failing(outList)];
    const example = { runs: EXAMPLE_CHECK_RUNS.length, input: input.length, final: final.length, problems: checkProblems(data, final) };
    checks = { example, verify: verifyChecks, pass: example.final <= example.input && (verifyChecks === null || verifyChecks.final <= verifyChecks.input) };
  }
  let ladder: GuidedResult["ladder"] = null;
  if ((o.ladder ?? 0) > 0) {
    const of = isRefused({ verify, checks }) ? "input" : "final";
    o.progress?.(`ladder: plainer lists under the ${of} one (${elapsed()})`);
    /**
     * On the example lists' runs and the verify seeds', as the list --out writes: a rung that cut an ultimate short in 4
     * runs of 96 passed the three (round 135). A slower player can cut one short that the 0.3 s one doesn't (Akekuri's, by
     * her combo in it).
     */
    const failing = (l: ResolvedRuleList) => verifiedChecks(l).fails + [undefined, ...(o.player ? [o.player] : [])].flatMap((player) => exampleChecks(data, scenario, o.also?.scenario, l, { player, fight: settings })).filter((cuts) => cuts.length > 0).length;
    const fights = { dps: (l: ResolvedRuleList, n: number, first: number) => objectiveOf(play(l, n, first)), failing, playable };
    ladder = { ...ladderFrom(data, team, of === "final" ? outList : given, o.ladder ?? 0, fights), of };
  }
  const assumptions: NonNullable<GuidedResult["assumptions"]>[number][] = [];
  if (check) {
    for (const alt of readings) {
      o.progress?.(`assumption ${alt.id}=${alt.reading}: start and final on ${K} fresh seeds (${elapsed()})`);
      const under = (l: ResolvedRuleList) => objectiveOf(starts.map((st) => core.play(underAssume(st.scenario, alt.assume), l, K, 1001)));
      const g = pairedGain(under(given), under(cur));
      const credit = plainerBy(given, cur, price);
      assumptions.push({ label: alt.label, ...g, holds: holds(credited(check, credit), credited(g, credit)) });
    }
  }
  return {
    settings,
    price,
    screenSeeds: S,
    confirmSeeds: C,
    screenFirst: F,
    objective,
    starts: starts.map((s) => s.label),
    start,
    given,
    final,
    unfired,
    rounds,
    screenChecks: { runs: inputChecks.cuts.length, input: inputChecks.fails, final: finalChecks.fails, problems: checkProblems(data, finalChecks.cuts) },
    check,
    verify,
    delays,
    checks,
    ladder,
    lacks: { features: [...lacking].sort(), lists: [...leftOut] },
    runs: core.count + delayedFights + (o.from?.runs ?? 0),
    secondsTaken: (performance.now() - t0) / 1000 + (o.from?.secondsTaken ?? 0),
    code: codeProvenance(),
    ...(o.also ? { also: o.also.label } : {}),
    ...(o.assumptions ? { assumptions } : {}),
  };
}

// --- In plain words ---------------------------------------------------------------------------------------------

const n0 = (x: number) => num(Math.round(x), 0);
const signed = (x: number, d = 2) => `${x >= 0 ? "+" : ""}${(x * 100).toFixed(d)}%`;
const pm = gainText;
const RANK_WORDS: Readonly<Record<number, string>> = { 0: "none", 1: "a combo lighting up", 2: "SP or Typhoeus's arrows / Signs", 3: "the enemy's state or an operator's visible state", 4: "an ultimate ready (or how many are)", 5: "counting Final Strikes or reading an ultimate's gauge", 6: "a combo's cooldown", 7: "a timer" };
const learnWords = (l: Learnability) => `complexity ${l.complexity} (${l.rules} rules, ${l.ruleSteps} presses, cue cost ${l.cueCost}; hardest cue: rank ${l.hardestRank}, ${RANK_WORDS[l.hardestRank]})`;

/** What the credit for a plainer list, or for a harder one, adds to a gain in words; nothing where it is as hard. */
export const creditWords = (credit: number) => (credit === 0 ? "" : `, ${signed(credit, 1)} for a ${credit > 0 ? "plainer" : "harder"} list`);

/** GuidedResult.given in words. */
const givenWords = (r: GuidedResult) => `the input list${r.given === r.start.list ? "" : " with its cuts guarded"}`;

/** Values per start, labelled ("a on the given start / b on …-zero"). */
const byStart = (r: GuidedResult, xs: readonly string[]) => xs.map((x, s) => `${x} on ${r.starts[s]}`).join(" / ");

export function formatGuided(data: GameData, r: GuidedResult, title: string, file: string): string {
  const veto = r.objective === "first" && r.also !== undefined;
  const perStart = r.starts.length > 1;
  const lines = [
    title,
    `${r.code}; ${fightWords(r.settings)}, ${r.settings.player ? playerWords(r.settings.player) : `reaction ${reactionsOf(r)} s ± 50%`}; common random numbers: candidates screened on seeds 1–${r.screenSeeds} (one below zero by over ${DROP_Z} standard errors on the first ${r.screenFirst} isn't played on the rest: [n seeds]), the best few played on 1–${r.confirmSeeds} (close calls on more); kept when the paired gain, with ${num(100 * r.price, 1)}% for each point of complexity saved or less that for each added, is over twice its standard error (and a point's worth) and positive on seeds ${r.screenSeeds + 1}–${r.confirmSeeds} alone; ${r.runs} fights in ${r.secondsTaken.toFixed(0)} s.`,
    ...(r.lacks.features.length > 0 ? [`Not tried, for the lean core lacks it: ${r.lacks.features.join("; ")}${r.lacks.lists.length > 0 ? ` (${r.lacks.lists.length} edit${r.lacks.lists.length === 1 ? "" : "s"} left out)` : ""}.`] : []),
    r.objective === "mean"
      ? `Objective: the mean DPS over ${r.starts.length} starts (${r.starts.join("; ")}), every list played on each, paired per seed (docs/design/rules.md "The objective across starts").`
      : r.also
        ? `Objective: the given start only; second start ${r.also}: the edits played on the confirm seeds are played there too (paired), and one is kept only if it isn't worse there by more than one standard error.`
        : "Objective: the given start only (no second start).",
    "",
    `Start (${file}): ${n0(mean(r.start.dps))} DPS over ${r.confirmSeeds} seeds${r.starts.length > 1 ? ` (${byStart(r, r.start.perStart.map(n0))})` : ""}; ${learnWords(r.start.learn)}.`,
  ];
  for (const rd of r.rounds) {
    if (rd.round === 0 && rd.kept) {
      const k = rd.kept;
      lines.push("", `The input list fails the example checks on ${r.screenChecks.input} of ${r.screenChecks.runs} runs, so the search starts from it with its cuts guarded, whatever that costs (${pm(k.judged as EditJudgement)} over ${(k.judged as EditJudgement).seeds} seeds${k.perStart ? `; by start ${byStart(r, k.perStart.map(pm))}` : ""}). ${k.text}; ${learnWords(k.learn)}.`);
      continue;
    }
    const [first, screened] = [rd.first, rd.wide === undefined ? r.screenSeeds : PICKED_SEEDS];
    const how = rd.wide === undefined ? `${rd.tried.length} edits tried on seeds ${first}–${first + screened - 1}` : `the ${rd.tried.length} best of all ${rd.wide} lists a step away, after ${WALK_SCREEN.map(({ seeds }) => seeds).join(", then ")} seeds from ${first}`;
    lines.push("", `Round ${rd.round} (base ${n0(rd.base)}): ${how}${rd.tried.some((t) => t.judged) ? `, the best played on ${first}–${first + r.confirmSeeds - 1}` : ""}:`);
    const sorted = [...rd.tried].sort((a, b) => b.screen.gain + b.credit - a.screen.gain - a.credit);
    lines.push(
      table(
        ["edit", "kind", `gain (${screened} seeds)`, `gain (${r.confirmSeeds} seeds)`, "fresh seeds", ...(veto ? ["second start"] : []), ...(perStart ? ["by start"] : []), "complexity", "hardest"],
        sorted.map((t) => [
          t.text.length > 110 ? `${t.text.slice(0, 107)}...` : t.text,
          t.kind,
          `${pm(t.screen)}${t.screened < screened ? ` [${t.screened} seeds]` : ""}`,
          t.judged ? `${pm(t.judged)}${t.judged.seeds !== r.confirmSeeds ? ` [${t.judged.seeds} seeds]` : ""}${t.judged.pass ? (t === rd.kept || (rd.kept && t.text === rd.kept.text) ? " kept" : veto && !(t.also && t.also.gain > -t.also.se) ? " (not on the second start)" : " passed") : ""}` : "",
          t.judged ? signed(t.judged.freshGain) : "",
          ...(veto ? [t.also ? pm(t.also) : ""] : []),
          ...(perStart ? [t.perStart ? t.perStart.map(pm).join(" / ") : ""] : []),
          String(t.learn.complexity),
          String(t.learn.hardestRank),
        ]),
        ["l", "l", "r", "r", "r", ...(veto ? ["r" as const] : []), ...(perStart ? ["r" as const] : []), "r", "r"],
      ),
    );
    if (rd.kept) lines.push(`Kept: ${rd.kept.text}: ${pm(rd.kept.judged as EditJudgement)}${creditWords(rd.kept.credit)}, over ${(rd.kept.judged as EditJudgement).seeds} seeds (${signed((rd.kept.judged as EditJudgement).freshGain)} on the seeds after the screening ones${rd.kept.perStart ? `; by start ${byStart(r, rd.kept.perStart.map(pm))}` : ""}); ${learnWords(rd.kept.learn)}.`);
    else lines.push(rd.refused.length > 0 ? "Nothing kept." : "Nothing clears the bar.");
    for (const x of rd.refused) lines.push(`  Refused (it fails the example checks more often than the list it edits; ${x.guards ? `${x.guards} guarded version${x.guards === 1 ? "" : "s"} tried` : "no guard to try"}): ${x.text}: ${x.problems.map((p) => `${p.text} (${p.runs} run${p.runs === 1 ? "" : "s"})`).join("; ")}.`);
    const isRefused = (text: string) => rd.refused.some((x) => x.text === text);
    for (const a of rd.alternatives) if (!isRefused(a.text)) lines.push(`  Also passed (not chosen: the kept one is worth more): ${a.text}: ${pm(a.judged as EditJudgement)}${creditWords(a.credit)}; ${learnWords(a.learn)}.`);
  }
  lines.push("", `Final: ${n0(mean(r.final.dps))} DPS over ${r.confirmSeeds} seeds (start ${n0(mean(r.start.dps))})${r.starts.length > 1 ? `; by start ${byStart(r, r.final.perStart.map(n0))}` : ""}; ${learnWords(r.final.learn)}.`);
  if (r.check) {
    lines.push(`Check on ${r.check.seeds} fresh seeds (1001…): ${givenWords(r)} ${n0(r.check.start)}, final ${n0(r.check.final)}: ${pm(r.check)}${r.starts.length > 1 ? " (the objective)" : ""}.`);
    if (r.check.perStart.length > 1) for (const [s, g] of r.check.perStart.entries()) lines.push(`  ${r.starts[s]}: ${n0(g.start)} → ${n0(g.final)}: ${pm(g)}`);
  }
  if (r.verify) {
    const v = r.verify;
    lines.push(`${v.confirmed ? "Confirmed" : "Not confirmed"} on ${v.seeds} seeds from ${v.first} (never played by the search or the check), the list --out writes against ${givenWords(r)}: ${n0(v.start)} → ${n0(v.final)}: ${pm(v)}${r.starts.length > 1 ? " (the objective)" : ""}${creditWords(v.credit)}: ${v.confirmed ? "better beyond twice its standard error" : "not better beyond twice its standard error, so --out is not written (the list goes beside it, <out>.unconfirmed)"}.`);
  }
  if (r.delays.length > 0) {
    lines.push(`The same lists and seeds at other delays than the ${r.settings.reaction} s it was searched at (it decides nothing; a gain that goes there is tuned to that rhythm: --reaction 0.2,0.3,0.4,0.5 searches at each):`);
    for (const at of r.delays) lines.push(`  ${at.delay} s: ${n0(at.start)} → ${n0(at.final)}: ${pm(at)}`);
  }
  if (r.checks) lines.push(...checksLines(r.checks, r.settings));
  if (r.screenChecks.final > 0) lines.push(`The final list still fails the example checks on ${r.screenChecks.final} of the ${r.screenChecks.runs} screening runs (the input list on ${r.screenChecks.input}): ${r.screenChecks.problems.map((p) => `${p.text} (${p.runs} run${p.runs === 1 ? "" : "s"})`).join("; ")}.`);
  if (r.assumptions) {
    lines.push(r.assumptions.length ? "The check under the kits' open assumptions (each other reading of an in-game test; the same fresh seeds):" : "The kits' open assumptions: none for this team (or no change to check).");
    for (const a of r.assumptions) lines.push(`- ${a.label}: ${pm(a)}: ${a.holds}`);
  }
  const kept = r.rounds.filter((x) => x.kept);
  if (kept.length) {
    lines.push("", "The path (each kept list; a Pareto choice of DPS against what it takes to learn):");
    lines.push(
      table(
        ["list", "DPS", "complexity", "hardest cue"],
        [
          ["start", n0(mean(r.start.dps)), String(r.start.learn.complexity), String(r.start.learn.hardestRank)],
          ...kept.map((x) => [`after ${x.round === 0 ? "the guards" : `round ${x.round}`}: ${(x.kept as Tried).text.slice(0, 80)}`, n0(x.base * (1 + ((x.kept as Tried).judged as EditJudgement).gain)), String((x.kept as Tried).learn.complexity), String((x.kept as Tried).learn.hardestRank)]),
        ],
        ["l", "r", "r", "r"],
      ),
    );
  }
  lines.push("", `Final list (fired: over the ${r.confirmSeeds} seeds${r.starts.length > 1 ? ` of each of the ${r.starts.length} starts` : ""}):`, ...describeRuleList(data, r.final.list, r.final.fired));
  for (const u of r.unfired)
    lines.push(`Never fired: rule ${u.index + 1} (${describeRule(data, r.final.list.rules[u.index] as RuleList["rules"][number], r.final.list.sets)}): ${u.same ? "the same list without it plays every run the same: left out of --out" : "without it the runs differ (it holds the others back while its cue is up): kept"}.`);
  lines.push(...outChangeLines(data, r));
  if (r.ladder) lines.push(...ladderLines(r.ladder, givenWords(r)));
  return lines.join("\n");
}

/** The ladder from its plainest list up: what each thing more to watch for buys, and which version to play. `given`: the input in words. */
export function ladderLines({ of, seeds, top, rungs, play, ends }: NonNullable<GuidedResult["ladder"]>, given: string): string[] {
  const topWords = of === "final" ? "the list --out writes" : `${given} (the final one isn't written)`;
  const versions = [{ name: topWords, ...top }, ...rungs.map((rung, i) => ({ name: `rung ${i + 1}`, ...rung }))];
  const row = (version: (typeof versions)[number], i: number) => {
    const below = rungs[i];
    const bought = below === undefined ? "" : Math.abs(below.step.gain) < 2 * below.step.se ? `not measurable (${pm(below.step)})` : pm(below.step);
    return [i === play ? "play" : "", version.name, String(version.complexity), n0(version.dps), bought, below === undefined ? "" : `rung ${i + 1} is this: ${below.text}`];
  };
  return [
    "",
    `The versions, the plainest first, and what each gains on the one before it (${seeds} seeds from ${LADDER_SEED}, which chose nothing but to pass over what costs over ${100 * MOST_LOST}%):`,
    table(["", "version", "complexity", "DPS", "gains", "what it has more"], versions.map(row).reverse(), ["l", "l", "r", "r", "r", "l"]),
    `To play: ${versions[play]?.name}, worth most where a point of complexity costs ${100 * PLAY_PRICE}% (the search's own price keeps the stronger ones).`,
    ...(ends === null ? [] : [`No plainer: ${ends}.`]),
  ];
}

/** The example checks' lines (GuidedResult.checks): each set of runs, input against final, and the final list's problems. */
export function checksLines(c: NonNullable<GuidedResult["checks"]>, fight?: Parameters<typeof checksFight>[0]): string[] {
  const part = (what: string, x: { runs: number; input: number; final: number; problems: readonly CheckProblem[] }) =>
    `  ${what}: the list --out writes fails ${x.final} of ${x.runs} runs, the input list ${x.input}${x.problems.length ? `: ${x.problems.map((p) => `${p.text} (${p.runs} run${p.runs === 1 ? "" : "s"})`).join("; ")}` : ""}`;
  return [
    `Example checks (docs/design/rules.md "Checks on a run", which every example list passes on exampleChecks' runs): ${c.pass ? "the list --out writes fails them no more often than the input list" : "the list --out writes fails them more often than the input list, so --out is not written (the list goes beside it, <out>.unconfirmed)"}.`,
    part(`the example lists' runs (exampleChecks: ${fightWords(checksFight(fight))}, seeds 1 and 2 on the given start, 3 on the second)`, c.example),
    ...(c.verify ? [part("the verify runs", c.verify)] : []),
  ];
}

/** The list --out writes: the final one without the never-fired rules that change no run (GuidedResult.unfired). */
export function guidedOutList(r: GuidedResult): ResolvedRuleList {
  const drop = new Set(r.unfired.filter((u) => u.same).map((u) => u.index));
  return drop.size ? { ...r.final.list, rules: r.final.list.rules.filter((_, i) => !drop.has(i)) } : r.final.list;
}

/** Whether what a search found isn't to be played: its gain wasn't confirmed, or it fails the example checks more often than its input. */
const isRefused = ({ verify, checks }: Pick<GuidedResult, "verify" | "checks">): boolean => verify?.confirmed === false || checks?.pass === false;

/** The list to go on with after a search: what it found, or where that is refused what it was held against. */
export const keptList = (r: GuidedResult): ResolvedRuleList => (isRefused(r) ? r.given : guidedOutList(r));

/** A rule's identity in a diff: its JSON (both lists resolved for the team, as the search's are). */
const ruleKey = (r: RuleList["rules"][number]) => JSON.stringify(r);

/**
 * The change list `b` makes to list `a`, rule by rule (round 62, the round-61-teams report point 2: a kept edit that
 * moved a rule into a set read as that move, while --out, which leaves out never-fired rules, carried only the deletion
 * of the old rule): the opener, the filler, each set added, removed or changed, then each rule removed (numbered as in
 * `a`) or added (numbered as in `b`), in the player's words. Empty when the lists are the same.
 */
export function ruleListDiff(data: GameData, a: RuleList, b: RuleList): string[] {
  const lines: string[] = [];
  const steps = (l: RuleList) => (l.opener.length ? l.opener.map((s) => describeStep(data, s)).join(", then ") : "none");
  if (JSON.stringify(a.opener) !== JSON.stringify(b.opener)) lines.push(`opener: ${steps(a)} → ${steps(b)}`);
  if ((a.filler ?? "basic") !== (b.filler ?? "basic")) lines.push(`filler: ${a.filler ?? "basic"} → ${b.filler ?? "basic"}`);
  const setsA = new Map((a.sets ?? []).map((s) => [s.name, s]));
  const setsB = new Map((b.sets ?? []).map((s) => [s.name, s]));
  for (const [name, s] of setsA) {
    const t = setsB.get(name);
    if (!t) lines.push(`set ${name} removed (while ${describeCue(data, s.when)})`);
    else if (JSON.stringify(s) !== JSON.stringify(t)) lines.push(`set ${name} changed: while ${describeCue(data, s.when)} → while ${describeCue(data, t.when)}`);
  }
  for (const [name, t] of setsB) if (!setsA.has(name)) lines.push(`set ${name} added (while ${describeCue(data, t.when)})`);
  const ka = a.rules.map(ruleKey);
  const kb = b.rules.map(ruleKey);
  const pairs = commonPairs(ka, kb);
  const keptA = new Set(pairs.map(([i]) => i));
  const keptB = new Set(pairs.map(([, j]) => j));
  a.rules.forEach((r, i) => {
    if (!keptA.has(i)) lines.push(`rule ${i + 1} removed: ${describeRule(data, r, a.sets)}`);
  });
  b.rules.forEach((r, j) => {
    if (!keptB.has(j)) lines.push(`rule ${j + 1} added: ${describeRule(data, r, b.sets)}`);
  });
  return lines;
}

/**
 * The kept edits that acted as a deletion in --out (round 62, the round-61-teams report point 2): an edit that replaced
 * rules with ones of its own, each of which is gone from the list --out writes, at least one left out as never fired
 * (GuidedResult.unfired), so --out carries only what the edit removed.
 */
export function deletionEdits(r: GuidedResult): { readonly round: number; readonly text: string }[] {
  const outKeys = new Set(guidedOutList(r).rules.map(ruleKey));
  const pruned = new Set(r.unfired.filter((u) => u.same).map((u) => ruleKey(r.final.list.rules[u.index] as RuleList["rules"][number])));
  const out: { round: number; text: string }[] = [];
  let base = r.start.list;
  for (const rd of r.rounds) {
    if (!rd.kept) continue;
    const before = new Set(base.rules.map(ruleKey));
    const after = new Set(rd.kept.list.rules.map(ruleKey));
    const added = [...after].filter((k) => !before.has(k));
    const removed = [...before].some((k) => !after.has(k));
    if (removed && added.length && added.every((k) => !outKeys.has(k)) && added.some((k) => pruned.has(k))) out.push({ round: rd.round, text: rd.kept.text });
    base = rd.kept.list;
  }
  return out;
}

/** The lines saying what --out carries: the input list against the list it writes, and the kept edits that acted as deletions. */
export function outChangeLines(data: GameData, r: GuidedResult): string[] {
  const diff = ruleListDiff(data, r.start.list, guidedOutList(r));
  const lines = ["", "What --out carries (the input list against the list --out writes, rule by rule; never-fired rules left out):", ...(diff.length ? diff.map((l) => `  ${l}`) : ["  nothing: the input list's opener, sets and rules as they were"])];
  for (const d of deletionEdits(r).filter((x) => x.round > 0)) lines.push(`  Round ${d.round}'s kept edit acted as a deletion ("${d.text.length > 110 ? `${d.text.slice(0, 107)}...` : d.text}"): what it wrote never fired and is left out of --out, so --out carries only what it removed.`);
  return lines;
}

const reactionsOf = ({ settings }: GuidedResult) => settings.reactions?.join(", ") ?? settings.reaction;

/** Where the rounds' partial lists go (GuidedOptions.out): beside --out, which takes only the final list. */
export const partialPath = (out: string) => `${out}.partial`;
/** Where a rung of the ladder goes (GuidedResult.ladder), from 1. */
export const rungPath = (out: string, rung: number) => `${out}.rung${rung}`;
/** Where an unconfirmed final list goes (GuidedResult.verify): beside --out, which it leaves as it was. */
export const unconfirmedPath = (out: string) => `${out}.unconfirmed`;

/**
 * Writes the final list in the examples' form (writeRuleList), the input's description with how it was found (foundText),
 * to --out when the confirmation passed (or there was none), else beside it (unconfirmedPath, --out left as it was);
 * removes the rounds' partial list. Each rung of the ladder goes beside it (rungPath), an earlier run's go. Returns the
 * path written.
 */
export function writeGuided(data: GameData, r: GuidedResult, out: string, file: string): string {
  const dropped = r.unfired.filter((u) => u.same).map((u) => u.index + 1);
  const v = r.verify;
  const found = `Found by efsim rules --guided from ${file}: ${n0(mean(r.final.dps))} DPS ${r.settings.toStagger ? `in a ${fightWords(r.settings)}` : `over ${r.settings.seconds} s`} ${r.settings.player ? `under player ${r.settings.player.name}` : `at a ${reactionsOf(r)} s reaction delay`} (${r.confirmSeeds} seeds; start ${n0(mean(r.start.dps))}${r.starts.length > 1 ? `; the mean of ${r.starts.join(" and ")}` : ""})${r.check ? `; on ${r.check.seeds} fresh seeds ${pm(r.check)}` : ""}${v ? `; ${v.confirmed ? "confirmed" : "not confirmed"} on ${v.seeds} seeds from ${v.first} ${pm(v)}${creditWords(v.credit)} against ${givenWords(r)}` : ""}${r.checks && !r.checks.pass ? "; fails the example checks more often than the input list" : ""}; complexity ${r.final.learn.complexity}${dropped.length ? `; its never-fired rule${dropped.length === 1 ? "" : "s"} ${dropped.join(", ")} left out (the same runs without)` : ""}.`;
  const path = isRefused(r) ? unconfirmedPath(out) : out;
  writeRuleList(data, path, guidedOutList(r), foundText(r.start.list.description, found));
  r.ladder?.rungs.forEach((rung, i) => writeRuleList(data, rungPath(out, i + 1), rung.list, `Rung ${i + 1} of the ladder of efsim rules --guided from ${file}: complexity ${rung.complexity}, ${n0(rung.dps)} DPS in a ${fightWords(r.settings)} (${pm(rung)} against ${r.ladder?.of === "final" ? "the search's list" : givenWords(r)} on ${r.ladder?.seeds} seeds from ${LADDER_SEED})${r.ladder?.play === i + 1 ? ", the version to play" : ""}. ${rung.text}.`));
  for (let rung = (r.ladder?.rungs.length ?? 0) + 1; existsSync(rungPath(out, rung)); rung++) rmSync(rungPath(out, rung));
  rmSync(partialPath(out), { force: true });
  return path;
}

/** The first seed of compareGuided's runs: past the search's (1…), the check's (1001…) and the confirmation's (2001…). */
export const COMPARE_SEED = 3001;

/** Several searches' final lists on the same fresh seeds and starts (compareGuided). */
export interface GuidedComparison {
  readonly seeds: number;
  readonly first: number;
  readonly starts: readonly string[];
  /** Per list, in the given order: the objective's mean, each start's mean, its complexity, and the paired change against the best list. */
  readonly rows: readonly { readonly file: string; readonly mean: number; readonly perStart: readonly number[]; readonly complexity: number; readonly gain: number; readonly se: number }[];
  /** The index of the list worth most: the objective less a point's price for each point of complexity. */
  readonly best: number;
}

/**
 * Several start lists' searches compared (round 71, the si-mimino-rossi-endmin-team report point 3: a search from the
 * hand list reached a local optimum 9% below one from another start): each list (a search's guidedOutList, or its
 * input list where it kept nothing) played on every start of the searches (guidedStarts, the same options) on `seeds`
 * seeds from COMPARE_SEED, which no search played, paired against the one worth most. `fights`: a list's own, one for each of
 * those starts, where the lists are for the team in different orders or with others controlled (settle.ts).
 */
export function compareGuided(data: GameData, scenario: Omit<TimelineScenario, "rotation">, lists: readonly { readonly file: string; readonly list: RuleList; readonly fights?: readonly TimelineScenario[] }[], o: GuidedOptions & { readonly seeds?: number } = {}): GuidedComparison {
  const objective: GuidedObjective = o.also ? (o.objective ?? "mean") : "first";
  const starts = guidedStarts(scenario, o, objective);
  const core = new SearchRuns(data, playSettings(data, scenario, playOptionsOf(o)).settings);
  const K = o.seeds ?? VERIFY_SEEDS;
  const first = luckSeeds(o.luck) + COMPARE_SEED;
  o.progress?.(`compare: ${lists.length} final lists on ${K} seeds from ${first} on ${starts.length} start${starts.length === 1 ? "" : "s"}`);
  const team = scenario.team.map((b) => b.operator);
  const played = lists.map((l): Played => starts.map((st, s) => core.play(l.fights?.[s] ?? st.scenario, resolveRuleList(data, team, l.list), K, first)));
  const obj = played.map((p) => objectiveOf(p));
  const means = obj.map(mean);
  const complexity = lists.map(({ list }) => learnability(list).complexity);
  const worth = means.map((dps, i) => dps / (means[0] as number) - (o.price ?? COMPLEXITY_PRICE) * (complexity[i] as number));
  const best = worth.indexOf(Math.max(...worth));
  const rows = lists.map((l, i) => ({ file: l.file, mean: means[i] as number, complexity: complexity[i] as number, perStart: (played[i] as Played).map((rs) => mean(rs.map((x) => x.dps))), ...pairedGain(obj[best] as number[], obj[i] as number[]) }));
  return { seeds: K, first, starts: starts.map((s) => s.label), rows, best };
}

/** compareGuided's report: a row per list, the objective, each start's mean (the best per start marked), its complexity and the change against the best. */
export function formatComparison(c: GuidedComparison): string[] {
  const bestAt = c.starts.map((_, s) => c.rows.reduce((b, r, i) => ((r.perStart[s] ?? 0) > ((c.rows[b] as GuidedComparison["rows"][number]).perStart[s] ?? 0) ? i : b), 0));
  const rows = c.rows.map((r, i) => [`${i === c.best ? "* " : "  "}${r.file}`, n0(r.mean), ...r.perStart.map((x, s) => `${n0(x)}${bestAt[s] === i ? " *" : ""}`), String(r.complexity), i === c.best ? "best" : pm(r)]);
  return [
    `The searches' final lists on ${c.seeds} seeds from ${c.first} (no search played them)${c.starts.length > 1 ? `, by the mean over ${c.starts.length} starts` : ""}; * the list worth most (${100 * COMPLEXITY_PRICE}% of DPS a point of complexity unless --price says otherwise), and the most DPS on each start:`,
    table(["list", "objective", ...c.starts, "complexity", "vs best"], rows, ["l", "r", ...c.starts.map(() => "r" as const), "r", "r"]),
  ];
}
