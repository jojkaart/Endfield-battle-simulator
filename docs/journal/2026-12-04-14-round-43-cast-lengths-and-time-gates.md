## 2026-12-04: Round 43: cast lengths and time gates

**Goal.** Round 43's "time gates" brief (base 7a4a1cb): do the kits' time rules (cast lock, next press, chain
steps, cooldowns, combo windows) let a simulated operator act as soon as the game does, and no sooner? Build the
measure per operator and skill over the development logs, rank the gaps by what they change in a simulated rotation,
fix the ones the data explains, and leave log reconstruction alone.

**Done.**

- **The measure.** `efsim zmdlogs gates <fixture…|--all> [--operator <op>] [--list n]` (packages/logs gatesview.ts,
  packages/cli commands/zmdlogs/gates.ts): per logged cast the lock its operator's previous cast set in the replay
  (timing.ts startGateWords at the replay's state: its end, uncuttable frames, a window listing the skill, a
  priority; a chain step's window), followed through the previous cast's holds and jumps up to the press, the slack
  (press − lock), the cooldown's slack, whether a combo's window was open; per operator the lock pairs by smallest
  slack, the cooldowns, the combo windows opened (by source) and used, then the early presses with their words. A
  lock after a cast whose jump the replay dropped is marked (JUMPDROP). Measure's describing extra `gates`
  (scripts/measure-worker.ts) and its "Time gates" line (scripts/measure.ts gatesLines: early/judged per group, the
  hold-outs one aggregate); scripts/probes/timing/chain-slack.ts per pair of skills.
- **Ranking** (100 development logs, 17119 logged casts; docs/open-problems.md "Time gates"): the chain-step windows
  fit (median slack −1…+2 frames for every operator, Arcane's 1920 pairs included): ruled out. A combo inside its
  own ultimate before the window (21 INSIDE lines) is the placement's (Arcane's and Estella's ultimates forbid any
  cast until then). Left as leads, by what a simulation reads: Laevatain's combo → basic gaps peak at 45 frames
  against its exclusive frame 57; Si's Final Stroke's window listing no skill; castData.startCdFrame unread; windows
  opened and never used (Liino, Rossi, Gilberta, Perlica); combo windows shut at the press (Kay, Typhoeus, Camille,
  Ardelia).
- **replayCast, an unreached jump** (drivers.ts): the JUMPDROP check now reads the cast's jumps in frame order and
  leaves out one in the part an earlier kept jump skips. c779's four Wulfgard battle skills on a Combusted enemy
  (31 → 118 past the plain path's 117 → 247, its extra shot logged) dropped that jump, and with it the cast's
  unpinned hits past frame 247. Measured (scratch/measure/2026-12-04T17-17-09 against 7a4a1cb): no log's verdicts
  moved; the JUMPDROP records and the gates' "after a dropped jump" flag go. Measure's time gates at this code:
  development lock basic 1289/9071 early, battle 24/725, combo 21/1153, ultimate 0/355; cooldown 33/1048; combo
  window shut 121/1215 (the hold-outs one aggregate line).

**Tried and dropped.** A detached hit launched before a kit jump (castBound) doesn't contradict it
(docs/tried/2026-12-04-detached-hit-keeps-jump.diff): f879's Laevatain battle skill kept its 37 → 215 jump (her burn
ticks are the frame-22 entity's), which the gates read as 2.50 s early otherwise; development unchanged, one
hold-out worse (plain 75.9 → 75.7%).

**Decisions.** No kit timing changed: none of the leads has a data mechanism that fits every case yet (Laevatain's 12
frames equal her combo's slow-down hold, but Arcane's, Perlica's and Typhoeus's combos release at the kit's lock).
The simulation never runs replayCast's checks, so the drivers.ts change moves only the log check; the owner's team's
examples still play (`npm run smoke` passed); team-ab against 7a4a1cb: every team's own fight the same
(identity), no team moved.

**Problems.** gatesview reads the replay's state at frames, so a jump the previous cast takes only after the next
press isn't foreseen (a lock read too long there); the shared lock's queue (two measures and smoke behind other
agents' runs) took most of the round's wall time.
