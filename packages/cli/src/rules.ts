// efsim rules: play a rule-based rotation (engine policy.ts) over a long fight and report its DPS, spread,
// robustness to the reaction delay, which rules fired and how learnable it is.

import { readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { Ajv2020 } from "ajv/dist/2020.js";
import {
  EngineError,
  FPS,
  POLICY_CUE_RANKS,
  POLICY_JITTER,
  POLICY_REACTION_SECONDS,
  checkProblems,
  critTriggers,
  cueCost,
  ruleCost,
  cueSigns,
  describeCue,
  describeRule,
  distributionCritMode,
  describeStep,
  learnability,
  policyDistribution,
  resolveRuleList,
  rulesFight,
  sourceLabel,
  startsObjective,
  type GameData,
  type Learnability,
  type PlayerProfile,
  type PolicyCue,
  type PolicyRun,
  type ResolvedRuleList,
  type RuleList,
  type DpsDistribution,
  type TimelineScenario,
} from "@efsim/engine";
import { Unsupported, controlledAttackSp, spIncomeTotal, type ContributionReport } from "@efsim/lean";
import { num, pct, signedPct, table } from "./format.ts";
import { alternatives, gainText, holds, underAssume, verdict } from "./assume.ts";
import { zeroCompanion } from "./companion.ts";
import { paired } from "./diagnose.ts";
import { CorePlayer, STAGGER_STARTS, cutsOf, fightWords, startOf, usualSeconds, type Asked, type ListRun } from "./ruleruns.ts";
import { codeProvenance } from "./provenance.ts";
import { playerWords } from "./player.ts";
import { scenarioFile } from "./simulate.ts";

/** What plays the lists, in a report's head: the player profile, or the uniform reaction delay. */
const playWords = (player: PlayerProfile | undefined, reaction: number) => (player ? playerWords(player) : `reaction ${reaction} s ± ${POLICY_JITTER * 100}%`);

export const verdictWords = (m: { readonly gain: number; readonly se: number }) => ({ gain: "a gain beyond twice its standard error", loss: "a loss beyond twice its standard error", noise: "within the noise" })[verdict(m)];
/**
 * A paired change in `--compare`'s words, "+1.20% ± 0.40 (a gain beyond twice its standard error)": scripts/team-ab.ts's
 * paired rows read the same (round 60, the round-59-rule-driver report point 1).
 */
export const pairedText = (m: { readonly gain: number; readonly se: number }) => `${gainText(m)} (${Number.isFinite(m.se) ? verdictWords(m) : "one seed settles nothing"})`;
const describeLearn = (l: Learnability) => `complexity ${l.complexity}`;

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

/** A rule list file, `<ref>:<path>` as it was at a commit, checked against schemas/rules.schema.json (operators still by ID or name: resolveRuleList). */
export function readRuleList(file: string): RuleList {
  return checkedRuleList(JSON.parse(readFileSync(scenarioFile(file), "utf8")), file);
}

let listCheck: ((raw: unknown) => string | null) | null = null;

/** A rule list, however it was written, once the schema has passed it; `where` begins the refusal. */
export function checkedRuleList(raw: unknown, where: string): RuleList {
  if (!listCheck) {
    const ajv = new Ajv2020({ allErrors: true, strict: true });
    const validate = ajv.compile(JSON.parse(readFileSync(join(ROOT, "schemas", "rules.schema.json"), "utf8")) as object);
    listCheck = (list) => (validate(list) ? null : ajv.errorsText(validate.errors));
  }
  const problem = listCheck(raw);
  if (problem) throw new Error(`${where}: ${problem}`);
  return raw as RuleList;
}

/**
 * A rule list file read, checked against the schema and resolved for a team (round 26, the Kay-pickups report point 2:
 * readRuleList returns names as written, and playRules threw "Liino has no battle skill" until resolveRuleList ran):
 * the engine's input for playRules, in one call. `team`: operator ids, or a scenario's builds.
 */
export function readRules(file: string, data: GameData, team: readonly (string | { readonly operator: string })[]): ResolvedRuleList {
  return resolveRuleList(data, team.map((b) => (typeof b === "string" ? b : b.operator)), readRuleList(file));
}

/** A JSON value on one line, as the examples write it: `{"a": 1, "b": [2, 3]}`. */
const oneLine = (v: unknown): string =>
  Array.isArray(v) ? `[${v.map(oneLine).join(", ")}]` : v !== null && typeof v === "object" ? `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${oneLine(x)}`).join(", ")}}` : JSON.stringify(v);

/**
 * A rules list as the examples write it (round 60, the round-57-teams report point 2: the searches' `--out` wrote
 * operator ids, a `do` array for every rule and one line per JSON token, and each example was translated by hand):
 * operators by name, a bare `do` for one press, the opener on one line, one rule (and one set) per line. `description`
 * replaces the list's own; `file`: where it is to stand, by which its schema is found (none: beside the example teams).
 * It reads back (readRuleList, resolveRuleList) to the same list.
 */
export function ruleListText(data: GameData, list: RuleList, description = list.description, file?: string): string {
  const named = (v: unknown): unknown => {
    if (typeof v === "string") return data.operators[v]?.name ?? v;
    if (Array.isArray(v)) return v.map(named);
    if (v !== null && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, named(x)]));
    return v;
  };
  const rule = (r: RuleList["rules"][number]) => {
    const steps = Array.isArray(r.do) ? r.do : [r.do];
    return oneLine(named({ when: r.when, do: steps.length === 1 ? steps[0] : steps, ...(r.note !== undefined ? { note: r.note } : {}), ...(r.set !== undefined ? { set: r.set } : {}) }));
  };
  const schema = file === undefined ? "../schemas/rules.schema.json" : relative(dirname(resolve(file)), join(ROOT, "schemas", "rules.schema.json"));
  const fields = [
    `  "$schema": ${JSON.stringify(schema.split(sep).join("/"))}`,
    ...(description !== undefined ? [`  "description": ${JSON.stringify(description)}`] : []),
    ...(list.filler !== undefined ? [`  "filler": ${JSON.stringify(list.filler)}`] : []),
    // The sets before the opener, on one line while they fit, as the examples write them.
    ...(list.sets?.length ? [oneLine(named(list.sets)).length <= 110 ? `  "sets": ${oneLine(named(list.sets))}` : `  "sets": [\n${list.sets.map((s) => `    ${oneLine(named(s))}`).join(",\n")}\n  ]`] : []),
    `  "opener": ${oneLine(named(list.opener))}`,
    `  "rules": [\n${list.rules.map((r) => `    ${rule(r)}`).join(",\n")}\n  ]`,
  ];
  return `{\n${fields.join(",\n")}\n}\n`;
}

/** A rules list in the examples' form as a file; `description` as ruleListText's. */
export function writeRuleList(data: GameData, file: string, list: RuleList, description = list.description): void {
  writeFileSync(file, ruleListText(data, list, description, file));
}

/** A list's description with how a search found it, "Found by efsim …", in the place of an earlier search's. */
export const foundText = (description: string | undefined, found: string): string =>
  [(description ?? "").replace(/\s*Found by efsim (?:rules --guided|gear-loop) .*?\.(?=\s+[A-Z]|$)/gs, "").trim(), found].filter(Boolean).join(" ");

export interface RulesOptions {
  /** Fight length in seconds (default ruleruns.ts usualSeconds). */
  readonly seconds?: number;
  /** A fight is over with the first Stagger, `seconds` long where there is none. */
  readonly toStagger?: boolean;
  readonly reactionSeconds?: number;
  /** The player profile (`--player`, player.ts readPlayer; absent: `tight`, the one `reactionSeconds` delay). */
  readonly player?: PlayerProfile;
  /** Reaction-delay seeds (1…k; default REPORT_SEEDS). */
  readonly seeds?: number;
  /** Another list to compare with: the paired gain ± standard error on the usual seeds and on fresh ones. */
  readonly compare?: { readonly list: RuleList; readonly file: string };
  /** The first reaction-delay seed of the report (default 1; 1001: fresh seeds, never the ones a list was judged on). */
  readonly firstSeed?: number;
  /** Fresh seeds (1001…) of the comparison (default 32; 0: none). */
  readonly fresh?: number;
  /**
   * A second start of the fight (the team's zero-energy companion): the list's DPS there and the mean of the two
   * starts too, and a comparison's verdict is the objective across starts (the mean of the two starts' DPS per
   * seed: docs/design/rules.md "The objective across starts"), with each start's own gain beside it.
   */
  readonly also?: { readonly scenario: TimelineScenario; readonly label: string };
  /** Whether the result holds under each other reading of the team's kits' open assumptions (assume.ts). */
  readonly assumptions?: boolean;
  /** The report as one JSON line, a RulesRecord, in place of the text (the plain report only: no comparison). */
  readonly json?: boolean;
  /** Also the damage per operator and skill kind over the seeds (kindRows; RulesRecord.byKind has it always). */
  readonly byKind?: boolean;
  /** Also the contribution report over the seeds (contributionRecord; in RulesRecord.contribution with --json). */
  readonly contribution?: boolean;
  readonly progress?: (line: string) => void;
}

/** A report's seeds by default: what plays in two or three seconds. */
export const REPORT_SEEDS = 48;
/** Of a report's runs, how many get the example checks: on some teams they take several times the run itself. */
const REPORT_CHECKED = 10;

/** Fresh seeds of a comparison: 1001… (never the seeds a list was found or judged on). */
export const FRESH_SEED = 1001;

/** One run's numbers for the report (the first seed's: fired counts, per minute, given up, shares). */
interface EvalRun {
  readonly fired: readonly number[];
  readonly perOperator: Readonly<Record<string, number>>;
  readonly total: number;
  readonly byMinute: readonly number[];
  readonly givenUp: ListRun["givenUp"];
  readonly openerEnd: number;
}

/** A list's fights up to the end of the first Stagger: when that is and what falls in it, over the seeds that have one. */
interface StaggerRecord {
  /** Of how many seeds. */
  readonly fights: number;
  /** The mean frames of its start and its end, and the spread of its start. */
  readonly from: number;
  readonly to: number;
  readonly fromSd: number;
  /** Its share of these fights' damage, in all and by whose hits. */
  readonly share: number;
  readonly perOperator: Readonly<Record<string, number>>;
  /** The mean DPS of the fights begun with so much SP more than usual. */
  readonly startingWith: readonly { readonly sp: number; readonly dps: number }[];
  /** The same list's mean DPS in fights of other lengths (seconds), which a Stagger doesn't end. */
  readonly inFightsOf: readonly { readonly seconds: number; readonly dps: number }[];
}

/** Beside the DPS up to the first Stagger's end: about as long, whenever that comes, and as long as the other lists' fights. */
const BESIDE_STAGGER = [65, 300];

interface Evaluation {
  readonly list: RuleList;
  readonly learn: Learnability;
  /** The first reaction-delay seed (RulesOptions.firstSeed). */
  readonly firstSeed: number;
  /** Seed 1 at the default delay, expected crits: fired counts, per minute, the reference comparison. */
  readonly run: EvalRun;
  /** DPS per seed at the default delay (expected crits). */
  readonly dps: readonly number[];
  /** The runs' mean length in frames, and where the first Stagger ends them, that (null: none had one). */
  readonly frames: number;
  readonly stagger?: StaggerRecord | null;
  /**
   * DPS as a distribution over the seeds' delays and each hit's crit (policyDistribution: the runs' crit
   * spread from each hit's chance, combined by the law of total variance; with crit-triggered effects in the team the
   * crits they read are rolled, seeded with the delay's seed).
   */
  readonly distribution: DpsDistribution;
  readonly critNote?: string;
  /** Mean DPS on the same seeds at delay 0, as the runs play (dps) and at twice the uniform delay. */
  readonly robust: { readonly bot: number; readonly normal: number; readonly slow: number };
  readonly first60: readonly number[];
  readonly totals: readonly number[];
  /** The example checks on the first REPORT_CHECKED seeds' runs at the default delay. */
  readonly checks: ChecksRecord;
  /** Each seed's damage per operator and skill kind over the whole fight (PolicyRun.byKind). */
  readonly byKind: readonly PolicyRun["byKind"][];
  /** Each seed's contribution report; null: not asked. */
  readonly contribution: readonly ContributionReport[] | null;
  /** Each seed's damage per operator (PolicyRun.perOperator). */
  readonly perOperator: readonly PolicyRun["perOperator"][];
  /** What the bars hold at the start of these runs, and the same seeds from the fight's second start (RulesOptions.also). */
  readonly from: string;
  readonly second: { readonly from: string; readonly dps: readonly number[] } | null;
}

const mean = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sd = (xs: readonly number[]) => {
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / xs.length);
};

/** The example checks' verdict on some runs (engine CutUltimate): failing runs of how many, and the problems in words (checkProblems). */
export interface ChecksRecord {
  readonly runs: number;
  readonly failing: number;
  readonly problems: readonly { readonly text: string; readonly runs: number }[];
}
const checksRecord = (data: GameData, runs: readonly ListRun[]): ChecksRecord => {
  const failing = runs.map(cutsOf).filter((cuts) => cuts.length > 0);
  return { runs: runs.length, failing: failing.length, problems: checkProblems(data, failing) };
};
/** A ChecksRecord in words: "pass (5 runs)", or the failing runs and each problem. */
export const checksText = (c: ChecksRecord): string =>
  c.failing === 0 ? `pass (${c.runs} run${c.runs === 1 ? "" : "s"})` : `${c.failing} of ${c.runs} runs fail: ${c.problems.map((p) => `${p.text} (${p.runs} run${p.runs === 1 ? "" : "s"})`).join("; ")}`;
/**
 * The plain report's checks line's head (scripts/team-ab.ts normalized leaves it out: it describes the list, not the
 * fight). The line names ruleruns.ts exampleChecks, never the test file that holds the example lists to them
 * (round 73, the round-72-rules-tools report point 2: a printed test path kept the file from a split).
 */
export const CHECKS_HEAD = "Example checks (";
const CHECKED = "no press cuts its operator's own ultimate short; every example list passes them on exampleChecks' runs";

/** What a fight's ultimate bars hold at its start, in words. */
function startWords({ team, startEnergy = {} }: Pick<TimelineScenario, "team" | "startEnergy">): string {
  const bars = team.map((b) => startEnergy[b.operator] ?? 0);
  if (bars.every((x) => x === "full")) return "from full ultimate bars";
  return bars.every((x) => x === 0) ? "from empty ultimate bars" : "from the scenario's own ultimate bars";
}

/** The runs a report of a list is made of: as asked, by a player twice as slow, by a bot, and from the fight's `second` start. */
function evaluate(data: GameData, core: CorePlayer, asked: Asked, second: TimelineScenario | null): Evaluation {
  const { scenario, list, seeds, firstSeed, reactionSeconds } = asked;
  const triggers = distributionCritMode(data, scenario) === "distribution" ? critTriggers(data, scenario) : [];
  // The slow player and the bot on the same seeds and crit mode (the bot too: a kit's rolls and the enemy's attacks differ by seed).
  const usual = { scenario, list, seeds, firstSeed };
  const runs = core.runs({ ...asked, record: true, checked: REPORT_CHECKED });
  const slow = core.runs({ ...usual, reactionSeconds: reactionSeconds * 2 });
  const bot = core.runs({ ...usual, reactionSeconds: 0 });
  const there = second ? core.runs({ ...asked, scenario: second }) : [];
  const recorded = runs.map((r) => r.recorded as NonNullable<ListRun["recorded"]>);
  const first = runs[0] as ListRun;
  const dps = runs.map((r) => r.dps);
  const contribution = runs.flatMap((r) => r.contribution ?? []);
  return {
    list,
    learn: learnability(list),
    firstSeed,
    run: { ...first, byMinute: recorded[0]?.byMinute ?? [] },
    dps,
    frames: mean(runs.map((r) => r.frames)),
    ...(core.toStagger ? { stagger: staggerRecord(data, runs, asked) } : {}),
    distribution: policyDistribution(recorded.map((r) => r.moments)),
    ...(triggers.length ? { critNote: `crit-triggered effects (${triggers.join(", ")}): the crits they read are rolled, seeded with the delay's seed` } : {}),
    robust: { bot: mean(bot.map((r) => r.dps)), normal: mean(dps), slow: mean(slow.map((r) => r.dps)) },
    first60: recorded.map((r) => r.first60),
    totals: runs.map((r) => r.total),
    checks: checksRecord(data, runs.slice(0, REPORT_CHECKED)),
    byKind: runs.map((r) => r.byKind),
    contribution: contribution.length > 0 ? contribution : null,
    perOperator: runs.map((r) => r.perOperator),
    from: startWords(scenario),
    second: second && { from: startWords(second), dps: there.map((r) => r.dps) },
  };
}

