// Per-fight view records kept in measure's answers (round 44, the round-43-bias report point 2, the round-43-resources
// report point 3 and the round-43-time-gates report point 3: a per-operator view over every log replayed every fight
// again, 9 to 40 minutes under the test lock, right after a measure had replayed the same fights at the same code).
//
// measure's worker (scripts/measure-jobs/entry.ts) writes each development log's records into its entry answer
// (MeasureAnswer.records, a describing extra), from the check it made anyway (scripts/measured-records.ts recordsOf):
// `resources` (resourcesview.ts ResourceRecord), `gates` (gatesview.ts GateRow, the cast rows), `gateWindows` (the
// combo windows: the entry's replay traces every team operator's windows for a development log since round 46, the
// round-44-tools report point 2), `bias` (BiasRow: operatorBias per operator), `decisions` (round 60) and `matched`
// (onesided.ts MatchedPart: the totals' matched parts by operator and logged event; round 64) and `kitWindows`
// (hitexport.ts KitWindowsRecord: the replay's kit-buff windows; round 64) and `damageSides` (damageclock.ts
// DamageSidesRecord: every kit buff's windows and the hits their damage decides; round 66). A hold-out's answer has none: the
// worker computes no record for a key under holdout/ or listed in the split, and keptRecords refuses one.
//
// A view reads them through keptRecords: the answer cache's entry answer for this tree's code (or, with `from`, a
// commit's: round 46, the round-45-time-gates report point 1), the fixture's content and the run's readings, and
// replays only the logs it lacks. Round 46 (the round-44-tools report point 1): a module of @efsim/logs, so the views
// (packages/cli/src/measured.ts) import it; scripts/measured-records.ts re-exports it beside the worker's recordsOf.

import { dirname, join, posix, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync, readFileSync } from "node:fs";
import { answerCache, blobId, commitAnswerCache, commitBlobs, commitsBackWords, KEPT_ANCESTOR_DEPTH, nearestKeptCommit, type AnswerCache } from "./answercache.ts";
import type { OperatorBias } from "./bias.ts";
import type { DecisionLine } from "./decisionsview.ts";
import type { GateRow, GateWindow } from "./gatesview.ts";
import type { MatchedPart } from "./onesided.ts";
import type { KitWindowsRecord } from "./hitexport.ts";
import type { DamageSidesRecord } from "./damageclock.ts";
import type { ResourceRecord } from "./resourcesview.ts";
import type { UnaidedRun } from "./unaided.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

/**
 * Each view whose records measure keeps (MeasureAnswer.records' fields) and the module whose function makes its records
 * (scripts/measured-records.ts recordsOf): what a kept record judged at its commit (a gate row's window, a window's
 * opener) is that module's code there, so `--kept-from` notes where it differs (packages/cli measured.ts keptFromNote).
 * The one declaration of the kinds (round 68, the backlog-after-round-66 point 5: RECORD_VIEWS and the CLI's
 * RECORD_MODULES named each kind apart): a new kind is its line here, beside MeasuredRecords' field and recordsOf.
 */
export const RECORD_VIEW_MODULES = {
  resources: "packages/logs/src/resourcesview.ts",
  gates: "packages/logs/src/gatesview.ts",
  gateWindows: "packages/logs/src/gatesview.ts",
  bias: "packages/logs/src/bias.ts",
  decisions: "packages/logs/src/decisionsview.ts",
  matched: "packages/logs/src/onesided.ts",
  kitWindows: "packages/logs/src/hitexport.ts",
  damageSides: "packages/logs/src/damageclock.ts",
} as const satisfies Readonly<Record<string, string>>;
export type RecordView = keyof typeof RECORD_VIEW_MODULES;
/** The views whose records measure keeps (RECORD_VIEW_MODULES' kinds, in its order). */
export const RECORD_VIEWS = Object.keys(RECORD_VIEW_MODULES) as readonly RecordView[];

/** One operator in one fight: its bias, its share of the fight's logged total (%), and whether the fight is several targets. */
export interface BiasRow extends OperatorBias {
  readonly fx: string;
  readonly operator: string;
  readonly share: number;
  readonly several: boolean;
}

