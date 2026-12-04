# Round 36, agent A (friction round: the lock queue, the CLI split, the measure digests)

## 1. cli-ab can't compare a refusal, and a view that prints its own run time never reads "identical"

- **What happened:** moving 26 zmdlogs views, each checked with `node scripts/cli-ab.ts HEAD -- zmdlogs <view> …`,
  stopped three times on the checker, not the move: `zmdlogs stack` and `zmdlogs cadence 6271` without their
  required arguments failed on both sides ("efsim … failed at HEAD"), so cli-ab compared nothing; `zmdlogs timing`
  prints its elapsed seconds ("1 log(s), 1.5 s"), so the two sides always differed by a tenth. Each stop meant
  reading the log, judging by eye and restarting the batch.
- **Cause:** cli-ab treats a non-zero exit as a failure of the comparison, and compares the text byte for byte.
- **Suggestion:** `cli-ab --allow-fail` (compare the exit status and stderr's first line when both sides fail) and
  `--ignore-times` (a `\d+(\.\d+)? s` run-time pattern normalized on both sides, the way scratch/moves.ts did it).
- **Files:** scripts/cli-ab.ts.
- **Why it helps:** a refusal's wording is part of a view's output a move must keep; a batch of moves runs unattended.

## 2. A view's branch shared with another needs a hand split before the move tool takes it

- **What happened:** `scripts/zmdlogs-move.ts --list` refuses views whose branch reads `sub === "a" || sub ===
  "b"`. I split instances / control / lanes and census / cadence by hand (each view's preamble duplicated, the
  `${sub}` texts kept), checked the split with cli-ab and committed it before the tool could move them. scales /
  find-scales and refresh / reactions / check / import end in the run's generic fallback throw, which the tool also
  refuses (no unconditional branch).
- **Cause:** the tool moves branches; it doesn't rewrite a shared one.
- **Suggestion:** `zmdlogs-move.ts <view> --split-shared`: copy the shared branch per view, with `sub` replaced by the
  literal and the other views' inner `if (sub === …)` arms dropped, then move as now. For the fallback group, a module
  per view whose own refusal repeats the fallback's text (the help check keeps it honest).
- **Files:** scripts/zmdlogs-move.ts, packages/cli/src/commands/zmdlogs.ts.
- **Why it helps:** the backlog's oldest point ends in one round: what remains are casts, replay and totals (agent
  B's this round) and these two groups.

## 3. A file-level test reuse can't help a merge where both sides changed the core

- **What happened:** checking premerge's new per-file reuse against round 38's four merge commits, every one would
  still have run 277 of 277 test files: both sides had changed engine or data code, and tests/setup-shared-data.ts
  (vitest's setupFiles, isolate:false) imports the data package, so every engine and data file reaches every test.
- **Cause:** the setup file puts the whole data closure into every test file's key.
- **Suggestion:** none in the tools: the lead's merges are the lever (one merge of main per agent, at its end; the
  branches merged as one batch). Measure it with `node scripts/test-inputs.ts --changed <before> <after>` on the
  next round's merges.
- **Files:** CLAUDE.md (the lead's paragraph), scripts/test-inputs.ts.
- **Why it helps:** a re-run of the 15-minute suite per merge of main was the lock history's largest item (premerge
  vitest 412 min of 1585 min of waits in 24 h).

## What worked well

- `scripts/edit.ts` with a generated edits file (scratch/families-edits.ts wrote the blocks from the file's own text)
  made a 40-line replacement of a code block exact and dry-runnable.
- `measure --logs` (three logs, outside the lock) with `--set <file>:<CONST>=<v>` tried --explain-worse on a real
  worse run in two minutes.
- holdout-blindness.test.ts named each new measure.ts export at once (stackedLines, explainWorse).

## Outcome (round 40)

- 1 (cli-ab can't compare a refusal, and a view that prints its own run time never reads "identical"): done (73f1a61): agent A. `--allow-fail` compares a failed side as its output and an `[exit <n>] <error>` line; `--ignore <regex>` (repeatable) and `--ignore-times` (RUN_TIME_PATTERNS) replace the run-time lines, with a count line. `cli-ab HEAD --allow-fail -- zmdlogs stack` and `--ignore-times -- zmdlogs timing 6271` read identical.
- 2 (A view's branch shared with another needs a hand split before the move tool takes it): done (2218256, a493152): agent B. zmdlogs-move.ts `--split-shared <view>` gives each view its own copy of a shared branch (scales / find-scales, the run's fallback).
- 3 (A file-level test reuse can't help a merge where both sides changed the core): done (0c7179d): agent A. `node scripts/test-inputs.ts --merge <commit> [--list]` and `--merges <base>..<ref>` say which test files a premerge at a merge runs again and why (a file changed on both sides, the setup file's closure); round 39's six merges: 0, 147, 0, 0, 297, 297. The CLAUDE.md line is proposed to the lead (the round summary's "For the lead").
