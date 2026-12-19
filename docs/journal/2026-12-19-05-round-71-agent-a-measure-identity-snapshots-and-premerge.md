## 2026-12-19: Round 71 agent A: measure, identity, snapshots and premerge friction

Goal: friction round 71's measure, identity, snapshots and premerge points
(the round-70 reports tests-reach-lock 2, friction-docs 1, measure-records
1–4, unaided-views 1–2, guard-registries 3). All nine done, each its own
commit; no log replayed differently, no worker answer changed.

What was done:

- The split first (measure-records point 4): measure's queue-time side
  (measureTicket, the cache plan, coveringPeers, repoint, the queue itself)
  moved to scripts/measure-queue.ts with scripts/split-module.ts;
  `node scripts/identity.ts --base d7384bdd`: "a move", same. measure.ts's
  entry is now an `entry()` function: a dynamic import of measure-queue.ts,
  which imports measure.ts, deadlocked on measure.ts's own top-level await.
  measure-queue.ts imports measure.ts, never the other way (no re-exports:
  they would make a static cycle), so agent C's kept-unaided-time change
  belongs in measure-queue.ts (measureTicket, keptWork,
  UNAIDED_COST_FACTOR). The holdout-blindness registry reads both halves.
- measure.ts `pool` hands each answer the job its worker had in flight
  (one at a time), so one call takes several job kinds of one log;
  identity.ts runs its identity and entry jobs in one pool
  (tests/measure-pool.test.ts, a stub worker).
- snapshots:update takes the pending step's files from HEAD's committed
  ones where premerge passed every pending log test file at the same
  narrow key (snapshots.ts passedPending), and says at queue time why the
  step runs and which files reach the pending logs' check (logReach);
  identity's cheap plans say what snapshots:update will do.
- identity with `--logs` of at most SMALL_MEASURE_LOGS logs runs outside
  the lock at a fixed snapshot of the tree (identity.ts smallIdentity).
- premerge: vitest-progress.ts notes each passed file
  (EFSIM_PASSED_FILES), and a run that ends without its table leaves them
  in scratch/premerge-partial/; the next run at the same clean tree takes
  them as passes (premerge.ts takePartial, at most PARTIAL_HOURS old).
- `npm run measure -- --dry-queue`: every queue-time decision said (at
  once or queued, the cache plan, lane and minutes), nothing queued, no
  peer waited for (tests/measure-queue.test.ts on a throwaway lock).
- snapshots:update's watch leaves out the test files outside the suites
  it runs (snapshots.ts runReads); premerge and snapshots:update stop for
  main by default in a linked worktree (premerge.ts stopsForMain,
  `--no-stop-if-main-moved`).
- The worker's header and docs/design/tests.md say that the worker runs
  other commits' engines: a newer export is feature-detected.

Decisions: friction-docs point 1's "--log-reach names its files in
lint:changed" half is B's file and was left; snapshots says the reach
itself instead. The guard-registries point's optional stub-engine test
was left out. CLAUDE.md's lines are in
docs/for-the-lead/round-71-measure-queue.md (six blocks, dry-run
applies).
