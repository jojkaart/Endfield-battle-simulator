// A worker thread of scripts/measure.ts (and scripts/identity.ts): loads one checkout's code (the working tree's, or an
// at-commit worktree's: `workerData.tree`) and its game data once, then answers each job it's sent with its kind's
// module (round 46, the round-44-structure report point 1: scripts/measure-jobs/context.ts): a fixture's snapshot entry
// (entry.ts), a signature of its placed casts (placement.ts), its negative control (negative.ts), scripts/identity.ts's
// hashes (identity.ts), variant trees' entries on this tree's one check (totals.ts, round 62), or a development log's
// unaided simulation (unaided.ts, round 68). This file is the
// dispatcher: a change here decides ANSWER_FORMAT (scripts/measure-format.ts).
//
// The tree's packages are imported by path, so a commit from before this script existed can be measured too (any
// commit with packages/logs, 2026-11-16 on). So this file and the job modules run against other commits' engines and
// logs (--at, --base, identity's base; round 71, the round-70-guard-registries report point 3): a call to an engine or
// logs export added after the oldest commit a measure may name feature-detects it (`typeof engine.x === "function"`)
// and keeps the old path, as allAssumptions and readingProblem do below.

import { join } from "node:path";
import { parentPort, workerData } from "node:worker_threads";
import { loadTree, type JobContext, type JobKind, type MeasureJob } from "./measure-jobs/context.ts";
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

/* eslint-disable @typescript-eslint/no-explicit-any -- a fixture of the tree's own @efsim/logs */
/**
 * Each job kind's answer without its time (round 70, the round-68-measure-lock report point 1: a chain of `job.what`
 * tests, whose last branch answered any other kind as a placement): one line per kind, typed by JobKind, so a kind
 * declared in measure-jobs/context.ts JOB_KIND_SPECS without its line here fails the typecheck. `fixture` reads the
 * job's log (the compiled data's kinds read none).
 */
const ANSWERS: { readonly [K in JobKind]: (job: MeasureJob, fixture: () => any) => object | Promise<object> } = {
  entry: (job, fixture) => entry.answer(fixture(), job),
  placement: (job, fixture) => ({ key: job.key, ...placementOf(ctx, fixture(), job.hits === true) }),
  negative: (job, fixture) => ({ key: job.key, negative: negativeOf(ctx, fixture(), job.factors ?? [0.97, 1.03]) }),
  identity: (job, fixture) => ({ key: job.key, identity: identityOf(ctx, fixture()) }),
  data: (job) => ({ key: job.key, identity: dataIdentity(ctx) }),
  "data-parts": (job) => ({ key: job.key, identity: dataPartsIdentity(ctx) }),
  totals: (job, fixture) => totals.answer(fixture(), job),
  unaided: (job, fixture) => unaided.answer(fixture(), job),
};
/* eslint-enable @typescript-eslint/no-explicit-any */

parentPort?.on("message", (job: MeasureJob) => void answer(job));

async function answer(job: MeasureJob): Promise<void> {
  // Every kind's answer gets the job's `seconds` here, never in its module (context.ts KeptAnswer, round 72).
  const start = performance.now();
  const seconds = () => (performance.now() - start) / 1000;
  // The compiled data's kinds read no fixture and answer outside the try, as they always have.
  if (job.what === "data" || job.what === "data-parts") {
    parentPort?.postMessage({ ...(await ANSWERS[job.what](job, () => undefined)), seconds: seconds() });
    return;
  }
  try {
    const answerOf = ANSWERS[job.what];
    if (!answerOf) throw new Error(`no such job kind: ${String(job.what)} (measure-jobs/context.ts JOB_KIND_SPECS)`);
    const fixture = () => logs.readLogFixture(join(job.fixtures ?? join(tree, "fixtures"), job.key));
    parentPort?.postMessage({ ...(await answerOf(job, fixture)), seconds: seconds() });
  } catch (e) {
    parentPort?.postMessage({ key: job.key, error: e instanceof Error ? `${e.message}\n${e.stack ?? ""}` : String(e) });
  }
}
parentPort?.postMessage({ ready: true });