function staggerRecord(data: GameData, runs: readonly ListRun[], asked: Asked): StaggerRecord | null {
  const ended = runs.flatMap(({ frames, total, recorded }) => (recorded?.stagger ? [{ frames, total, ...recorded.stagger }] : []));
  if (ended.length === 0) return null;
  const total = ended.reduce((sum, run) => sum + run.total, 0);
  const shareOf = (damage: (run: (typeof ended)[number]) => number) => ended.reduce((sum, run) => sum + damage(run), 0) / total;
  const core = new CorePlayer(data);
  return {
    fights: ended.length,
    from: mean(ended.map(({ from }) => from)),
    to: mean(ended.map(({ frames }) => frames)),
    fromSd: sd(ended.map(({ from }) => from)),
    share: shareOf(({ damage }) => damage),
    perOperator: Object.fromEntries(asked.scenario.team.map(({ operator }) => [operator, shareOf(({ perOperator }) => perOperator[operator] ?? 0)])),
    startingWith: STAGGER_STARTS.flatMap((sp, start) => {
      const its = runs.filter((_, i) => startOf(asked.firstSeed + i) === start);
      return its.length > 0 ? [{ sp, dps: mean(its.map(({ dps }) => dps)) }] : [];
    }),
    inFightsOf: BESIDE_STAGGER.map((seconds) => ({ seconds, dps: mean(core.runs({ ...asked, scenario: rulesFight(asked.scenario, seconds), contribution: false }).map(({ dps }) => dps)) })),
  };
}

function staggerLines(data: GameData, { dps, frames, stagger }: Evaluation): string[] {
  if (stagger === undefined) return [];
  if (stagger === null) return ["The first Stagger: none in any of these fights, so this DPS is the whole fights'."];
  const at = (frame: number) => `${(frame / FPS).toFixed(1)} s`;
  const whose = Object.entries(stagger.perOperator).sort((a, b) => b[1] - a[1]).map(([op, share]) => `${data.operators[op]?.name ?? op} ${pct(share)}`);
  return [
    `The first Stagger: from ${at(stagger.from)} (sd ${at(stagger.fromSd)}) to ${at(stagger.to)}${stagger.fights < dps.length ? `, in ${stagger.fights} of ${dps.length} fights` : ""}: ${pct((stagger.to - stagger.from) / stagger.to)} of the time and ${pct(stagger.share)} of the damage (${whose.join(", ")})`,
    `  the fights take ${at(frames)}; the same list ${stagger.inFightsOf.map((x) => `in a ${x.seconds} s fight: ${n0(x.dps)}`).join(", ")} (what a list wins up to there it can lose afterwards)`,
    `  by the SP the fight begins with: ${stagger.startingWith.map(({ sp, dps: its }) => `${sp === 0 ? "as usual" : sp > 0 ? `${sp} more` : `${-sp} less`} ${n0(its)}`).join(", ")} (far apart: a line-up that a small change in the fight undoes)`,
  ];
}

/** One operator's damage from one skill kind over the whole fight, over the seeds (RulesRecord.byKind). */
export interface KindRow {
  readonly operator: string;
  readonly name: string;
  /**
   * The skill kind of the casts its hits belong to, or for a hit no cast made what made it (PolicyRun.byKind; engine
   * sources.ts hitSource: `talent:<id>`, `weapon:<id>`, `gear:<id>`, `status:<status>`).
   */
  readonly kind: string;
  /** The kind in words (engine sources.ts sourceLabel: a weapon's, gear set's or talent hit's name). */
  readonly label: string;
  /** Mean damage over the seeds, and its standard error (the seeds' sd / √n). */
  readonly mean: number;
  readonly se: number;
  /** Its share of the team's mean whole-fight damage. */
  readonly share: number;
}

