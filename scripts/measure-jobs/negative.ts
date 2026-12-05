// The measure worker's "negative" job (round 46, split from scripts/measure-worker.ts: scripts/measure-jobs/context.ts):
// the negative control on one verified log (tests/slow/negative-control.test.ts, the same counting). A change here
// decides JOB_FORMATS.negative (scripts/measure-format.ts WORKER_FILES).
//
// Usage: a module (scripts/measure-worker.ts); no entry point.

import type { JobContext } from "./context.ts";

/** The negative control's count for one factor: chance matches among the judged hits (the test's own counting). */
export interface NegativeCount {
  readonly factor: number;
  readonly matches: number;
  readonly judged: number;
}

/* eslint-disable @typescript-eslint/no-explicit-any -- the tree's own modules, of whatever commit: typed loosely */
/**
 * Every logged value scaled by each factor, the matches that are left (a recording buff's burst aside), out of the
 * judged hits.
 */
export function negativeOf(ctx: JobContext, fx: any, factors: readonly number[]): NegativeCount[] {
  const { logs, data, under } = ctx;
  return factors.map((k) => {
    const scaled = { ...fx, hits: fx.hits.map((h: any) => ({ ...h, value: Math.round(h.value * k), ...(h.uncapped !== undefined ? { uncapped: Math.round(h.uncapped * k) } : {}) })) };
    // Under the run's readings where the commit has snapshotEntry (the entries' own computation), else the test's call.
    const verdicts = (typeof logs.snapshotEntry === "function" ? logs.snapshotEntry(data, scaled, under ?? {}).verdicts : logs.checkLog(data, scaled)) as any[];
    const kept = verdicts.filter((v) => !(v.kind === "match" && (v.assumptions ?? []).some((a: any) => a.kind === "recordEnd")));
    const judged = kept.filter((v) => v.kind !== "uncovered" && !(v.kind === "unquantified" && v.reason !== "corrosion")).length;
    return { factor: k, matches: kept.filter((v) => v.kind === "match").length, judged };
  });
}
/* eslint-enable @typescript-eslint/no-explicit-any */
