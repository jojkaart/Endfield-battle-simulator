# Combo windows no kit opens, in the unaided simulation (2026-12-09)

Task: round 67 agent C, branch `worktree-agent-a7df1ce0414adda80` (base a302c03): classify per operator (Liino,
Laevatain, Arclight, Ember, Purrchena) why the unaided simulation's forced combo windows were shut, fix the kit
triggers the logs prove, and update docs/open-problems.md. No trigger was missing; the fixes were three faults of
packages/logs/src/unaided.ts unaidedRun (docs/journal/2026-12-09-01-round-67-agent-c-combo-windows-the-unaided-simulation-lost.md).

## 1. The window opener is words, and words were counted as a class

- **What happened:** the brief's premise came from round 65: 193 combos held behind a window "neither side
  opens". `UnaidedPress.opener` (unaided.ts replayOpener) is a phrase: "forced", "ahead", "none", or the check's
  event in words, such as "reaction Combustion forced". Round 65 had counted every opener containing "forced"
  as a window neither side opens. Most of those were the check's own event: a forced reaction, which does open
  the window. Recounted by the phrase's first word, the windows no side opens were 83 of 703 held combos at the
  base, not 193. Finding this took the first hour of my round (scratch/r67/classify.ts). Every per-operator
  number I then built had to state its class rule.
- **Cause:** a class that tools count is carried only as display text, so each counter re-parses the words in
  its own way. The CLI's own text grep and my scratch probes did it differently.
- **Suggestion:** give UnaidedPress a structured `openerClass: "check-event" | "forced" | "ahead" | "none"` and
  keep `opener` as the words. `zmdlogs unaided --presses` and the per-fight lines count by `openerClass`, with
  one count line per class. tests/unaided.test.ts pins one press of each class: 1d91 for check-event, 99fb before
  round 67 for forced, f978 for ahead.
- **Files:** packages/logs/src/unaided.ts (UnaidedPress, replayOpener),
  packages/cli/src/commands/zmdlogs/unaided.ts, tests/unaided.test.ts.
- **Why it helps:** the next brief built on an unaided count reads a number that means one thing. It costs one
  field and its printing.

## 2. No view says why the simulation itself shut a window: what happened to its opener there

- **What happened:** `zmdlogs unaided --presses` names the gate (`window` or `queue`) and the check's opener. It
  doesn't say what the opener did in the simulation: whether it was pressed, held, dropped, or gave no event
  because a state was missing. Every remaining case turned out to be such a cascade:
  - Laevatain's forced Combustion needs her empowered battle skill, which needs Melting Flame, which runs short.
  - Liino's window waits on Kay's Combustion, which needs 3 Naives, which her held combo didn't throw.
  - Arclight's openers from Zhuang Fangyi and Perlica are held by locks or the queue.

  To trace this I wrote four scratch probes (scratch/r67/classify.ts, simwin.ts, laev.ts, ties.ts). I also made
  a sed copy of unaided.ts (scratch/r67/unaided-copy.ts) with a WATCH hook that dumps the state at chosen presses
  and the final state, because unaidedRun exposes neither. A container restart killed one of those runs (exit
  137), and the copy had to be made again. About a third of the round went here.
- **Cause:** unaidedRun keeps its states to itself. `BuffReplay.windowHistory` (windowhistory.ts) exists for the
  check's replay, but nothing builds the same history over the simulation's states. So the window question can
  be asked of one side only.
- **Suggestion:** add `zmdlogs unaided <fixture> --windows <op>`. For each of that operator's held or dropped
  combos it prints:
  - the simulation's window history, built by windowhistory.ts over the run's states;
  - the check's opener, with that opener's own press in the simulation: its start, gate and drop;
  - a "chain" line following the opener back while it was itself held, dropped or unavailable.

  `--json` gives a record each. This needs unaidedRun to take an optional `watch` (a set of press indexes) and to
  return the states before those presses, so the view never re-runs the simulation. Checked first:
  `npm run -s efsim -- zmdlogs which "why the unaided simulation held a combo: its window history in the
  simulation"` names only `unaided` and `gates`, and neither does this.
