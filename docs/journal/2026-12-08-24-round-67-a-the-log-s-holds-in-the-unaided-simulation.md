## 2026-12-08: Round 67 A: the log's holds in the unaided simulation

**Goal:** round 65's unaided simulation (docs/open-problems.md "The unaided simulation of the logs, round 65", point
2): is the hold the log check reads in 2ca3 (Typhoeus's ultimate at 16.17 s spanning 7.23 s of log time for 2.31 s
of world time) a world hold a simulation must model, or the log's own? Isolate what the check's holds explain of the
simulation's error, classify them, fix what can be proven.

**Done:**
- `zmdlogs unaided --holds none|pauses|hidden[,…]` (unaided.ts `holds`, stepTo, unaidedHolds, unaidedHoldsLines):
  the run applies the log's clock holds at their logged frames on its own path; by default the fixture's whole-game
  pauses (engine pauseHold), with `hidden` also the check's hidden holds (BuffReplay.hiddenHolds, engine holdWorld);
  several values run every fight under each with one replay, the per-operator means side by side.
  tests/unaided.test.ts on 2ca3; docs/design/tests.md "The unaided simulation of the logs".
- 2ca3's hold is its fixture's pause (19.00 s, 3.64 s, found in round 29), which round 65's run didn't apply: 2ca3
  −67.9% → +0.6%, Typhoeus there −86.9% → −2.6% (her idle hover ends on her own clock: only a pause holds it).
- Over the 94 fights against one target: the total's mean −35.0% (none) → −34.3% (pauses) → −33.5% (hidden holds
  too, 266.8 s over 87 fights); per operator the hidden holds move at most a few points, in small samples
  (Endministrator 3 fights +9.6, Kay +3.6 beyond its pause's +1.9, Mi Fu +4.5), Typhoeus −0.3.
- The engine's ultimate stops run on time against the clocks across them (`zmdlogs clocks --all --fit`: 112 cast
  clocks with an ultimate inside, share of the held time −0.003×); the hidden holds fit no constant per ultimate
  (round 34's "The buff clock"); they read as perfect dodges (test 111). No engine or kit change.
- Typhoeus's remaining −44.7%: her floating combo (it resets her aerial shots and keeps her hovering) dropped in 20
  of 36 presses, 11 by the icon queue, then her floating attacks go as ground ones. Under combo-queue `free` her mean
  is −24.2%; with only the controlled operator's own combo outside the queue −31.8% (held back,
  docs/tried/2026-12-08-controlled-combo-unqueued.diff: timing.ts was agent C's, and only the game can say). The
  check's gate rows press 13 of her 36 floating combos with an older icon up (3 of 34 ground ones; 241 of 1640 over
  every operator): in-game test 131, ready.

**Decisions:** pauses by default in the unaided run: a pause is the player's or the export's, never a mechanism, and
the logged presses after one are on the paused clock (a measure fix, not a simulation reading). The hidden holds only
on request: a simulation makes none (perfect dodges only with `--dodge`). The scoreboard can't move (unaided.ts isn't
read by the check); no measure, smoke or team-ab was needed for it.

**Dead ends:** none measured on the scoreboard. The judge's look-ahead (earliestStart) doesn't see a hold past the
state's frame (a hold only lengthens the world's timers, so a start found stays open); a non-chain press applies the
holds up to its frame first.
