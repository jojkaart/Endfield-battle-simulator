// efsim rules --guided: the payoff-guided rule search (docs/design/rules.md "Rule-based rotations", the guided search; the
// owner, 2026-11-16: "put together ideal combos and seek to change the rules in directions that can get closer to
// achieving the optimal damage output"). From the list's runs (common random numbers), each damage window's ideal
// combo (every multiplier the team puts on it, on every hit) and what each missing multiplier costs (engine
// policyguide.ts); edits aimed at the biggest losses (hold the giver for the window's cue, chain the presses, start
// the window when the multiplier is up, save SP, `shows`, spare SP, the same edit only when a cue that tells the starts
// apart holds; a few random moves as a complement), screened on a few seeds, the best few played on more, one kept per
// round when its gain clears the bar (judgeEdit); then the analysis again on the new list, until nothing clears it.
// In a round after one that kept nothing also the edits the list's own fights speak for, other decisions tried along
// them (GuidedOptions.rollouts; rolloutedits.ts, round 85): they see gains no missing multiplier names.
//
// The objective (docs/design/rules.md "The objective across starts", 2026-11-22): with a second start of the fight
// (the team's zero-energy companion), every list is played on both starts and scored per seed by the mean of the
// two (startsObjective): the team's sustained DPS when half its fights start with full bars and half from zero. The
// old objective (the given start only, the second a veto) is `objective: "first"`.
//
// The example checks (round 71, the si-mimino-rossi-endmin-team report point 1: a confirmed list cut Rossi's own
// ultimate buff, which the example checks refused only after every number had been measured on it): a
// candidate is kept only when its runs on the screening seeds fail checkRuleRun (engine policydiag.ts) no more often
// than the current list's; one that fails more is tried with a guard on each rule whose presses cut their operator's
// own ultimate state (guardEdits: the rule read only so many seconds after that ultimate), judged as an edit. --out
// is written only when the list it writes fails exampleChecks (every example list's runs) no more than the input list, and the
// verify seeds' checks no more often. An input list that fails them itself gets the same guards before the first round
// (round 0, repairInput: round 84, the round-80-slot-swap report point 4: Akekuri's starting list cut her own ultimate in
// 4 runs of 6, no edit failed more often than that, and the search handed back a list still cutting it): the guards
// that take cuts away are kept whatever they cost, their cost said, since a list that fails would be refused anyway.
//
// Scenario variants (round 71, the si-mimino-rossi-endmin-team report point 3: a team whose controlled operator is
// open needed one search per operator, and each found its own local optimum): GuidedOptions.variants adds each
// variant's starts (the scenario and its second start) to the starts every list is played on, the objective their
// mean, so one search scores a candidate under every controlled operator or build at once; the check's per-start
// lines say which variant a list wins on. Several start lists are the command's: one search from each, the final
// lists then paired on fresh seeds (compareGuided).

import { rmSync, writeFileSync } from "node:fs";
import {
  describeCue,
  describeRule,
  describeStep,
  editRuleList,
  judgeEdit,
  mergeEdits,
  learnability,
  pairedGain,
  resolveRuleList,
  RULE_SEARCH_PENALTY,
  rulePool,
  startsObjective,
  summariseGuide,
  guidedEdits,
  splitEdit,
  EngineError,
  checkProblems,
  checksPass,
  exampleChecks,
  EXAMPLE_CHECK_SECONDS,
  guardEdits,
  type PolicyCue,
  type RuleRunChecks,
  type EditJudgement,
  type GameData,
  type GuideRun,
  type GuideSummary,
  type GuidedEditKind,
  type Learnability,
  type RuleList,
  type TimelineScenario,
} from "@efsim/engine";
import { num, pct, table } from "./format.ts";
import { playOptionsOf, playSettings, seedJobs, type PlayOptions, type PlaySettings } from "./diagnose.ts";
import { describeRuleList, ruleListText, type ScenarioVariant } from "./rules.ts";
import { commandPool, observedHere, type RulesJob, type RulesPool, type RulesResult } from "./rulespool.ts";
import { codeProvenance } from "./provenance.ts";
import { rolloutEdits } from "./rolloutedits.ts";
import { playerWords } from "./player.ts";
import { alternatives, holds, underAssume, verdict } from "./assume.ts";

/** The first seed of the guided search's confirmation (GuidedResult.verify): past the search's (1…) and the check's (1001…). */
export const VERIFY_SEED = 2001;
/** The confirmation's seeds by default. */
export const VERIFY_SEEDS = 48;

/**
 * How a list is scored over the fight's starts (docs/design/rules.md "The objective across starts"): `mean` (the
 * default when there is a second start) plays every list on every start and scores each seed by the starts' mean
 * sustained DPS; `first` scores the given start only, the second start a veto on the confirm seeds (the search before
 * 2026-11-22).
 */
export type GuidedObjective = "mean" | "first";

/** The search's options; its PlayOptions (seconds, reaction, player, workers) are what every list is played under. */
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
  /** Screened candidates played on the confirm seeds each round (default 4). */
  readonly extend?: number;
  /** Rounds at most (default 6; a round that keeps nothing is followed by one aimed at more losses, then the search stops). */
  readonly rounds?: number;
  /** Directed candidates a round at most (default 28), and random ones added (default 4). */
  readonly candidates?: number;
  readonly random?: number;
  /**
   * Edits read from the list's own fights with other decisions tried along them (rolloutedits.ts, round 85): `stuck`
   * (default) in the round after one that kept nothing, beside its wider aim; `every` in every round; `none`. They see
   * what no loss names (Rossi's ultimate waiting for their own combo: +8.7%, where the losses' edits kept nothing).
   */
  readonly rollouts?: "stuck" | "every" | "none";
  /** DPS less this a complexity point when choosing among kept candidates (default RULE_SEARCH_PENALTY, 0.2%). */
  readonly penalty?: number;
  /** Seeds of the final check against the start, fresh (1001…; default the confirm seeds' count; 0: none). */
  readonly checkSeeds?: number;
  /**
   * Seeds of the confirmation (VERIFY_SEED…, which neither the search nor the check plays; default 48; 0: none): the
   * list --out writes against the input list, written to --out only when its gain clears twice its standard error.
   */
  readonly verifySeeds?: number;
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
  /** Each round's candidates as played, for the speed probe's census (scripts/probes/speed/search-census.ts). */
  readonly census?: (r: GuidedRoundCensus) => void;
}

/**
 * One round's candidates for the census (GuidedOptions.census): the current list's objective per seed (as many as it
 * has been played on), and each candidate's, its screened seeds first, with what the round made of it.
 */
export interface GuidedRoundCensus {
  readonly round: number;
  readonly screenSeeds: number;
  readonly confirmSeeds: number;
  readonly starts: number;
  readonly base: readonly number[];
  readonly list: RuleList;
  readonly candidates: readonly { readonly kind: string; readonly list: RuleList; readonly obj: readonly number[]; readonly extended: boolean; readonly passed: boolean; readonly kept: boolean }[];
}

/** A gain and its standard error. */
interface Gain {
  readonly gain: number;
  readonly se: number;
}

/** A list's runs on each start scored (the given one first), seeds 1…n on each. */
type Played = readonly (readonly RulesResult[])[];

interface Tried {
  readonly text: string;
  readonly kind: GuidedEditKind | "merge" | "guard";
  readonly list: RuleList;
  readonly learn: Learnability;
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
  readonly base: number;
  readonly tried: readonly Tried[];
  readonly kept: Tried | null;
  /** Candidates that passed too but weren't chosen (the penalised score preferred another). */
  readonly alternatives: readonly Tried[];
  /**
   * Candidates that passed but failed the example checks on more of the screening seeds' runs than the current list
   * (checkRuleRun), each with its problems in words (checkProblems) and how many guarded versions were tried.
   */
  readonly refused: readonly { readonly text: string; readonly problems: readonly CheckProblem[]; readonly guards: number }[];
}

