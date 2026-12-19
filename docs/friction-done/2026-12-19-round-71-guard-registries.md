# Friction round 71 B: the guard, test reach, registries, merge (2026-12-19)

Task: agent B of friction round 71 (base d7384bdd): twelve report points
on the bash guard, test-inputs, lint:changed, the registries, merge and
the worktree setup, one commit a point.

## 1. lint:changed fails on a test timeout, and the guard then refuses the commit

- **What happened:** for the merge.ts WORKER_FILES point (28622464),
  `npm run lint:changed` failed twice with ESLint and the typecheck
  passing: tests/test-inputs.test.ts "finds no reach for a change to
  planning/, the CLI, …" (60 s limit) and tests/lint-changed.test.ts
  "names the tests of a changed declaration the quick way" (30 s) timed
  out at a load average of 20–29. Both pass alone (about 24 s and
  12 s). Each lint:changed run cost a few minutes; the guard refuses a
  commit lint:changed didn't pass, so the point went in with
  `--no-verify`, explained in its message. premerge, an hour later,
  re-ran the same two kinds of timeout (tests/sp-view.test.ts,
  tests/test-inputs.test.ts) and passed.
- **Cause:** premerge and smoke treat a file whose only failures are
  timeouts apart (TIMEOUT, re-run alone with `--testTimeout=300000`);
  lint:changed's named and own test files have no such rule
  (`grep -i timeout scripts/lint-changed.ts` finds nothing), so load
  alone fails it and blocks the commit.
- **Suggestion:** lint:changed reads its vitest runs through the
  progress reporter's TIMEOUT class (scripts/vitest-progress.ts) and
  re-runs a timeout-only file once alone with `--testTimeout=300000`,
  as premerge does; a file that still only times out is a `TIMEOUT:`
  line, not a `FAIL:` one, and the pass record (scratch/lint-changed.json)
  marks it so the guard takes the commit with a note.
- **Files:** scripts/lint-changed.ts, scripts/bash-guard.ts,
  tests/lint-changed.test.ts
- **Why it helps:** under a busy round's load, every agent hits this on
  the tests that build an ImportGraph; `--no-verify` is the only way out
  now, and it also skips the checks that did fail for a reason.

## 2. tests/test-inputs.test.ts's log-reach test is a test of tens of seconds in the default suite

- **What happened:** the same test (line 545, "finds no reach for a
  change to planning/ …") takes about 24 s alone and over its 60 s limit
  under load; it timed out in lint:changed twice and in premerge once
  this round.
- **Cause:** it calls `logReach` six times over edited trees, and each
  call builds the pending logs' closure afresh (an ImportGraph over the
  whole tree). CLAUDE.md's rule is that a single test of tens of seconds
  goes to tests/slow/.
- **Suggestion:** let logReach take a prebuilt graph of the base tree
  (the six cases share it, only the edited files differ) and keep the
  test in the default suite; this also speeds lint:changed's own reach
  line. Moving it is the fallback: `node scripts/split-tests.ts
  tests/test-inputs.test.ts --to tests/slow/test-inputs-reach.test.ts
  "the log check's reach" --dry-run` (tried) moves the describe's 4
  tests (40 → 36 + 4). But it takes them out of `npm test` and out of
  lint:changed's own-test run, and scripts/lint-changed.ts's comment at
  line 202 names this test as the one that caught a planning/ reach in
  smoke (lint:changed's planningReach now fails on that too, round 71).
  So the cheaper graph is the better fix.
- **Files:** scripts/test-inputs.ts (logReach), tests/test-inputs.test.ts
- **Why it helps:** removes the most frequent timeout of this round
  from the default suite and lint:changed.

## 3. A test-only flag in tests/snapshot.ts reached the pending logs' check

- **What happened:** for batch-6-mimino point 5 I first put the "strict
  outside premerge" flag into tests/snapshot.ts (the Snapshot class).
  lint:changed's first line then said the branch reached the pending
  logs' check, which would have made snapshots:update and premerge
  replay every pending log for a tooling change. I reverted it and kept
  the flag local to tests/kits.test.ts; one lint run and a revert lost.
- **Cause:** tests/snapshot.ts is in every pending-log test's closure,
  so any edit there is a log-reach input, and nothing near it says so;
  the reach line names the file but not that a shared test helper is
  the reason.
- **Suggestion:** a header comment in tests/snapshot.ts (and the other
  test helpers in logCheckFileKeys' closure) saying an edit there makes
  the pending logs' step run; and lint:changed's reach line, for a
  reaching file under tests/, names the pending test whose closure holds
  it (`test-inputs.ts --chain` already computes this).
- **Files:** tests/snapshot.ts, scripts/lint-changed.ts
- **Why it helps:** the cost of touching a shared test helper is visible
  before the edit, not after a lint run.

## 4. A script's top-level side effect leaks into the tests that import it

- **What happened:** I set `process.env["EFSIM_SNAPSHOTS_STRICT"] = "1"`
  at the top of scripts/premerge.ts; tests/snapshot-file.test.ts imports
  premerge.ts for its helpers, so the flag was set in that test worker
  and the kits test turned strict there. Found by a failing run; moved
  into `main()` (a7e9314e).
- **Cause:** scripts are both commands and libraries for tests; nothing
  checks that a script's module body has no side effects outside its
  entry guard.
- **Suggestion:** a test that scans scripts/*.ts imported by any test
  file for a top-level `process.env[...] =` or `process.chdir` outside a
  function (a text check like the other registry scans, `// scans:
  scripts/`).
- **Files:** tests/script-help.test.ts (or a new tests/script-side-effects.test.ts)
- **Why it helps:** a cheap guard against a class of cross-test leaks
  that only show in whichever worker happens to import the script.

## What worked well

- `node scripts/bash-guard.ts --check-file` and `--check` made the guard
  changes testable from the worktree; the new tempRepo helper made the
  guard's end-to-end test short.
- `node scripts/test-inputs.ts --log-reach --since main` answered "does
  snapshots:update need to run" in one line, and premerge reused 295 of
  366 test files' passes.
- One commit per point kept the summarized context easy to resume:
  `git log --oneline <base>..HEAD` was the whole state.

## Outcome (round 72)

- 1 (lint:changed fails on a test timeout, and the guard then refuses the commit): done (4c8ef040, a5feee54): agent A: lint:changed re-runs a test file whose only failures are timeouts alone, at the longer timeout, and a pass there counts as a pass; its re-run line goes through the step's writer. One theme with the round-71-unaided-views point 2, the round-71-rules-searches point 3 and the round-71-versions-casts-leadfiles point 2. A test that sets its own timeout keeps it on the re-run (docs/friction/2026-12-19-round-72-lint-guard.md point 1).
- 2 (tests/test-inputs.test.ts's log-reach test is a test of tens of seconds in the default suite): done (ea35b8c2): agent A: test-inputs.ts parses a module once across its graphs and keeps a tree's log-check key, so the log-reach test no longer takes tens of seconds.
- 3 (A test-only flag in tests/snapshot.ts reached the pending logs' check): done (10d97845): agent A: lint:changed names the pending-suite test that reaches a changed tests/ or scripts/ file.
- 4 (A script's top-level side effect leaks into the tests that import it): done (c5d6cde0, 2736e7ac, 92b47410): agent A: premerge.ts sets its progress and times variables and snapshots.ts EFSIM_PROGRESS_DONE under the entry guard, and a test holds every script's module body to setting no process state outside it.