/** Per operator and skill kind, the mean damage over the seeds ± its standard error and share of the team's, largest first. */
export function kindRows(data: GameData, byKind: readonly PolicyRun["byKind"][], totals: readonly number[]): KindRow[] {
  const n = byKind.length;
  const keys = new Map<string, { operator: string; kind: string }>();
  for (const b of byKind) for (const [operator, ks] of Object.entries(b)) for (const kind of Object.keys(ks)) keys.set(`${operator} ${kind}`, { operator, kind });
  const team = mean(totals);
  const rows = [...keys.values()].map(({ operator, kind }) => {
    const xs = byKind.map((b) => b[operator]?.[kind] ?? 0);
    const m = mean(xs);
    const s = n > 1 ? Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (n - 1)) / Math.sqrt(n) : 0;
    return { operator, name: data.operators[operator]?.name ?? operator, kind, label: sourceLabel(data, operator, kind), mean: m, se: s, share: team > 0 ? m / team : 0 };
  });
  return rows.sort((a, b) => b.mean - a.mean);
}

/** What a table's damage is of: the fights' mean length and the words for it. */
interface Whole {
  readonly seconds: number;
  readonly damage: string;
}
const wholeOf = ({ frames, stagger }: Evaluation): Whole => {
  const seconds = frames / FPS;
  return { seconds, damage: stagger ? `the damage up to the first Stagger's end, ${seconds.toFixed(1)} s` : `the whole ${seconds} s fight's damage` };
};

/** `rules --by-kind`: the KindRow table, damage as DPS over the whole fight. */
function formatKinds(rows: readonly KindRow[], { seconds, damage }: Whole, seeds: number): string[] {
  return [
    `By operator and skill kind (${damage}, mean over ${seeds} seed${seeds === 1 ? "" : "s"} ± its standard error; a hit no cast made under what made it: the skill kind, talent, weapon or gear set of its kit trigger, or the status whose damage it is):`,
    table(
      ["operator", "kind", "DPS", "± se", "share"],
      rows.map((r) => [r.name, r.label, n0(r.mean / seconds), seText(r.se, seconds, seeds), pct(r.share)]),
      ["l", "l", "r", "r", "r"],
    ),
  ];
}

/** A mean over the seeds and its standard error (the seeds' sd with n − 1, / √n). */
function meanSe(xs: readonly number[]): { mean: number; se: number } {
  const n = xs.length;
  const m = mean(xs);
  return { mean: m, se: n > 1 ? Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (n - 1)) / Math.sqrt(n) : 0 };
}

/** One operator's whole-fight damage over the seeds (ContributionRecord.operators): its own hits' and what it is credited with. */
export interface ContributionOperatorRow {
  readonly operator: string;
  readonly name: string;
  /** Its own landings' damage (PolicyRun.perOperator), mean ± se and share of the team's. */
  readonly own: { readonly mean: number; readonly se: number; readonly share: number };
  /** Its credits of the per-landing split (ContributionReport.credits), before the shares: mean ± se and share. */
  readonly split: { readonly mean: number; readonly se: number; readonly share: number };
  /** What the SP share moves to it (+) or from it (−) (ContributionReport.spCredits), mean and share of the team's. */
  readonly spShare: { readonly mean: number; readonly share: number };
  /** The same of the energy share (ContributionReport.energyCredits). */
  readonly energyShare: { readonly mean: number; readonly share: number };
  /** Its credits after both shares (split + spShare + energyShare), mean ± se and share of the team's: what it is responsible for. */
  readonly contribution: { readonly mean: number; readonly se: number; readonly share: number };
  /** Of its credits, the part on its own landings and on teammates' (means). */
  readonly onOwn: number;
  readonly onTeammates: number;
}

/** An operator's SP from one source over the seeds, SP a second (SpRecord.skills, .refunds). */
export interface SpSourceRow {
  readonly operator: string;
  readonly name: string;
  /** SpGrant.source and its words (engine sources.ts). */
  readonly source: string;
  readonly label: string;
  readonly perSecond: number;
  /** Its share of the team's SP income (0 for a refund: not income). */
  readonly share: number;
}

/**
 * The team's SP over the seeds (ContributionRecord.sp; packages/lean SpIncome, docs/design/rules.md "The SP share"): SP a
 * second, means over the seeds.
 */
export interface SpRecord {
  /** The income: the common pool (regeneration, attack inputs) and the skill SP. */
  readonly income: number;
  readonly regenerated: number;
  /** Per operator, its attack inputs' SP (the controlled operator's; another's after a control change). */
  readonly attacks: readonly { readonly operator: string; readonly name: string; readonly perSecond: number }[];
  /** The common pool's share of the income (credited as the per-landing split put it). */
  readonly pool: number;
  readonly skills: readonly SpSourceRow[];
  /** Refunds, netted against their casts' cost: not income. */
  readonly refunds: readonly SpSourceRow[];
  /** The casts' SP cost, before their refunds, and the grants lost at the cap. */
  readonly spent: number;
  readonly overflow: number;
  /** The SP-funded landings' share of the team's damage (ContributionReport.funded). */
  readonly funded: number;
  /**
   * The controlled-operator effect (packages/lean controlledAttackSp: each operator controlled with nonstop basic attacks,
   * seed 1): its attack SP a second, the difference from the current controlled operator's, and that difference as a
   * share of the team's income. Null: the core can't play one of them.
   */
  readonly controlled: readonly { readonly operator: string; readonly name: string; readonly current: boolean; readonly perSecond: number; readonly difference: number; readonly share: number }[] | null;
}

/** Where the team's ultimate energy came from over the seeds (packages/lean EnergyIncome): shares of all the operators' together. */
export interface EnergyRecord {
  readonly start: number;
  readonly spentSp: number;
  readonly own: number;
  /** By giver, source and receiver, with its share of the receiver's own energy. */
  readonly raised: readonly { readonly operator: string; readonly name: string; readonly source: string; readonly label: string; readonly to: string; readonly toName: string; readonly share: number; readonly ofReceiver: number }[];
  /** The ultimates' own landings' share of the team's damage (ContributionReport.energyFunded). */
  readonly funded: number;
}

/** One operator's credit from one source over the seeds (ContributionRecord.sources), with the hitters it is on. */
export interface ContributionSourceRow {
  readonly operator: string;
  readonly name: string;
  /** ContributionCredit.source, and its words (engine sources.ts). */
  readonly source: string;
  readonly label: string;
  readonly mean: number;
  readonly se: number;
  readonly share: number;
  /** Per hitter whose landings it is part of (the operator's own included), the mean credit, largest first. */
  readonly on: readonly { readonly operator: string; readonly name: string; readonly mean: number }[];
}

/** The contribution report over the seeds (`rules --contribution`; RulesRecord.contribution). */
export interface ContributionRecord {
  readonly seeds: number;
  readonly operators: readonly ContributionOperatorRow[];
  readonly sources: readonly ContributionSourceRow[];
  /** The team's SP income and the controlled-operator effect (round 76). */
  readonly sp: SpRecord;
  readonly energy: EnergyRecord;
}

/** The SP record over the seeds' reports (SP a second), with the controlled-operator effect where it was computed. */
function spRecord(data: GameData, reports: readonly ContributionReport[], controlled?: { readonly operator: string; readonly rates: Readonly<Record<string, number>> }): SpRecord {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const perSecond = (f: (r: ContributionReport) => number) => mean(reports.map((r) => (r.sp.frames > 0 ? (f(r) * FPS) / r.sp.frames : 0)));
  const income = perSecond((r) => spIncomeTotal(r.sp));
  const share = (x: number) => (income > 0 ? x / income : 0);
  const rows = (pick: (r: ContributionReport) => readonly { operator: string; source: string; sp: number }[], isIncome: boolean): SpSourceRow[] => {
    const keys = new Map<string, { operator: string; source: string }>();
    for (const r of reports) for (const g of pick(r)) keys.set(`${g.operator}\u0000${g.source}`, { operator: g.operator, source: g.source });
    return [...keys.values()]
      .map(({ operator, source }) => {
        const v = perSecond((r) => pick(r).reduce((a, g) => a + (g.operator === operator && g.source === source ? g.sp : 0), 0));
        return { operator, name: name(operator), source, label: sourceLabel(data, operator, source), perSecond: v, share: isIncome ? share(v) : 0 };
      })
      .sort((a, b) => b.perSecond - a.perSecond);
  };
  const attackers = [...new Set(reports.flatMap((r) => Object.keys(r.sp.attacks)))];
  const attacks = attackers.map((op) => ({ operator: op, name: name(op), perSecond: perSecond((r) => r.sp.attacks[op] ?? 0) })).sort((a, b) => b.perSecond - a.perSecond);
  const regenerated = perSecond((r) => r.sp.regenerated);

  const current = controlled ? (controlled.rates[controlled.operator] ?? 0) : 0;
  return {
    income,
    regenerated,
    attacks,
    pool: share(regenerated + attacks.reduce((a, x) => a + x.perSecond, 0)),
    skills: rows((r) => r.sp.skills, true),
    refunds: rows((r) => r.sp.refunds, false),
    spent: perSecond((r) => r.sp.spent),
    overflow: perSecond((r) => r.sp.overflow),
    funded: mean(reports.map((r) => (r.total > 0 ? r.funded / r.total : 0))),
    controlled: controlled
      ? Object.entries(controlled.rates).map(([op, v]) => ({ operator: op, name: name(op), current: op === controlled.operator, perSecond: v, difference: v - current, share: share(v - current) })).sort((a, b) => b.perSecond - a.perSecond)
      : null,
  };
}

function energyRecord(data: GameData, reports: readonly ContributionReport[]): EnergyRecord {
  const name = (op: string) => data.operators[op]?.name ?? op;
  const sum = (xs: readonly number[]) => xs.reduce((a, x) => a + x, 0);
  const all = reports.flatMap((r) => r.energy);
  const [start, spentSp, own] = [sum(all.map((x) => x.start)), sum(all.map((x) => x.spentSp)), sum(all.map((x) => x.own))];
  const given = new Map<string, { operator: string; source: string; to: string; energy: number }>();
  for (const { operator: to, raised } of all) {
    for (const { operator, source, energy } of raised) {
      const key = `${operator}\u0000${source}\u0000${to}`;
      given.set(key, { operator, source, to, energy: (given.get(key)?.energy ?? 0) + energy });
    }
  }
  const raised = [...given.values()];
  const team = start + spentSp + own + sum(raised.map((x) => x.energy));
  const share = (x: number, of = team) => (of > 0 ? x / of : 0);
  const ofReceiver = (to: string) => sum(all.filter((x) => x.operator === to).map((x) => x.start + x.spentSp + x.own + sum(x.raised.map((y) => y.energy))));
  return {
    start: share(start),
    spentSp: share(spentSp),
    own: share(own),
    raised: raised.map(({ operator, source, to, energy }) => ({ operator, name: name(operator), source, label: sourceLabel(data, operator, source), to, toName: name(to), share: share(energy), ofReceiver: share(energy, ofReceiver(to)) })).sort((a, b) => b.share - a.share),
    funded: mean(reports.map((r) => (r.total > 0 ? r.energyFunded / r.total : 0))),
  };
}