- **Files:** packages/logs/src/unaided.ts (unaidedRun's options and UnaidedRun), packages/logs/src/windowhistory.ts,
  packages/cli/src/commands/zmdlogs/unaided.ts, tests/unaided.test.ts.
- **Weight:** 3
- **Why it helps:** the remaining unaided error is these chains. The round that takes Melting Flame, the Naives
  or the held openers would start from one command instead of four probes and a patched copy. The risk is a
  record's memory on `--all`, so the view takes one fixture.

## 3. The simulation re-implements the replay's start rules by hand, and differently

- **What happened:** two of my three fixes copied something the log check already does, each in a shorter form:
  - **Pre-fight press.** The check makes its pre-fight press with replayrun.ts `withCastBeforeLog`. That function
    runs the cast for as long as it ran before the log, then moves its buffs and timers back by that much.
    `withCastBeforeLog` is private and takes a ReplayedCast, so unaided.ts makes the press at frame 0 with
    `applyNow` and restores SP and energy. Liino's stance then starts about 2.2 s later than the check has it
    (a7a7's comment there), and her volley timer moves with it. I noticed this only while writing this report.
    It is not fixed.
  - **Forced window.** The check forces a combo window for an enemy-only opener in engine timeline/drivers.ts
    replayCast, until `frame + 1`. unaided.ts forces one until `frame + COMBO_WINDOW_FRAMES`. These are two rules
    for one fact.
  - **Enemy-only opener.** Whether an opener is enemy-only (`attacked` or `enemyCharge`) is decided inline in
    unaided.ts. No helper names that class, and drivers.ts tests something else (a press that found its window
    shut).
- **Cause:** the replay's start-of-fight and forced-window rules live as private steps of the replay, not as
  functions another path can call. A second path that plays the log's presses drifts from them silently.
- **Suggestion:**
  1. Export `withCastBeforeLog` from replayrun.ts, taking `{operator, skillId, start}` (BuffReplay.beforeLog
     already carries `start`), and call it from unaidedRun in place of the inline loop.
  2. Add an engine helper `enemyOnlyOpener(kit): boolean` beside `windowCombos` (model.ts), and use it in
     unaided.ts.
  3. Have one `forceWindow(state, key, frame, until)` in timeline/drivers.ts used by both paths, each passing its
     own `until`, with the reason for each stated beside it.

  Measure the unaided numbers before and after. My merged tree gives a mean of −22.4% and a mean |·| of 24.6%
  over 94 fights (scratch/r67/summ.ts), and Liino's 28 fights are the ones that would move.
- **Files:** packages/logs/src/replayrun.ts (withCastBeforeLog), packages/logs/src/unaided.ts (unaidedRun),
  packages/engine/src/timeline/drivers.ts (replayCast's forced window), packages/engine/src/model.ts (beside
  windowCombos).
- **Weight:** 2
- **Why it helps:** the unaided simulation's purpose is to show what the engine alone does with the log's presses.
  Every hand copy of a replay rule is a difference between the check and the simulation that isn't the engine's.
  The cost is a measured change to the unaided numbers only: the check reads the same function it reads now.

## 4. `--operator` takes one name per flag

- **What happened:** `zmdlogs unaided --all --operator Liino,Laevatain` was refused. The view wants the flag
  repeated, which the usage line `[--operator <op>]` doesn't say. It cost a re-queue of a locked `--all` run.
- **Cause:** the views parse `--operator` as a repeatable single value. The usage text and the shared
  `--operator` help ("take ids or names") say nothing about repeating it or about commas.
- **Suggestion:** accept a comma list in the shared `--operator` parsing (an operator id or name never holds a
  comma), or at least have the usage line read `[--operator <op>]…`. Then a refusal of a comma list can say
  "repeat the flag".
- **Files:** packages/cli/src/commands/zmdlogs.ts (the shared options), packages/cli/src/commands/zmdlogs/unaided.ts.
- **Why it helps:** a locked `--all` view is minutes of queue, and one refused flag costs all of it.

## What worked well

- The lead's base measure at the round's start: my `npm run measure -- --base a302c03` read the base from the
  answer cache.
- `node scripts/runstate.ts wait … --limit 9.5` made every lock wait a plain loop.
- premerge's reuse after the merge of main: 278 of 349 test files and 13 of 17 log files came from earlier
  passes, 358 s in all.
- tests/unaided.test.ts's existing builders made each fix's test a few lines.
- The merge with agent A's edit of the same function conflicted only on one import line, because each of us kept
  to one function and said so.

## Outcome (round 68)

- 1 (The window opener is words, and words were counted as a class): done (92c0234): agent A: UnaidedPress.openerClass, and the views count by it.
- 2 (No view says why the simulation itself shut a window: what happened to its opener there): done (2196d41): agent A: `zmdlogs unaided --windows <op>` says why the simulation itself shut a window. An engine flag recording window events in a simulation is left, in docs/friction/2026-12-09-round-68-unaided.md.
- 3 (The simulation re-implements the replay's start rules by hand, and differently): done (0f8c481, 48b12c2): agent A: the engine's forceComboWindow and enemyOnlyOpener, shared by the replay and the unaided run, which takes the replay's pre-fight press, forced window and enemy-only opener (the unaided mean −24.23% → −23.84%). teammatesteps.ts' forced run, which makes no pre-fight press, is left, in docs/friction/2026-12-09-round-68-unaided.md.
- 4 (`--operator` takes one name per flag): done (b65621d): agent A: `--operator` takes a comma list in every zmdlogs view.