/** A development fight's records (MeasureAnswer.records): each where the tree's code has its function. */
export interface MeasuredRecords {
  readonly resources?: ResourceRecord;
  readonly gates?: readonly GateRow[];
  /** The combo windows the replay opened (gateRows' `windows`, from the entry's traced replay; round 46). */
  readonly gateWindows?: readonly GateWindow[];
  readonly bias?: readonly BiasRow[];
  /**
   * The replay's decision lines, every kind and operator (decisionsview.ts replayDecisions, as `zmdlogs decisions`
   * prints them under the run's readings; round 60, the round-59-cooldowns report point 3). Absent in an answer kept
   * before round 60.
   */
  readonly decisions?: readonly DecisionLine[];
  /**
   * The totals' matched parts by operator and logged event (onesided.ts matchedParts, from the same engine report as the
   * bias; round 64, the round-62-views-kit-checks report point 2): `totals --all --by event`'s counted − logged error.
   * Absent in an answer kept before round 64.
   */
  readonly matched?: readonly MatchedPart[];
  /**
   * The replay's windows of each kit buff with a game buff, per operator reached (hitexport.ts kitWindowsRecords; round
   * 64, the round-62-views-kit-checks report point 4): `hits --layers`' kit column without a replay per fight. Absent in
   * an answer kept before round 64.
   */
  readonly kitWindows?: readonly KitWindowsRecord[];
  /**
   * Every kit buff's windows and the holders' hits their damage decides (damageclock.ts damageSidesRecord; round 66,
   * the backlog-after-round-64 point 2): `clock --kit-buff --by-damage` and `kit-lanes` without a replay per fight.
   * Absent in an answer kept before round 66.
   */
  readonly damageSides?: DamageSidesRecord;
}

/**
 * Whether measure's worker keeps a job's records: a development log's only, never a key under holdout/ (or outside
 * fixtures/) nor one whose id the split lists as a hold-out; `holdout`: the split's ids (logs.ts readLogSplit), null
 * where the tree has none to tell by (no records then).
 */
export function recordsWanted(key: string, holdout: ReadonlySet<string> | null): boolean {
  if (key.startsWith("holdout/") || key.startsWith("../") || !holdout) return false;
  return !holdout.has(posix.basename(key, ".json"));
}

/** A fixture file's key as measure's jobs name it (its path under fixtures/, "/"-separated). */
export const fixtureKey = (file: string, root = ROOT) => relative(join(root, "fixtures"), resolve(file)).split(sep).join(posix.sep);

/** Where kept records come from: this tree's code (the default) or a commit's (`from`). */
export interface KeptRecordsOptions {
  readonly root?: string;
  /** A test's own cache (default: this tree's, or `from`'s; none when the cache is off: every file missing). */
  readonly cache?: AnswerCache | undefined;
  /**
   * A commit whose code's kept answers to read instead of this tree's (round 46, the round-45-time-gates report point
   * 1: after a kit commit every look at the base's gate rows waited on a full measure): its code key from git alone
   * (commitCodeKey), each fixture keyed by its content at that commit (else the file's now).
   */
  readonly from?: string;
}

/**
 * The answer cache of a commit's code (KeptRecordsOptions.from): its key from git alone, each fixture by its content at
 * that commit, else (a log new since: a `--base` run reads the measured tree's copy) by the file's content now.
 */
export function keptFromCache(from: string, assume: Readonly<Record<string, string>>, root = ROOT): AnswerCache | undefined {
  const blobs = commitBlobs(from, ["fixtures"], root);
  const now = (key: string) => {
    const f = join(root, "fixtures", key);
    return existsSync(f) ? blobId(readFileSync(f)) : "none";
  };
  return commitAnswerCache(from, assume, (j) => blobs.get(`fixtures/${j.key}`) ?? now(j.key), undefined, root);
}

/** The answer cache a keptRecords call reads (KeptRecordsOptions). */
function cacheFor(root: string, assume: Readonly<Record<string, string>>, from: string | undefined): AnswerCache | undefined {
  return from === undefined ? answerCache(root, assume) : keptFromCache(from, assume, root);
}

/**
 * The records of one view that measure kept for these development fixtures (absolute paths: devFixtures' `file`), at
 * this tree's code (or `from`'s) and these readings, and the files it kept none for (the caller replays them, or with
 * `from` leaves them out). A hold-out's file is refused (it is never read, nor asked for).
 */