/**
 * The seeds' contribution reports as means ± their standard errors, per operator (its split, SP and energy shares and
 * credits after them) and per (operator, source), the shares' sources included; `controlled`: the controlled operator and
 * controlledAttackSp's rates, for SpRecord.controlled.
 */
export function contributionRecord(data: GameData, reports: readonly ContributionReport[], perOperator: readonly PolicyRun["perOperator"][], controlled?: { readonly operator: string; readonly rates: Readonly<Record<string, number>> }): ContributionRecord {
  const n = reports.length;
  const team = mean(reports.map((r) => r.total));
  const name = (op: string) => data.operators[op]?.name ?? op;
  const all = (r: ContributionReport) => [...r.credits, ...r.spCredits, ...r.energyCredits];
  const ops = [...new Set([...perOperator.flatMap((p) => Object.keys(p)), ...reports.flatMap((r) => all(r).map((c) => c.operator))])];
  const of = (share: { mean: number }) => (team > 0 ? share.mean / team : 0);
  const operators = ops.map((op): ContributionOperatorRow => {
    const own = meanSe(perOperator.map((p) => p[op] ?? 0));
    const split = meanSe(reports.map((r) => r.credits.reduce((a, c) => a + (c.operator === op ? c.damage : 0), 0)));
    const [spShare, energyShare] = [
      mean(reports.map((r) => r.spCredits.reduce((a, c) => a + (c.operator === op ? c.damage : 0), 0))),
      mean(reports.map((r) => r.energyCredits.reduce((a, c) => a + (c.operator === op ? c.damage : 0), 0))),
    ];
    const credit = meanSe(reports.map((r) => all(r).reduce((a, c) => a + (c.operator === op ? c.damage : 0), 0)));
    const onOwn = mean(reports.map((r) => all(r).reduce((a, c) => a + (c.operator === op && c.hitter === op ? c.damage : 0), 0)));
    return { operator: op, name: name(op), own: { ...own, share: of(own) }, split: { ...split, share: of(split) }, spShare: { mean: spShare, share: of({ mean: spShare }) }, energyShare: { mean: energyShare, share: of({ mean: energyShare }) }, contribution: { ...credit, share: of(credit) }, onOwn, onTeammates: credit.mean - onOwn };
  }).sort((a, b) => b.contribution.mean - a.contribution.mean);
  const keys = new Map<string, { operator: string; source: string }>();
  for (const r of reports) for (const c of all(r)) keys.set(`${c.operator}\u0000${c.source}`, { operator: c.operator, source: c.source });
  const sources = [...keys.values()].map(({ operator, source }): ContributionSourceRow => {
    const m = meanSe(reports.map((r) => all(r).reduce((a, c) => a + (c.operator === operator && c.source === source ? c.damage : 0), 0)));
    const hitters = new Map<string, number>();
    for (const r of reports) for (const c of all(r)) if (c.operator === operator && c.source === source) hitters.set(c.hitter, (hitters.get(c.hitter) ?? 0) + c.damage / n);
    const on = [...hitters].sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).map(([op, d]) => ({ operator: op, name: name(op), mean: d }));
    return { operator, name: name(operator), source, label: sourceLabel(data, operator, source), ...m, share: team > 0 ? m.mean / team : 0, on };
  }).sort((a, b) => b.mean - a.mean);
  return { seeds: n, operators, sources, sp: spRecord(data, reports, controlled), energy: energyRecord(data, reports) };
}

/** Sources below this share of the team's damage are summed per operator in `rules --contribution`'s source table. */
const CONTRIBUTION_ROW_MIN = 0.001;

/** `rules --contribution`: per operator its own damage against what it is responsible for, then where that comes from. */
function formatContribution(c: ContributionRecord, { seconds, damage }: Whole): string[] {
  const s = c.seeds === 1 ? "" : "s";
  const lines = [
    `Contribution (${damage}, mean over ${c.seeds} seed${s} ± its standard error; docs/design/rules.md "The contribution report"):`,
    `Split: each hit's damage is shared between whoever hit and whoever's buffs, debuffs, statuses and Stagger raised it. This is exact.`,
    `SP share and energy share: estimates over the whole fight. If someone's skills gave 16% of the team's SP, they get 16% of the damage of the skills that cost SP, and the operators that had it give up as much. The same with the energy of each operator's ultimates.`,
    table(
      ["operator", "own DPS", "own share", "split share", "SP share", "energy share", "credited DPS", "± se", "share", "on own hits", "on teammates' hits"],
      c.operators.map((r) => [r.name, n0(r.own.mean / seconds), pct(r.own.share), pct(r.split.share), signedPoints(r.spShare.share), signedPoints(r.energyShare.share), n0(r.contribution.mean / seconds), seText(r.contribution.se, seconds, c.seeds), pct(r.contribution.share), n0(r.onOwn / seconds), n0(r.onTeammates / seconds)]),
      ["l", "r", "r", "r", "r", "r", "r", "r", "r", "r", "r"],
    ),
    "",
    ...formatSp(c.sp),
    energyLine(c.energy),
    "",
    `Contribution by source (each source at least ${pct(CONTRIBUTION_ROW_MIN)} of the team's damage either way; on: whose landings it is part of):`,
  ];
  const rows: string[][] = [];
  for (const op of c.operators) {
    const mine = c.sources.filter((r) => r.operator === op.operator);
    const big = mine.filter((r) => Math.abs(r.share) >= CONTRIBUTION_ROW_MIN);
    const small = mine.filter((r) => Math.abs(r.share) < CONTRIBUTION_ROW_MIN);
    for (const r of big) {
      const on = r.on.length === 1 && r.on[0]?.operator === r.operator ? "own" : r.on.filter((h) => h.mean !== 0).map((h) => `${h.operator === r.operator ? "own" : h.name} ${pct(r.mean !== 0 ? h.mean / r.mean : 0)}`).join(", ");
      rows.push([r.name, r.label, n0(r.mean / seconds), seText(r.se, seconds, c.seeds), pct(r.share), on]);
    }
    if (small.length) {
      const d = small.reduce((a, r) => a + r.mean, 0);
      rows.push([op.name, `${small.length} smaller source${small.length === 1 ? "" : "s"}`, n0(d / seconds), "", pct(op.contribution.mean > 0 ? (d / op.contribution.mean) * op.contribution.share : 0), ""]);
    }
  }
  lines.push(table(["operator", "source", "DPS", "± se", "share", "on"], rows, ["l", "l", "r", "r", "r", "l"]));
  return lines;
}

/** A share as signed percentage points, "+0.4 pp", "−1.2 pp", "0 pp". */
const signedPoints = (x: number) => (Math.abs(x) < 5e-4 ? "0 pp" : `${x > 0 ? "+" : "−"}${num(Math.abs(x) * 100, 1)} pp`);
const sp2 = (x: number) => num(x, 2);

/** `rules --contribution`'s SP lines (SpRecord): the income by kind and source, the refunds, the controlled-operator effect. */
function formatSp(sp: SpRecord): string[] {
  const skill = sp.skills.reduce((a, r) => a + r.perSecond, 0);
  const refunds = sp.refunds.reduce((a, r) => a + r.perSecond, 0);
  const attacks = sp.attacks.map((a) => `${a.name}'s attacks ${sp2(a.perSecond)}`);
  const lines = [
    `SP income (SP a second, mean over the seeds): ${sp2(sp.income)}. The common pool ${sp2(sp.income * sp.pool)} (${pct(sp.pool)}) is everyone's and moves nothing: regeneration ${sp2(sp.regenerated)}${attacks.length ? `, ${attacks.join(", ")}` : ""}. Skill SP ${sp2(skill)} (${pct(sp.income > 0 ? skill / sp.income : 0)})${sp.skills.length ? `: ${sp.skills.map((r) => `${r.name} ${r.label} ${sp2(r.perSecond)} (${pct(r.share)})`).join(", ")}` : ""}.`,
    `SP a skill gave back of its own cost, which counts as a cheaper skill and not as income: ${sp.refunds.length ? sp.refunds.map((r) => `${r.name} ${r.label} ${sp2(r.perSecond)}`).join(", ") : "none"}. Spent ${sp2(sp.spent)}${refunds > 0 ? ` (${sp2(sp.spent - refunds)} without what came back)` : ""}; lost at the cap ${sp2(sp.overflow)}.`,
    `The hits of the skills that cost SP are ${pct(sp.funded)} of the team's damage; ${pct(sp.income > 0 ? skill / sp.income : 0)} of that goes to whoever's skills gave the SP (the SP share column).`,
  ];
  if (sp.controlled) {
    lines.push(
      `Controlled operator (each controlled with nonstop basic attacks, seed 1; its attacks' SP a second, against the current one's, and that difference as a share of this income): ${sp.controlled.map((r) => (r.current ? `${r.name} ${sp2(r.perSecond)} (controlled)` : `${r.name} ${sp2(r.perSecond)} (${r.difference >= 0 ? "+" : "−"}${sp2(Math.abs(r.difference))}, ${r.difference >= 0 ? "+" : "−"}${pct(Math.abs(r.share))})`)).join(", ")}. Credited to the whole team: a player's choice, not a skill's.`,
    );
  }
  return lines;
}

function energyLine({ start, spentSp, own, raised, funded }: EnergyRecord): string {
  const buffs = [...new Set(raised.map((r) => `${r.name}'s ${r.label}`))];
  const given = buffs.map((buff) => {
    const to = raised.filter((r) => `${r.name}'s ${r.label}` === buff);
    return `${pct(to.reduce((a, r) => a + r.share, 0))} from ${buff} (${to.map((r) => `${pct(r.ofReceiver)} of ${r.toName}'s`).join(", ")})`;
  });
  return `Ultimate energy, all operators together: ${pct(spentSp)} came with the SP the team spent, the same whoever casts; ${pct(own)} from each operator's own hits and talents; ${pct(start)} was there at the start; ${given.length ? given.join(", ") : "none came from a teammate"}. The ultimates' own hits are ${pct(funded)} of the team's damage; the part of an operator's energy that a teammate gave is the part of their ultimates' damage that goes to that teammate (the energy share column).`;
}

