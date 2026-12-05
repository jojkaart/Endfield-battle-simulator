// What every measure job kind shares (round 46, the round-44-structure report point 1: identity's hashed parts lived in
// the measure worker, one module for every job kind, so a change to one kind's computation was a change to every
// kind's owner, blob and format file). scripts/measure-worker.ts loads one checkout's code into a JobContext and
// dispatches each job to its kind's module here: entry.ts (a log's snapshot entry and its describing extras),
// placement.ts (the placed casts' signature), negative.ts (the negative control), identity.ts (scripts/identity.ts's
// hashed parts, the compiled data's too). A module's text is checked against scripts/measure-format.ts WORKER_FILES,
// which names the kinds whose answers it computes, so its change decides those kinds' formats alone.
//
// Usage: a module (scripts/measure-worker.ts and the job modules); no entry point.

import { createHash } from "node:crypto";
import type { EntryAnswer } from "./entry.ts";
import type { NegativeCount } from "./negative.ts";

/**
 * Every job kind a worker answers (MeasureJob.what): each has its JOB_FORMATS entry and a WORKER_FILES script
 * (tests/answer-cache.test.ts), and `node scripts/identity.ts --base <ref> --worker` compares each kind's answers at
 * two trees' own workers (round 48, the round-46-measure report point 2).
 */
export const JOB_KINDS = ["entry", "placement", "negative", "identity", "data", "data-parts"] as const;
export type JobKind = (typeof JOB_KINDS)[number];

export interface MeasureJob {
  readonly key: string;
  /** A snapshot entry, a placement signature, or the negative control (a verified log scaled ×0.97 and ×1.03: tests/slow/negative-control.test.ts). */
  readonly what: JobKind;
  /** With the negative control: the factors to scale by. */
  readonly factors?: readonly number[];
  /** With an entry: each hit's verdict too (measure --hits); with a placement: its casts (--changed placement). Never asked for a hold-out. */
  readonly hits?: boolean;
  /**
   * Where to read the fixture (an absolute fixtures/ directory) when not the code tree's own: a log new since the
   * reference (or --base) commit is read from the measured tree, so the older code measures the same file.
   */
  readonly fixtures?: string;
}

export type MeasureAnswer =
  | EntryAnswer
  | { readonly key: string; readonly placement: string; readonly casts?: readonly string[]; readonly seconds: number }
  | { readonly key: string; readonly negative: readonly NegativeCount[]; readonly seconds: number }
  /** scripts/identity.ts: a hash per part of the log's replay record and placement (or of the compiled data: key "data"). */
  | { readonly key: string; readonly identity: Readonly<Record<string, string>>; readonly seconds: number }
  | { readonly key: string; readonly error: string };

/* eslint-disable @typescript-eslint/no-explicit-any -- the tree's own modules, of whatever commit: typed loosely */
/**
 * One checkout's code as the worker loaded it (the working tree's, or an at-commit worktree's), imported by path, so a
 * commit from before these scripts existed can be measured too (any commit with packages/logs, 2026-11-16 on).
 */
export interface JobContext {
  /** The checkout's root. */
  readonly tree: string;
  /** Its @efsim/logs, @efsim/engine and @efsim/data (packages/<p>/src/index.ts). */
  readonly logs: any;
  readonly engine: any;
  readonly dataPkg: any;
  /** Its game data (dataPkg.loadGameData()). */
  readonly data: any;
  /** The run's readings (--assume, a variant's), or undefined for the defaults. */
  readonly under: { readonly assume: Readonly<Record<string, string>> } | undefined;
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/** A value's sha1 over its JSON (the jobs' hashes). */
export const sha = (x: unknown) => createHash("sha1").update(JSON.stringify(x)).digest("hex");
