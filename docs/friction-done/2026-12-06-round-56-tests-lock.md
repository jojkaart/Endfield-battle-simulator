# Round 56, tests and the lock (2026-12-06)

Task: friction round 56's agent A: premerge holding one ticket for its suites with a budget, the heavy test files'
split, smoke's timeout re-run and example readers, test-inputs `--fixtures`, at-commit's patched copies,
scripts/profile.ts, lead-files `--profile` and the measure worker's section in docs/design/tests.md. Branch: the
worktree agent-abb1bc40054cd6f9e, base ab276f8.

## 1. Splitting a test file has no tool: split-module.ts moves source declarations, not tests

- **What happened:** the heavy-file split moved 15 tests out of 6 files into 9 new ones (4 under tests/slow/). Moving
  an `it` out of a `describe` means copying that describe's own statements (its `const fx = …`, helpers, hooks) and
  the file's imports, then pruning both halves. scripts/split-module.ts refuses a test file's shape (no exported
  names), so I wrote scratch/split-tests.ts (TypeScript's AST: an `it` or `describe` by a title substring, its
  enclosing describes and their other statements copied, the source losing the moved tests and any describe left
  empty). It still cost three fixes after a run: a moved test's own `await import("../packages/…")` and
  `new URL("../fixtures/…", import.meta.url)` kept the old folder's relative path (tsc caught the import; the URL
  would only have failed at run time, under the logs suite), a comment that led the next describe travelled with it,
  and blank lines were left where tests went.
- **Cause:** test files are split often (CLAUDE.md: "a test file that takes over ~40 s gets split, and a single test
  of tens of seconds goes to tests/slow/"), but only the pruning half (prune-unused.ts) is a tool.
- **Suggestion:** promote scratch/split-tests.ts to scripts/split-tests.ts: `node scripts/split-tests.ts <src> --to
  <dest> [--header <file>] <title substring>…`, rewriting every relative path literal of the moved text (imports,
  dynamic imports, `new URL(…, import.meta.url)`) for the destination's folder, dropping leading blank lines inside a
  describe, then running prune-unused on both files and printing each file's test count before and after (94 = 94
  here, counted by hand). Cite it in CLAUDE.md beside prune-unused.
- **Files:** scripts/split-tests.ts (new, from scratch/split-tests.ts), scripts/prune-unused.ts (called from it),
  tests/split-tests.test.ts (new), CLAUDE.md (the lead's).
- **Why it helps:** a split is a move a tool can make exactly, as split-module.ts makes a module's; the path rewrite
  is where a hand move fails late (only under `npm run test:logs`).

## 2. Which single test is slow is read off a JSON report by hand

- **What happened:** to choose what goes to tests/slow/ I ran the six files one at a time with the JSON reporter
  (10 min) and pulled per-test durations with jq (`.testResults[].assertionResults[].duration`). The
  vitest-progress line gives a file's time only (`[3/6] pass tests/buffreplay-fixtures.test.ts 185.3 s`), and
  premerge keeps no per-test times, so the two premerge runs already done that day (decisions 110 s, sp-view 64 s)
  told nothing about which test inside them cost the time.
- **Cause:** per-test durations are in vitest's JSON report, which only smoke's re-run and premerge's timeout check
  read, and neither keeps them.
- **Suggestion:** vitest-progress.ts names a file's slowest test on its line when the file takes over 40 s
  (`… 185.3 s; slowest: "window-reaction press (the default…)" 30.2 s`), and premerge appends each suite's per-test
  durations over 10 s to its steps file (efsim-premerge-steps.jsonl, beside the file counts round 56 added), with a
  `node scripts/premerge.ts --slowest [n]` reading the last runs: the split's candidates without a timing run.
- **Files:** scripts/vitest-progress.ts, scripts/premerge.ts, tests/vitest-progress.test.ts, tests/premerge.test.ts.
- **Why it helps:** the ~40 s rule becomes something a premerge report says, not a ten-minute timing run; a test that
  grows past it is seen at the run where it did.

## What worked well

- testlock.ts's history file and `with-lock --history` made premerge's waits a number before and after (median
  15 min a suite, longest 53 min, 2431 min of waits in 24 h; afterwards one ticket for the suites).
- A real `premerge --only test,logs` and a real smoke run were cheap ways to check the one-hold code end to end; the
  smoke run's own timeout re-run fired (tests/kit-kay.test.ts at load 8) and passed, which tested point 3 for free.

## Outcome (round 58)

- 1 (Splitting a test file has no tool: split-module.ts moves source declarations, not tests): done (e52fdc7): scripts/split-tests.ts moves tests by title, both files pruned, the counts checked (agent C).
- 2 (Which single test is slow is read off a JSON report by hand): done (49f1362): vitest-progress names a slow file's slowest test on its line (agent A).
