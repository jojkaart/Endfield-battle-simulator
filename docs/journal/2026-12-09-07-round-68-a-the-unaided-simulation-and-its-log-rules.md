## 2026-12-09: Round 68 A: the unaided simulation and its log rules

Goal (friction round 68, agent A, base 72f4768): the unaided simulation's own copies of the log replay's rules
and its views (the round-67-combo-windows report points 1–4, the round-67-world-hold report point 1, the
round-67-teammates report point 2).

What was done:

- One pre-fight press, forced window and enemy-only opener for both paths: replayrun.ts `withCastBeforeLog` is
  exported (taking BuffReplay.beforeLog's {operator, skillId, start}) and unaidedRun calls it where it had pressed at
  frame 0; engine drivers.ts `forceComboWindow` (replayCast's next frame, unaided.ts COMBO_WINDOW_FRAMES,
  teammatesteps.ts's forced press) and model.ts `enemyOnlyOpener` beside windowCombos (B's package, one function
  each, committed alone). The unaided simulation (`zmdlogs unaided --all --json`, 94 one-target fights): −24.23% →
  −23.84% mean, mean |·| 25.98% → 25.59%, 13 fights moved (1d91 −49.7 → −45.2%, e30b −6.2 → −2.3%), combos held
  or dropped by a window or the queue 652 → 657, Liino's mean +9.3 → +8.0%. identity against 72f4768: the same.
- One source of a fixture's clock holds: replaysteps.ts `logClockHolds` (pauses, hidden holds, the breaks' holds
  placed before their ms, each {kind, frame, frames, clocks}), which replaySteps and unaided.ts unaidedHolds read;
  tests/log-clock-holds.test.ts also keeps `fx.pauses` read nowhere else (a registered source scan). Its shape is the one
  round 68 B's TimelineScenario `clockHolds` takes. identity: the same. Once B's field was on main, unaidedRun hands
  them to the engine (unaided.ts unaidedClockHolds: a pause `all`, a hidden hold `world`, whole frames from frame 1)
  and its own stepping (stepTo) went: the unaided run under the default holds is the same, −23.84% mean, mean |·|
  25.59%, no fight moved. tests/clock-holds.test.ts is B's (the engine field); this round's scan was renamed
  tests/log-clock-holds.test.ts at the merge.
- UnaidedPress.openerClass (check-event, forced, ahead, none) and openerBy; the per-fight, per-operator and
  all-operators lines count by class.
- `zmdlogs unaided <fixture> --windows <op>` (unaidedRun `watch`): the operator's window openings as the run's states
  showed them, and per held combo the check's window, the simulation's, and the check's opener followed back press by
  press (openerChain). 1d91 Liino 45.47 s: Ardelia's combo dropped by the queue behind Typhoeus's icon.
- `zmdlogs unaided` prints the forced run's teammate count (teammatesteps.ts, the same replay) beside its own
  teammate line (UnaidedRun.forcedTeammates).
- `--operator` takes a comma list in every zmdlogs view (zmdlogs.ts operatorsOf).

Decisions: the simulation's window history comes from its states, not from window events, which the engine records
only in a replayed fight (TimelineContext.replayed also turns off the icon queue): a refresh overwritten before the
next press isn't seen; an engine flag recording them in a simulation is B's package and goes to the backlog.
teammatesteps.ts's forced run still makes no pre-fight press (adding it would move round 67 B's fitted teammate
count): left as it was, for the backlog.

Scoreboard: unchanged (see the final snapshots:update).