export function keptRecords<V extends RecordView>(view: V, files: readonly string[], assume: Readonly<Record<string, string>>, opts: KeptRecordsOptions = {}): { kept: Map<string, NonNullable<MeasuredRecords[V]>>; missing: string[] } {
  const root = opts.root ?? ROOT;
  const keys = files.map((f) => [f, fixtureKey(f, root)] as const);
  const hold = keys.find(([, k]) => k.startsWith("holdout/") || k.startsWith("../"));
  if (hold) throw new Error(`measured records: ${hold[1].startsWith("../") ? "a file outside fixtures/" : "a hold-out log"} asked for (development logs only: devFixtures)`);
  const cache = "cache" in opts ? opts.cache : cacheFor(root, assume, opts.from);
  const kept = new Map<string, NonNullable<MeasuredRecords[V]>>();
  const missing: string[] = [];
  for (const [file, key] of keys) {
    const a = cache?.get(entryJobOf(key)) as { records?: MeasuredRecords } | undefined;
    const r = a?.records?.[view];
    if (r !== undefined) kept.set(file, r as NonNullable<MeasuredRecords[V]>);
    else missing.push(file);
  }
  return { kept, missing };
}

/**
 * A log's entry job (measure's "entry" kind: its snapshot entry and records, scripts/measure-jobs/entry.ts), as measure
 * asks it and a view looks its kept answer up (round 70, the round-68-measure-lock report point 1: each built the job's
 * literal of its own, so a key the two sides disagreed on would replay silently; measure-jobs/context.ts JOB_KIND_SPECS
 * names this builder for the kind). `hits`: the --hits rows (a job keyed apart); `fixtures`: where the worker reads a
 * log new since the tree's commit (not part of the answer's key: the fixture's content is).
 */
export function entryJobOf(key: string, o: { readonly hits?: boolean | undefined; readonly fixtures?: string | undefined } = {}): { readonly key: string; readonly what: "entry"; readonly hits?: true; readonly fixtures?: string } {
  return { key, what: "entry", ...(o.hits ? { hits: true as const } : {}), ...(o.fixtures !== undefined ? { fixtures: o.fixtures } : {}) };
}

/**
 * The unaided simulation's kept runs (round 68, the round-67-teammates report point 3): measure's "unaided" job
 * (scripts/measure-jobs/unaided.ts, `measure --unaided`) keeps each development log's UnaidedRun by code, fixture,
 * readings and the job's options; `zmdlogs unaided` reads them here. The job of one fight: the defaults (`--holds
 * pauses`, short ultimates topped up) carry no option, so the plain job is the one the view without --holds or
 * --strict reads.
 */
export function unaidedJobOf(key: string, o: { readonly holds?: string | undefined; readonly strict?: boolean | undefined } = {}): { readonly key: string; readonly what: "unaided"; readonly holds?: string; readonly strict?: boolean } {
  return { key, what: "unaided", ...(o.holds !== undefined && o.holds !== "pauses" ? { holds: o.holds } : {}), ...(o.strict ? { strict: true } : {}) };
}

/**
 * The unaided runs measure kept for these development fixtures (absolute paths) at this tree's code (or `from`'s),
 * these readings and options, and the files it kept none for; a hold-out's file is refused, as keptRecords refuses one.
 */
export function keptUnaided(files: readonly string[], assume: Readonly<Record<string, string>>, opts: KeptRecordsOptions & { readonly holds?: string | undefined; readonly strict?: boolean | undefined } = {}): { kept: Map<string, UnaidedRun>; missing: string[] } {
  const root = opts.root ?? ROOT;
  const keys = files.map((f) => [f, fixtureKey(f, root)] as const);
  const hold = keys.find(([, k]) => k.startsWith("holdout/") || k.startsWith("../"));
  if (hold) throw new Error(`kept unaided runs: ${hold[1].startsWith("../") ? "a file outside fixtures/" : "a hold-out log"} asked for (development logs only: devFixtures)`);
  const cache = "cache" in opts ? opts.cache : cacheFor(root, assume, opts.from);
  const kept = new Map<string, UnaidedRun>();
  const missing: string[] = [];
  for (const [file, key] of keys) {
    const a = cache?.get(unaidedJobOf(key, opts)) as { unaided?: UnaidedRun } | undefined;
    if (a?.unaided !== undefined) kept.set(file, a.unaided);
    else missing.push(file);
  }
  return { kept, missing };
}

/** The line `zmdlogs unaided` prints on stderr where it read kept runs (keptUnaided): how many, and the rest replayed or (`from`) left out. */
export function keptUnaidedLine(kept: number, total: number, from?: string): string {
  if (from !== undefined) return `unaided: the runs measure kept at ${from}'s code (--kept-from), ${kept} of ${total} logs${kept < total ? `; ${total - kept} left out, not measured there at these fixtures, readings and options (\`npm run measure -- --at ${from} --unaided\` keeps them)` : ""}; nothing replayed`;
  return `unaided: ${kept} of ${total} logs' runs from measure's kept answers (this code, fixtures, readings and options; --fresh replays them)${kept < total ? `, ${total - kept} replayed` : ""}`;
}

// Two sides' unaided runs paired by fight and operator (round 70, the round-69-census report point 1 and the
// round-69-team-chains report point 1: a change's unaided effect was two means a side, and its per-fight and
// per-operator changes a scratch diff of two `--json` dumps). measure prints it for --base, each --variant against the
// plain tree and each --split part; a view comparing two runs (`zmdlogs unaided --against…`) reads the same record.
// Development logs only: no hold-out is ever simulated (scripts/measure-jobs/unaided.ts refuses one).

/** What a comparison reads of a fight's unaided run: its totals, team and (for the combo counts) its presses. */
export type UnaidedCompared = Pick<UnaidedRun, "several" | "simulated" | "logged" | "team"> & { readonly presses?: UnaidedRun["presses"] };

/** One fight's error (simulated ÷ logged − 1, %) on both sides. */
export interface UnaidedFightChange {
  readonly key: string;
  readonly before: number;
  readonly after: number;
}

/** One operator's error over the fights both sides have (mean, mean |·|, %), on both sides. */
export interface UnaidedOperatorChange {
  readonly operator: string;
  readonly fights: number;
  readonly before: { readonly mean: number; readonly meanAbs: number };
  readonly after: { readonly mean: number; readonly meanAbs: number };
}

/** The combos a gate held (started late) or dropped, over the fights both sides have. */
export interface UnaidedComboCount {
  readonly held: number;
  readonly dropped: number;
}

/**
 * Two sides' unaided runs compared on the fights against one target both have (a several-targets fight's totals
 * aren't comparable): the fights' mean and mean |·| per side, the fights whose total moved (the largest change first),
 * every operator's mean per side (the largest change first), and the combos held or dropped per side where both sides'
 * runs carry their presses.
 */
export interface UnaidedComparison {
  readonly fights: number;
  readonly before: { readonly mean: number; readonly meanAbs: number };
  readonly after: { readonly mean: number; readonly meanAbs: number };
  readonly moved: readonly UnaidedFightChange[];
  readonly operators: readonly UnaidedOperatorChange[];
  readonly combos?: { readonly before: UnaidedComboCount; readonly after: UnaidedComboCount };
}

const pctOf = (simulated: number, logged: number) => (logged > 0 ? 100 * (simulated / logged - 1) : null);
const meanOf = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);

/** The combos a gate held or dropped among presses (UnaidedPress: a combo with its gate set, started late or never). */
export function unaidedComboCount(presses: UnaidedRun["presses"]): UnaidedComboCount {
  let held = 0;
  let dropped = 0;
  for (const p of presses) {
    if (p.kind !== "combo" || !p.gate) continue;
    if (p.start === null) dropped++;
    else if (p.own > 0) held++;
  }
  return { held, dropped };
}

/** Two sides' unaided runs compared (UnaidedComparison), by the keys both maps have. */
export function compareUnaided(before: ReadonlyMap<string, UnaidedCompared>, after: ReadonlyMap<string, UnaidedCompared>): UnaidedComparison {
  const both = [...after.keys()].filter((k) => before.has(k)).sort();
  const errs: { key: string; before: number; after: number }[] = [];
  const ops = new Map<string, { before: number[]; after: number[] }>();
  let presses = true;
  const combos = { before: { held: 0, dropped: 0 }, after: { held: 0, dropped: 0 } };
  for (const k of both) {
    const [b, a] = [before.get(k) as UnaidedCompared, after.get(k) as UnaidedCompared];
    if (b.presses && a.presses) {
      for (const [side, r] of [["before", b], ["after", a]] as const) {
        const c = unaidedComboCount(r.presses as UnaidedRun["presses"]);
        combos[side].held += c.held;
        combos[side].dropped += c.dropped;
      }
    } else presses = false;
    if (a.several || b.several) continue;
    const [eb, ea] = [pctOf(b.simulated.total, b.logged.total), pctOf(a.simulated.total, a.logged.total)];
    if (eb === null || ea === null) continue;
    errs.push({ key: k, before: eb, after: ea });
    for (const op of a.team) {
      const [ob, oa] = [pctOf(b.simulated.perOperator[op] ?? 0, b.logged.perOperator[op] ?? 0), pctOf(a.simulated.perOperator[op] ?? 0, a.logged.perOperator[op] ?? 0)];
      if (ob === null || oa === null) continue;
      const row = ops.get(op) ?? { before: [], after: [] };
      row.before.push(ob);
      row.after.push(oa);
      ops.set(op, row);
    }
  }
  const side = (xs: readonly number[]) => ({ mean: meanOf(xs), meanAbs: meanOf(xs.map(Math.abs)) });
  return {
    fights: errs.length,
    before: side(errs.map((e) => e.before)),
    after: side(errs.map((e) => e.after)),
    moved: errs.filter((e) => e.before !== e.after).sort((x, y) => Math.abs(y.after - y.before) - Math.abs(x.after - x.before) || x.key.localeCompare(y.key)),
    operators: [...ops].map(([operator, r]) => ({ operator, fights: r.before.length, before: side(r.before), after: side(r.after) })).sort((x, y) => Math.abs(y.after.mean - y.before.mean) - Math.abs(x.after.mean - x.before.mean) || x.operator.localeCompare(y.operator)),
    ...(presses && both.length ? { combos } : {}),
  };
}

/** How many moved fights unaidedComparisonLines lists by default (the rest a count). */
export const UNAIDED_FIGHTS_LISTED = 8;
/** An operator's mean that moved less than this many points isn't listed by unaidedComparisonLines (the census's "more than a point"). */
export const UNAIDED_OPERATOR_POINTS = 1;

/**
 * A comparison's lines (indented two spaces): the fights' mean and mean |·| before → after, the moved fights (the
 * largest UNAIDED_FIGHTS_LISTED by id, the rest a count; `listed`), the operators whose mean moved more than
 * UNAIDED_OPERATOR_POINTS (`points`) with their mean |·|, and the held and dropped combos per side. `id` names a fight
 * (default: its key's file name), `name` an operator. Development logs only, as the runs are.
 */
export function unaidedComparisonLines(c: UnaidedComparison, o: { readonly beforeLabel: string; readonly afterLabel: string; readonly id?: (key: string) => string; readonly name?: (op: string) => string; readonly listed?: number; readonly points?: number }): string[] {
  const w = (p: number) => `${p >= 0 ? "+" : "−"}${Math.abs(p).toFixed(1)}%`;
  const id = o.id ?? ((k: string) => (k.split("/").pop() as string).replace(/\.json$/, ""));
  const name = o.name ?? ((op: string) => op);
  const listed = o.listed ?? UNAIDED_FIGHTS_LISTED;
  const points = o.points ?? UNAIDED_OPERATOR_POINTS;
  const out = [`  ${o.afterLabel} against ${o.beforeLabel}, the ${c.fights} fights against one target both have: mean ${w(c.before.mean)} → ${w(c.after.mean)}, mean |·| ${c.before.meanAbs.toFixed(1)}% → ${c.after.meanAbs.toFixed(1)}%`];
  if (!c.moved.length) out.push("    no fight's total moved");
  else {
    const shown = c.moved.slice(0, listed);
    out.push(`    ${c.moved.length} fight(s) moved: ${shown.map((f) => `${id(f.key)} ${w(f.before)} → ${w(f.after)}`).join(", ")}${c.moved.length > shown.length ? `, and ${c.moved.length - shown.length} more` : ""}`);
  }
  const ops = c.operators.filter((x) => Math.abs(x.after.mean - x.before.mean) > points);
  if (ops.length) out.push(`    operators whose mean moved more than ${points} point(s): ${ops.map((x) => `${name(x.operator)} ${w(x.before.mean)} → ${w(x.after.mean)} (${x.fights} fight(s), mean |·| ${x.before.meanAbs.toFixed(1)}% → ${x.after.meanAbs.toFixed(1)}%)`).join("; ")}`);
  else if (c.moved.length) out.push(`    no operator's mean moved more than ${points} point(s)`);
  if (c.combos) out.push(`    combos a gate held or dropped: held ${c.combos.before.held} → ${c.combos.after.held}, dropped ${c.combos.before.dropped} → ${c.combos.after.dropped}`);
  return out;
}