/** One problem of the example checks in words and the runs it was in (engine checkProblems). */
type CheckProblem = { readonly text: string; readonly runs: number };

export interface GuidedResult {
  readonly settings: PlaySettings;
  readonly screenSeeds: number;
  readonly confirmSeeds: number;
  /** The screen's first seeds (GuidedOptions.screenFirst) as played. */
  readonly screenFirst: number;
  readonly objective: GuidedObjective;
  /** The starts scored (the given one first); with the `first` objective only the given one. */
  readonly starts: readonly string[];
  /** The objective's per-seed values (startsObjective over `starts`), and each start's mean. */
  readonly start: { readonly list: RuleList; readonly dps: readonly number[]; readonly perStart: readonly number[]; readonly summary: GuideSummary; readonly learn: Learnability };
  readonly final: { readonly list: RuleList; readonly dps: readonly number[]; readonly perStart: readonly number[]; readonly summary: GuideSummary; readonly learn: Learnability; readonly fired: readonly number[] };
  /**
   * The final list's rules that fired on no seed of any start (round 60, the round-57-teams report point 2: Ink Melt's
   * guided list kept a rule whose "shows" never holds, which read as a real hold), each with whether the list without
   * it played every run the same (`same`: writeGuided leaves it out of --out).
   */
  readonly unfired: readonly { readonly index: number; readonly same: boolean }[];
  readonly rounds: readonly GuidedRound[];
  /**
   * The example checks (checkRuleRun) on the screening seeds' runs of every start: the runs the input list fails and
   * the final list, and the final list's problems. What the guards of round 0 answer.
   */
  readonly screenChecks: { readonly runs: number; readonly input: number; readonly final: number; readonly problems: readonly CheckProblem[] };
  /** The second start's label (GuidedOptions.also), if any. */
  readonly also?: string;
  /** Final against start on fresh seeds (1001…), paired: the objective, and each start's own. */
  readonly check: { readonly seeds: number; readonly gain: number; readonly se: number; readonly start: number; readonly final: number; readonly perStart: readonly (Gain & { readonly start: number; readonly final: number })[] } | null;
  /**
   * The list --out writes (guidedOutList) against the input list on seeds VERIFY_SEED… (round 62, the round-61-teams
   * report point 3: each guided keep was confirmed by hand on seeds from 2001, and one of four lost there), paired on
   * the objective: `confirmed` when the gain clears twice its standard error (assume.ts verdict); null when nothing was
   * kept or GuidedOptions.verifySeeds is 0.
   */
  readonly verify: { readonly seeds: number; readonly first: number; readonly gain: number; readonly se: number; readonly start: number; readonly final: number; readonly confirmed: boolean } | null;
  /**
   * The example checks of the list --out writes against the input list's (null when nothing was kept): `example` the
   * test's runs (exampleChecks), `verify` checkRuleRun on the verify runs (null without them), each list's failing runs
   * and the final list's problems; `pass` when the final list fails neither more often than the input list. --out is
   * written only when it passes (else <out>.unconfirmed).
   */
  readonly checks: {
    readonly example: { readonly runs: number; readonly input: number; readonly final: number; readonly problems: readonly CheckProblem[] };
    readonly verify: { readonly runs: number; readonly input: number; readonly final: number; readonly problems: readonly CheckProblem[] } | null;
    readonly pass: boolean;
  } | null;
  /** The check under each other reading of the team's kits' open assumptions (GuidedOptions.assumptions). */
  readonly assumptions?: readonly { readonly label: string; readonly gain: number; readonly se: number; readonly holds: "holds" | "flips" | "unclear" }[];
  readonly runs: number;
  readonly secondsTaken: number;
  /** The code the run used (provenance.ts codeProvenance). */
  readonly code: string;
}

