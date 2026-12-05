// The measure worker's "placement" job (round 46, split from scripts/measure-worker.ts: scripts/measure-jobs/context.ts):
// a signature of a fixture's placed casts (measure --changed placement), its casts as measure prints a moved one with
// `hits`. scripts/identity.ts's "placement" part hashes the same signature (identity.ts in this folder), so a change
// here decides JOB_FORMATS.placement and .identity (scripts/measure-format.ts WORKER_FILES).
//
// Usage: a module (scripts/measure-worker.ts, scripts/measure-jobs/identity.ts); no entry point.

import { createHash } from "node:crypto";
import type { JobContext } from "./context.ts";

/* eslint-disable @typescript-eslint/no-explicit-any -- the tree's own modules, of whatever commit: typed loosely */
/** The placed casts' signature (placeHits' casts and each hit's cast, slot and frame), and with `withCasts` the casts. */
export function placementOf(ctx: JobContext, fx: any, withCasts = false): { placement: string; casts?: string[] } {
  const { logs, data } = ctx;
  const p = logs.placeHits(data, fx);
  const casts = logs.distinctCasts(p).map((c: any) => [c.operator, c.skillId, c.start]);
  const hits = fx.hits.map((h: any) => {
    const x = p.hits.get(h);
    return x ? [x.cast.start, x.cast.skillId, x.index, x.frame ?? null] : null;
  });
  const placement = createHash("sha1").update(JSON.stringify([casts, hits])).digest("hex");
  // A cast as measure prints a moved one: start (s), operator, skill.
  return withCasts ? { placement, casts: casts.map(([op, skill, start]: [string, string, number]) => `${(start / 1000).toFixed(2)} s ${op} ${skill}`) } : { placement };
}
/* eslint-enable @typescript-eslint/no-explicit-any */
