# Round 64 friction, agent B: lint, tests' reach, premerge and the guard (2026-12-08)

Task: friction round 64, agent B (branch worktree-agent-a76eae585d266ab32,
base d91f283). Nine tooling points: lint:changed verdict lines and named tests,
the scan registry's match, a journal note, premerge `--preflight` and
`--stop-if-main-moved` (snapshots too), runstate's STOPPED, the guard's stale
message, its hold-out commit form and its kept-records switch. The work was
behaviour-preserving, with no snapshot moves.

## 1. An edit.ts `<<<<<<< end` append stops at an `@@@` line inside its own text

- **What happened:** I wrote docs/for-the-lead/round-64-b.md's CLAUDE.md
  blocks through scratch/edits-9.txt. One `<<<<<<< end` block appended prose
  to the for-the-lead file, and that prose held fenced scripts/edit.ts blocks
  (`@@@ CLAUDE.md`, `<<<<<<<` … `>>>>>>>`), which is the shape
  docs/for-the-lead/README.md asks for. edit.ts closed the append at the
  first `@@@ CLAUDE.md` line, as its header documents (line 25: "the next
  `@@@` line … closes it"). It then parsed the rest as real blocks and
  applied two of them to CLAUDE.md itself, the lead's file. Nothing warned
  me. I only saw it in `git status`, then ran `git checkout -- CLAUDE.md` and
  rewrote the whole for-the-lead file with the Write tool. That cost about
  three turns and a near-commit of a CLAUDE.md edit by a sub-agent.
- **Cause:** parseEdits (scripts/edit.ts, the `mode === "end"` close at
  line 104) treats every `@@@` line as a file header, even inside a Markdown
  ``` fence. The repository's own convention (for-the-lead files are edit.ts
  blocks in fences) is exactly the text an append into such a file carries.
  edit.ts prints its diff, but not a list of the files it is about to write
  before writing them.
- **Suggestion:** in parseEdits, while an `end` block (or any block's new
  text) is open, lines inside a ``` fence are text: a `@@@`, `<<<<<<<` or
  `>>>>>>>` line there closes nothing. Also refuse an `end` block whose text
  contains a fenced `@@@` line, unless it closes with an explicit `>>>>>>>`.
  Then the error names the block's line instead of editing another file.
  Separately, print `edit: writes <file> (<n> blocks)` for each file before
  applying, so a file the author didn't mean to touch stands out. Add a
  test: an end-append whose text holds a fenced `@@@ CLAUDE.md` block
  appends it verbatim and touches only the named file.
- **Files:** scripts/edit.ts (parseEdits, main), tests/edit-guard.test.ts
- **Why it helps:** appending a proposal to a for-the-lead file, the round's
  own handover path, can no longer edit CLAUDE.md or any other file named in
  the proposal. The cost is one fence-state flag in the parser.

## 2. test-inputs.ts namesWord matches a declaration's name as a plain English word

- **What happened:** I changed runstate.ts's export `where`. lint:changed's
  new named-tests step (test-inputs.ts namedTestsOf → namingTests →
  namesWord) named 21 test files, because "where" appears in comments and
  test titles everywhere. It ran 18 of them inside its 30 s budget
  (NAMED_BUDGET_S), which made a seconds-long check take about a minute and
  buried the one relevant file, tests/runstate.test.ts. The same happens for
  any short common name (`size`, `check`, `run`, `split`, `status`).
- **Cause:** namesWord is a word-boundary regex over the whole test file's
  text, comments and strings included. The tool has no notion of a name
  being common, so a changed `where` weighs the same as a changed
  `mainMovedLine`.
- **Suggestion:** two cheap parts. (a) In namingTests, match only identifier
  uses: strip `//` and `/* */` comments and string or template-literal text
  before the regex (or use the TypeScript scanner, already a dependency, and
  collect Identifier tokens). (b) A name found in more than ~8 test files
  that don't import its module is reported as `too common: <name> (n files),
  left to imports`, and its tests come from the import closure alone.
  namedTestsOf's caller in lint-changed prints that line. A test: a changed
  `where` names only the files that import runstate.ts.
- **Files:** scripts/test-inputs.ts (namesWord, namingTests, namedTestsOf),
  scripts/lint-changed.ts (budgetedTests' report), tests/test-inputs.test.ts
- **Why it helps:** lint:changed's named tests stay in seconds and point at
  the right file. `test-inputs.ts --related --named` (premerge's narrower
  related) gets the same precision, since it shares namingTests.

## 3. No way to block on a background run's EFSIM-DONE line past Monitor's 30 minutes

- **What happened:** my premerge queued behind another worktree's premerge
  for about 50 min. The Monitor `until grep -q '^EFSIM-DONE premerge '`
  loop CLAUDE.md prescribes expired at 30 min, and I then polled with
  turn after turn of `tail`. I ended up writing scratch/wait.ts, which waits
  for a regex in a file for up to N seconds, staying under the Bash tool's
  10-min foreground limit, and called it repeatedly. `zmdlogs which "wait for
  a background run's EFSIM-DONE line in its output file"` names
  vitest-progress.ts, merge.ts and measure `--with-team-ab`, but no waiter.
- **Cause:** every long job ends with an EFSIM-DONE line by design, but the
  only documented waiter is Monitor, whose limit is shorter than a premerge
  plus a typical lock wait (the 2 h budget premerge itself assumes).
  scratch/ is per worktree, so each agent rewrites the same waiter.
- **Suggestion:** add `node scripts/runstate.ts --wait-done <file>
  [--job <name>] [--limit <s>]` (default 540 s): it blocks until `^EFSIM-DONE
  <job> ` appears, or a STOPPED/killed state is seen (outputState already
  knows those), or the limit passes. It prints the done line, or the
  file's last heartbeat line and "still running, call again". The exit code
  says which: 0 done, 75 still running, 1 failed. Add a CLAUDE.md line
  through for-the-lead under "Long runs", beside the Monitor form: for a run
  that may wait past 30 min in the queue, call it in a loop of plain
  foreground calls.
- **Files:** scripts/runstate.ts, tests/runstate.test.ts,
  docs/for-the-lead/<slug>.md (the CLAUDE.md line)
- **Why it helps:** a lock-queued premerge or measure costs one call per
  nine minutes instead of many short polls, and no agent writes its own
  waiter again.

## 4. lint-changed.ts and test-inputs.ts import each other

- **What happened:** lint-changed's named-tests and journal steps needed
  test-inputs.ts (namedTestsOf, registeredScan) and premerge.ts. But
  test-inputs.ts already imports REGISTRY_CHECKS from lint-changed.ts.
  The first static import gave a temporal-dead-zone error at load
  ("Cannot access 'REGISTRY_CHECKS' before initialization"). I made
  lint-changed's main async with dynamic `await import()` of
  ./test-inputs.ts, ./test-times.ts and ./premerge.ts. That works, but every
  later reader of lint-changed has to know why those three are dynamic.
- **Cause:** REGISTRY_CHECKS is data that both scripts read (which test scans
  which packages/ folder), yet it lives in one of its readers. Any new step
  in lint-changed that needs test-inputs re-hits the cycle.
- **Suggestion:** move REGISTRY_CHECKS (and its type) to a leaf module,
  scripts/registry-checks.ts, imported by both scripts and by
  tests/test-inputs.test.ts. Then turn lint-changed's dynamic imports back
  into static ones. scripts/lead-files.ts's families pick the new file up
  under the scripts default.
- **Files:** scripts/registry-checks.ts (new), scripts/lint-changed.ts,
  scripts/test-inputs.ts, tests/test-inputs.test.ts,
  tests/lint-changed.test.ts
- **Why it helps:** the cycle is gone and lint-changed reads plainly again.
  It is a pure move, so `--reexport` isn't needed. The cost is one file.

## 5. The `--stop-if-main-moved` decisions in premerge and snapshots run only inside their mains

- **What happened:** I added `--stop-if-main-moved` to premerge.ts (a check
  at start and during the lock wait) and the EFSIM_STOP_IF_MAIN_MOVED stop to
  snapshots.ts (at queue time, during the lock wait, and before regenerating).
  mainMoved and mainMovedLine got unit tests in test-inputs. But the decision
  of where each main stops, with which EFSIM-DONE word, is inline in main and
  in the lock's `check` callback. I could only check it by reading, because
  a real run means a moved main plus a queued lock. One wrong assumption
  (HEAD..main is 0 when on main) surfaced only in a test of the helper.
- **Cause:** both mains mix the git query, the decision and the exit (the
  `partial` done line, exit 75) in one place. There is no pure "given this
  mainMoved answer and this phase, what happens" function to test.
- **Suggestion:** extract `stopForMain(phase, moved: MainMoved | undefined):
  { stop: false } | { stop: true; line: string; exit: 75 }` into
  test-inputs.ts beside mainMovedLine. Have premerge and snapshots call it
  at each phase, and test each phase's outcome in tests/premerge.test.ts
  with a fabricated MainMoved.
- **Files:** scripts/test-inputs.ts, scripts/premerge.ts, scripts/snapshots.ts,
  tests/premerge.test.ts
- **Why it helps:** the next change to when a run gives up (a new phase,
  another reason to stop) is tested without a queue. The cost is small,
  behaviour-preserving.

## 6. A command a report suggests isn't tried before it goes into the report

- **What happened:** the hold-out commit point started from a report's
  suggested form: `git add` the verdict file, then a quiet commit by the
  other pathspecs. A commit given pathspecs commits only those paths, so
  that form would have left the staged verdict file out of the commit. I
  noticed only while writing the guard's message, and used the `-q` form
  of the same lone commit instead.
- **Cause:** a report's shell or git suggestion goes into a brief as written.
  Nothing asks that it be run or checked against the guard before it does,
  though `node scripts/bash-guard.ts --check-file` exists.
- **Suggestion:** one line in docs/friction/README.md's "What a report
  contains": a suggested command or guard form is tried first (run on a
  scratch copy, or `bash-guard.ts --check-file` for a guard form), and the
  report says so.
