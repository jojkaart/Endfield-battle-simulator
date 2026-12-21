## 2026-12-21: Round 84 A: test run records, lint's callers, scan tests' code, the guard, small tools

Goal: friction round 84's agent A, eleven weighted points of the round-73, 74, 75 and 81 reports (branch
worktree-agent-ade29cf05fdcdf8fa, base bc557a4d). Tooling only: nothing under packages/ or docs/design changed. All
points still held at the base and all are done.

- **The suites' run records** (round-73-b-runs-records 1): runstate.ts `RUNS_DIR` is a folder in the temporary
  directory under vitest, so a premerge no longer leaves `done-line-test.json` or `bench.json` in the checkout's
  scratch/runs/, nor writes over a real job's record. The report suggested vitest.shared.ts; that file is an input of
  every test file and of the pending logs' check, so changing it would have run both suites and snapshots' pending step
  again on every branch. runstate.ts reads the `VITEST` variable instead, which vitest sets in its workers and a job a
  test spawns inherits.
- **lint:changed's named tests** (round-73-a-lint-guard 1, round-73-c-records-docs-checks 1): test-inputs.ts
  `callersOf` adds the test files naming an exported caller of a changed function, one hop. On the report's own commit
  (1b9cc64a, `latestTimes`) it names tests/premerge.test.ts. Two limits came from running it over the last 40 code
  commits: a function with more than 8 callers is a hub, and a caller more than 8 test files name is left out (without
  the second, a change to `runActions` named 74 files through `advance`). `--related` prints them as "by callers". The
  line says what becomes of each file: "running 2 as the changed sources' own tests (…), 1 more within the 30 s
  budget", in place of "running 0".
- **A new `// scans:` header** (round-73-a-lint-guard 2) runs the registry's own tests, as an edit of
  registry-checks.ts does.
- **Scratch citations** (round-73-c-records-docs-checks 2): the words "scratch script" in a table row's first cell, a
  question, are no citation; docs/design/data.md's two rows were the only false notes. Every other prose form counts as
  before.
- **Code without comments** (round-73-b-runs-records 3): tests/helpers/code-text.ts `codeText` / `codeLines`, by the
  parser's tokens; the seven scan tests with a comment regex of their own use it. A helper of tests/ rather than of
  test-inputs.ts, which would have joined those tests' input keys with all it imports.
- **The guard** (round-74-a-teammates 3) leaves redirections out of a zmdlogs view's arguments wherever they stand:
  `2>/dev/null` had left a `2`, read as a fixture's name.
- **The --help test** (round-74-d-si-rossi 4, round-81-b-compiled-kits 2) takes any line comparing `process.argv[1]`
  with `import.meta.url` as an entry guard, and its message quotes scratch-template.ts's.
- **smoke --examples** (round-75-contribution 2) ends with `EFSIM-DONE smoke pass|fail`. The line alone, no run
  record: lint:changed and measure play the examples while a queued smoke waits, and doneJob would have written over
  its record.
- **The next round's number** (round-75-contribution 1): `node scripts/journal.ts round`, over every branch's and
  worktree's entries and the branches' recent commit subjects, so a round still running counts; `new` prints it too.
  The report's optional clash check isn't built: agents of one round share its number, so a check couldn't tell them
  from a clash.
- **"Closed by"** (round-73-b-runs-records 2): docs/friction/README.md step 4 leaves the line to the paperwork in an
  improvement round.

Seen and left: `test-inputs.ts --related` takes about 47 s of CPU for two scripts' files at the base too (its header
says about 15 s for the related set).

CLAUDE.md lines: [docs/for-the-lead/round-84-a.md](../for-the-lead/round-84-a.md).