const n0 = (x: number) => num(Math.round(x), 0);
/**
 * A list's objective over its seeds as a team page quotes it, "68,084 ± 412": the mean and its standard error (the
 * per-seed values' sd ÷ √seeds; round 72, the round-71-rossi-combo-ultimate report point 5: the table gave a bare mean,
 * and a page's "± …" had to be computed from --json).
 */
export const objectiveText = (xs: readonly number[]): string => (xs.length > 1 ? `${n0(mean(xs))} ± ${n0((sd(xs) * Math.sqrt(xs.length / (xs.length - 1))) / Math.sqrt(xs.length))}` : n0(mean(xs)));
/** A table's "± se" of a DPS; nothing where one seed has none. */
const seText = (se: number, seconds: number, seeds: number): string => (seeds > 1 ? n0(se / seconds) : "");
const RANK_WORDS: Readonly<Record<number, string>> = { 0: "none", 1: "a combo lighting up", 2: "SP or Typhoeus's arrows / Signs", 3: "the enemy's statuses or an operator's visible state", 4: "an ultimate ready (or how many are)", 5: "counting Final Strikes or reading an ultimate's gauge", 6: "a combo's cooldown", 7: "a timer in the head" };

/** The list in the player's words: opener, numbered rules (with their cue cost), filler. */
export function describeRuleList(data: GameData, list: RuleList, fired?: readonly number[]): string[] {
  const lines = [`Opener: ${list.opener.length ? list.opener.map((s) => describeStep(data, s)).join(", then ") : "none"}`];
  // A visible state's sign on screen (engine cueSigns: the kit's `visible.why`), under the set or rule that reads it.
  const seen = (cue: PolicyCue, indent: string) => cueSigns(data, cue).map((s) => `${indent}seen as: ${s}`);
  for (const s of list.sets ?? []) lines.push(`Set ${s.name}: its rules are read only while ${describeCue(data, s.when)} [cue cost ${cueCost(s.when).cost}, once]`, ...seen(s.when, "  "));
  list.rules.forEach((r, i) => {
    const c = ruleCost(r);
    lines.push(`  ${i + 1}. ${describeRule(data, r, list.sets)}  [cue cost ${c.cost}${fired ? `; fired ${fired[i]}×` : ""}]`, ...seen(r.when, " ".repeat(`  ${i + 1}. `.length)));
  });
  lines.push(`Otherwise: ${list.filler === "dive" ? "dive (jump attacks)" : "basic attacks"} with the controlled operator.`);
  return lines;
}

function learnLine(l: Learnability): string {
  return `opener ${l.openerSteps} press${l.openerSteps === 1 ? "" : "es"}, ${l.rules} rules (${l.ruleSteps} presses), cue cost ${l.cueCost} (hardest: rank ${l.hardestRank}, ${RANK_WORDS[l.hardestRank]}), complexity ${l.complexity}`;
}

/** What a rule run left out, always said (round 102, the owner): the presses given up (seed 1) and the rules that never fired. */
export function skippedLine(data: GameData, run: Pick<Evaluation["run"], "givenUp" | "fired">): string {
  const g = run.givenUp[0];
  const never = run.fired.flatMap((n, i) => (n === 0 ? [i + 1] : []));
  const parts = [
    ...(g ? [`${run.givenUp.length} press${run.givenUp.length === 1 ? "" : "es"} given up, as ${run.givenUp.length === 1 ? "it" : "they"} couldn't start within the wait (first at ${(g.frame / FPS).toFixed(1)} s: ${describeStep(data, g.step)})`] : []),
    ...(never.length ? [`rule${never.length === 1 ? "" : "s"} ${never.join(", ")} never fired`] : []),
  ];
  return `Skipped (seed 1): ${parts.length ? parts.join("; ") : "nothing; every press started within its wait and every rule fired"}.`;
}

function formatEvaluation(data: GameData, e: Evaluation, reaction: number, reference: { total: number; seconds: number } | null, player?: PlayerProfile): string[] {
  const seeds = e.dps.length;
  const lines: string[] = [];
  lines.push(`Learnability: ${learnLine(e.learn)}`);
  lines.push(...describeRuleList(data, e.list, e.run.fired));
  lines.push("");
  lines.push(`DPS over the whole fight (${e.stagger === undefined ? `${e.frames / FPS} s` : "up to the end of the first Stagger"}, expected crits, ${seeds} seed${seeds === 1 ? "" : "s"} of the reaction delay${e.firstSeed === 1 ? "" : `, ${e.firstSeed}–${e.firstSeed + seeds - 1}`}) ${e.from}: ${objectiveText(e.dps)} (sd ${n0(sd(e.dps))}, ${n0(Math.min(...e.dps))}–${n0(Math.max(...e.dps))})`);
  if (e.second) lines.push(`  ${e.second.from}: ${objectiveText(e.second.dps)}; the mean of both starts, as the team pages have it: ${objectiveText(startsObjective([e.dps, e.second.dps]))}; everything below is ${e.from}`);
  const d = e.distribution;
  lines.push(`  as a distribution over the delays and crits: sd ${n0(d.sd)} (reaction delays ${n0(d.sdDelays)}, crits ${n0(d.sdCrits)}), 5–95% ${n0(d.p5)}–${n0(d.p95)}${e.critNote ? ` (${e.critNote})` : ""}`);
  lines.push(...staggerLines(data, e));
  lines.push(`Damage: ${n0(mean(e.totals))}; opener over at ${(e.run.openerEnd / FPS).toFixed(1)} s`);
  lines.push(`Per minute (seed 1): ${e.run.byMinute.map((x) => n0(x)).join(" / ")}`);
  const r = e.robust;
  // The bot and the slow one have no profile: they take the same time to notice anything.
  const slow = player ? `${reaction * 2} s for every cue, without the profile:` : `${reaction * 2} s`;
  lines.push(`Robustness: delay 0 (a bot) ${n0(r.bot)}; ${player ? `player ${player.name}` : `${reaction} s`} ${n0(r.normal)} (${signedPct(r.normal / r.bot - 1)}); ${slow} ${n0(r.slow)} (${signedPct(r.slow / r.bot - 1)})`);
  lines.push(skippedLine(data, e.run));
  const shares = Object.entries(e.run.perOperator).sort((a, b) => b[1] - a[1]).map(([op, d]) => `${data.operators[op]?.name ?? op} ${pct(d / e.run.total)}`);
  lines.push(`Shares (seed 1): ${shares.join(", ")}`);
  lines.push(`${CHECKS_HEAD}${CHECKED}; the first of these runs): ${checksText(e.checks)}`);
  if (reference) {
    const f60 = mean(e.first60);
    // A fight that ends with the Stagger may be over before.
    const against = e.stagger === undefined ? `; the rules' first 60 s: ${n0(f60)} (${signedPct(f60 / reference.total - 1)}${reference.seconds === 60 ? "" : ", different lengths"})` : "";
    lines.push(`Reference: the scenario's own rotation on the timeline (${reference.seconds} s): ${n0(reference.total)} (${n0(reference.total / reference.seconds)} DPS over its ${reference.seconds} s)${against}`);
  }
  return lines;
}

/**
 * `efsim rules <scenario> <rules.json> --json`: the plain report's numbers as one record (round 62, the
 * round-60-lock-team-ab-rules report point 1: scripts/team-ab.ts read them from the text with regexes, so each new
 * number was a new line and a new regex an older tree lacked). Unrounded; the text rounds them.
 */
export interface RulesRecord {
  readonly kind: "rules";
  readonly file: string;
  readonly team: readonly string[];
  readonly controlled: string;
  readonly seconds: number;
  readonly reaction: number;
  /** The player profile's name, when not `tight`. */
  readonly player?: string;
  readonly firstSeed: number;
  /** The readings the run plays under (the scenario's `--assume`). */
  readonly assume: Readonly<Record<string, string>>;
  readonly code: string;
  /** Each seed's DPS over the whole fight at the default delay (expected crits), seeds firstSeed…. */
  readonly perSeed: readonly number[];
  readonly dps: { readonly mean: number; readonly sd: number; readonly min: number; readonly max: number };
  /** Each seed's DPS from the fight's second start (null: none). */
  readonly secondStart: readonly number[] | null;
  /** In fights that end with the first Stagger, that; null: none had one. */
  readonly stagger?: StaggerRecord | null;
  readonly distribution: Pick<DpsDistribution, "sd" | "sdDelays" | "sdCrits" | "p5" | "p95">;
  /** Mean DPS at delay 0 (a bot), the default delay and twice it. */
  readonly robust: { readonly bot: number; readonly normal: number; readonly slow: number };
  /** The whole fight's mean damage, its length (s), and the opener's end (s, seed 1). */
  readonly whole: { readonly total: number; readonly seconds: number; readonly openerEnd: number };
  /** Each seed's whole-fight damage, seeds firstSeed… (round 71, the si-mimino-rossi-endmin-team report point 4). */
  readonly totals: readonly number[];
  /** Per operator and skill kind, the whole fight's mean damage over the seeds ± its standard error and its share (kindRows). */
  readonly byKind: readonly KindRow[];
  /** The first seed's run: damage per minute, presses given up, each rule's fired count, each operator's share. */
  readonly byMinute: readonly number[];
  readonly givenUp: number;
  readonly fired: readonly number[];
  readonly shares: readonly { readonly operator: string; readonly name: string; readonly share: number }[];
  /** The scenario's own rotation on the timeline (null: none, or it can't be played) and the rules' mean first 60 s. */
  readonly reference: { readonly total: number; readonly seconds: number } | null;
  readonly first60: number;
  readonly learnability: Learnability;
  /** The example checks on the first seeds' runs (round 71, the si-mimino-rossi-endmin-team report point 1). */
  readonly checks: ChecksRecord;
  /** With --contribution: the contribution report over the seeds (round 75). */
  readonly contribution?: ContributionRecord;
}

