// A worker thread of scripts/measure.ts (and scripts/identity.ts): loads one checkout's code (the working tree's, or an
// at-commit worktree's: `workerData.tree`) and its game data once, then answers each job it's sent with its kind's
// module (round 46, the round-44-structure report point 1: scripts/measure-jobs/context.ts): a fixture's snapshot entry
// (entry.ts), a signature of its placed casts (placement.ts), its negative control (negative.ts), scripts/identity.ts's
// hashes (identity.ts), variant trees' entries on this tree's one check (totals.ts, round 62), or a development log's
// unaided simulation (unaided.ts, round 68). This file is the
// dispatcher: a change here decides ANSWER_FORMAT (scripts/measure-format.ts).
//
// The tree's packages are imported by path, so a commit from before this script existed can be measured too (any
// commit with packages/logs, 2026-11-16 on).

import { join } from "node:path";
import { parentPort, workerData } from "node:worker_threads";
import { loadTree, type JobContext, type MeasureJob } from "./measure-jobs/context.ts";
import { entryJobs } from "./measure-jobs/entry.ts";
import { dataIdentity, dataPartsIdentity, identityOf } from "./measure-jobs/identity.ts";
import { negativeOf } from "./measure-jobs/negative.ts";
import { placementOf } from "./measure-jobs/placement.ts";
import { totalsJobs } from "./measure-jobs/totals.ts";
import { unaidedJobs } from "./measure-jobs/unaided.ts";

// The answers' types where measure.ts, identity.ts and the tests have always read them.
export type { MeasureAnswer, MeasureJob } from "./measure-jobs/context.ts";
export type { EntryAnswer, GateSummary, HitRow, HoldsSig, HoldUnit, PartRow, PerHit, Rolls, ShareKind, Shares, WorkerExtra } from "./measure-jobs/entry.ts";
export { WORKER_EXTRAS } from "./measure-jobs/entry.ts";
export type { NegativeCount } from "./measure-jobs/negative.ts";

const { tree, assume } = workerData as { tree: string; assume?: Record<string, string> };
// The tree's packages, each through its own node_modules/@efsim links (context.ts checkTreeLinks).
const { logs, dataPkg, data, engine } = await loadTree(tree);
const under = assume && Object.keys(assume).length ? { assume } : undefined;
if (under) {
  // Older commits' replays take no readings: refuse rather than measure the defaults under another name.
  if (typeof engine.allAssumptions !== "function") throw new Error("--assume: this commit's engine has no assumption registry (packages/engine/src/assumptions.ts)");
  const known = engine.allAssumptions(data) as { id: string; readings: Record<string, string> }[];
  // The engine's one check (readingProblem, round 70, the round-68-engine report point 2); a tree before it checks
  // the named readings alone (before round 68 there were no free values, EngineAssumption.numeric).
  const problem =
    typeof engine.readingProblem === "function"
      ? (engine.readingProblem as (k: unknown, id: string, r: string) => string | null).bind(undefined, known)
      : (id: string, r: string) => (known.some((a) => a.id === id && (typeof engine.isReading === "function" ? (engine.isReading as (a: unknown, r: string) => boolean)(a, r) : r in a.readings)) ? null : `no such reading (${known.map((a) => a.id).join(", ")})`);
  for (const [id, r] of Object.entries(under.assume)) {
    const why = problem(id, r);
    if (why) throw new Error(`--assume ${id}=${r}: ${why}`);
  }
}
const ctx: JobContext = { tree, logs, engine, dataPkg, data, under };
const entry = entryJobs(ctx);
const totals = totalsJobs(ctx, entry);
const unaided = unaidedJobs(ctx);

parentPort?.on("message", (job: MeasureJob) => void answer(job));

async function answer(job: MeasureJob): Promise<void> {
  const start = performance.now();
  const seconds = () => (performance.now() - start) / 1000;
  if (job.what === "data" || job.what === "data-parts") {
    parentPort?.postMessage({ key: job.key, identity: job.what === "data" ? dataIdentity(ctx) : dataPartsIdentity(ctx), seconds: seconds() });
    return;
  }
  try {
    const fx = logs.readLogFixture(join(job.fixtures ?? join(tree, "fixtures"), job.key));
    if (job.what === "negative") parentPort?.postMessage({ key: job.key, negative: negativeOf(ctx, fx, job.factors ?? [0.97, 1.03]), seconds: seconds() });
    else if (job.what === "identity") parentPort?.postMessage({ key: job.key, identity: identityOf(ctx, fx), seconds: seconds() });
    else if (job.what === "entry") parentPort?.postMessage({ ...entry.answer(fx, job), seconds: seconds() });
    else if (job.what === "totals") parentPort?.postMessage({ ...(await totals.answer(fx, job)), seconds: seconds() });
    else if (job.what === "unaided") parentPort?.postMessage({ ...unaided.answer(fx, job), seconds: seconds() });
    else parentPort?.postMessage({ key: job.key, ...placementOf(ctx, fx, job.hits === true), seconds: seconds() });
  } catch (e) {
    parentPort?.postMessage({ key: job.key, error: e instanceof Error ? `${e.message}\n${e.stack ?? ""}` : String(e) });
  }
}
parentPort?.postMessage({ ready: true });