/**
 * What a view's `--all` selection left out (round 60, the round-59-combo-windows report point 7: `gates --all
 * --operator Liino` said "every log's records (31)" where `zmdlogs list --with Liino` lists 36): the several-targets
 * logs with the selection's operators, which devFixtures' default (verified and pending) leaves out.
 */
export interface AllSelection {
  readonly severalLeftOut: number;
}

/** The clause keptLine adds for an `--all` selection (AllSelection), empty where nothing was left out. */
export const allClause = (all: AllSelection | undefined) => (all?.severalLeftOut ? ` (--all: the verified and pending logs; the ${all.severalLeftOut} several-targets log(s) left out)` : "");

/**
 * What a view does with the logs measure kept no records for: replays them (the default), or leaves them out (a view
 * that only reads kept records, `totals --by event`'s matched parts; and every view with --kept-from).
 */
export type KeptRest = "replayed" | "left out";

/**
 * The line a view prints on stderr: how many logs' records came from measure's answers, how many it replays (with
 * `from`, or `rest` "left out": how many it leaves out, with `from` the records being that commit's). `all`: the
 * selection was `--all` (AllSelection).
 */
export function keptLine(view: string, kept: number, total: number, from?: string, all?: AllSelection, rest: KeptRest = "replayed"): string {
  if (!total) return `${view}: no development log selected${allClause(all)}`;
  if (from === undefined && rest === "left out") {
    const left = total - kept;
    return `${view}: ${kept} of ${total} logs' records${allClause(all)} from measure's kept answers (this code, fixtures and readings)${left ? `; ${left} left out, not measured at this code (\`npm run measure\` keeps them)` : ""}; nothing replayed`;
  }
  if (from !== undefined) {
    const left = total - kept;
    return `${view}: the records measure kept at ${from}'s code (--kept-from), ${kept} of ${total} logs${allClause(all)}${left ? `; ${left} left out, not measured there at these fixtures and readings (\`npm run measure -- --at ${from}\` keeps them)` : ""}; nothing replayed`;
  }
  if (kept === total) return `${view}: every log's records (${total}${allClause(all)}) from measure's kept answers (this code, fixtures and readings; --fresh replays them)`;
  return `${view}: ${kept} of ${total} logs' records${allClause(all)} from measure's kept answers (this code, fixtures and readings), ${total - kept} replayed${kept ? "" : " (none kept: `npm run measure` at this code keeps them, a minute when its answers are cached)"}`;
}

