# Round 72 agent B: the lock queue, snapshots, preflight (2026-12-19)

Task: friction round 72's agent B points: a several-thread job of a few
minutes in the lock's side lane, snapshots:update's queue-time record,
runstate wait's overdue line, preflight's snapshots line, verify-at
--with-helpers, the kept answers' seconds, and `runstate --touching
<file>:<function>`; branch worktree-agent-a9d2429c3a8160cf3, base 1f85bb17.

## 1. The lock's history keeps no threads and no queued estimate, so a lane rule's what-if guesses both

- **What happened:** point 1 asked to measure the side-lane rule on
  `with-lock --history`. The history's lines (lockqueue.ts Past) keep a
  run's key, time, wait, worktree and what was ahead, but not its
  `--workers` count nor the estimate it was queued with. My replay
  (lockqueue.ts replayArrivals) first took each run's own time as its
  estimate, and the rule looked nearly useless (the moved runs 551 → 473
  min of waits): a 61-min short measure, estimated at 61 min, was never
  "overrunning", so nothing started beside it. Estimating from the key's
  five earlier runs, as the queue does, gave 460 → 90 min, and the replay
  then matched the recorded waits for most runs. It still can't tell a
  one-thread job from a three-thread one, so `--what-if` moves every plain
  or single run under 10 min, and coresCover never refuses anything there.
- **Cause:** the history was written for medians and "what were the waits
  behind", not for replaying the queue.
- **Suggestion:** testlock.ts's history line (where a run's Past is
  appended) also keeps the ticket's `workers`, `expected` and `declared`;
  replayArrivals reads them where present (the key's earlier runs
  otherwise), and `--what-if` moves only the runs the rule would move
  (`workers > 1`, or a declared `--expect`).
- **Files:** scripts/testlock.ts, scripts/lockqueue.ts, tests/testlock.test.ts
- **Why it helps:** the next lane rule is judged on what the queue knew at
  the time, not on a reconstruction; a field each, no format change for
  older lines.

## 2. verify-at at the base silently passes options the base doesn't know

- **What happened:** point 5's own case (tests/teammate-invariants.test.ts
  at e2971f42~1) now loads at the base with `--with-helpers`, and "fails,
  as it should", but on its sanity check `states.length > 10`: the base's
  unaidedRun ignores the `atPress` option the branch added, so the hook is
  never called. The tail printed shows the assertion, so a reader can tell,
  but the verdict line says the test tells the change apart.
- **Cause:** vitest strips types, so an object option the base's function
  doesn't declare is no error at run time.
- **Suggestion:** with `--with-helpers`, verify-at also typechecks the test
  file in the base's copy (`npx tsc --noEmit` on that file with the
  repository's config), and a "does not exist in type" error turns the
  verdict into "can't run there: <option> missing at the base" (as
  missingAtBase names a missing export).
- **Files:** scripts/verify-at.ts, tests/verify-at.test.ts
- **Weight:** 1
- **Why it helps:** a "fails before" verdict means the assertion the test
  is about, not the first one an unknown option breaks.

## 3. The run under the lock of snapshots:update can be tried only by hand

- **What happened:** to check point 2's record end to end I ran
  `EFSIM_TEST_LOCK_HELD=1 EFSIM_SNAPSHOTS_RUN_FILE=<a record with a stale
  code key> node scripts/snapshots.ts --fresh --costs`: it refused the run
  on the record's code and ignored the flags, as it should. A real run
  costs a lock ticket and ten minutes, and the unit tests cover only
  queuedPlan and the record's round trip.
- **Cause:** regenerate's first step after reading the record is the code
  check, then the suites; nothing stops between them.
- **Suggestion:** none needed beyond a test: tests/snapshot-file.test.ts
  spawns the script with such a record (stale code key) and checks the
  refusal names the record's paths, not the flags'. Not done: the spawn
  prints every tracked path, a few seconds; the hand check is in the
  journal.
- **Files:** tests/snapshot-file.test.ts
- **Why it helps:** the next field of QueuedRun is checked to reach the run
  under the lock without a ticket.

## What worked well

- scripts/edit.ts batches made each point's multi-file edit one call, and
  `npm run lint:changed` ran the right test files each time in seconds.
- The answer cache made point 4 checkable at once: the base's kept measure
  (133 logs) matched tests/snapshots, so the "matches" line was tried on
  real data, not only on a fixture.

## Outcome (round 73)

- 1 (The lock's history keeps no threads and no queued estimate, so a lane rule's what-if guesses both): done (3a3457a0): agent B: a history line (lockqueue.ts Past) keeps the ticket's estimate, `declared` (--expect) and `workers`; replayArrivals reads them where present, and `--what-if` moves only a run of declared threads or an estimate under 10 min; older lines keep the old guesses, counted apart.
- 2 (verify-at at the base silently passes options the base doesn't know): done (10650757): agent B: a test that fails at the base is typechecked there (typecheck-scratch.ts typeErrors, the base's tsconfig), with or without `--with-helpers`; an option, member or export its types lack makes the verdict "can't run there", exit 2 (the report's case now says "type check: atPress missing at the base").
- 3 (The run under the lock of snapshots:update can be tried only by hand): done (518274f7): agent B: tests/snapshot-file.test.ts spawns scripts/snapshots.ts with a record whose code has one path more and an unknown flag: it refuses on that path in about a second; runstate.ts RUNS_DIR takes EFSIM_RUNS_DIR so the spawn's run record goes to a temporary folder.