function rulesRecord(data: GameData, e: Evaluation, o: { file: string; team: readonly string[]; controlled: string; seconds: number; reaction: number; player?: PlayerProfile | undefined; assume: Readonly<Record<string, string>>; reference: { total: number; seconds: number } | null; controlledSp?: Readonly<Record<string, number>> }): RulesRecord {
  const d = e.distribution;
  return {
    kind: "rules",
    file: o.file,
    team: o.team,
    controlled: o.controlled,
    seconds: o.seconds,
    reaction: o.reaction,
    ...(o.player ? { player: o.player.name } : {}),
    firstSeed: e.firstSeed,
    assume: o.assume,
    code: codeProvenance(),
    perSeed: e.dps,
    dps: { mean: mean(e.dps), sd: sd(e.dps), min: Math.min(...e.dps), max: Math.max(...e.dps) },
    secondStart: e.second?.dps ?? null,
    ...(e.stagger !== undefined ? { stagger: e.stagger } : {}),
    distribution: { sd: d.sd, sdDelays: d.sdDelays, sdCrits: d.sdCrits, p5: d.p5, p95: d.p95 },
    robust: e.robust,
    whole: { total: mean(e.totals), seconds: e.frames / FPS, openerEnd: e.run.openerEnd / FPS },
    totals: e.totals,
    byKind: kindRows(data, e.byKind, e.totals),
    byMinute: e.run.byMinute,
    givenUp: e.run.givenUp.length,
    fired: e.run.fired,
    shares: Object.entries(e.run.perOperator).sort((a, b) => b[1] - a[1]).map(([operator, dmg]) => ({ operator, name: data.operators[operator]?.name ?? operator, share: dmg / e.run.total })),
    reference: o.reference,
    first60: mean(e.first60),
    learnability: e.learn,
    checks: e.checks,
    ...(e.contribution ? { contribution: contributionRecord(data, e.contribution, e.perOperator, o.controlledSp ? { operator: o.controlled, rates: o.controlledSp } : undefined) } : {}),
  };
}

/** The controlled-operator effect on SP; none where the core can't play a team mate as the controlled one. */
function attackSpOfEach(data: GameData, fight: TimelineScenario): Readonly<Record<string, number>> | undefined {
  try {
    return controlledAttackSp(data, fight);
  } catch (error) {
    if (!(error instanceof Unsupported)) throw error;
    return undefined;
  }
}

/** `efsim rules <scenario> <rules.json>`: the list's report; with `compare`, the paired gain of another list; with `assumptions`, whether it holds under the kits' other readings. */
export function rulesCommand(data: GameData, scenario: TimelineScenario, rawList: RuleList, file: string, options: RulesOptions = {}): string {
  const seconds = options.seconds ?? usualSeconds(options.toStagger);
  const reaction = options.reactionSeconds ?? POLICY_REACTION_SECONDS;
  const player = options.player;
  if (options.json && (options.compare || options.assumptions)) throw new Error("rules --json is the plain report's record: not with --compare or --assumptions");
  const team = scenario.team.map((b) => b.operator);
  const list = resolveRuleList(data, team, rawList);
  const other = options.compare ? resolveRuleList(data, team, options.compare.list) : null;
  const fight: TimelineScenario = rulesFight(scenario, seconds);
  const alsoFight = options.also ? rulesFight(options.also.scenario, seconds) : null;
  const alts = options.assumptions ? alternatives(data, fight).map((alt) => ({ ...alt, fight: underAssume(fight, alt.assume) })) : [];
  const lists = [{ list, named: file }, ...(options.compare && other ? [{ list: other, named: options.compare.file }] : [])];
  const core = new CorePlayer(data, options);
  core.refuse([fight, ...(alsoFight ? [alsoFight] : []), ...alts.map((alt) => alt.fight)].flatMap((x) => lists.map((one) => ({ ...one, scenario: x }))), player);
  // The scenario's own rotation as the reference, when it can be played (other gear may not play a timeline made for the old: Si without her Ultimate Gain gloves).
  let reference: { total: number; seconds: number } | null = null;
  let noReference = "";
  if (scenario.rotation.length > 0) {
    try {
      reference = { total: core.rotationDamage(scenario), seconds: scenario.durationFrames / FPS };
    } catch (e) {
      if (!(e instanceof EngineError || e instanceof Unsupported)) throw e;
      noReference = `Reference: the scenario's own rotation can't be played with this team (${e.message.replace(/\s*\n\s*/g, " ")}).`;
    }
  }
  const controlled = scenario.controlled ?? (team[0] as string);
  const assumed = Object.entries(scenario.options.assume ?? {});
  const lines = [
    `Rules ${file}: ${team.map((op) => data.operators[op]?.name ?? op).join(", ")}; ${data.operators[controlled]?.name ?? controlled} controlled; ${fightWords({ ...options, seconds })}; ${playWords(player, reaction)}; cue ranks ${JSON.stringify(POLICY_CUE_RANKS)}; ${codeProvenance()}${assumed.length ? `; assuming ${assumed.map(([k, v]) => `${k}=${v}`).join(", ")}` : ""}`,
    "",
  ];
  const firstSeed = options.firstSeed ?? 1;
  const seeds = options.seeds ?? REPORT_SEEDS;
  const usualSeeds = `${firstSeed}–${firstSeed + seeds - 1}`;
  const start = evaluate(data, core, { scenario: fight, list, seeds, firstSeed, reactionSeconds: reaction, player, contribution: options.contribution === true }, alsoFight);
  const controlledSp = start.contribution ? attackSpOfEach(data, fight) : undefined;
  if (options.json) {
    return JSON.stringify(rulesRecord(data, start, { file, team, controlled, seconds, reaction, player, assume: Object.fromEntries(assumed), reference, ...(controlledSp ? { controlledSp } : {}) }));
  }
  lines.push(...formatEvaluation(data, start, reaction, reference, player));
  if (noReference) lines.push(noReference);
  if (options.byKind) lines.push("", ...formatKinds(kindRows(data, start.byKind, start.totals), wholeOf(start), seeds));
  if (start.contribution) lines.push("", ...formatContribution(contributionRecord(data, start.contribution, start.perOperator, controlledSp ? { operator: controlled, rates: controlledSp } : undefined), wholeOf(start)));

  // Another list on common seeds: the report's and fresh ones (a list found or judged on seeds 1…k is biased up there).
  const fresh = options.fresh ?? 32;
  const dpsOf = (l: ResolvedRuleList, sc: TimelineScenario, n: number, first: number) => core.runs({ scenario: sc, list: l, seeds: n, firstSeed: first, reactionSeconds: reaction, player }).map((r) => r.dps);
  let comparison: { usual: { gain: number; se: number }; fresh: { gain: number; se: number } | null } | null = null;
  if (options.compare && other) {
    options.progress?.(`compare: ${options.compare.file} on seeds ${usualSeeds}${fresh ? ` and ${FRESH_SEED}–${FRESH_SEED + fresh - 1}` : ""}`);
    const usualOther = dpsOf(other, fight, seeds, firstSeed);
    const usual0 = paired(start.dps, usualOther);
    const freshA = fresh > 0 ? dpsOf(list, fight, fresh, FRESH_SEED) : [];
    const freshB = fresh > 0 ? dpsOf(other, fight, fresh, FRESH_SEED) : [];
    const fresh0 = fresh > 0 ? paired(freshA, freshB) : null;
    // With a second start, the verdict is the objective across starts (the mean per seed), each start's gain beside it.
    let usual = usual0;
    let freshGain = fresh0;
    const second: string[] = [];
    if (options.also && alsoFight && start.second) {
      options.progress?.(`compare: the same on ${options.also.label}`);
      const ua = start.second.dps;
      const ub = dpsOf(other, alsoFight, seeds, firstSeed);
      usual = paired(startsObjective([start.dps, ua]), startsObjective([usualOther, ub]));
      second.push(`  by start, seeds ${usualSeeds}: ${gainText(usual0)} on the given start, ${gainText(paired(ua, ub))} on ${options.also.label}`);
      if (fresh > 0) {
        const fa = dpsOf(list, alsoFight, fresh, FRESH_SEED);
        const fb = dpsOf(other, alsoFight, fresh, FRESH_SEED);
        freshGain = paired(startsObjective([freshA, fa]), startsObjective([freshB, fb]));
        second.push(`  by start, fresh seeds: ${gainText(fresh0 as { gain: number; se: number })} on the given start (${n0(mean(freshA))} → ${n0(mean(freshB))}), ${gainText(paired(fa, fb))} on ${options.also.label} (${n0(mean(fa))} → ${n0(mean(fb))})`);
      }
    }
    comparison = { usual, fresh: freshGain };
    lines.push("", `Compared with ${options.compare.file} (its DPS against this list's, paired on common seeds${options.also ? `; the objective across starts: the mean of the given start and ${options.also.label} per seed` : ""}):`);
    lines.push(`  seeds ${usualSeeds}: ${pairedText(usual)}`);
    if (freshGain) lines.push(`  fresh seeds ${FRESH_SEED}–${FRESH_SEED + fresh - 1}: ${pairedText(freshGain)}`);
    lines.push(...second);
    lines.push(`  ${describeLearn(start.learn)} → ${describeLearn(learnability(other))}`);
  }

  // Under the kits' other readings: this list's DPS against the default reading, and the comparison's verdict.
  if (options.assumptions) {
    lines.push("", alts.length ? "Under the kits' open assumptions (each other reading of an in-game test the team's kits register):" : "Under the kits' open assumptions: the team's kits register none.");
    const summary: string[] = [];
    for (const alt of alts) {
      options.progress?.(`assumption ${alt.id}=${alt.reading}`);
      const sc = alt.fight;
      const dps = dpsOf(list, sc, seeds, firstSeed);
      const delta = paired(start.dps, dps);
      let line = `  ${alt.label}: DPS ${n0(mean(dps))} (${gainText(delta)} against the reading in use, seeds ${usualSeeds})`;
      if (other && comparison) {
        const ref = comparison.fresh ?? comparison.usual;
        const n = comparison.fresh ? fresh : seeds;
        const first = comparison.fresh ? FRESH_SEED : firstSeed;
        const g = paired(dpsOf(list, sc, n, first), dpsOf(other, sc, n, first));
        const h = holds(ref, g);
        line += `; the comparison there: ${gainText(g)} (in use: ${gainText(ref)}): ${h}`;
        summary.push(`${h === "unclear" ? "is unclear" : h} under ${alt.label}`);
      }
      lines.push(line);
    }
    if (summary.length) lines.push(`  In short: the comparison ${summary.join("; ")}.`);
  }
  return lines.join("\n");
}

