## 2026-12-20: Friction round 73 A: test timeouts, the tree a test reads, test-times labels, lint:changed --paths

Goal: agent A of friction round 73 (base fbc28f03): the round-72-lint-guard
report points 1–3 and the round-72-rules-tools report point 1. A tooling
round: no log, unaided number or example total should move.

- **A test's own timeout** (lint-guard point 1): vitest's per-test argument
  wins over `--testTimeout`, so the timeout re-runs timed such a test out
  again. tests/helpers/timeout.ts `testTimeout(ms)` takes the longer of `ms`
  and EFSIM_TEST_TIMEOUT; premerge's, smoke's and lint:changed's re-runs and
  the progress reporter's printed re-run command take scripts/vitest-progress.ts
  RERUN_ARGS (a 300 s test and hook timeout: a hook's was still 10 s) and
  RERUN_ENV. The 21 explicit timeouts in 13 test files go through it (B's
  tests/testlock-hold.test.ts and C's tests/rules-cli.test.ts in commits of
  their own), and tests/test-timeout.test.ts (`// scans: tests/`) holds every
  test, describe and hook to it. An env variable, not the configs: the
  vitest configs are in every test's closure (test-inputs.ts ALWAYS), so an
  edit there would reach the pending logs' check. Checked end to end: a test
  of 1.5 s at testTimeout(1000) failed and passed on vitestWithRerun's re-run.
- **The tree a test reads** (point 2): tests/test-inputs.test.ts "the log
  check's reach" says which tree a test reads; its tests of the real tree's
  properties read `onDisk()` (treeWithDisk, once), the rule tests on a fixed
  tree keep `head`; docs/design/tests.md "A test of the real tree".
- **test-times labels** (point 3): test-times.ts premergeRecords: before
  LABELS_CLEAN_SINCE (main's merge of round 72, 2026-12-19 20:45 UTC) a
  `premerge` record counts only as a whole run (90% of the suite's largest
  file count): the records file holds snapshots.ts's 3- and 4-file pairs
  labelled premerge up to that day. Premerge's own narrowed runs of that time
  go with them; since, every premerge record counts.
- **lint:changed --paths** (rules-tools point 1): the checks of those changed
  files alone, a pass added to the last pass record (scopedRecord), and the
  guard's refusal names it. Checked: beside an untracked test file with a
  type error, a scoped run over four files passed and kept the record's
  other entries. The report's second idea (per-step results naming the files
  behind a failing test) isn't built: --paths covers the case with less.

For the lead: docs/for-the-lead/round-73-a-lint-guard.md (two CLAUDE.md
lines: the re-runs' timeout and `--paths`).
