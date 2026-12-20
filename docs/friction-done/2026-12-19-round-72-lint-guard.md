# Friction round 72 A: lint:changed, test reach, script side effects, splits (2026-12-19)

Task: agent A of friction round 72 (base 1f85bb17): seven points of the
round-71 reports on lint:changed's timeouts, the log-reach test's time, the
pending logs' test helpers, scripts' module side effects, the fixture-data
scan and split-module. Branch: this worktree's.

## 1. A timeout re-run can't lift a test's own timeout argument

- **What happened:** to check point 1's re-run end to end I ran a probe
  test through lint-changed.ts vitestWithRerun with a real vitest: a test
  that waits 1.5 s failed at `--testTimeout=1000` and passed on the re-run
  at `--testTimeout=300000`. The same test with its own timeout argument
  (`it(…, fn, 1000)`) timed out again on the re-run: vitest's per-test
  argument wins over the command line's `--testTimeout`. One of the two
  files round 71's report timed out on, tests/lint-changed.test.ts "names
  the tests of a changed declaration the quick way", has its own
  `30_000`; `rg -c '(30|60)_000' tests/*.test.ts` counts 46 such
  arguments. premerge's and smoke's re-runs have the same limit.
- **Cause:** a test's explicit timeout is a number in its source; nothing
  ties it to the re-run's 300 s.
- **Suggestion:** a helper `testTimeout(ms)` in tests/helpers/ that
  returns `ms` times a factor read from an environment variable
  (`EFSIM_TIMEOUT_SCALE`), which premerge, smoke and lint:changed's
  re-runs set (e.g. 5); the explicit arguments go through it (a
  mechanical edit, `node scripts/edit.ts`). Tried: the probe above, at
  the base of this branch.
- **Files:** tests/helpers/ (a new timeout helper), the test files with
  an explicit timeout, scripts/premerge.ts, scripts/smoke.ts,
  scripts/lint-changed.ts
- **Why it helps:** a re-run alone then helps every timed-out test, not
  only the ones on the default timeout; without it the guard still
  refuses a commit for those, and `--no-verify` comes back.

## 2. A test reading `treeAt("HEAD")` fails before the commit that the guard wants lint:changed to pass first

- **What happened:** point 3's test (every tests/ helper of the pending
  logs' closure carries a header line) first read `treeAt("HEAD")`, like
  the other tests of its describe. It failed in lint:changed while the
  headers were only on disk, and the commit guard needs that lint:changed
  pass before the commit that would make it pass. I switched it to
  `treeWithDisk(treeAt("HEAD"))`; one lint run lost.
- **Cause:** tests/test-inputs.test.ts's real-tree tests read the commit,
  not the working tree; a test checking a property a branch is adding sees
  the old state until the commit.
- **Suggestion:** a line in the describe's comment (and in
  docs/design/tests.md near the source-scan rules): a test checking a
  property of the real tree that a branch may be changing reads
  `treeWithDisk(treeAt("HEAD"))`; only one checking test-inputs' own
  rules on a fixed tree reads `treeAt("HEAD")`.
- **Files:** tests/test-inputs.test.ts, docs/design/tests.md
- **Why it helps:** the next such test passes lint:changed before its
  commit, with no detour.

## 3. A module-level environment write in premerge.ts mislabelled other tools' test times

- **What happened:** point 4's new scan found premerge.ts setting
  `EFSIM_TEST_TIMES ??= "premerge"` and `EFSIM_PROGRESS_DONE = "0"` at its
  top. lint-changed.ts, smoke.ts and snapshots.ts import premerge.ts, so
  their vitest runs (with the progress reporter) appended their file and
  test times to efsim-test-times.jsonl labelled `premerge`, and
  test-times.ts latestTimes (lint:changed's named-test budget, the slowest
  files) read them as premerge's. Moved under the entry guard (c5d6cde0).
- **Cause:** the records carry a label a parent process's environment
  sets, inherited by whatever imports the module.
- **Suggestion:** test-times.ts reads a `premerge` record only with the
  suite's whole file count (a partial run of a few files is no premerge
  run), so the records written before this round don't skew the budget;
  or the reporter writes the label only where the parent passed it
  explicitly.
- **Files:** scripts/test-times.ts
- **Why it helps:** the named-test budget and the suite review read
  premerge's own times.

## What worked well

- `npm run bench` with `node scripts/at-commit.ts HEAD` gave the reach
  test's before and after in one command.
- scripts/edit.ts blocks for every multi-line edit, backticks included;
  `--dry-run` on the for-the-lead file before committing it.
- One commit a point made the container restart mid-run cost nothing but
  the run itself.

## Outcome (round 73)

- 1 (A timeout re-run can't lift a test's own timeout argument): done (6b0789b4, 7635c487, 5ff102b1, 22895304, b211dc72): agent A: tests/helpers/timeout.ts `testTimeout(ms)`, the longer of `ms` and EFSIM_TEST_TIMEOUT, which premerge's, smoke's and lint:changed's re-runs set (vitest-progress.ts RERUN_ARGS and RERUN_ENV: a 300 s test and hook timeout); the 21 explicit timeouts in 13 test files go through it (B's testlock-hold and C's rules-cli tests in commits of their own), and tests/test-timeout.test.ts holds every test, describe and hook to it (b211dc72: engine-assumptions' registry assertion takes the new scan).
- 2 (A test reading `treeAt("HEAD")` fails before the commit that the guard wants lint:changed to pass first): done (4d7ad5b1): agent A: tests/test-inputs.test.ts's real-tree property tests read `onDisk()` (treeWithDisk), the rule tests on a fixed tree keep HEAD; docs/design/tests.md "A test of the real tree".
- 3 (A module-level environment write in premerge.ts mislabelled other tools' test times): done (1b9cc64a, fc420ba0): agent A: test-times.ts premergeRecords counts a `premerge` record from before LABELS_CLEAN_SINCE (main's merge of round 72) only as a whole run; the cost, a decision: premerge's own narrowed runs of that time are dropped with the mislabelled ones. fc420ba0 moved tests/premerge.test.ts's short-hold records after the cutoff.