/** How many commits back keptElsewhere looks (HEAD's ancestors, HEAD itself included): answercache.ts KEPT_ANCESTOR_DEPTH. */
export const KEPT_ELSEWHERE_DEPTH = KEPT_ANCESTOR_DEPTH;

/** A commit whose code measure kept a view's records at (keptElsewhere). */
export interface KeptElsewhere {
  /** The commit (abbreviated), how many commits before HEAD (0: HEAD itself, the tree's edits since uncommitted), and its records' count of the files asked. */
  readonly commit: string;
  readonly back: number;
  readonly kept: number;
}

/**
 * The newest commit among HEAD and its KEPT_ELSEWHERE_DEPTH − 1 ancestors (first parents) whose code measure kept this
 * view's records at for any of these files and readings, or null (round 60, the round-58-records-views report point 1:
 * a measure queued at one commit kept its records under that commit's code key; the agent committed meanwhile, and the
 * view at HEAD found none and would have replayed every log behind the lock). The walk is answercache.ts
 * nearestKeptCommit's (smoke's moved logs walk the same way): a commit whose code key has no folder in the answer
 * cache costs one `git ls-tree`; one that has is read as `--kept-from` would read it.
 */
export function keptElsewhere(view: RecordView, files: readonly string[], assume: Readonly<Record<string, string>>, opts: { readonly root?: string; readonly depth?: number } = {}): KeptElsewhere | null {
  const root = opts.root ?? ROOT;
  if (!files.length) return null;
  const near = nearestKeptCommit(
    "HEAD",
    (commit) => {
      const { kept } = keptRecords(view, files, assume, { root, from: commit });
      return kept.size ? kept.size : undefined;
    },
    { root, depth: opts.depth ?? KEPT_ELSEWHERE_DEPTH },
  );
  return near ? { commit: near.commit.slice(0, 9), back: near.back, kept: near.found } : null;
}

