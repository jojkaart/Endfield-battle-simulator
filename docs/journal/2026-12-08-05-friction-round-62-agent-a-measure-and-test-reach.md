## 2026-12-08: Friction round 62 agent A: measure and test reach

Goal: five tooling points on measure and test reach, behaviour-preserving
(base 75a0885).

- **The totals job** (the backlog-after-round-60 point 2, the
  round-60-measure-records report point 1): a code variant whose changed
  declarations only the totals read (scripts/measure-totals.ts
  totalsOnly, a TypeScript reach check from composeCheck and the
  worker's own calls) no longer replays: one check per log on the plain
  tree, each variant's entryOfCheck and totals views on it
  (scripts/measure-jobs/totals.ts, JOB_FORMATS `totals: 1`). On 40d9,
  e82d and 3aa6 with three variants the answers equalled each variant's
  own entry job, in 12 s against 23 s; `identity --worker` (a totals
  check with a copy of the tree as its variant) answered the same. Not
  done: the queue-time estimates still count a routed variant as a
  replay.
- **Sides** (the round-60-measure-records report point 3): measure's
  section printers take one record; offsetLines kept its arguments,
  since scripts/snapshots.ts calls it.
- **nearestKeptCommit** (the round-60-test-reach report point 3): one
  ancestor walk in answercache.ts for smoke and keptElsewhere.
- **--with-named-tests** (the round-61-liino report point 4): smoke
  --only-named --moved-from <the run's folder> in the measure's ticket;
  the EFSIM-DONE line names the failing files.
- **test-inputs** (the round-60-test-reach report points 1, 2):
  `--changed --why` via keyReach; tests/snapshots is read file by file
  where a closure names its files (9 test files narrowed at HEAD, 32
  still whole because measure.ts, snapshots.ts or at-commit.ts are in
  their closures). The key's text is unchanged for a test that reads no
  snapshot, so the log check's keys keep their kept runs.

The CLAUDE.md lines are in docs/for-the-lead/round-62-a.md.
