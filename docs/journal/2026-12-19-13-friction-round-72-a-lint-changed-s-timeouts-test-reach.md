## 2026-12-19: Friction round 72 A: lint:changed's timeouts, test reach, script side effects, splits

Goal: agent A of friction round 72 (base 1f85bb17): seven points of the
round-71 reports on lint:changed, test-inputs, the source-scan tests and
split-module. A tooling round: no log, verdict or example moves.

Done, one commit a point:

- lint:changed's vitest steps take premerge's timeout rule
  (lint-changed.ts vitestWithRerun): a run whose only failures are
  timeouts re-runs those files alone at `--testTimeout=300000`, and a pass
  there is a pass, so the pass record is written and the commit guard
  takes the commit (four round-71 reports, four `--no-verify` commits).
  A file that times out again alone stays a FAIL: a change that hangs
  times out too. Limit, as in premerge: a test with its own timeout
  argument (`it(…, 30_000)`) keeps it on the re-run; only the lighter
  load helps it.
- tests/test-inputs.test.ts's log-reach test (~24 s alone): ImportGraph
  shares parses by path and blob across graphs, and logReach keeps a Tree
  object's log-check key; the reach describe went from 31.4 s to 12.1 s
  wall (bench, CPU ×0.37). It stays in the default suite.
- The tests/ helpers of the pending logs' closure (snapshot.ts,
  logverdicts.ts, slow/pending.ts) say so in their first line, a test
  holds every such helper to it, and lint:changed's reach line is followed
  by the import path from the pending test to each tests/ or scripts/ file
  of the reach.
- tests/script-side-effects.test.ts: no script writes process.env or
  calls process.chdir outside a function and its entry guard. It found
  premerge.ts's EFSIM_PROGRESS_DONE and EFSIM_TEST_TIMES and snapshots.ts's
  EFSIM_PROGRESS_DONE at the module's top (agent B's files, a commit
  each): since lint-changed.ts, smoke.ts and snapshots.ts import
  premerge.ts, their vitest runs had their times kept as premerge's in
  efsim-test-times.jsonl, which scripts/test-times.ts's suite review reads.
- The fixture-data scan moved to scripts/fixture-data-scan.ts; lint:changed
  runs it first for a changed packages/logs/src module. A step that failed
  without an exit status of its own (also round 71's planning/ reach) had
  written the pass record behind its FAIL line; it now fails the run.
- test-inputs.ts pathPinningTests (the test files quoting a source path
  whole): split-module ends with those of its source, and lint:changed
  runs those of a branch's move sources (moveSources: a changed file whose
  top-level name an added file now declares in its place).
- split-module warns when a new file imports the source back and the
  source awaits at its top level (entryAwaitWarning).

Decisions: the reach test's fix is the cheaper graph, not a move to
tests/slow/ (lint:changed's own-test run and smoke read it). An ESLint rule
for fixtureData was not written: the scan already exists as a script, and
lint:changed's step gives the same answer at edit time.

The CLAUDE.md lines are in docs/for-the-lead/round-72-lint-guard.md.