/** One row of `efsim rules` with several lists (rulesTable): a list, the scenario's comboPriority it plays under. */
export interface TableRow {
  readonly label: string;
  readonly list: RuleList;
  /** `--priorities`: the team's combo priority order this row plays (TimelineScenario.comboPriority). */
  readonly comboPriority?: readonly string[];
  /** `--variant`: readings this row plays under, on top of the scenario's (underAssume). */
  readonly assume?: Readonly<Record<string, string>>;
  /**
   * `--scenario-variant`, or a case given as `<scenario.json>:<rules.json>` (teamCases): the scenario this row plays in
   * place of the given one, and its second start (with `also`). Its list is resolved for its own team.
   */
  readonly scenario?: TimelineScenario;
  readonly alsoScenario?: TimelineScenario;
  /** The case's parts, for `--json`: the list's label, the variant's readings, the scenario variant's file. */
  readonly parts?: { readonly list: string; readonly variant?: string; readonly scenario?: string };
}

/**
 * The cases of a grid (round 62, the round-61-teams report point 1: a list's cost under a reading and gear loadouts
 * against each other on one list took a scratch harness over runRulesJobs each round): every list on the given
 * scenario and each scenario variant, each plain and under each variant's readings; lists outer, then scenarios, then
 * readings, so the first case is the first list, plain, on the given scenario.
 */
export function caseGrid(lists: readonly TableRow[], scenarios: readonly ScenarioVariant[], variants: readonly { readonly label: string; readonly assume: Readonly<Record<string, string>> }[]): TableRow[] {
  return lists.flatMap((l) =>
    [null, ...scenarios].flatMap((s) =>
      [null, ...variants].map((v): TableRow => ({
        ...l,
        label: `${l.label}${s ? ` on ${s.label}` : ""}${v ? ` under ${v.label}` : ""}`,
        ...(s ? { scenario: s.scenario, ...(s.alsoScenario ? { alsoScenario: s.alsoScenario } : {}) } : {}),
        ...(v ? { assume: v.assume } : {}),
        parts: { list: l.parts?.list ?? l.label, ...(v ? { variant: v.label } : {}), ...(s ? { scenario: s.label } : l.parts?.scenario ? { scenario: l.parts.scenario } : {}) },
      })),
    ),
  );
}

/** A command argument `<scenario.json>:<rules.json>`, split; undefined for any other argument. */
export function splitCase(arg: string): { readonly scenario: string; readonly rules: string } | undefined {
  const m = /^(.+\.json):(.+\.json)$/.exec(arg);
  return m ? { scenario: m[1] as string, rules: m[2] as string } : undefined;
}

/**
 * Cases with teams of their own (round 84, the round-80-slot-swap report point 1: "who in this slot" and "which team" had
 * no row, since every list played on the one scenario, and a probe copied the CLI's run setup): each the scenario and its
 * list, labelled by the scenario's name, and the list's where that differs; with `second` its second start too: its
 * -zero companion, else the scenario without its startEnergy, as the companions are. The first case is the one the
 * others are paired against, seed by seed. `read`: a scenario file as the command plays it.
 */
export function teamCases(files: readonly { readonly scenario: string; readonly rules: string }[], read: (file: string) => TimelineScenario, second: boolean): TableRow[] {
  const name = (f: string, end: string) => basename(f).replace(new RegExp(`\\.${end}\\.json$`), "");
  const cases = files.map((f): TableRow => {
    const team = name(f.scenario, "scenario");
    const list = name(f.rules, "rules");
    const scenario = read(f.scenario);
    const zero = zeroCompanion(f.scenario);
    const { startEnergy, ...fromZero } = scenario;
    const also = !second ? undefined : zero ? read(zero) : startEnergy ? fromZero : undefined;
    return { label: list === team ? team : `${team} (${list})`, list: readRuleList(f.rules), scenario, ...(also ? { alsoScenario: also } : {}), parts: { list: f.rules, scenario: f.scenario } };
  });
  const without = files.filter((_, i) => !cases[i]?.alsoScenario);
  if (without.length && without.length < files.length) throw new Error(`rules: ${without.map((f) => f.scenario).join(", ")} already start${without.length === 1 ? "s" : ""} from zero energy and the other cases don't: --also none plays the given starts alone`);
  return cases;
}

/** A scenario variant of the grid (caseGrid's `scenarios`): its label, the given start's scenario and the second's. */
export interface ScenarioVariant {
  readonly label: string;
  readonly scenario: TimelineScenario;
  readonly alsoScenario?: TimelineScenario;
  /** What the variant changes beyond its label that a reader should know (controlledVariant: who basic-attacks). */
  readonly note?: string;
}

/** The variants' notes as report lines ("Note (Si controlled): …"), none without a note. */
export function variantNotes(variants: readonly ScenarioVariant[]): string[] {
  return variants.flatMap((v) => (v.note ? [`Note (${v.label}): ${v.note}`] : []));
}

/** A team member by id or by name as the game shows it (case-insensitive), as rule lists name them. */
export function teamOperator(data: GameData, team: readonly string[], x: string): string {
  if (team.includes(x)) return x;
  const byName = team.filter((op) => data.operators[op]?.name.toLowerCase() === x.toLowerCase());
  if (byName.length === 1) return byName[0] as string;
  throw new Error(`${x} isn't an operator of the team (${team.map((op) => `${data.operators[op]?.name ?? op} = ${op}`).join(", ")})`);
}

/**
 * `--controlled-variant <op>` (round 71, the si-mimino-rossi-endmin-team report point 5: "which operator to control"
 * took a scenario file per operator and its `-zero` companion, written with jq): the given scenario and its second
 * start with that operator controlled. A rule list's filler (its basic attacks, or dives with `"filler": "dive"`) is
 * always the controlled operator's, so the variant also changes who fills: its `note` says so (round 72, the
 * round-71-rules-searches report point 4: Ink Melt with Si controlled played 12,024 DPS against 74,497 with Laevatain,
 * since Laevatain no longer basic-attacked, and the note was read as a finding about Si).
 */
export function controlledVariant(data: GameData, scenario: TimelineScenario, also: TimelineScenario | undefined, op: string): ScenarioVariant {
  const team = scenario.team.map((b) => b.operator);
  const id = teamOperator(data, team, op);
  const was = scenario.controlled ?? (team[0] as string);
  const name = (x: string) => data.operators[x]?.name ?? x;
  const note = `a list's filler (its basic attacks, or dives) follows the controlled operator: ${name(id)}'s on this variant, ${name(was)}'s on the given start, so a list written for ${name(was)} controlled plays another rotation here: its DPS answers "this list with ${name(id)} filling", not "${name(id)} controlled" in general`;
  return { label: `${name(id)} controlled`, scenario: { ...scenario, controlled: id }, ...(also ? { alsoScenario: { ...also, controlled: id } } : {}), ...(id !== was ? { note } : {}) };
}

/** The fight with that operator in slot 1 and the others behind in their order; who is controlled stays, where slot 1 alone said it too. */
export function putInSlot1(scenario: TimelineScenario, id: string): TimelineScenario {
  const { team } = scenario;
  return { ...scenario, controlled: scenario.controlled ?? (team[0] as (typeof team)[number]).operator, team: [...team.filter(({ operator }) => operator === id), ...team.filter(({ operator }) => operator !== id)] };
}

/** `--slot1-variant <op>`: the given scenario and its second start with that operator in slot 1. */
export function slot1Variant(data: GameData, scenario: TimelineScenario, also: TimelineScenario | undefined, op: string): ScenarioVariant {
  const id = teamOperator(data, scenario.team.map(({ operator }) => operator), op);
  return { label: `${data.operators[id]?.name ?? id} in slot 1`, scenario: putInSlot1(scenario, id), ...(also && { alsoScenario: putInSlot1(also, id) }) };
}

let buildCheck: ((b: unknown) => string | null) | null = null;
/** A build checked against schemas/build.schema.json: null, or the schema's complaint. */
export function buildProblem(b: unknown): string | null {
  if (!buildCheck) {
    const ajv = new Ajv2020({ allErrors: true, strict: true });
    const validate = ajv.compile(JSON.parse(readFileSync(join(ROOT, "schemas", "build.schema.json"), "utf8")) as object);
    buildCheck = (x) => (validate(x) ? null : ajv.errorsText(validate.errors));
  }
  return buildCheck(b);
}

/**
 * `--build-variant <op>.<path>=<value>` (round 71, the si-mimino-rossi-endmin-team report point 5: "her basic attack at
 * 9–12" took a scenario file per level and its `-zero` companion): the given scenario and its second start with one
 * field of an operator's build set, e.g. `Mimino.skillLevels.basic=12` or `Rossi.weapon.skillLevels.2=5` (a number
 * indexes an array; the value is JSON where it parses, else a string). The changed build must still pass
 * schemas/build.schema.json (a misspelt field is refused).
 */
export function buildVariant(data: GameData, scenario: TimelineScenario, also: TimelineScenario | undefined, spec: string): ScenarioVariant {
  const eq = spec.indexOf("=");
  const dot = spec.indexOf(".");
  if (eq < 0 || dot < 0 || dot > eq) throw new Error(`--build-variant ${spec}: give <operator>.<path>=<value> (e.g. Mimino.skillLevels.basic=12)`);
  const id = teamOperator(data, scenario.team.map((b) => b.operator), spec.slice(0, dot));
  const path = spec.slice(dot + 1, eq).split(".");
  const text = spec.slice(eq + 1);
  let value: unknown = text;
  try {
    value = JSON.parse(text);
  } catch {
    // a string
  }
  const set = (sc: TimelineScenario): TimelineScenario => ({
    ...sc,
    team: sc.team.map((b) => {
      if (b.operator !== id) return b;
      const copy = structuredClone(b) as unknown as Record<string, unknown>;
      let at: Record<string, unknown> = copy;
      for (const k of path.slice(0, -1)) {
        const next = at[k];
        if (next === undefined) at[k] = {};
        else if (next === null || typeof next !== "object") throw new Error(`--build-variant ${spec}: ${k} isn't an object in ${data.operators[id]?.name ?? id}'s build`);
        at = at[k] as Record<string, unknown>;
      }
      at[path.at(-1) as string] = value;
      const problem = buildProblem(copy);
      if (problem) throw new Error(`--build-variant ${spec}: the build is no longer valid (schemas/build.schema.json): ${problem}`);
      return copy as unknown as typeof b;
    }),
  });
  return { label: spec, scenario: set(scenario), ...(also ? { alsoScenario: set(also) } : {}) };
}

/**
 * A scenario variant's second start (`--scenario-variant` with a second start): its own zero-energy companion when the
 * caller found one, else the variant with the second start's start energy (a gear loadout `efsim gear --out` wrote
 * keeps its scenario's full bars; the companion differs from it in startEnergy alone).
 */