const mean = (xs: readonly number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/**
 * The staged screen's bar (GuidedOptions.screenFirst): a candidate whose paired gain is below zero by more than this
 * many standard errors on its first seeds isn't played on the rest.
 */
export const DROP_Z = 2;
/** Below the bar (DROP_Z): `g`'s gain is under zero by more than DROP_Z standard errors. */
const dropped = (g: Gain) => g.gain + DROP_Z * g.se < 0;

/** A small seeded generator (mulberry32) for the random complement. */
function stream(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The objective's per-seed values of a list's runs on the starts (startsObjective), the first n seeds. */
export function objectiveOf(p: Played, n = Infinity): number[] {
  return startsObjective(p.map((rs) => rs.slice(0, n).map((r) => r.sustainedDps)));
}

/** Each start's paired gain of `b` over `a` (the first n seeds). */
function perStartGains(a: Played, b: Played, n = Infinity): Gain[] {
  return a.map((rs, s) => pairedGain(rs.slice(0, n).map((r) => r.sustainedDps), (b[s] as readonly RulesResult[]).slice(0, n).map((r) => r.sustainedDps)));
}

/**
 * Cues that tell the starts apart in play (the first start against the second): the team's visible cues by how much
 * more of the fight each holds from one start than the other (the guide's cue shares), the top three, and "two or
 * more ultimates ready" (a full-energy start's opening) always.
 */
function startCues(p: Played): PolicyCue[] {
  const share = (rs: readonly RulesResult[]) => summariseGuide(rs.map((r) => r.guide as GuideRun)).cueShare;
  const a = share(p[0] as readonly RulesResult[]);
  const b = share(p[1] as readonly RulesResult[]);
  const diffs = a.map((x, i) => ({ cue: x.cue, d: x.share - (b[i]?.share ?? 0) })).filter((x) => Math.abs(x.d) >= 0.01 && !("sp" in x.cue) && !("combo" in x.cue));
  diffs.sort((x, y) => Math.abs(y.d) - Math.abs(x.d));
  const out: PolicyCue[] = [{ ultimates: { atLeast: 2 } }];
  for (const x of diffs) {
    if (out.length >= 4) break;
    const c = x.d > 0 ? x.cue : { not: x.cue };
    if (!out.some((y) => JSON.stringify(y) === JSON.stringify(c))) out.push(c);
  }
  return out;
}

/** A start a list is played on: a scenario and its label. */
type GuidedStart = { readonly scenario: Omit<TimelineScenario, "rotation">; readonly label: string };

/**
 * The starts a list is scored on: the given one, its second start (the `mean` objective), then each scenario variant's
 * scenario and second start (GuidedOptions.variants). startCues reads the first two.
 */
function guidedStarts(scenario: Omit<TimelineScenario, "rotation">, o: GuidedOptions, objective: GuidedObjective): GuidedStart[] {
  if (o.variants?.length && objective !== "mean") throw new Error("scenario variants score a list by the mean over every start: not with --objective first");
  return [
    { scenario, label: o.label ?? "the given start" },
    ...(objective === "mean" && o.also ? [o.also] : []),
    ...(o.variants ?? []).flatMap((v) => [{ scenario: v.scenario, label: v.label }, ...(o.also && v.alsoScenario ? [{ scenario: v.alsoScenario, label: `${v.label}, ${o.also.label}` }] : [])]),
  ];
}

type ListChecks = { readonly fails: number; readonly checks: readonly RuleRunChecks[] };

/**
 * The guards (guardEdits) that take an input list's own cuts away, one at a time: of the current list's guarded
 * versions the one with the fewest cuts (the shorter wait on a tie) that fails no more runs, until none has fewer.
 * `checksOf`: a list's checks on the screening runs.
 */
export async function repairInput(list: RuleList, checks: ListChecks, checksOf: (l: RuleList) => Promise<ListChecks>): Promise<{ readonly list: RuleList; readonly fails: number; readonly guards: ReturnType<typeof guardEdits> }> {
  const cuts = (c: ListChecks) => c.checks.reduce((n, x) => n + x.cutsOwnUltimate.length, 0);
  const guards: ReturnType<typeof guardEdits> = [];
  let at = { list, checks };
  while (at.checks.fails > 0) {
    let best: { g: ReturnType<typeof guardEdits>[number]; checks: ListChecks } | null = null;
    for (const g of guardEdits(at.list, at.checks.checks)) {
      const c = await checksOf(g.list);
      if (c.fails <= at.checks.fails && cuts(c) < cuts(best?.checks ?? at.checks)) best = { g, checks: c };
    }
    if (!best) break;
    // A longer guard on a rule guarded before replaces that guard (guardEdits rewrites the rule's `since`).
    const same = guards.findIndex((x) => x.rule === best.g.rule && x.operator === best.g.operator);
    if (same >= 0) guards.splice(same, 1);
    guards.push(best.g);
    at = { list: best.g.list, checks: best.checks };
  }
  return { list: at.list, fails: at.checks.fails, guards };
}

/** The guided search (module comment). */
export async function guidedSearch(data: GameData, scenario: Omit<TimelineScenario, "rotation">, rawList: RuleList, o: GuidedOptions = {}): Promise<GuidedResult> {
  const t0 = performance.now();
  const team = scenario.team.map((b) => b.operator);
  const controlled = scenario.controlled ?? (team[0] as string);
  const { settings } = playSettings(data, scenario, playOptionsOf(o));
  const S = o.screenSeeds ?? 6;
  const C = Math.max(S, o.confirmSeeds ?? 32);
  const M = Math.max(C, o.maxSeeds ?? 64);
  // The staged screen (GuidedOptions.screenFirst): at least 2 seeds (a standard error), the screen seeds or more: none.
  const F = Math.min(S, Math.max(2, o.screenFirst ?? 3));
  const penalty = o.penalty ?? RULE_SEARCH_PENALTY;
  const objective: GuidedObjective = o.also ? (o.objective ?? "mean") : "first";
  const starts = guidedStarts(scenario, o, objective);
  const veto = objective === "first" ? o.also : undefined;
  // The command's pool, kept for its other batches (rulespool.ts commandPool).
  const pool: RulesPool = commandPool(data, settings.workers);
  const elapsed = () => `${((performance.now() - t0) / 1000).toFixed(0)} s`;
  let runs = 0;
  /** Lists on every start, seeds first…first + n − 1, one batch: per list, per start (`check`: with checkRuleRun on each run). */
  const playMany = async (what: string, lists: readonly RuleList[], n: readonly number[] | number, first: readonly number[] | number = 1, guide = true, check = false): Promise<RulesResult[][][]> => {
    const ns = typeof n === "number" ? lists.map(() => n) : n;
    const fs = typeof first === "number" ? lists.map(() => first) : first;
    const jobs = lists.flatMap((l, i) => starts.flatMap((st) => seedJobs(st.scenario, l, settings, ns[i] as number, { ...(guide ? { guide: true } : {}), ...(check ? { check: true } : {}) }, fs[i] as number)));
    const r = jobs.length ? await pool.run(jobs, undefined, what) : [];
    runs += r.length;
    let at = 0;
    return lists.map((_, i) =>
      starts.map(() => {
        const k = ns[i] as number;
        const x = r.slice(at, at + k);
        at += k;
        return x;
      }),
    );
  };
  const play = async (what: string, list: RuleList, n: number, first = 1, guide = true): Promise<RulesResult[][]> => (await playMany(what, [list], n, first, guide))[0] as RulesResult[][];
  /**
   * The runs with their guide records (RulesResult.guide), each run that lacks one played again with it (round 78: a
   * guided run costs half a run more than a plain one, and only the current list's are read, by guidesOf and
   * startCues, so a candidate is played without them and the one kept gets them here). The same runs: guideRules
   * only watches the run (checked: each sustained DPS the same).
   */
  const withGuides = async (list: RuleList, p: Played): Promise<Played> => {
    const missing = p.flatMap((rs, s) => rs.flatMap((r, i) => (r.guide === undefined ? [{ s, i }] : [])));
    if (missing.length === 0) return p;
    const res = await pool.run(missing.map(({ s, i }) => seedJobs((starts[s] as GuidedStart).scenario, list, settings, 1, { guide: true }, i + 1)[0] as RulesJob), undefined, "guides");
    runs += res.length;
    const out = p.map((rs) => [...rs]);
    missing.forEach(({ s, i }, k) => {
      const r = res[k] as RulesResult;
      if (r.sustainedDps !== (p[s]?.[i] as RulesResult).sustainedDps) throw new Error(`guided search: a run played again with its guide record differs (start ${s + 1}, seed ${i + 1})`);
      (out[s] as RulesResult[])[i] = r;
    });
    return out;
  };
  /** A list's example checks on the screening seeds' runs (every start), kept per list. */
  const checked = new Map<string, { fails: number; checks: RuleRunChecks[] }>();
  const checksOf = async (list: RuleList): Promise<{ fails: number; checks: RuleRunChecks[] }> => {
    const k = JSON.stringify(list);
    const have = checked.get(k);
    if (have) return have;
    const checks = ((await playMany("checks", [list], S, 1, false, true))[0] as RulesResult[][]).flat().map((r) => r.checks as RuleRunChecks);
    const c = { fails: checks.filter((x) => !checksPass(x)).length, checks };
    checked.set(k, c);
    return c;
  };
  const guidesOf = (p: Played, n = Infinity) => p.flatMap((rs) => rs.slice(0, n).map((r) => r.guide as GuideRun));
  const meanPerStart = (p: Played, n = Infinity) => p.map((rs) => mean(rs.slice(0, n).map((r) => r.sustainedDps)));
  const randomRng = stream(1);
  const randomPool = rulePool(data, team, controlled);
  let cur = resolveRuleList(data, team, rawList);
  o.progress?.(`start: ${C} seeds of the list on ${starts.length === 1 ? "one start" : `${starts.length} starts (objective: their mean)`}`);
  let curRuns: Played = await play("start", cur, C);
  const start = { list: cur, dps: objectiveOf(curRuns), perStart: meanPerStart(curRuns), summary: summariseGuide(guidesOf(curRuns)), learn: learnability(cur) };
  // A round's runs from the start's time per run (round 60, the round-57-teams report point 2: a search queued under
  // the lock had to be stopped and queued again with fewer rounds, its wait plus its run past the Bash tool's 2 h).
  const perRun = (performance.now() - t0) / 1000 / Math.max(1, runs);
  const roundRuns = ((o.candidates ?? 28) + (o.random ?? 4) + 3) * S * starts.length + (o.extend ?? 4) * Math.max(0, C - S) * starts.length;
  o.progress?.(`estimate: ${perRun.toFixed(2)} s a run here, so a round of about ${roundRuns} runs about ${guidedMinutes(roundRuns * perRun)}; ${o.rounds ?? 6} rounds at most about ${guidedMinutes((o.rounds ?? 6) * roundRuns * perRun)} (a widened round and close calls take more; --rounds n caps it)`);
  const tried = new Set<string>([JSON.stringify(cur)]);
  const rounds: GuidedRound[] = [];
  let widen = false;
  let alsoBase: number[] | null = null;
  // Edits that gained from one start and lost from the other (each beyond one standard error), with the list they
  // edited: the next round tries each read only while a cue that tells the starts apart holds (splitEdit; rules.md
  // "The objective across starts"). After a round that kept nothing, its disagreeing edits of the current list; after
  // one that kept a disagreeing edit, that edit (the split of it is then an edit of the new list too).
  let split: { readonly base: RuleList; readonly t: Tried }[] = [];
  /** A guarded list's runs on the confirm seeds as an edit of the current list. */
  const guardTry = async (list: RuleList, text: string, kind: Tried["kind"], curDps: readonly number[]): Promise<Tried> => {
    const runs = await play("guards", list, C, 1, false);
    return {
      text,
      kind,
      list,
      learn: learnability(list),
      screen: pairedGain(curDps.slice(0, S), objectiveOf(runs, S)),
      screened: S,
      judged: judgeEdit(curDps, objectiveOf(runs), S),
      ...(starts.length > 1 ? { perStart: perStartGains(curRuns, runs) } : {}),
      runs,
    };
  };
  const guardWords = (g: ReturnType<typeof guardEdits>[number]) => `rule ${g.rule + 1} only ${g.seconds} s after ${data.operators[g.operator]?.name ?? g.operator}'s ultimate`;
  // Round 0: an input list that fails the example checks, guarded until no guard takes a cut away (module comment).
  const inputChecks = await checksOf(cur);
  if (inputChecks.fails > 0) {
    o.progress?.(`checks: the input list fails the example checks on ${inputChecks.fails} of ${inputChecks.checks.length} runs: its rules' guards (${elapsed()})`);
    const repair = await repairInput(cur, inputChecks, checksOf);
    if (repair.guards.length) {
      const curDps = objectiveOf(curRuns);
      const kept = await guardTry(repair.list, `Guards: ${repair.guards.map(guardWords).join("; ")}`, "guard", curDps);
      tried.add(JSON.stringify(kept.list));
      const { runs: _r, ...said } = kept;
      rounds.push({ round: 0, base: mean(curDps), tried: [said], kept: { ...kept, runs: [] }, alternatives: [], refused: [] });
      cur = kept.list;
      curRuns = await withGuides(cur, kept.runs as Played);
      o.progress?.(`checks: ${repair.guards.map(guardWords).join("; ")}: ${repair.fails} of ${inputChecks.checks.length} runs fail now, ${pm(kept.judged as EditJudgement)} (${elapsed()})`);
      if (o.out) writeFileSync(partialPath(o.out), ruleListText(data, cur, `Partial result of efsim rules --guided (the input list's own cuts guarded, ${elapsed()}).`));
    }
  }
  const disagrees = (t: Tried) => t.perStart !== undefined && t.perStart.length > 1 && t.perStart.some((g) => g.gain > g.se) && t.perStart.some((g) => g.gain < -g.se);
  for (let round = 1; round <= (o.rounds ?? 6); round++) {
    let curDps = objectiveOf(curRuns);
    const summary = summariseGuide(guidesOf(curRuns, C));
    const raw = guidedEdits(data, cur, summary, {
      tried,
      targets: widen ? 14 : 6,
      max: (o.candidates ?? 28) + (widen ? 16 : 0),
      random: o.random ?? 4,
      rng: randomRng,
      randomEdit: (rng, l) => editRuleList(rng, randomPool, l, 12),
    });
    const cands: { text: string; kind: GuidedEditKind | "merge"; list: RuleList }[] = [];
    if (split.length && objective === "mean" && o.also) {
      const cues = startCues(curRuns);
      for (const { base, t } of split.slice(0, 2))
        for (const c of cues) {
          const l = splitEdit(base, t.list, c, describeCue(data, c));
          if (l) raw.push({ list: l, kind: "by-start", text: `${t.text}, only while ${describeCue(data, c)}` });
        }
    }
    split = [];
    const rolloutsWhen = o.rollouts ?? "stuck";
    if (rolloutsWhen === "every" || (rolloutsWhen === "stuck" && widen)) {
      const e = await rolloutEdits(data, starts, cur, settings, (jobs) => pool.run(jobs, undefined, "rollouts"));
      runs += e.fights;
      o.progress?.(`round ${round}: ${e.rollouts} rollouts at ${e.moments} moments of ${e.fights} fights: ${e.proposals.length} edits (${elapsed()})`);
      raw.push(...e.proposals.map((p) => ({ list: p.list, kind: "rollout" as const, text: p.text })));
    }
    for (const c of raw) {
      let list: RuleList;
      try {
        list = resolveRuleList(data, team, c.list);
      } catch (e) {
        if (e instanceof EngineError) continue;
        throw e;
      }
      const k = JSON.stringify(list);
      if (tried.has(k)) continue;
      tried.add(k);
      cands.push({ text: c.text, kind: c.kind, list });
    }
    if (cands.length === 0) break;
    o.progress?.(`round ${round}: ${cands.length} candidates × ${S} seeds${starts.length > 1 ? ` × ${starts.length} starts` : ""}${widen ? " (widened)" : ""} (${elapsed()})`);
    /** The candidates on seeds first…first + n − 1; a candidate the team can't play left out (its run fails). */
    const playOrDrop = async <T extends { list: RuleList }>(cs: readonly T[], n: number, first: number): Promise<{ cs: T[]; res: RulesResult[][][] }> => {
      try {
        return { cs: [...cs], res: await playMany("screen", cs.map((c) => c.list), n, first, false) };
      } catch (e) {
        // A candidate the team can't play fails its run: each judged alone, those that fail dropped.
        if (!(e instanceof Error)) throw e;
        const ok: T[] = [];
        const res: RulesResult[][][] = [];
        for (const c of cs) {
          try {
            res.push(await play("screen", c.list, n, first, false));
            ok.push(c);
          } catch {
            // dropped
          }
        }
        return { cs: ok, res };
      }
    };
    // The screen in two stages (GuidedOptions.screenFirst): every candidate on the first seeds, then only those not
    // below the bar there (DROP_Z) on the rest. A dropped one's gain is negative, so neither the merges (a gain over
    // 0.2%) nor the confirm seeds (the best positive gains) would have taken it on its first seeds' numbers; on the
    // full screen it could have (a false drop), which the census (scripts/probes/speed/search-census.ts) counts.
    const screen = async (cs0: { text: string; kind: GuidedEditKind | "merge"; list: RuleList }[]): Promise<Tried[]> => {
      const first = await playOrDrop(cs0, F, 1);
      const gainOf = (p: Played) => pairedGain(curDps.slice(0, S), objectiveOf(p));
      const go = first.cs.flatMap((c, i) => (F < S && !dropped(gainOf(first.res[i] as Played)) ? [{ ...c, at: i }] : []));
      const rest = go.length ? await playOrDrop(go, S - F, F + 1) : { cs: [], res: [] };
      const runs = first.res.map((p) => p as Played);
      rest.cs.forEach((c, j) => {
        runs[c.at] = (runs[c.at] as Played).map((rs, s) => [...rs, ...((rest.res[j] as RulesResult[][])[s] as RulesResult[])]);
      });
      // A candidate whose later seeds failed to play is left out, as the one-stage screen left it out.
      const failed = new Set(go.filter((g) => !rest.cs.includes(g)).map((g) => g.at));
      return first.cs.flatMap((c, i) => {
        if (failed.has(i)) return [];
        const p = runs[i] as Played;
        return [{ text: c.text, kind: c.kind, list: c.list, learn: learnability(c.list), screen: gainOf(p), screened: (p[0] as readonly RulesResult[]).length, runs: p }];
      });
    };
    const triedRound: Tried[] = await screen(cands);
    // Two edits that each gained on the screening seeds and change different rules, together.
    const good = [...triedRound].filter((t) => t.screen.gain > 0.002).sort((a, b) => b.screen.gain - a.screen.gain).slice(0, 4);
    const merges: { text: string; kind: GuidedEditKind | "merge"; list: RuleList }[] = [];
    for (let i = 0; i < good.length; i++)
      for (let j = i + 1; j < good.length; j++) {
        const a = good[i] as Tried;
        const b = good[j] as Tried;
        const m = mergeEdits(cur, a.list, b.list);
        if (!m) continue;
        const k = JSON.stringify(m);
        if (tried.has(k)) continue;
        tried.add(k);
        merges.push({ text: `Both: ${a.text}; and ${b.text}`, kind: "merge", list: m });
      }
    if (merges.length) triedRound.push(...(await screen(merges.slice(0, 3))));
    // The best few by screened gain are played on the confirm seeds (one batch).
    const top = [...triedRound].filter((t) => t.screen.gain > 0).sort((a, b) => b.screen.gain - a.screen.gain).slice(0, o.extend ?? 4);
    const extendTo = async (what: string, ts: readonly Tried[], to: number) => {
      const have = ts.map((t) => ((t.runs as Played)[0] as readonly RulesResult[]).length);
      const res = await playMany(what, ts.map((t) => t.list), have.map((h) => to - h), have.map((h) => h + 1), false);
      ts.forEach((t, i) => {
        const all: Played = (t.runs as Played).map((rs, s) => [...rs, ...((res[i] as RulesResult[][])[s] as RulesResult[])]);
        const idx = triedRound.indexOf(t);
        triedRound[idx] = { ...t, judged: judgeEdit(curDps, objectiveOf(all), S), ...(starts.length > 1 ? { perStart: perStartGains(curRuns, all) } : {}), runs: all };
      });
    };
    // One stage (round 81: staged like the screen, after twice the screen seeds, no candidate sent on was below the bar
    // in the censuses, 0 of 13: docs/tried/2026-12-21-guided-confirm-first.diff).
    if (top.length && C > S) await extendTo("confirm", top, C);
    if (veto && top.length) {
      alsoBase ??= (await pool.run(seedJobs(veto.scenario, cur, settings, C), undefined, "veto")).map((r) => r.sustainedDps);
      const res = await pool.run(top.flatMap((t) => seedJobs(veto.scenario, t.list, settings, C)), undefined, "veto");
      runs += res.length;
      top.forEach((t0, i) => {
        const t = triedRound.find((x) => x.list === t0.list) as Tried;
        const a = res.slice(i * C, (i + 1) * C).map((r) => r.sustainedDps);
        triedRound[triedRound.indexOf(t)] = { ...t, also: pairedGain(alsoBase as number[], a), alsoRuns: a };
      });
    }
    // Close calls (over 1.2 standard errors but not 2) get the max seeds, the base too.
    const close = triedRound.filter((t) => t.judged && !t.judged.pass && t.judged.gain > 1.2 * t.judged.se && t.judged.gain >= 0.002);
    if (close.length && M > C) {
      o.progress?.(`round ${round}: ${close.length} close call${close.length === 1 ? "" : "s"}: ${M} seeds (${elapsed()})`);
      const have = (curRuns[0] as readonly RulesResult[]).length;
      if (have < M) {
        const more = await play("close calls", cur, M - have, have + 1);
        curRuns = curRuns.map((rs, s) => [...rs, ...(more[s] as RulesResult[])]);
        curDps = objectiveOf(curRuns);
      }
      await extendTo("close calls", close, M);
    }
    const passed = triedRound.filter((t) => t.judged?.pass && (!veto || (t.also !== undefined && t.also.gain > -t.also.se)));
    const score = (t: Tried) => (t.judged as EditJudgement).gain - penalty * (t.learn.complexity - learnability(cur).complexity);
    // The best by the penalised score whose runs fail the example checks no more often than the current list's; one
    // that fails more is tried with each guard (guardEdits) on the confirm seeds, a guarded version kept as an edit.
    let kept: Tried | null = null;
    const refused: GuidedRound["refused"][number][] = [];
    const baseFails = passed.length ? (await checksOf(cur)).fails : 0;
    for (const t of [...passed].sort((a, b) => score(b) - score(a))) {
      const c = await checksOf(t.list);
      if (c.fails <= baseFails) {
        kept = t;
        break;
      }
      const guards = veto ? [] : guardEdits(t.list, c.checks).filter((g) => !tried.has(JSON.stringify(g.list)));
      refused.push({ text: t.text, problems: checkProblems(data, c.checks.filter((x) => !checksPass(x))), guards: guards.length });
      o.progress?.(`round ${round}: "${t.text.slice(0, 80)}" fails the example checks on ${c.fails} of ${c.checks.length} runs (the current list on ${baseFails})${guards.length ? `: ${guards.length} guarded version${guards.length === 1 ? "" : "s"} on ${C} seeds` : ""} (${elapsed()})`);
      for (const g of guards) {
        tried.add(JSON.stringify(g.list));
        const gt = await guardTry(g.list, `${t.text}; guarded: ${guardWords(g)}`, t.kind, curDps);
        triedRound.push(gt);
        if (!(gt.judged as EditJudgement).pass) continue;
        const gc = await checksOf(g.list);
        if (gc.fails <= baseFails) {
          kept = gt;
          break;
        }
        refused.push({ text: gt.text, problems: checkProblems(data, gc.checks.filter((x) => !checksPass(x))), guards: 0 });
      }
      if (kept) break;
    }
    rounds.push({ round, base: mean(curDps), tried: triedRound.map(({ runs: _r, ...t }) => t), kept: kept ? { ...kept, runs: [] } : null, alternatives: passed.filter((t) => t !== kept).map(({ runs: _r, ...t }) => t), refused });
    o.census?.({ round, screenSeeds: S, confirmSeeds: C, starts: starts.length, base: curDps, list: cur, candidates: triedRound.map((t) => ({ kind: t.kind, list: t.list, obj: objectiveOf(t.runs as Played), extended: t.judged !== undefined, passed: passed.includes(t), kept: t === kept })) });
    if (!kept) {
      split = triedRound.filter(disagrees).sort((a, b) => b.screen.gain - a.screen.gain).map((t) => ({ base: cur, t }));
      o.progress?.(`round ${round}: nothing clears the bar (${elapsed()})${split.length ? `; ${split.length} edit${split.length === 1 ? "" : "s"} split by the start next` : ""}`);
      // Once more with more losses aimed at, then stop.
      if (widen) break;
      widen = true;
      continue;
    }
    widen = false;
    o.progress?.(`round ${round}: kept "${kept.text}" ${signed((kept.judged as EditJudgement).gain)} ± ${((kept.judged as EditJudgement).se * 100).toFixed(2)}${kept.perStart ? ` (${kept.perStart.map(pm).join(" / ")} by start)` : ""} (${elapsed()})`);
    if (disagrees(kept)) split = [{ base: cur, t: kept }];
    cur = kept.list;
    curRuns = await withGuides(cur, kept.runs as Played);
    alsoBase = kept.alsoRuns ? [...kept.alsoRuns] : null;
    // A long run's partial result: the list kept so far, saved as it goes beside --out (round 62: --out itself takes only
    // a confirmed final list, GuidedResult.verify; writeGuided removes the partial).
    if (o.out) writeFileSync(partialPath(o.out), ruleListText(data, cur, `Partial result of efsim rules --guided (after round ${round}, ${elapsed()}): the list kept so far.`));
  }
  const fired = cur.rules.map((_, i) => curRuns.reduce((a, rs) => a + rs.slice(0, C).reduce((b, r) => b + (r.fired[i] ?? 0), 0), 0));
  const final = { list: cur, dps: objectiveOf(curRuns, C), perStart: meanPerStart(curRuns, C), summary: summariseGuide(guidesOf(curRuns)), learn: learnability(cur), fired };
  // Each rule that fired on no seed: the list without it on the same seeds and starts, the same run on every one?
  const unfired: { index: number; same: boolean }[] = [];
  const never = fired.flatMap((f, i) => (f === 0 ? [i] : []));
  if (never.length) {
    o.progress?.(`final: ${never.length} rule${never.length === 1 ? "" : "s"} never fired: each left out on ${C} seeds (${elapsed()})`);
    const without = never.map((i) => ({ ...cur, rules: cur.rules.filter((_, j) => j !== i) }));
    const res = await playMany("unfired", without, C, 1, false);
    never.forEach((i, k) => {
      const p = res[k] as RulesResult[][];
      unfired.push({ index: i, same: p.every((rs, s) => rs.every((r, n) => r.sustainedDps === ((curRuns[s] as readonly RulesResult[])[n] as RulesResult).sustainedDps)) });
    });
  }
  const finalChecks = await checksOf(cur);
  let check: GuidedResult["check"] = null;
  const K = o.checkSeeds ?? C;
  if (K > 0 && rounds.some((r) => r.kept)) {
    o.progress?.(`check: start and final on ${K} fresh seeds (${elapsed()})`);
    const [a, b] = (await playMany("check", [start.list, cur], K, 1001, false)) as [RulesResult[][], RulesResult[][]];
    const pa = objectiveOf(a);
    const pb = objectiveOf(b);
    const perStart = perStartGains(a, b).map((g, s) => ({ ...g, start: mean((a[s] as RulesResult[]).map((r) => r.sustainedDps)), final: mean((b[s] as RulesResult[]).map((r) => r.sustainedDps)) }));
    check = { seeds: K, ...pairedGain(pa, pb), start: mean(pa), final: mean(pb), perStart };
  }
  let verify: GuidedResult["verify"] = null;
  let checks: GuidedResult["checks"] = null;
  const V = o.verifySeeds ?? VERIFY_SEEDS;
  const drop = new Set(unfired.filter((u) => u.same).map((u) => u.index));
  const outList = drop.size ? { ...cur, rules: cur.rules.filter((_, i) => !drop.has(i)) } : cur;
  let verifyChecks: NonNullable<GuidedResult["checks"]>["verify"] = null;
  if (V > 0 && rounds.some((r) => r.kept)) {
    o.progress?.(`verify: the input list and the list --out writes on ${V} seeds from ${VERIFY_SEED}, with the example checks (${elapsed()})`);
    const [a, b] = (await playMany("verify", [start.list, outList], V, VERIFY_SEED, false, true)) as [RulesResult[][], RulesResult[][]];
    const g = pairedGain(objectiveOf(a), objectiveOf(b));
    verify = { seeds: V, first: VERIFY_SEED, ...g, start: mean(objectiveOf(a)), final: mean(objectiveOf(b)), confirmed: verdict(g) === "gain" };
    const failing = (p: RulesResult[][]) => p.flat().map((r) => r.checks as RuleRunChecks).filter((x) => !checksPass(x));
    verifyChecks = { runs: a.flat().length, input: failing(a).length, final: failing(b).length, problems: checkProblems(data, failing(b)) };
  }
  if (rounds.some((r) => r.kept)) {
    o.progress?.(`checks: the example checks' runs (exampleChecks) of the input list and the list --out writes (${elapsed()})`);
    const ex = (l: RuleList) => observedHere("example checks", 3, 3, () => exampleChecks(data, scenario, o.also?.scenario, l)).map((r) => r.checks).filter((x) => !checksPass(x));
    const exIn = ex(start.list);
    const exOut = ex(outList);
    const example = { runs: 3, input: exIn.length, final: exOut.length, problems: checkProblems(data, exOut) };
    checks = { example, verify: verifyChecks, pass: example.final <= example.input && (verifyChecks === null || verifyChecks.final <= verifyChecks.input) };
  }
  const assumptions: NonNullable<GuidedResult["assumptions"]>[number][] = [];
  if (o.assumptions && check) {
    for (const alt of alternatives(data, scenario)) {
      o.progress?.(`assumption ${alt.id}=${alt.reading}: start and final on ${K} fresh seeds (${elapsed()})`);
      const jobs = (l: RuleList) => starts.flatMap((st) => seedJobs(underAssume(st.scenario, alt.assume), l, settings, K, {}, 1001));
      const r = await pool.run([...jobs(start.list), ...jobs(cur)], undefined, "assumptions");
      runs += r.length;
      const half = (xs: RulesResult[]) => starts.map((_, s) => xs.slice(s * K, (s + 1) * K));
      const g = pairedGain(objectiveOf(half(r.slice(0, K * starts.length))), objectiveOf(half(r.slice(K * starts.length))));
      assumptions.push({ label: alt.label, ...g, holds: holds(check, g) });
    }
  }
  return {
    settings,
    screenSeeds: S,
    confirmSeeds: C,
    screenFirst: F,

    objective,
    starts: starts.map((s) => s.label),
    start,
    final,
    unfired,
    rounds,
    screenChecks: { runs: inputChecks.checks.length, input: inputChecks.fails, final: finalChecks.fails, problems: checkProblems(data, finalChecks.checks.filter((x) => !checksPass(x))) },
    check,
    verify,
    checks,
    runs,
    secondsTaken: (performance.now() - t0) / 1000,
    code: codeProvenance(),
    ...(o.also ? { also: o.also.label } : {}),
    ...(o.assumptions ? { assumptions } : {}),
  };
}

// --- In plain words ---------------------------------------------------------------------------------------------

const n0 = (x: number) => num(Math.round(x), 0);
const signed = (x: number, d = 2) => `${x >= 0 ? "+" : ""}${(x * 100).toFixed(d)}%`;
const pm = (g: { readonly gain: number; readonly se: number }) => `${signed(g.gain)} ± ${(g.se * 100).toFixed(2)}`;
const RANK_WORDS: Readonly<Record<number, string>> = { 0: "none", 1: "a combo lighting up", 2: "SP or Typhoeus's arrows / Signs", 3: "the enemy's state or an operator's visible state", 4: "an ultimate ready (or how many are)", 5: "counting Final Strikes or reading an ultimate's gauge", 6: "a combo's cooldown", 7: "a timer" };
const learnWords = (l: Learnability) => `complexity ${l.complexity} (${l.rules} rules, ${l.ruleSteps} presses, cue cost ${l.cueCost}; hardest cue: rank ${l.hardestRank}, ${RANK_WORDS[l.hardestRank]})`;

/** The ideal combos: each window, what it deals, its ideal's gain, the multipliers it misses most and the cues that come with it. */
export function formatIdeal(data: GameData, s: GuideSummary, top = 6): string[] {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const giverWords = (g: string | null) => {
    if (!g) return "";
    const [op, kind] = g.split(":") as [string, string];
    return kind === "passive" ? `${name(op)}, passive` : `${name(op)}'s ${kind === "battle" ? "battle skill" : kind}`;
  };
  const lines = [
    `Team DPS over the whole fight ${n0(s.totalDps)}; the windows' ideal combos (every multiplier the team puts on a window, on every hit of it: an upper bound) would add ${n0(s.idealDps)}: achieved ${pct(s.achievement)}.${s.spAtCapShare > 0.01 ? ` Team SP at the cap ${pct(s.spAtCapShare)} of the fight.` : ""}`,
    table(
      ["window", "DPS", "per min", "ideal +DPS", "achieved", "missing most (on: share of its damage; ×factor when on; DPS lost; given by)"],
      s.windows.slice(0, top).map((w) => [
        w.label,
        n0(w.dps),
        w.perMinute.toFixed(1),
        n0(w.idealDps),
        pct(w.achievement, 0),
        w.losses.slice(0, 3).map((l) => `${l.label} (on ${pct(l.presence, 0)}, ×${l.factor.toFixed(2)}, −${n0(l.lossDps)}${l.giver ? `; ${giverWords(l.giver)}` : ""})`).join("; "),
      ]),
      ["l", "r", "r", "r", "r", "l"],
    ),
  ];
  for (const w of s.windows.slice(0, top)) {
    const cues = w.cues.filter((c) => c.atStart >= 0.5 && c.lift >= 1.3 && !("sp" in c.cue)).slice(0, 3);
    if (cues.length) lines.push(`  ${w.label} comes with: ${cues.map((c) => `${describeCue(data, c.cue)} (${pct(c.atStart, 0)} of its starts, ${pct(c.base, 0)} of the fight)`).join("; ")}`);
  }
  return lines;
}

/** Achievement per window, start against final. */
function formatAchievement(data: GameData, a: GuideSummary, b: GuideSummary, top = 6): string[] {
  const keys = [...new Set([...a.windows.slice(0, top), ...b.windows.slice(0, top)].map((w) => w.key))];
  const rows = keys.map((k) => {
    const x = a.windows.find((w) => w.key === k);
    const y = b.windows.find((w) => w.key === k);
    const lab = (x ?? y)?.label ?? k;
    return [lab, x ? n0(x.dps) : "–", y ? n0(y.dps) : "–", x ? pct(x.achievement, 0) : "–", y ? pct(y.achievement, 0) : "–"];
  });
  rows.push(["team (whole fight)", n0(a.totalDps), n0(b.totalDps), pct(a.achievement, 0), pct(b.achievement, 0)]);
  return [table(["window", "DPS before", "after", "achieved before", "after"], rows, ["l", "r", "r", "r", "r"])];
}

/** Values per start, labelled ("a on the given start / b on …-zero"). */
const byStart = (r: GuidedResult, xs: readonly string[]) => xs.map((x, s) => `${x} on ${r.starts[s]}`).join(" / ");

export function formatGuided(data: GameData, r: GuidedResult, title: string, file: string): string {
  const veto = r.objective === "first" && r.also !== undefined;
  const perStart = r.starts.length > 1;
  const lines = [
    title,
    `${r.code}; ${r.settings.seconds} s fights, ${r.settings.player ? playerWords(r.settings.player) : `reaction ${r.settings.reaction} s ± 50%`}; common random numbers: candidates screened on seeds 1–${r.screenSeeds} (one below zero by over ${DROP_Z} standard errors on the first ${r.screenFirst} isn't played on the rest: [n seeds]), the best few played on 1–${r.confirmSeeds} (close calls on more); kept when the paired gain is over twice its standard error (and 0.2%) and positive on seeds ${r.screenSeeds + 1}–${r.confirmSeeds} alone; ${r.runs} runs in ${r.secondsTaken.toFixed(0)} s on ${r.settings.workers} worker${r.settings.workers === 1 ? "" : "s"}.`,
    r.objective === "mean"
      ? `Objective: the mean sustained DPS over ${r.starts.length} starts (${r.starts.join("; ")}), every list played on each, paired per seed (docs/design/rules.md "The objective across starts").`
      : r.also
        ? `Objective: the given start only; second start ${r.also}: the edits played on the confirm seeds are played there too (paired), and one is kept only if it isn't worse there by more than one standard error.`
        : "Objective: the given start only (no second start).",
    "",
    `Start (${file}): ${n0(mean(r.start.dps))} sustained DPS over ${r.confirmSeeds} seeds${r.starts.length > 1 ? ` (${byStart(r, r.start.perStart.map(n0))})` : ""}; ${learnWords(r.start.learn)}.`,
    "",
    "Ideal combos (the start list's runs):",
    ...formatIdeal(data, r.start.summary),
  ];
  for (const rd of r.rounds) {
    if (rd.round === 0 && rd.kept) {
      const k = rd.kept;
      lines.push("", `The input list fails the example checks on ${r.screenChecks.input} of ${r.screenChecks.runs} runs, so the search starts from it with its cuts guarded, whatever that costs (${pm(k.judged as EditJudgement)} over ${(k.judged as EditJudgement).seeds} seeds${k.perStart ? `; by start ${byStart(r, k.perStart.map(pm))}` : ""}). ${k.text}; ${learnWords(k.learn)}.`);
      continue;
    }
    lines.push("", `Round ${rd.round} (base ${n0(rd.base)}): ${rd.tried.length} edits tried on seeds 1–${r.screenSeeds}${rd.tried.some((t) => t.judged) ? `, the best played on 1–${r.confirmSeeds}` : ""}:`);
    const sorted = [...rd.tried].sort((a, b) => b.screen.gain - a.screen.gain);
    lines.push(
      table(
        ["edit", "kind", `gain (${r.screenSeeds} seeds)`, `gain (${r.confirmSeeds} seeds)`, "fresh seeds", ...(veto ? ["second start"] : []), ...(perStart ? ["by start"] : []), "complexity", "hardest"],
        sorted.map((t) => [
          t.text.length > 110 ? `${t.text.slice(0, 107)}...` : t.text,
          t.kind,
          `${pm(t.screen)}${t.screened < r.screenSeeds ? ` [${t.screened} seeds]` : ""}`,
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
    if (rd.kept) lines.push(`Kept: ${rd.kept.text}: ${pm(rd.kept.judged as EditJudgement)} over ${(rd.kept.judged as EditJudgement).seeds} seeds (${signed((rd.kept.judged as EditJudgement).freshGain)} on the seeds after the screening ones${rd.kept.perStart ? `; by start ${byStart(r, rd.kept.perStart.map(pm))}` : ""}); ${learnWords(rd.kept.learn)}.`);
    else lines.push("Nothing clears the bar: the search stops.");
    for (const x of rd.refused) lines.push(`  Refused (it fails the example checks more often than the list it edits; ${x.guards ? `${x.guards} guarded version${x.guards === 1 ? "" : "s"} tried` : "no guard to try"}): ${x.text}: ${x.problems.map((p) => `${p.text} (${p.runs} run${p.runs === 1 ? "" : "s"})`).join("; ")}.`);
    for (const a of rd.alternatives) lines.push(`  Also passed (not chosen: the penalised score preferred the kept one): ${a.text}: ${pm(a.judged as EditJudgement)}; ${learnWords(a.learn)}.`);
  }
  lines.push("", `Final: ${n0(mean(r.final.dps))} sustained DPS over ${r.confirmSeeds} seeds (start ${n0(mean(r.start.dps))})${r.starts.length > 1 ? `; by start ${byStart(r, r.final.perStart.map(n0))}` : ""}; ${learnWords(r.final.learn)}.`);
  if (r.check) {
    lines.push(`Check on ${r.check.seeds} fresh seeds (1001…): start ${n0(r.check.start)}, final ${n0(r.check.final)}: ${pm(r.check)}${r.starts.length > 1 ? " (the objective)" : ""}.`);
    if (r.check.perStart.length > 1) for (const [s, g] of r.check.perStart.entries()) lines.push(`  ${r.starts[s]}: ${n0(g.start)} → ${n0(g.final)}: ${pm(g)}`);
  }
  if (r.verify) {
    const v = r.verify;
    lines.push(`${v.confirmed ? "Confirmed" : "Not confirmed"} on ${v.seeds} seeds from ${v.first} (never played by the search or the check), the list --out writes against the input list: ${n0(v.start)} → ${n0(v.final)}: ${pm(v)}${r.starts.length > 1 ? " (the objective)" : ""}: ${v.confirmed ? "a gain beyond twice its standard error" : "not a gain beyond twice its standard error, so --out is not written (the list goes beside it, <out>.unconfirmed)"}.`);
  }
  if (r.checks) lines.push(...checksLines(r.checks));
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
        ["list", "sustained DPS", "complexity", "hardest cue"],
        [
          ["start", n0(mean(r.start.dps)), String(r.start.learn.complexity), String(r.start.learn.hardestRank)],
          ...kept.map((x) => [`after ${x.round === 0 ? "the guards" : `round ${x.round}`}: ${(x.kept as Tried).text.slice(0, 80)}`, n0(x.base * (1 + ((x.kept as Tried).judged as EditJudgement).gain)), String((x.kept as Tried).learn.complexity), String((x.kept as Tried).learn.hardestRank)]),
        ],
        ["l", "r", "r", "r"],
      ),
    );
  }
  lines.push("", "Achievement of the ideal combos, start against final:", ...formatAchievement(data, r.start.summary, r.final.summary));
  lines.push("", `Final list (fired: over the ${r.confirmSeeds} seeds${r.starts.length > 1 ? ` of each of the ${r.starts.length} starts` : ""}):`, ...describeRuleList(data, r.final.list, r.final.fired));
  for (const u of r.unfired)
    lines.push(`Never fired: rule ${u.index + 1} (${describeRule(data, r.final.list.rules[u.index] as RuleList["rules"][number], r.final.list.sets)}): ${u.same ? "the same list without it plays every run the same: left out of --out" : "without it the runs differ (it holds the others back while its cue is up): kept"}.`);
  lines.push(...outChangeLines(data, r));
  return lines.join("\n");
}

/** The example checks' lines (GuidedResult.checks): each set of runs, input against final, and the final list's problems. */
export function checksLines(c: NonNullable<GuidedResult["checks"]>): string[] {
  const part = (what: string, x: { runs: number; input: number; final: number; problems: readonly CheckProblem[] }) =>
    `  ${what}: the list --out writes fails ${x.final} of ${x.runs} runs, the input list ${x.input}${x.problems.length ? `: ${x.problems.map((p) => `${p.text} (${p.runs} run${p.runs === 1 ? "" : "s"})`).join("; ")}` : ""}`;
  return [
    `Example checks (engine policydiag.ts checkRuleRun, which every example list passes on exampleChecks' runs): ${c.pass ? "the list --out writes fails them no more often than the input list" : "the list --out writes fails them more often than the input list, so --out is not written (the list goes beside it, <out>.unconfirmed)"}.`,
    part(`the example lists' runs (exampleChecks: ${EXAMPLE_CHECK_SECONDS} s, seeds 1 and 2 on the given start, 3 on the second)`, c.example),
    ...(c.verify ? [part("the verify runs", c.verify)] : []),
  ];
}

/** Minutes as the estimate says them. */
const guidedMinutes = (seconds: number) => (seconds < 90 ? `${Math.max(1, Math.round(seconds))} s` : `${Math.round(seconds / 60)} min`);

/** The list --out writes: the final one without the never-fired rules that change no run (GuidedResult.unfired). */
export function guidedOutList(r: GuidedResult): RuleList {
  const drop = new Set(r.unfired.filter((u) => u.same).map((u) => u.index));
  return drop.size ? { ...r.final.list, rules: r.final.list.rules.filter((_, i) => !drop.has(i)) } : r.final.list;
}

/** A rule's identity in a diff: its JSON (both lists resolved for the team, as the search's are). */
const ruleKey = (r: RuleList["rules"][number]) => JSON.stringify(r);

/** The index pairs of a longest common subsequence of two key lists. */
function commonPairs(a: readonly string[], b: readonly string[]): [number, number][] {
  const len = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) (len[i] as number[])[j] = a[i] === b[j] ? ((len[i + 1] as number[])[j + 1] as number) + 1 : Math.max((len[i + 1] as number[])[j] as number, (len[i] as number[])[j + 1] as number);
  const out: [number, number][] = [];
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (a[i] === b[j]) out.push([i++, j++]);
    else if (((len[i + 1] as number[])[j] as number) >= ((len[i] as number[])[j + 1] as number)) i++;
    else j++;
  }
  return out;
}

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

/** Where the rounds' partial lists go (GuidedOptions.out): beside --out, which takes only the final list. */
export const partialPath = (out: string) => `${out}.partial`;
/** Where an unconfirmed final list goes (GuidedResult.verify): beside --out, which it leaves as it was. */
export const unconfirmedPath = (out: string) => `${out}.unconfirmed`;

/**
 * Writes the final list in the examples' form (ruleListText), the input's description with how it was found appended,
 * to --out when the confirmation passed (or there was none), else beside it (unconfirmedPath, --out left as it was);
 * removes the rounds' partial list. Returns the path written.
 */
export function writeGuided(data: GameData, r: GuidedResult, out: string, file: string): string {
  const dropped = r.unfired.filter((u) => u.same).map((u) => u.index + 1);
  const v = r.verify;
  const found = `Found by efsim rules --guided from ${file}: ${n0(mean(r.final.dps))} sustained DPS over ${r.settings.seconds} s ${r.settings.player ? `under player ${r.settings.player.name}` : `at a ${r.settings.reaction} s reaction delay`} (${r.confirmSeeds} seeds; start ${n0(mean(r.start.dps))}${r.starts.length > 1 ? `; the mean of ${r.starts.join(" and ")}` : ""})${r.check ? `; on ${r.check.seeds} fresh seeds ${pm(r.check)}` : ""}${v ? `; ${v.confirmed ? "confirmed" : "not confirmed"} on ${v.seeds} seeds from ${v.first} ${pm(v)}` : ""}${r.checks && !r.checks.pass ? "; fails the example checks more often than the input list" : ""}; complexity ${r.final.learn.complexity}${dropped.length ? `; its never-fired rule${dropped.length === 1 ? "" : "s"} ${dropped.join(", ")} left out (the same runs without)` : ""}.`;
  const path = (v && !v.confirmed) || (r.checks && !r.checks.pass) ? unconfirmedPath(out) : out;
  writeFileSync(path, ruleListText(data, guidedOutList(r), [r.start.list.description, found].filter(Boolean).join(" ")));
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
  /** Per list, in the given order: the objective's mean, each start's mean, and the paired change against the best list. */
  readonly rows: readonly { readonly file: string; readonly mean: number; readonly perStart: readonly number[]; readonly gain: number; readonly se: number }[];
  /** The index of the list with the highest objective. */
  readonly best: number;
}

/**
 * Several start lists' searches compared (round 71, the si-mimino-rossi-endmin-team report point 3: a search from the
 * hand list reached a local optimum 9% below one from another start): each list (a search's guidedOutList, or its
 * input list where it kept nothing) played on every start of the searches (guidedStarts, the same options) on `seeds`
 * seeds from COMPARE_SEED, which no search played, paired against the best by the objective.
 */
export async function compareGuided(data: GameData, scenario: Omit<TimelineScenario, "rotation">, lists: readonly { readonly file: string; readonly list: RuleList }[], o: GuidedOptions & { readonly seeds?: number } = {}): Promise<GuidedComparison> {
  const objective: GuidedObjective = o.also ? (o.objective ?? "mean") : "first";
  const starts = guidedStarts(scenario, o, objective);
  const { settings } = playSettings(data, scenario, playOptionsOf(o));
  const K = o.seeds ?? VERIFY_SEEDS;
  o.progress?.(`compare: ${lists.length} final lists on ${K} seeds from ${COMPARE_SEED} on ${starts.length} start${starts.length === 1 ? "" : "s"}`);
  const team = scenario.team.map((b) => b.operator);
  const r = await commandPool(data, settings.workers).run(lists.flatMap((l) => starts.flatMap((st) => seedJobs(st.scenario, resolveRuleList(data, team, l.list), settings, K, {}, COMPARE_SEED))));
  const played: Played[] = lists.map((_, i) => starts.map((_, s) => r.slice((i * starts.length + s) * K, (i * starts.length + s + 1) * K)));
  const obj = played.map((p) => objectiveOf(p));
  const means = obj.map(mean);
  const best = means.indexOf(Math.max(...means));
  const rows = lists.map((l, i) => ({ file: l.file, mean: means[i] as number, perStart: (played[i] as Played).map((rs) => mean(rs.map((x) => x.sustainedDps))), ...pairedGain(obj[best] as number[], obj[i] as number[]) }));
  return { seeds: K, first: COMPARE_SEED, starts: starts.map((s) => s.label), rows, best };
}

/** compareGuided's report: a row per list, the objective, each start's mean (the best per start marked) and the change against the best. */
export function formatComparison(c: GuidedComparison): string[] {
  const bestAt = c.starts.map((_, s) => c.rows.reduce((b, r, i) => ((r.perStart[s] ?? 0) > ((c.rows[b] as GuidedComparison["rows"][number]).perStart[s] ?? 0) ? i : b), 0));
  const rows = c.rows.map((r, i) => [`${i === c.best ? "* " : "  "}${r.file}`, n0(r.mean), ...r.perStart.map((x, s) => `${n0(x)}${bestAt[s] === i ? " *" : ""}`), i === c.best ? "best" : pm(r)]);
  return [
    `The searches' final lists on ${c.seeds} seeds from ${c.first} (no search played them)${c.starts.length > 1 ? `, by the mean over ${c.starts.length} starts` : ""}; * the best list, and the best on each start:`,
    table(["list", "objective", ...c.starts, "vs best"], rows, ["l", "r", ...c.starts.map(() => "r" as const), "r"]),
  ];
}
