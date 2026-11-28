# Logged crits no landing takes (2026-11-28)

Task: the backlog's accuracy entry "Logged crits no landing takes" (round 24's 1027 LOST lines): break them down,
pair a trigger-made landing with its logged hit for the crit, measure. Branch worktree-agent-a595d76a570e3fb6e.

## 1. A totals move with no verdict move had no view naming the landing

- **What happened:** the first measure had c3c7's |damage error| 2.2 → 2.4% and 9555's 2.7 → 2.8% with "no hit's
  verdict changed (only values within a verdict)". Finding the moved landing took seven steps: `cli-ab -- zmdlogs
  totals c3c7 --kinds` (identical), `hits c3c7` (identical), `hits --json` (only `replayCrit` differed), `totals
  --side replay` (Si's matched +7,655), `--by crit`, `--by event` (Si's inkmove_2, 3 hits), then two scratch scripts
  run with `at-commit --run` at both commits (the Inksoul landings' exact, then every landing's crit in the window)
  before it showed Si's Inksoul record counting Last Rite's newly taken crits. About 40 minutes.
- **Cause:** measure's `--hits` lists verdict changes only; the totals' parts (enginecheck.ts `countedLandings`,
  each landing's counted damage and its logged hit) are printed by no view per landing, and a landing with no
  logged hit of its own (a recorded burst whose `hits --json` landing is null) shows nowhere.
- **Suggestion:** with `--hits`, measure also prints per moved log the counted landings whose totals damage moved
  most (operator, skill/hit id, frame, before → after, the logged hit if any), from the two runs' `countedLandings`
  matched by (operator, skillId, hitId, frame, nth); the same as `zmdlogs totals <fixture> --parts` for cli-ab.
- **Files:** scripts/measure.ts, packages/logs/src/enginecheck.ts (fightTotals' countedLandings), packages/cli/src/commands/zmdlogs.ts (totals).
- **Why it helps:** a totals-only move is common for any change to crits, layers or records; one line per landing
  answers it in one run instead of a chain of A/B views and scripts.

## 2. Which LOST lines matter needed a hand-built battle event

- **What happened:** step 1 asked how many LOST crits feed a trigger on crits. landing.ts `critMatters` answers it,
  but it is private and takes a BattleEvent; the probe rebuilt the hit event (`hitEventOf`'s fields) and a status
  event by hand with `as unknown as BattleEvent` (scripts/probes/crits/lost-crits.ts `listeners`). 88 of 1027 were
  heard, all Rossi's: the whole task's stake, learned only after writing that.
- **Cause:** the "who listens to this landing's crit" question has no exported function over a LandedHit; LOST lines
  don't say whether any trigger hears them.
- **Suggestion:** export from the engine `critListenersOf(ctx | kits, landing: LandedHit)` (the critMatters test,
  building the event from the kit hit as hitEventOf does), and add "heard by <owner:trigger>" (or "heard by none")
  to each LOST line (decisionsview.ts lostDecision) and a heard count to `decisions --all`'s summary.
- **Files:** packages/engine/src/timeline/landing.ts (critMatters, hitEventOf), packages/logs/src/lostfacts.ts, packages/logs/src/decisionsview.ts.
- **Why it helps:** the backlog sized this lead by its 1027 lines; 92% of them could move nothing. A heard count
  sizes such a lead before a brief is written.

## 3. LOST counted crit flags of both kinds and Fixed DMG

- **What happened:** the backlog called the 1027 "every one a crit"; they were crit facts, mostly non-crits
  (Laevatain's Combustion ticks: 405 of 405 logged false), and 51 were Si's Inksoul burst, Fixed DMG that never takes
  a crit lookup. Reading the 184 Combustion LOST lines as lost crits sent me to check whether Combustion ticks crit
  at all (they don't, in the logs or the engine).
- **Cause:** the LOST line says "its crit (the log's)" whether the flag is crit or not; lostFacts didn't skip a
  landing that can't take a crit (fixed now).
- **Suggestion:** the LOST line names the flag ("its crit flag, no crit, the log's"); `decisions --all`'s count
  splits crit / no crit.
- **Files:** packages/logs/src/decisionsview.ts (lostDecision).
- **Why it helps:** the wording is read into briefs ("every one a crit"); the split shows at once which lines a
  trigger on crits (true) or on non-crits (false) can hear.

## 4. The status pairing lived inline in replayKitBuffs

- **What happened:** the crit pairs needed the status pairing on an earlier run, but it was a block inside
  replayKitBuffs after the bound run, reading `main`; reusing it meant moving 54 lines above the bound (a `const`
  closure defined later can't be called earlier) and turning it into `pairStatuses(run)`.
- **Cause:** round 21 moved the kit pairing to landingpairs.ts as a function of a run's landings; the status pairing
  (statuspairs.ts plus the fit closures) stayed a block over replayKitBuffs' locals.
- **Suggestion:** move `pairStatuses` (now a closure of replayKitBuffs) to statuspairs.ts as a function of a run and
  the check side, beside pairStatusLandings, as pairKitLandings is.
- **Files:** packages/logs/src/buffreplay.ts (pairStatuses), packages/logs/src/statuspairs.ts.
- **Why it helps:** both pairings then have one home a counterfactual or a view can call on any run; buffreplay.ts
  is a shared hot file that every such reuse otherwise edits.

## What worked well

- The LOST lines themselves: the lead came with its count and a per-line reason, so the probe was a regroup.
- `cli-ab`, `at-commit --run` with a scratch script at the base, and the small measure of three named logs outside
  the lock (seconds) made each check quick once I knew what to look at.
- `measure --variant-patch` answered "pairing first or as a fallback" in the same run as the change.
- lint:changed's fakeReplay rule caught the new BuffReplay field in the test helper at once.
- team-ab's identity check said in five minutes that no team's fight moved.

## Outcome (round 25)

- 1 (A totals move with no verdict move had no view naming the landing): done. measure --hits lists per moved development log the counted landings of the totals whose damage moved most (measure-worker PartRow, measure.ts partChanges; one-sided and recorded ones included, every one in hits.txt).
- 2 (Which LOST lines matter needed a hand-built battle event): carried (2026-11-28-backlog-after-round-25.md point 6)
- 3 (LOST counted crit flags of both kinds and Fixed DMG): done. A LOST crit line names the flag ("its crit flag (no crit, the log's)") and the triggers it concerns; the per-kind table splits LOST by `crit: crit` / `crit: no crit` / `level`.
- 4 (The status pairing lived inline in replayKitBuffs): carried (2026-11-28-backlog-after-round-25.md point 7)
