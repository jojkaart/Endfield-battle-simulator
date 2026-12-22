# Round 73 agent C: record holders, scratch citations, a scan test's list, the checks lines (2026-12-20)

Task: friction round 73, agent C: the round-72-enemy-clock report points 1–3 (`lead-files --record type:`'s
holder fields, check-links' scratch citations, tests/engine-assumptions.test.ts's tests/ case) and the
round-72-rules-tools report point 2 (the checks lines naming a test file). Branch worktree-agent-abd44c76f833f5481,
base fbc28f03. A light round: little friction, two points.

## 1. lint:changed's named-tests line reads as if it skipped tests it ran

- **What happened:** after point 4's edits, `npm run lint:changed` printed "lint:changed: 2 test file(s) name a
  declaration the changed scripts and packages changed since fbc28f033 (…): running 0 within the 30 s budget of
  their premerge times, and tests/lead-files.test.ts (its own test, ~2 s), tests/rules-cli.test.ts (its own test,
  ~13 s) beside it". I read "running 0" as two named test files left unrun, and grepped tests/ and ran `node
  scripts/test-inputs.ts --related … --named` to find which. They were the same two files, both run as the changed
  sources' own tests. A few minutes lost, and a wrong belief while committing.
- **Cause:** scripts/lint-changed.ts (the line built from `budgetedTests`' `run`, `own`) counts `todo` (every named
  file) in the head, then prints `run.length - own.length` as "running n" and the own tests apart as "beside it",
  so when every named file is an own test the line says "running 0" of n.
- **Suggestion:** word the line by what happens to each file: "n test file(s) name …: m run as their sources' own
  tests (a, b), k more within the 30 s budget, l left for premerge", leaving out a zero part; or, where `own` covers
  `todo`, "both are the changed sources' own tests: running them". Not tried: A's lint-changed.ts this round.
- **Files:** scripts/lint-changed.ts (the named tests' line), tests/lint-changed.test.ts
- **Why it helps:** the line decides whether an agent runs more tests before committing; a count that reads as
  skipped sends it searching, or worse, a real skipped file reads like this one.

## 2. The report's fix for scratch citations didn't fit, and the check's prose form can still misfire

- **What happened:** the round-72-enemy-clock report point 2 suggested failing on a line a branch adds
  (`addedLines`) with an allowlist of today's 19 citations. Reading check-links.ts, a reflowed paragraph would turn
  an old citation into an "added" line and fail, and the allowlist would need keeping by hand. I judged by count
  instead (per file and citation key, against the merge base with main: scratchCitations), with no allowlist. The
  standing docs also hold how-to rows that name "a scratch script" as instructions, not citations (docs/design/data.md
  :1372 and :1453, "Which hit-record cache a scratch script should read"); they are notes now, but a branch adding
  such a row to a design doc fails tests/doc-links.test.ts.
- **Cause:** the prose form ("scratch script(s)/probe(s)") can't tell a citation of a count from an instruction
  about scratch scripts; only the path form is unambiguous.
- **Suggestion:** if a branch hits it, narrow the prose form to a citation's shapes ("(scratch probe…", "scratch
  scripts, not kept", "a scratch probe of round n") in check-links.ts SCRATCH_CITE, with the false positive as a
  test case; until then the failure line names the fix (a probe or a command). No change now: no false failure
  happened.
- **Files:** scripts/check-links.ts (SCRATCH_CITE), tests/doc-links.test.ts
- **Why it helps:** a how-to line about scratch scripts doesn't fail a branch; the cost is a narrower net for prose
  citations, which the path form doesn't need.

## What worked well

- `node scripts/test-times.ts` answered point 4's "split or not" at once: 26.4 s median premerge time, not the
  report's 33–54 s under load, so the citations changed and the file stayed whole.
- scripts/edit.ts block files for every multi-site edit, and its `--dry-run` on the for-the-lead file.
- `node scripts/test-inputs.ts --log-reach` said "none" before premerge, so snapshots:update was skipped with a
  reason, and premerge reused 276 of 377 test files' passes (163 s in all).

## Outcome (round 84)

- 1 (lint:changed's named-tests line reads as if it skipped tests it ran): done (030b20b9): agent A: the line says what becomes of each file ("running 2 as the changed sources' own tests (…), 1 more within the 30 s budget", an empty part left out).
- 2 (The report's fix for scratch citations didn't fit, and the check's prose form can still misfire): done (2dd32622): agent A: the prose of a table row's first cell, a question, is no citation (docs/design/data.md's two rows were the only false notes); a scratch/ path there and every other prose form still count.
