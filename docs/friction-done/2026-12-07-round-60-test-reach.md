# Round 60: test reach, guards and smoke (2026-12-07)

Task: friction round 60's agent C. Nine points on which tests a change
pays for, the bash guard, smoke and the finding tools (the commit guard,
lint:changed's source scans, smoke --examples --assume, smoke's nearest
kept ancestor, zmdlogs which over the probes, the scratch template's main,
and a planning/-only change skipping the pending logs' check in
snapshots:update and premerge). Branch of worktree agent-a08477d9f0c2ec463,
base b4e3b2b.

## 1. Why a test file's key moved is nowhere but in the code

- **What happened:** for the planning-only point (the round-59-rule-driver
  report point 3) I first had to learn what premerge's per-file key is made
  of: test-inputs.ts `inputKeys` hashes the named closure's blobs, every
  non-.ts file under packages/, tests/ and scripts/ plus data/ (sharedLines),
  the folders a test reads (`folders`), and SOURCE_SCANS. Finding that the
  log suite ran again after a planning/ change because an example's total
  moved tests/snapshots/examples.json, a file of a folder every log test's
  key reads whole, took reading test-inputs.ts end to end (about 1000 lines)
  and hashing keys by hand in scratch scripts. My context was summarized in
  the middle of that point.
- **Cause:** `--changed <a> <b>` names the files premerge runs again, but
  not why each key moved. The new `--log-reach` gives reasons (closure
  files, shared paths, folders) only for the pending logs' test files.
- **Suggestion:** give `--changed` a `--why` that prints, per file, the
  reasons logReach prints: the closure files whose blobs differ, the shared
  inputs by path, the folders, the scanned trees. Generalize test-inputs.ts
  `logReach` to take any list of test files and reuse it.
- **Files:** scripts/test-inputs.ts, tests/test-inputs.test.ts
- **Why it helps:** the next reach question ("why did premerge run X
  again?") is one command instead of an afternoon of reading the key code.

## 2. tests/snapshots is read whole by every test that reads it

- **What happened:** round 60 gave the pending logs' test files a narrow key
  (logCheckFileKeys: the snapshot files they name, LOG_CHECK_READS, instead
  of the folder) and a guard test that fails when their closure names
  another snapshot file or lists the folder. Every other test whose key
  reads tests/snapshots still runs again after any snapshot moves: an
  example's total reruns tests that read only log-verdicts.json, and the
  other way round.
- **Cause:** inputKeys' folder reads are whole-folder. A test that names
  its snapshot files by literal could be keyed by those files alone.
- **Suggestion:** in inputKeys, read tests/snapshots per test as the files
  its closure names (the same literal scan the round-60 guard test uses),
  falling back to the whole folder when a closure file lists it
  (readdirSync with a snapshots path). Move the guard test's scan into
  test-inputs.ts, so it is the key's own rule and not a check beside it.
- **Files:** scripts/test-inputs.ts, tests/test-inputs.test.ts
- **Weight:** 2
- **Why it helps:** every snapshots:update that moves one file stops paying
  every snapshot reader's test again. The risk is a reader that builds a
  snapshot path from parts; the fallback and the guard test cover that.

## 3. Two walks over the ancestors for kept measure answers

- **What happened:** smoke's moved logs (the round-58-splitting-and-smoke
  report point 2) now walk `git rev-list --first-parent` back to the
  nearest commit whose code has kept answers (smoke.ts `nearestKept`,
  NEAREST_KEPT_DEPTH 30). Agent A's measured-records work walks ancestors
  for a kept record in the same round (keptElsewhere). Both compute
  commitCodeKey per commit and ask the answer cache.
- **Cause:** there is no shared helper in scripts/answer-cache.ts or
  packages/logs answercache.ts for "the nearest commit with answers for
  this job".
- **Suggestion:** one `nearestKeptCommit(ref, job, { depth, stopAt })` in
  scripts/answer-cache.ts, returning the commit and how far back it is;
  smoke.ts and measured-records.ts call it, and their "older code" lines
  share one wording.
- **Files:** scripts/answer-cache.ts, scripts/smoke.ts,
  scripts/measured-records.ts, tests/test-inputs.test.ts
- **Why it helps:** one walk, one depth limit and one stopping rule (the
  base's code) to keep right.

## 4. A guard change can't be tried live from its worktree

- **What happened:** the PreToolUse hook runs the main checkout's
  scripts/bash-guard.ts, so my guard fixes (the excluding pathspec, the
  commit checks) didn't apply to my own session. A `--check` naming the
  verdict file in an excluding pathspec was still refused by the hook
  around it. I tested through `--check-file` and tests/edit-guard.test.ts
  only.
- **Cause:** the hook's command in .claude/settings.json names the main
  checkout's script, which is right for safety but leaves a guard branch
  unexercised until merge.
- **Suggestion:** document it in bash-guard.ts's header ("a worktree's
  edits apply from its merge; try a form with `--check-file`"), and have
  `--check-file` say which guard file it ran (worktree or main).
- **Files:** scripts/bash-guard.ts
- **Why it helps:** saves the next guard agent a confused retry.

## What worked well

- scripts/split-tests.ts made tests/smoke-examples.test.ts in one command,
  imports pruned and the count kept.
- lint:changed caught a TS2375 (exactOptionalPropertyTypes) before commit.
  That is why the commit guard now asks for its pass record.
- ImportGraph's named closure through the barrels answered the reach
  question exactly: planning/ is in no pending log test's closure, though
  @efsim/engine re-exports it.

## Outcome (round 62)

- 1 (Why a test file's key moved is nowhere but in the code): done (f7ffc89): agent A: test-inputs: why each key moved (--changed --why), tests/snapshots read file by file
- 2 (tests/snapshots is read whole by every test that reads it): done (f7ffc89): agent A: test-inputs: why each key moved (--changed --why), tests/snapshots read file by file
- 3 (Two walks over the ancestors for kept measure answers): done (50eb276): agent A: answer cache: one walk over the ancestors for kept answers (nearestKeptCommit)
- 4 (A guard change can't be tried live from its worktree): done (f571b98): agent D: bash-guard: say which copy judged a --check; the header says the hook runs main's