export function variantSecondStart(variant: TimelineScenario, second: TimelineScenario): TimelineScenario {
  const { startEnergy: _own, ...rest } = variant;
  return second.startEnergy ? { ...rest, startEnergy: second.startEnergy } : rest;
}

/** One case of `efsim rules … --json` with several lists: each start's per-seed DPS and the paired change against case 1. */
export interface TableCaseRecord {
  readonly kind: "rules-case";
  readonly index: number;
  readonly label: string;
  readonly list: string;
  readonly variant?: string;
  readonly scenario?: string;
  /** The case's operators, where the cases' teams differ (the header's `team` is the first case's). */
  readonly team?: readonly string[];
  readonly comboPriority?: readonly string[];
  readonly complexity: number;
  /** The example checks on its first TABLE_CHECK_SEEDS seeds of each start. */
  readonly checks: ChecksRecord;
  /** Per start (the given one first), each seed's DPS, seeds firstSeed…. */
  readonly perSeed: readonly (readonly number[])[];
  readonly means: readonly number[];
  /** With two starts: the objective's per-seed values (startsObjective). */
  readonly objective?: readonly number[];
  /** Against case 1 (absent on it): per start, and on the objective with two starts. */
  readonly paired?: { readonly byStart: readonly PairedRecord[]; readonly objective?: PairedRecord };
}
export interface PairedRecord {
  readonly gain: number;
  readonly se: number;
  readonly verdict: "gain" | "loss" | "noise";
}

export interface TableOptions {
  readonly seconds?: number;
  readonly toStagger?: boolean;
  readonly reactionSeconds?: number;
  /** The player profile every list is played under (`--player`; absent: `tight`). */
  readonly player?: PlayerProfile;
  /** Seeds per list and start (default 32). */
  readonly seeds?: number;
  /** The first seed (default 1001: fresh seeds, numbers to write down). */
  readonly firstSeed?: number;
  /** A second start (the zero-energy companion): the objective across starts is then each row's verdict. */
  readonly also?: { readonly scenario: TimelineScenario; readonly label: string };
  /** JSON lines in place of the table: a header record, then a TableCaseRecord per row. */
  readonly json?: boolean;
  readonly progress?: (line: string) => void;
}

/** Seeds of each start a row of `efsim rules` with several lists is checked on. */
export const TABLE_CHECK_SEEDS = 3;

/** Every order of a team (`--priorities`: n! combo priority orders). */
export const orders = (xs: readonly string[]): string[][] => (xs.length <= 1 ? [[...xs]] : xs.flatMap((x, i) => orders([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p])));

/**
 * `efsim rules <scenario> <rules.json> <rules.json>…` (or a folder, or `--priorities`): several lists played on common
 * seeds, on the given start and the second one, in one batch (round 60, the round-57-teams report point 1: every team
 * decision was "is list B better than A under the objective across starts?", each a hand-written scorer and a lock
 * ticket): per list and start the mean (sd), the objective across starts (the mean of the starts per seed; with one
 * start, its mean) ± its standard error (objectiveText), and the paired change ± standard error against the first row,
 * by start and on the objective, in `--compare`'s words. A row
 * may carry readings and a scenario of its own (caseGrid: `--variant`, `--scenario-variant`), and `json` gives the
 * per-seed rows as records for a later step to pair again without replaying.
 */
export function rulesTable(data: GameData, scenario: TimelineScenario, rows: readonly TableRow[], options: TableOptions = {}): string {
  if (rows.length < 2) throw new Error("rules with several lists: give at least two (or one with --priorities, --variant or --scenario-variant)");
  const seconds = options.seconds ?? usualSeconds(options.toStagger);
  const reaction = options.reactionSeconds ?? POLICY_REACTION_SECONDS;
  const seeds = options.seeds ?? 32;
  const first = options.firstSeed ?? FRESH_SEED;
  const team = scenario.team.map((b) => b.operator);
  const name = (op: string) => data.operators[op]?.name ?? op;
  const starts = [{ label: "the given start", scenario }, ...(options.also ? [{ label: options.also.label, scenario: options.also.scenario }] : [])];
  // Columns and paired lines name a start by its number; the header line says which is which.
  const startName = (s: number) => (starts.length > 1 ? `start ${s + 1}` : "");
  const teamOf = (r: TableRow) => (r.scenario ?? scenario).team.map((b) => b.operator);
  const resolved = rows.map((r) => ({ ...r, list: resolveRuleList(data, teamOf(r), r.list) }));
  // Rows with teams of their own (teamCases): each row's operators named, under the table and in its record.
  const teams = rows.some((r) => teamOf(r).join() !== team.join());
  // A row's own scenario (a scenario variant) on each start, its combo priority order and readings over it.
  const rowStart = (r: TableRow, s: number, st: (typeof starts)[number]) => underAssume({ ...((s === 0 ? r.scenario : r.alsoScenario) ?? st.scenario), ...(r.comboPriority ? { comboPriority: [...r.comboPriority] } : {}) }, r.assume ?? {});
  // The example checks on each row's first TABLE_CHECK_SEEDS seeds of each start (round 71, the
  // si-mimino-rossi-endmin-team report point 1): a column, and a line per failing row.
  const checkSeeds = Math.min(seeds, TABLE_CHECK_SEEDS);
  const asked = resolved.flatMap((r) => starts.map((st, s) => ({ named: r.label, scenario: rulesFight(rowStart(r, s, st), seconds), list: r.list, seeds, firstSeed: first, reactionSeconds: reaction, player: options.player, checked: checkSeeds })));
  const core = new CorePlayer(data, options);
  core.refuse(asked, options.player);
  options.progress?.(`rules: ${rows.length} ${rows.some((r) => r.parts) ? "cases" : "lists"} × ${starts.length} start${starts.length === 1 ? "" : "s"} × ${seeds} seeds = ${asked.length * seeds} runs`);
  const all = core.each(asked);
  // Per row, per start, its runs by seed.
  const runs = resolved.map((_, i) => all.slice(i * starts.length, (i + 1) * starts.length));
  const dps = runs.map((per) => per.map((xs) => xs.map((x) => x.dps)));
  const objective = dps.map((per) => startsObjective(per));
  const checks = runs.map((per) => checksRecord(data, per.flatMap((xs) => xs.slice(0, checkSeeds))));
  const assumed = Object.entries(scenario.options.assume ?? {});
  if (options.json) {
    const rec = (m: { gain: number; se: number }): PairedRecord => ({ gain: m.gain, se: m.se, verdict: verdict(m) });
    const head = { kind: "rules-table", team, seconds, ...(options.toStagger && { toStagger: true }), reaction, ...(options.player ? { player: options.player.name } : {}), firstSeed: first, seeds, starts: starts.map((s) => s.label), assume: Object.fromEntries(assumed), code: codeProvenance() };
    const cases = resolved.map((r, i): TableCaseRecord => {
      const per = dps[i] ?? [];
      return {
        kind: "rules-case",
        index: i + 1,
        label: r.label,
        list: r.parts?.list ?? r.label,
        ...(r.parts?.variant ? { variant: r.parts.variant } : {}),
        ...(r.parts?.scenario ? { scenario: r.parts.scenario } : {}),
        ...(teams ? { team: teamOf(r) } : {}),
        ...(r.comboPriority ? { comboPriority: r.comboPriority } : {}),
        complexity: learnability(r.list).complexity,
        checks: checks[i] as ChecksRecord,
        perSeed: per,
        means: per.map(mean),
        ...(starts.length > 1 ? { objective: objective[i] ?? [] } : {}),
        ...(i > 0 ? { paired: { byStart: starts.map((_s, s) => rec(paired(dps[0]?.[s] ?? [], per[s] ?? []))), ...(starts.length > 1 ? { objective: rec(paired(objective[0] ?? [], objective[i] ?? [])) } : {}) } } : {}),
      };
    });
    return [head, ...cases].map((x) => JSON.stringify(x)).join("\n");
  }
  const lines = [
    `Rules lists compared: ${teams ? "each case on its own team (below the table)" : team.map(name).join(", ")}; ${fightWords({ ...options, seconds })}; ${playWords(options.player, reaction)}; seeds ${first}–${first + seeds - 1} common to every list${starts.length > 1 ? `; ${starts.map((s, i) => `start ${i + 1}: ${s.label}`).join(", ")}; the objective: their mean per seed` : ""}; ${codeProvenance()}${assumed.length ? `; assuming ${assumed.map(([k, v]) => `${k}=${v}`).join(", ")}` : ""}`,
    "",
    table(
      ["#", "list", ...starts.map((_s, i) => `${starts.length > 1 ? `${startName(i)}: ` : ""}mean (sd)`), "objective ± se", "complexity", "checks"],
      resolved.map((r, i) => [String(i + 1), r.label, ...starts.map((_s, s) => `${n0(mean(dps[i]?.[s] ?? []))} (${n0(sd(dps[i]?.[s] ?? []))})`), objectiveText(starts.length > 1 ? (objective[i] ?? []) : (dps[i]?.[0] ?? [])), String(learnability(r.list).complexity), checks[i]?.failing ? `fail ${checks[i]?.failing}/${checks[i]?.runs}` : "pass"]),
      ["r", "l", ...starts.map(() => "r" as const), "r", "r", "l"],
    ),
    "",
    ...(teams ? ["Teams:", ...resolved.map((r, i) => `  #${i + 1} ${r.label}: ${teamOf(r).map(name).join(", ")}${r.parts?.scenario ? ` (${r.parts.scenario})` : ""}`), ""] : []),
    `${CHECKS_HEAD}${CHECKED}): seeds ${first}–${first + checkSeeds - 1} of each start; ${checks.some((c) => c.failing) ? "failing:" : "every list passes."}`,
    ...checks.flatMap((c, i) => (c.failing ? [`  #${i + 1} ${resolved[i]?.label}: ${checksText(c)}`] : [])),
    "",
    `Paired against #1 (${resolved[0]?.label}), on the same seeds:`,
  ];
  for (const [i, r] of resolved.entries()) {
    if (i === 0) continue;
    const byStart = starts.map((_st, s) => `${pairedText(paired(dps[0]?.[s] ?? [], dps[i]?.[s] ?? []))}${starts.length > 1 ? ` on ${startName(s)}` : ""}`);
    lines.push(starts.length > 1 ? `  #${i + 1} ${r.label}: the objective ${pairedText(paired(objective[0] ?? [], objective[i] ?? []))}; ${byStart.join("; ")}` : `  #${i + 1} ${r.label}: ${byStart[0]}`);
  }
  return lines.join("\n");
}
