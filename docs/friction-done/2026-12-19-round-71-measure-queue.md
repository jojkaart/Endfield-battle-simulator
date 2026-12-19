# Round 71 agent A: measure, identity, snapshots and premerge (2026-12-19)

Task: friction round 71's nine points on measure, identity, snapshots:update
and premerge, among them splitting measure.ts's queue-time side into
scripts/measure-queue.ts. Branch: this worktree's, based on d7384bdd.

## 1. A test pinning the split's source file by path failed only at premerge

- **What happened:** after the split (scripts/split-module.ts, then
  `node scripts/identity.ts --base HEAD`: "a move"), lint:changed and every
  test file I ran passed. The first premerge failed on
  tests/lead-files.test.ts "lists a lock ticket's makers…". The test expects
  `"scripts/measure.ts"` among `--record ticket`'s files, and the
  runLockedAsync call had moved to measure-queue.ts. That premerge waited 46
  minutes for the lock before it ran, so the miss cost a second queue and
  run. The fix was a one-word change to the test (1834c932).
- **Cause:** split-module.ts and lint:changed find a moved declaration's
  tests through its importers and its name (test-inputs.ts namedTestsOf).
  A test that names the source file as a string, to check where a call
  lives, is found by neither. The move changes which file holds a call
  that a scan of the source text reads (lead-files.ts recordPath's grep),
  and no import edge leads there.
- **Suggestion:** at the end of a split, split-module.ts prints the test
  files whose text names the source path in a string literal, with one
  vitest command that runs them. lint:changed runs the same set when a
  commit adds a file next to an existing one in scripts/ or packages/. I
  tried the search, `rg -l '"scripts/measure\.ts"' tests`: 9 files,
  tests/lead-files.test.ts among them. Running all nine takes about a
  minute.
- **Files:** scripts/split-module.ts, scripts/lint-changed.ts
- **Why it helps:** a move's path-pinned tests fail in a minute in the
  worktree, not after a premerge queue. The cost is a few files run
  more often than needed.

## 2. split-module made an import cycle with a top-level-await entry, which deadlocked

- **What happened:** after the split, measure.ts's entry code (top-level
  `await`) dynamically imported measure-queue.ts, which imports measure.ts's
  helpers. A queued measure stopped with Node's "Warning: Detected unsettled
  top-level await" and did nothing. The dynamic import waits for measure.ts
  to finish evaluating, and measure.ts is waiting on that import. Finding it
  took a reproduction and an amend: I wrapped the entry in
  `async function entry()` and `void entry()`. The tests had passed, since
  they import measure.ts without running its entry.
- **Cause:** scripts put their work at module level behind the entry guard,
  some of it with top-level await. split-module.ts refuses static import
  cycles (`--allow-cycle`), but a dynamic import back from the source is a
  cycle it can't see. Today only scripts/measure-worker.ts still has a bare
  top-level await (`grep -c "^await \|^const .* = await " scripts/*.ts`).
  measure.ts's await sat inside an `if` block, which that grep misses.
- **Suggestion:** split-module.ts warns when the source's entry block (the
  `if (process.argv[1] && …)` guard) holds an `await` and the new module
  imports the source: "an entry with top-level await imported back by
  <new>: wrap it in an async main". scripts/scratch-template.ts already
  shapes new scripts as `main()`, so the warning brings old scripts in line.
- **Files:** scripts/split-module.ts
- **Why it helps:** the next split of a script entry (identity.ts,
  snapshots.ts and smoke.ts are as long as measure.ts was) avoids a
  silent hang that no test catches.

## 3. snapshots:update hands each queue-time decision to its run under the lock through its own environment variable

- **What happened:** for point 8 (stop for main by default in a worktree),
  snapshots.ts decides before the queue. The run under the lock is the same
  script spawned again with its flags dropped. In a worktree that run would
  have decided the default again and ignored `--no-stop-if-main-moved`. I
  had to make STOP_ENV carry "1" or "0" and have the second process keep
  it. Five such variables carry the decisions now: QUEUED_ENV, INPUTS_ENV,
  PENDING_ENV, FRESH_ENV and STOP_ENV. Each has its own parse and its own
  "is this the second process?" check.
- **Cause:** the decisions are spread over process.env rather than held
  in one record. Each new flag with a default that depends on where the
  run sits (worktree, main moved, kept runs) has to thread through it
  again, and a missed one silently changes meaning under the lock.
- **Suggestion:** one queue-time record, `{ code, inputs, pending, fresh,
  stopIfMainMoved }`, written to the file QUEUED_ENV already names. The run
  under the lock reads only that file and parses no flag again. A test
  spawns the second process with a record and checks that it honours each
  field.
- **Files:** scripts/snapshots.ts, tests/snapshot-file.test.ts
- **Why it helps:** the next flag is one field, and the under-the-lock
  side can't disagree with what was said at queue time.

## 4. A wait's progress line said "~1 min more" for 40 minutes

- **What happened:** `node scripts/runstate.ts wait scratch/premerge-final.log
  premerge --limit 9.5` printed "in the lock's queue for 26 min, estimated
  ~1 min more" at each of five returns. Premerge's own line said "behind
  p3measure.ts … overdue by 27 min: the estimate is a floor", but runstate's
  summary cut that line before the word "overdue". I couldn't tell whether
  to wait or to look at the holder without reading the log.
- **Cause:** runstate's summary takes the estimate's number and the head of
  the last line. When the holder is past its estimate, the "overdue" part,
  which is what matters, comes last and is cut.
- **Suggestion:** when the last lock line says "overdue", runstate wait's
  summary reads "behind <job> (overdue n min; no estimate)" in place of
  "estimated ~1 min more". lockqueue.ts's estimate for a waiter behind an
  overdue holder could also say "unknown" rather than a floor.
- **Files:** scripts/runstate.ts, scripts/lockqueue.ts
- **Why it helps:** a sub-agent waiting in ten-minute slices sees that
  the wait has no end it can estimate, and can do other work meanwhile.

## What worked well

- `node scripts/identity.ts --base <ref>` gave a move's proof in seconds
  ("nothing hashed can move"), and `--worker --logs` on two logs settled
  the pool change without a full measure.
- scripts/edit.ts batches with `--dry-run` made the for-the-lead file easy
  to check: `node scripts/edit.ts docs/for-the-lead/<slug>.md --dry-run`
  said all six CLAUDE.md blocks apply.
- Premerge's reuse ran 37 of 367 test files on the second run, so the
  rerun after a one-line test fix cost about 2.5 minutes of work.

## Outcome (round 72)

- 1 (A test pinning the split's source file by path failed only at premerge): done (1b751fe7): agent A: split-module and lint:changed name the tests quoting a moved source's path.
- 2 (split-module made an import cycle with a top-level-await entry, which deadlocked): done (b1acde35): agent A: split-module warns of a top-level await in a source that a new file imports back.
- 3 (snapshots:update hands each queue-time decision to its run under the lock through its own environment variable): done (61b3d8d7): agent B: snapshots:update hands its run under the lock one queue-time record.
- 4 (A wait's progress line said "~1 min more" for 40 minutes): done (fcd9cf3e): agent B: `runstate wait` gives no estimate behind an overdue holder.
