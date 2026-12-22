# Round 73 agent B: run records, the lock history, verify-at (2026-12-20)

Task: friction round 73's agent B points: the backlog-after-round-72 point 1 (`merge --tests` read its saved list
from the merge-tests job's own run record) and the round-72-lock-queue report points 1–3 (the lock history's
threads and estimate, verify-at's types, a test of the snapshots run under the lock); branch in worktree
agent-abb6d9d614194323e, base fbc28f03.

## 1. The test suites write the checkout's own run records in scratch/runs/

- **What happened:** the backlog point's crash came from two writers sharing one scratch/runs/ path. While I wrote
  point 4's test (a spawn of scripts/snapshots.ts), I saw that the spawned job's doneJob would write this worktree's
  scratch/runs/snapshots.json. That is the record `runstate --where`, `--rerun` and at-commit.ts snapshotsInFlight
  read for a real snapshots run, and a premerge's suites run that test file while such a run may be in flight. I
  added EFSIM_RUNS_DIR (runstate.ts RUNS_DIR) and set it in that one test. Other tests already do this without a
  redirect: after my premerge, this worktree's scratch/runs/ holds `done-line-test.json` and `bench.json`, which
  no job of mine ran (tests/done-line.test.ts spawns a doneJob script named `done-line-test`). The main checkout's
  scratch/runs/ holds `done-line-test.json` too. `runstate.ts --where` and `--rerun` list such a record as a job of
  the worktree; a test's job named like a real one (`snapshots`, `premerge`, `merge-tests`) would overwrite that
  job's record.
- **Cause:** runstate.ts's record folder is the checkout's, whoever calls startRun: a test that spawns a job script,
  or imports one and runs doneJob, writes there.
- **Suggestion:** set EFSIM_RUNS_DIR for every test run to a temporary folder, in vitest.shared.ts (both configs'
  `test.env`, or tests/setup-shared-data.ts before any import of runstate.ts), so no test touches scratch/runs/.
  tests/snapshot-file.test.ts's own setting then becomes redundant (keep it or drop it). Then add a test that runs
  done-line.test.ts's case and checks that the checkout's scratch/runs/ is unchanged. Not tried: I didn't check
  which of vitest's env mechanisms reaches spawned children. A child inherits `process.env`, so a value set in the
  setup file before the tests run should reach it.
- **Files:** vitest.shared.ts (or tests/setup-shared-data.ts), tests/done-line.test.ts, tests/runstate.test.ts
- **Why it helps:** `runstate --where` after a container restart is the record of what was in flight. A stale
  `done-line-test` or `bench` line there, or a test's record over a real job's, misleads exactly when it is read.

## 2. The round's "don't edit the reports" rule against the backlog's "Closed by" line

- **What happened:** docs/friction/README.md step 4 says a branch that closes a backlog point adds "Closed by
  <branch>, <commit>: how" under it, in the same branch. The round's common rules say "Don't edit the reports in
  docs/friction/". The backlog is a file in docs/friction/, so I followed the round's rule, said so in the journal
  and the hand-back, and left the line to the paperwork agent.
- **Cause:** step 4 predates the paperwork agent (round 64), which now writes every outcome after the merges,
  backlog points included.
- **Suggestion:** step 4 says that in an improvement round the "Closed by" line is the paperwork's (its outcomes
  name the commit), and that a non-friction branch still adds it. Alternatively, the round brief's rule names the
  backlog as an exception.
- **Files:** docs/friction/README.md
- **Why it helps:** one rule instead of a choice each agent makes and explains.

## 3. A source-scan test has no shared "code without comments" reader

- **What happened:** point 1's test checks that no script names scratch/runs/ in its code; prose mentions in
  comments are fine. I wrote a regex that drops `/* … */` blocks and `//` line comments. test-inputs.ts has
  codeWords and namesInCode, but they test identifiers, not string literals, so they don't answer "does the code
  hold this text".
- **Cause:** each scan test strips comments its own way, or not at all.
- **Suggestion:** test-inputs.ts exports `codeText(text)`, the text with comments blanked by the TypeScript scanner
  (string and template literals kept), and the scan tests that match code text use it.
- **Files:** scripts/test-inputs.ts, tests/runstate.test.ts
- **Weight:** 1
- **Why it helps:** a literal like `"https://…"` or `'// x'` doesn't fool the next scan, and none is written from
  scratch.

## What worked well

- The report's own reproduction for point 2 (`verify-at e2971f42~1 --test tests/teammate-invariants.test.ts
  --with-helpers`) was exact. Running it after the change showed the new verdict on the real case in a minute.
- `npm run lint:changed` ran the four named test files and the typecheck of the importers each time in seconds.
  `premerge --preflight`'s snapshots line said no snapshots:update was due, which saved the run.
- `node scripts/edit.ts <proposal> --dry-run` checked the for-the-lead block against CLAUDE.md before I committed it.

## Outcome (round 84)

- 1 (The test suites write the checkout's own run records in scratch/runs/): done (90b7fefb): agent A: runstate.ts RUNS_DIR is a temporary folder where vitest's `VITEST` is set, which a spawned job inherits; not vitest.shared.ts, as suggested: that file is an input of every test file and of the pending logs' check. 3410b588 (the lead, at the merge) made with-lock `--at`'s copy-back read the checkout's folder, not that one.
- 2 (The round's "don't edit the reports" rule against the backlog's "Closed by" line): done (f69aaeaf): agent A: README step 4: in an improvement round the commit names the point and the paperwork's outcomes close it; any other branch adds the line.
- 3 (A source-scan test has no shared "code without comments" reader): done (01d24bea): agent A: tests/helpers/code-text.ts codeText / codeLines, by the parser's tokens, used by the seven scan tests with a comment regex of their own; not in test-inputs.ts, whose imports would have joined those tests' keys.
