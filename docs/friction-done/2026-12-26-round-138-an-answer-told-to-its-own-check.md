# Round 138: an answer told to its own check (2026-12-26)

Task: play every recorded fight on the lean core beside the old log check and decide by numbers whether the old engine can
go. Branch: worktree-agent-ae260588d8d7ac58e, base 00e36a3c, merged at c41cd068.

Three points, by what they cost me.

## 1. Nothing shows when a check is fed the answer it is checked against

- **What happened:** causes were mended until the core stood at 84.6% and met all four conditions. The second review found
  that four things the driver said came from the old engine's own states (which icon was lit, which skill went on, two kinds
  of buff ends and ticks). They were built, tested, measured, then taken out again with their code in the core, and the
  decision turned round. The design had the rule in words: what the placement decided, never what the engine did.
- **Cause:** watchedlog.ts `watchLog` takes the whole `CheckComposition`, so the old replay's `stateAt` and landings are one
  call away and look like any other input. The view printed one share, not what it rested on.
- **Suggestion:** a source-scan test naming each place in the driver's files (watchedlog.ts, watchedbuffs.ts, castpath.ts)
  that reads the old replay's states, landings or verdicts, each with why, as tests/landing-value-readers.test.ts does for
  `.exact`: today's few are the ones in italics in lean-core-stage5.md section 4. And a sentence in docs/review.md for a
  round that compares two things: the table with each input left out comes with the first numbers, not with the decision.
  Not tried.
- **Files:** a new test beside tests/landing-value-readers.test.ts, packages/cli/src/watchedlog.ts,
  packages/cli/src/watchedbuffs.ts, docs/review.md
- **Weight:** 1
- **Why it helps:** `zmdlogs core` stays as the core's second check, and round 142 will add to what it is told. An input that
  copies the old engine makes the share rise, which looks like success.
- **Closed by** worktree-agent-ab41b9d6286f873eb, bb74d31f (round 147): tests/old-replay-readers.test.ts lists each
  line of the driver's files that reads the old replay, with why; the sentence is in docs/review.md, step 1.

## 2. A new entry of the core's border is judged only by the last premerge

- **What happened:** the first premerge failed after 14 minutes in tests/slow/lean-mutations.test.ts: the test didn't record
  the landings of a watched fight, so three entries looked idle, and a fourth (who broke the bar) had no test. The mend took
  minutes, the next premerge another 27 with its queue.
- **Cause:** partly mine: `premerge --only test,logs`, which lint:changed names for a final behaviour, would have said it
  earlier. But the quick form, `EFSIM_LEAN_PLACES='\.watched'` (11 s), stands only in that test's header, and it fails on an
  entry with nothing else to try (`jumps`, null in every made-up fight), which the whole run lets pass, so its red isn't
  the premerge's.
- **Suggestion:** lint:changed runs the test for the places a change of packages/lean/core/src/border.rs or model.rs added
  (the new field names as `EFSIM_LEAN_PLACES`), and the narrowed run prints entries without another value instead of failing.
- **Files:** scripts/lint-changed.ts, tests/slow/lean-mutations.test.ts, packages/lean/core/src/border.rs (read only)
- **Weight:** 1
- **Why it helps:** every feature of the core adds such entries, and each is found where a failure costs most.
- **Closed by** worktree-agent-ab41b9d6286f873eb, 22c7f8f0 (round 147): lint:changed runs the test for the fields and
  variants a change adds to the border; the narrowed run fails only where the whole one would.

## 3. `lean.ts same` calls every fight different when the core's state gets a new field

- **What happened:** all 545 fights came out "different", in "schedule at the end", "acts at the end" and "sp at the end".
  Nothing played otherwise: three fields only a watched fight uses were new, and SP was written in another form with the same
  worth. To show it I ran the tool patched over a copy; as committed it would have failed on this branch for good.
- **Cause:** lean-same.ts `sameFights` compares each part of the end state as one text. `mayLack` knows a whole part that
  one side doesn't have, not a field inside one.
- **Suggestion:** compare an end state's parts field by field; a field only one side has goes under "not compared: … (here
  alone)", as a part does today, and is counted, so it can't hide. SP, which one side may write as "so much, counted at that
  frame", is compared as what it is at the fight's last frame. The patch did both in five lines, with the names written in;
  the field-by-field form isn't tried.
- **Files:** scripts/lean-same.ts, tests/slow/lean-same.test.ts
- **Weight:** 1
- **Why it helps:** `same` is the proof that rule lists play as before, asked of every change of the core. One that is red for
  a new field teaches to wave it through, and round 142 adds to the state again.
- **Closed by** worktree-agent-ab41b9d6286f873eb, 8dac7bda (round 147): field by field, at any depth. SP was already
  written out to the last frame since the round's own dac08c2e.

## What worked well

- `with-lock --at HEAD --patch <file>`: every "without this input" number and the patched `same` ran over a copy, with
  nothing to take back out of the tree.
- The reviewers' scripts left in a folder: their numbers could be run again and the two ablations told apart.
- `lean.ts break` found a call that did nothing on the last day.

## Outcome (round 152)

- 1 (Nothing shows when a check is fed the answer it is checked against): done by round 147 (bb74d31f)
- 2 (A new entry of the core's border is judged only by the last premerge): done by round 147 (22c7f8f0)
- 3 (`lean.ts same` calls every fight different when the core's state gets a new field): done by round 147 (8dac7bda)
