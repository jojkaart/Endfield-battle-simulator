## 2026-12-19: Round 71 agent E: versions, log refresh, cast fates, lead-files, break phase

Goal: friction round 71, agent E's seven points (game data versions, the
log refresh for a new operator, the log's cast-event quirks, lead-files,
and the simulation's Hard 11 break phase).

What was done:

- An update that keeps the game's version number (the batch-6-mimino
  report point 2): data/README.md "An update within a patch" says it is a
  new kept version `<patch>.<n>`, never a pin move; `node
  scripts/fetch-data.ts --dry-run --pins <rmx>,<555me> [--version <id>]`
  counts the development and hold-out fixtures a move in place would
  touch (counts only; fetch-data.ts pinMoveLines).
- holdout-split `--seed` takes the date CLAUDE.md tells you to pass
  (point 6): `YYYY-MM-DD` reads as its digits, said so (holdout-split.ts
  seedOf).
- The log refresh for a new operator (point 3): `zmdlogs candidates`
  asks every operator's profile list, kitless ones too, skips a 404 ("no
  profile list on the site yet"), takes a `--with` operator the site
  doesn't list from the fights' rosters, counts fights with a kitless
  operator and ranks kit fights first with a category column
  (packages/logs candidates.ts candidateCategory).
- A swap back the log records as a cast event (point 4): castassembly.ts
  LOGGED_CAST_FATE_RULES names each fate's deciding rule, a `swap` fate
  its trigger (entityevents.ts entityEventKind), and `zmdlogs casts
  <fixture> --fates` prints them; docs/design/data.md "Cast events that
  aren't presses".
- lead-files' brief lines keep `packages/` (round-70-friction-docs point
  2: briefFiles), and `--split` takes `~file` (may touch) and prints a
  "SHARED CLI module" line where two agents may add options to one view
  (round-70-unaided-variants point 3).
- A break phase in a simulation (backlog-after-round-70 point 1): an
  enemy action `breakPhase` opens it at the log's start (stage.ts
  stageBreakPhaseStarts; stageDamageFactors leaves those windows out),
  and the simulation's own Stagger break ends it (TimelineState
  `breakPhase`, its STATE_KEY rule; stagerules.ts breakPhaseStart and
  breakPhaseModifiers, resources.ts inBreakPhase / breakPhasePoise in
  dealPoise). The phase's Stagger taken (×1.5) applies in the simulation
  too.

Decisions: the break phase's Stagger multiplier goes with the damage one,
since the phase's end now depends on the bar; the phase starts on the
enemy clock like the revival action, so team stops push it later than
the log's start (8bca 12.71 → 13.40 s, c627 12.40 → 13.10 s, c6d8
15.75 → 17.60 s), left as it is.

Results: the unaided simulation of the three Hard 11 fights (`zmdlogs
unaided 8bca c627 c6d8`, before at d7384bdd's kept runs): −42.1% →
−77.2%, −63.0% → −84.9%, −43.0% → −75.9%. The simulation never breaks
the bar (476, 606 and 430 poise left at the last press), so the ×0.1
lasts to the fight's end: the round-70 number was right only because the
log's break ended it. Why the simulation deals so little Stagger there
is the next question (docs/open-problems.md "The unaided simulation of
the logs"). No log check reads the change; every example plays.

Dead ends: none.
