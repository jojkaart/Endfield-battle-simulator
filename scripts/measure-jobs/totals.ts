// The measure worker's "totals" job (round 62, the backlog-after-round-60 point 2 and the round-60-measure-records
// report point 1): a variant whose change reaches only the totals' rules (which of the replay's landings the totals
// count: onesided.ts, enginecheck.ts's totals, snapshotentry.ts; scripts/measure-totals.ts decides it) needs no replay of
// its own. The worker makes this tree's check once (entry.ts check: composeCheck, the replay, engineHits, checkLog)
// and gives each variant tree's entry answer from it: the variant's own entryOfCheck, engineReport, whiffShares and
// bias (entry.ts answerOfCheck's TotalsSide), this tree's for everything the replay decides. Round 60's probe
// (scripts/probes/totals/cross-tree-entry.ts) showed such an entry is the variant's own; `node scripts/identity.ts
// --base <ref> --worker` checks it on every run (its totals check: an identical tree's copy as the variant, against
// the entry job's answer).
//
// A variant tree's packages are a second module instance in the worker: its own @efsim/data's loadGameData() is the
// `raw` its entryOfCheck takes (its fixtureData knows only the GameData its own instance made: "derived by hand"
// otherwise), and the check's `data` stays this tree's. Each variant tree is loaded once per worker.
//
// Usage: a module (scripts/measure-worker.ts); no entry point.

import { loadTree, type JobContext, type MeasureJob } from "./context.ts";
import type { EntryAnswer, entryJobs, TotalsSide } from "./entry.ts";

/** The totals job on one checkout's code: each variant tree's entry answer to a fixture from this tree's one check. */
export function totalsJobs(ctx: JobContext, entry: ReturnType<typeof entryJobs>): { answer(fx: unknown, job: MeasureJob): Promise<{ key: string; totals: Omit<EntryAnswer, "seconds">[] }> } {
  const sides = new Map<string, Promise<TotalsSide>>();
  // The tree's own path is its own modules (identity --worker passes another checkout of the same code instead).
  const sideOf = (tree: string): Promise<TotalsSide> => {
    if (tree === ctx.tree) return Promise.resolve(ctx);
    let s = sides.get(tree);
    if (!s) sides.set(tree, (s = loadTree(tree)));
    return s;
  };
  return {
    async answer(fx, job) {
      const trees = job.variants ?? [];
      if (!trees.length) throw new Error("a totals job names its variant trees (MeasureJob.variants)");
      const loaded = await Promise.all(trees.map(sideOf));
      const shared = entry.check(fx, job);
      return { key: job.key, totals: loaded.map((side) => entry.answerOfCheck(fx, job, shared, side)) };
    },
  };
}
