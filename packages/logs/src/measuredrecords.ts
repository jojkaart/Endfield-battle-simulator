// Per-fight view records kept in measure's answers (round 44, the round-43-bias report point 2, the round-43-resources
// report point 3 and the round-43-time-gates report point 3: a per-operator view over every log replayed every fight
// again, 9 to 40 minutes under the test lock, right after a measure had replayed the same fights at the same code).
//
// measure's worker (scripts/measure-jobs/entry.ts) writes each development log's records into its entry answer
// (MeasureAnswer.records, a describing extra), from the check it made anyway (scripts/measured-records.ts recordsOf):
// `resources` (resourcesview.ts ResourceRecord), `gates` (gatesview.ts GateRow, the cast rows), `gateWindows` (the
// combo windows: the entry's replay traces every team operator's windows for a development log since round 46, the
// round-44-tools report point 2) and `bias` (BiasRow: operatorBias per operator). A hold-out's answer has none: the
// worker computes no record for a key under holdout/ or listed in the split, and keptRecords refuses one.
//
// A view reads them through keptRecords: the answer cache's entry answer for this tree's code (or, with `from`, a
// commit's: round 46, the round-45-time-gates report point 1), the fixture's content and the run's readings, and
// replays only the logs it lacks. Round 46 (the round-44-tools report point 1): a module of @efsim/logs, so the views
// (packages/cli/src/measured.ts) import it; scripts/measured-records.ts re-exports it beside the worker's recordsOf.

import { dirname, join, posix, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync, readFileSync } from "node:fs";
import { answerCache, blobId, commitAnswerCache, commitBlobs, type AnswerCache } from "./answercache.ts";
import type { OperatorBias } from "./bias.ts";
import type { GateRow, GateWindow } from "./gatesview.ts";
import type { ResourceRecord } from "./resourcesview.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

/** The views whose records measure keeps (MeasureAnswer.records' fields). */
export const RECORD_VIEWS = ["resources", "gates", "gateWindows", "bias"] as const;
export type RecordView = (typeof RECORD_VIEWS)[number];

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
    const a = cache?.get({ key, what: "entry" }) as { records?: MeasuredRecords } | undefined;
    const r = a?.records?.[view];
    if (r !== undefined) kept.set(file, r as NonNullable<MeasuredRecords[V]>);
    else missing.push(file);
  }
  return { kept, missing };
}

/**
 * The line a view prints on stderr: how many logs' records came from measure's answers, how many it replays (with
 * `from`: how many it leaves out, the records being that commit's).
 */
export function keptLine(view: string, kept: number, total: number, from?: string): string {
  if (!total) return `${view}: no development log selected`;
  if (from !== undefined) {
    const left = total - kept;
    return `${view}: the records measure kept at ${from}'s code (--kept-from), ${kept} of ${total} logs${left ? `; ${left} left out, not measured there at these fixtures and readings (\`npm run measure -- --at ${from}\` keeps them)` : ""}; nothing replayed`;
  }
  if (kept === total) return `${view}: every log's records (${total}) from measure's kept answers (this code, fixtures and readings; --fresh replays them)`;
  return `${view}: ${kept} of ${total} logs' records from measure's kept answers (this code, fixtures and readings), ${total - kept} replayed${kept ? "" : " (none kept: `npm run measure` at this code keeps them, a minute when its answers are cached)"}`;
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
      const a = cache()?.get({ key, what: "entry" }) as { seconds?: unknown; read?: unknown } | undefined;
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
