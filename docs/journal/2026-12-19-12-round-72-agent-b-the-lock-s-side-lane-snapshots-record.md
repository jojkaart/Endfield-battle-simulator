## 2026-12-19: Round 72 agent B: the lock's side lane, snapshots' record, preflight's snapshots line

Goal: friction round 72's agent B points (the test lock, snapshots,
premerge, runstate, verify-at, the answer cache), base 1f85bb17.

What was done, one commit a point:

- A job of several threads expected under 10 min runs in the side lane as
  a short job (lockqueue.ts singleLane; beside a running single job only
  while the cores cover both, coresCover); a plain job whose record is
  under 10 min names `--workers <n>` (the round-71-player-model report
  point 2 and the round-71-rossi-combo-ultimate report point 1). Measured
  before it is lived with: `with-lock --history 72 --what-if` plays the
  history's arrivals and run times through the queue's rules twice
  (replayArrivals). Over the last 72 h, the 12 plain or single runs under
  10 min waited 460 → 90 min, premerges 488 → 454, test suites 433 → 427,
  short jobs 95 → 170 (the side lane's turns shared). The first replay
  took each run's own time as its estimate and showed the moved runs
  barely helped (551 → 473), because a 61-min short measure was never
  "overrunning"; estimating from the key's earlier runs, as the queue
  does, made the replay match the recorded waits for most runs. No
  rules.ts option was needed: `with-lock --workers 3 --expect 3` does it.
- snapshots:update hands its run under the lock one queue-time record,
  QueuedRun, in the file EFSIM_SNAPSHOTS_RUN_FILE names, in place of five
  environment variables; the run under the lock parses no flag (the
  round-71-measure-queue report point 3).
- `runstate.ts wait` reads a heartbeat behind an overdue holder as "behind
  <job> (overdue by n min; no estimate …)" (the same report's point 4).
- `premerge --preflight` (and `answer-cache.ts --snapshots`) says whether
  snapshots:update is due, from the kept plain entries of HEAD's code
  against tests/snapshots' log verdicts, hold-outs a count (the
  round-71-versions-casts-leadfiles report point 3). At this branch it
  says "matches" (133 logs) against the base's kept measure.
- `verify-at --test --with-helpers` takes the test's tests/ helpers along
  and names what the base still lacks (the round-71-unaided-views report
  point 1). On the report's own case (teammate-invariants at e2971f42~1)
  the test now loads and fails, but on its `states.length > 10` sanity
  check, since the base has no `atPress` hook: the printed tail says which
  assertion, and that one needs an at-commit probe still.
- measure-jobs/context.ts KeptAnswer: the posted shape with the worker's
  seconds; `answer-cache.ts --count` sums the kept seconds (the same
  report's point 4). Types and comments only: no format bump.
- `runstate.ts --touching <file>:<function>`: the other branches that
  moved, deleted or edited a declaration, and main's move since the merge
  base; docs/friction/README.md's brief rule (the same report's point 5).

CLAUDE.md lines: docs/for-the-lead/round-72-lock-queue.md. No snapshot
moved (tooling only).