- **Files:** docs/friction/README.md
- **Why it helps:** a brief no longer builds on a form that does something
  other than what it says. The cost is one check per suggested command.

## What worked well

- scripts/edit.ts batch blocks for multi-file prose and code edits (apart
  from point 1), and `--status` after a summarized context.
- lint:changed's new closing FAIL / EFSIM-DONE line caught an ESLint error
  (no-dynamic-delete) at once, without scrolling.
- premerge `--preflight` found nothing stale before the long run. Premerge's
  per-file reuse ran 147 of 335 test files from earlier passes.
- snapshots:update's kept-run reuse ("current") made the final snapshot step
  quick.
- `bash-guard.ts --check-file` tried the guard's forms without the hook
  refusing a command that names a protected file.
- Committing each point before the next made the context summary harmless.

## Outcome (round 66)

- 1 (An edit.ts `<<<<<<< end` append stops at an `@@@` line inside its own text): done (fb7275c): agent B: edit.ts takes a fenced block as text in an append, and `@@` markers beside git's
- 2 (test-inputs.ts namesWord matches a declaration's name as a plain English word): done (eaf2e9e) but `--related --named`'s namedSplit, which lacks the too-common rule (carried: 2026-12-08-backlog-after-round-66.md point 2): agent B: a changed name picks tests by its code uses (runstate.ts `where`: 135 files → 3), and namedTestsOf leaves a name more than 8 test files use without importing it to its importers, lint:changed printing "too common"
- 3 (No way to block on a background run's EFSIM-DONE line past Monitor's 30 minutes): done (a2a4270): agent A: `node scripts/runstate.ts wait <output file> <job> --limit <min>`, exit 75 to call again
- 4 (lint-changed.ts and test-inputs.ts import each other): done (12aa77c): agent B: REGISTRY_CHECKS in a leaf module, scripts/registry-checks.ts; lint-changed's imports static
- 5 (The `--stop-if-main-moved` decisions in premerge and snapshots run only inside their mains): done (d581159): agent B: test-inputs.ts stopForMain, premerge's and snapshots' main-moved decisions as one tested function
- 6 (A command a report suggests isn't tried before it goes into the report): done (23a63ed): agent E: the friction README asks a report's commands and guard forms to be tried first, and says so in the request