/** The hint a view prints where this tree's code has no kept records for some logs and a commit's has (keptElsewhere), else "". */
export function keptElsewhereHint(view: string, at: KeptElsewhere | null, total: number): string {
  if (!at) return "";
  const where = at.back === 0 ? "HEAD, this tree's edits since uncommitted" : commitsBackWords(at.back);
  return `${view}: measure kept ${at.kept} of these ${total} logs' records at ${at.commit} (${where}): --kept-from ${at.commit} reads them, nothing replayed (its record modules' judgements are that commit's)`;
}

// A development log's replay cost, read from measure's kept answers (round 50, the round-48-views-and-records report
// point 3: a unit test landed on c77c, whose replay took 77 s under load, and timed out; `zmdlogs list --costs`).
// Measure's entry answer keeps the seconds its worker took for the log (scripts/measure-jobs/entry.ts EntryAnswer
// `seconds`); this reads them at this tree's code, else at HEAD's, else at main's (their codes' kept answers: a
// measure there keeps them), nothing replayed. A hold-out's file is refused, as keptRecords refuses one. It lives here
// because a module reading the answer cache stays out of the code key (answercache.ts KEY_LEFT_OUT).

/** A log's kept replay seconds and the code they were measured at ("this tree", "HEAD" or "main"). */
export interface KeptCost {
  readonly seconds: number;
  readonly at: string;
  /**
   * The assumptions its run read (EntryAnswer.read: ids only), where that answer keeps them: `efsim assumptions
   * --cheapest <id>` (round 58, the round-56-engine-records report point 3: the cheapest log reading a reading took a
   * locked scratch probe).
   */
  readonly read?: readonly string[];
}

/**
 * The replay seconds measure kept for each development fixture (devFixtures' absolute `file`), at the first of this
 * tree's code, HEAD's and main's that has the log's entry answer under `assume`; a file none has is left out.
 * `caches`: a test's own (name, cache) list in place of those three.
 */
export function keptReplaySeconds(files: readonly string[], assume: Readonly<Record<string, string>> = {}, opts: { readonly root?: string; readonly caches?: readonly (readonly [string, AnswerCache | undefined])[] } = {}): Map<string, KeptCost> {
  const root = opts.root ?? ROOT;
  const keys = files.map((f) => [f, fixtureKey(f, root)] as const);
  const hold = keys.find(([, k]) => k.startsWith("holdout/") || k.startsWith("../"));
  if (hold) throw new Error(`replay costs: ${hold[1].startsWith("../") ? "a file outside fixtures/" : "a hold-out log"} asked for (development logs only: devFixtures)`);
  const lazy = (make: () => AnswerCache | undefined) => {
    let c: AnswerCache | undefined | null = null;
    return () => (c === null ? (c = openedOrNone(make)) : c);
  };
  const caches: (readonly [string, () => AnswerCache | undefined])[] = opts.caches
    ? opts.caches.map(([n, c]) => [n, () => c] as const)
    : [
        ["this tree", lazy(() => answerCache(root, assume))],
        ["HEAD", lazy(() => keptFromCache("HEAD", assume, root))],
        ["main", lazy(() => keptFromCache("main", assume, root))],
      ];
  const out = new Map<string, KeptCost>();
  for (const [file, key] of keys) {
    for (const [at, cache] of caches) {
      const a = cache()?.get(entryJobOf(key)) as { seconds?: unknown; read?: unknown } | undefined;
      if (typeof a?.seconds === "number") {
        out.set(file, { seconds: a.seconds, at, ...(Array.isArray(a.read) ? { read: a.read.filter((x): x is string => typeof x === "string") } : {}) });
        break;
      }
    }
  }
  return out;
}

/** A cache that fails to open (a ref git doesn't know: no main in a fresh clone) is none. */
function openedOrNone(make: () => AnswerCache | undefined): AnswerCache | undefined {
  try {
    return make();
  } catch {
    return undefined;
  }
}
