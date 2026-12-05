// A worker thread of scripts/measure.ts (and scripts/identity.ts): loads one checkout's code (the working tree's, or an
// at-commit worktree's: `workerData.tree`) and its game data once, then answers each job it's sent with its kind's
// module (round 46, the round-44-structure report point 1: scripts/measure-jobs/context.ts): a fixture's snapshot entry
// (entry.ts), a signature of its placed casts (placement.ts), its negative control (negative.ts), or scripts/identity.ts's
// hashes (identity.ts). This file is the dispatcher: a change here decides ANSWER_FORMAT (scripts/measure-format.ts).
//
// The tree's packages are imported by path, so a commit from before this script existed can be measured too (any
// commit with packages/logs, 2026-11-16 on).

import { existsSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { parentPort, workerData } from "node:worker_threads";
import type { JobContext, MeasureJob } from "./measure-jobs/context.ts";
import { entryJobs } from "./measure-jobs/entry.ts";
import { dataIdentity, dataPartsIdentity, identityOf } from "./measure-jobs/identity.ts";
import { negativeOf } from "./measure-jobs/negative.ts";
import { placementOf } from "./measure-jobs/placement.ts";

// The answers' types where measure.ts, identity.ts and the tests have always read them.
export type { MeasureAnswer, MeasureJob } from "./measure-jobs/context.ts";
export type { EntryAnswer, GateSummary, HitRow, HoldsSig, HoldUnit, PartRow, PerHit, Rolls, ShareKind, Shares, WorkerExtra } from "./measure-jobs/entry.ts";
export { WORKER_EXTRAS } from "./measure-jobs/entry.ts";
export type { NegativeCount } from "./measure-jobs/negative.ts";

/* eslint-disable @typescript-eslint/no-explicit-any -- the tree's own modules, of whatever commit: typed loosely */
const { tree, assume } = workerData as { tree: string; assume?: Record<string, string> };
// The tree's packages import each other through its node_modules/@efsim links: one missing or pointing elsewhere
// reads another checkout's code (round 31, the round-32-control-end report point 2: a variant run was suspected of
// reading the live tree; this makes that impossible to happen silently).
for (const p of ["engine", "data", "logs"]) {
  if (!existsSync(join(tree, "packages", p))) continue;
  const link = join(tree, "node_modules", "@efsim", p);
  const to = existsSync(link) ? realpathSync(link) : null;
  if (to !== realpathSync(join(tree, "packages", p))) throw new Error(`${tree}: @efsim/${p} ${to ? `resolves to ${to}, another checkout's code` : "isn't linked, so it resolves to a parent checkout's code"}: run node scripts/setup-worktree.ts there (scripts/at-commit.ts does)`);
}
const logs: any = await import(pathToFileURL(join(tree, "packages/logs/src/index.ts")).href);
const dataPkg: any = await import(pathToFileURL(join(tree, "packages/data/src/index.ts")).href);
const data = dataPkg.loadGameData();
const under = assume && Object.keys(assume).length ? { assume } : undefined;
const engine: any = await import(pathToFileURL(join(tree, "packages/engine/src/index.ts")).href);
if (under) {
  // Older commits' replays take no readings: refuse rather than measure the defaults under another name.
  if (typeof engine.allAssumptions !== "function") throw new Error("--assume: this commit's engine has no assumption registry (packages/engine/src/assumptions.ts)");
  const known = engine.allAssumptions(data) as { id: string; readings: Record<string, string> }[];
  for (const [id, r] of Object.entries(under.assume)) if (!known.some((a) => a.id === id && r in a.readings)) throw new Error(`--assume ${id}=${r}: no such reading (${known.map((a) => a.id).join(", ")})`);
}
const ctx: JobContext = { tree, logs, engine, dataPkg, data, under };
const entry = entryJobs(ctx);
/* eslint-enable @typescript-eslint/no-explicit-any */

parentPort?.on("message", (job: MeasureJob) => {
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
    else parentPort?.postMessage({ key: job.key, ...placementOf(ctx, fx, job.hits === true), seconds: seconds() });
  } catch (e) {
    parentPort?.postMessage({ key: job.key, error: e instanceof Error ? `${e.message}\n${e.stack ?? ""}` : String(e) });
  }
});
parentPort?.postMessage({ ready: true });
