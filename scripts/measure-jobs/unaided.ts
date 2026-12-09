// The measure worker's "unaided" job (round 68, the round-67-teammates report point 3: a round's unaided numbers before
// and after a change were two locked `zmdlogs unaided --all --json` runs of about 7 min each, again after each merge of
// main): one development log's unaided simulation (packages/logs unaided.ts unaidedRun, the run `zmdlogs unaided`
// makes per fight, its `landings` left out), kept in the answer cache by code, fixture and readings like every answer,
// so `zmdlogs unaided --kept-from <ref>` reads a commit's runs with no replay and no lock. measure runs it with
// `--unaided` (the measured tree's logs, and --base's), and prints the fights' mean error per side. A hold-out's key is
// refused (never simulated, never kept): measured-records.ts recordsWanted, by the tree's split. A change here decides
// JOB_FORMATS.unaided (scripts/measure-format.ts WORKER_FILES).
//
// Usage: a module (scripts/measure-worker.ts); no entry point.

import type { UnaidedRun } from "../../packages/logs/src/unaided.ts";
import { recordsWanted, unaidedJobOf } from "../measured-records.ts";
import type { JobContext, MeasureJob } from "./context.ts";

/** An unaided job's answer: the fight's UnaidedRun (no landings). */
export interface UnaidedAnswer {
  readonly key: string;
  readonly unaided: UnaidedRun;
}

/**
 * The job a view and measure key one fight's kept run by (packages/logs measuredrecords.ts unaidedJobOf, which the view
 * reads with): the defaults carry no option.
 */
export const unaidedJob = (key: string, o: { readonly holds?: string | undefined; readonly strict?: boolean | undefined } = {}): MeasureJob => unaidedJobOf(key, o);

/* eslint-disable @typescript-eslint/no-explicit-any -- the tree's own modules, of whatever commit: typed loosely */
/** The unaided job on one checkout's code: a development fixture's run under the job's holds and the run's readings. */
export function unaidedJobs(ctx: JobContext): { answer(fx: any, job: MeasureJob): UnaidedAnswer } {
  const { tree, logs, engine, data, under } = ctx;
  let split: ReadonlySet<string> | null | undefined;
  const development = (key: string) => {
    if (split === undefined) {
      try {
        split = typeof logs.readLogSplit === "function" ? (logs.readLogSplit(tree).holdout as ReadonlySet<string>) : null;
      } catch {
        split = null;
      }
    }
    return recordsWanted(key, split);
  };
  return {
    answer(fx, job) {
      if (typeof logs.unaidedRun !== "function") throw new Error("this commit's @efsim/logs has no unaidedRun (round 65 on)");
      // Never a hold-out's (nor a key whose split can't be told): measure asks only development logs.
      if (!development(job.key)) throw new Error("an unaided job is for a development log only (a hold-out's is never simulated)");
      const readings = under?.assume;
      // The view's data: the readings' curve (zmdlogs.ts passes withCurveReading's).
      const curved = typeof engine.withCurveReading === "function" ? engine.withCurveReading(data, readings ?? {}) : data;
      const short = typeof logs.shortId === "function" ? String(logs.shortId(fx.id)) : String(fx.id);
      const run = logs.unaidedRun(curved, short, fx, { ...(readings ? { assume: readings } : {}), topUp: job.strict !== true, holds: job.holds ?? "pauses" }) as UnaidedRun;
      const { landings: _landings, ...kept } = run;
      return { key: job.key, unaided: kept };
    },
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */
