// Per-fight view records kept in measure's answers (round 44, the round-43-bias report point 2, the round-43-resources
// report point 3 and the round-43-time-gates report point 3: a per-operator view over every log replayed every fight
// again, 9 to 40 minutes under the test lock, right after a measure had replayed the same fights at the same code).
//
// measure's worker (scripts/measure-jobs/entry.ts) writes each development log's records into its entry answer
// (MeasureAnswer.records, a describing extra), from the check it made anyway (scripts/measured-records.ts recordsOf):
// `resources` (resourcesview.ts ResourceRecord), `gates` (gatesview.ts GateRow, the cast rows; no combo windows: those
// take a traced replay) and `bias` (BiasRow: operatorBias per operator). A hold-out's answer has none: the worker
// computes no record for a key under holdout/ or listed in the split, and keptRecords refuses one.
//
// A view reads them through keptRecords: the answer cache's entry answer for this tree's code, the fixture's content
// and the run's readings, and replays only the logs it lacks. Round 46 (the round-44-tools report point 1): a module of
// @efsim/logs, so the views (packages/cli/src/measured.ts) import it; scripts/measured-records.ts re-exports it beside
// the worker's recordsOf.

import { dirname, join, posix, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { answerCache, type AnswerCache } from "./answercache.ts";
import type { OperatorBias } from "./bias.ts";
import type { GateRow } from "./gatesview.ts";
import type { ResourceRecord } from "./resourcesview.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

/** The views whose records measure keeps (MeasureAnswer.records' fields). */
export const RECORD_VIEWS = ["resources", "gates", "bias"] as const;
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

/** Where kept records come from: this tree's code. */
export interface KeptRecordsOptions {
  readonly root?: string;
  /** A test's own cache (default: this tree's; none when the cache is off: every file missing). */
  readonly cache?: AnswerCache | undefined;
}

/**
 * The records of one view that measure kept for these development fixtures (absolute paths: devFixtures' `file`), at
 * this tree's code and these readings, and the files it kept none for (the caller replays them). A hold-out's file is
 * refused (it is never read, nor asked for).
 */
export function keptRecords<V extends RecordView>(view: V, files: readonly string[], assume: Readonly<Record<string, string>>, opts: KeptRecordsOptions = {}): { kept: Map<string, NonNullable<MeasuredRecords[V]>>; missing: string[] } {
  const root = opts.root ?? ROOT;
  const keys = files.map((f) => [f, fixtureKey(f, root)] as const);
  const hold = keys.find(([, k]) => k.startsWith("holdout/") || k.startsWith("../"));
  if (hold) throw new Error(`measured records: ${hold[1].startsWith("../") ? "a file outside fixtures/" : "a hold-out log"} asked for (development logs only: devFixtures)`);
  const cache = "cache" in opts ? opts.cache : answerCache(root, assume);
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

/** The line a view prints on stderr: how many logs' records came from measure's answers, how many it replays. */
export function keptLine(view: string, kept: number, total: number): string {
  if (!total) return `${view}: no development log selected`;
  if (kept === total) return `${view}: every log's records (${total}) from measure's kept answers (this code, fixtures and readings; --fresh replays them)`;
  return `${view}: ${kept} of ${total} logs' records from measure's kept answers (this code, fixtures and readings), ${total - kept} replayed${kept ? "" : " (none kept: `npm run measure` at this code keeps them, a minute when its answers are cached)"}`;
}
