## 2026-12-03: Round 37 stage: Tower 19's shield stacks and c28e's window reaction

**Goal:** round 37's stage lead (base main 7d6f560): Tower 19's unread `shieldstack` 3 (489c, 9847, 9c0b, db87);
c28e's Si (+4.1%) and Tangtang (+3.3%) over-prediction left after Tower 25's combo bonus, its COOLDOWN pairs and SP;
then the census's other gaps and the fight-wide factors.

**Done:**
- **Tower 19's shield stacks: read from the logs, not modelled.** scripts/probes/stages/bigents-opening.ts prints
  every bigents log's first logged hit, the replay's landings before it and the enemy debuffs listed since earlier.
  All six bigents logs open with skill hits that dealt nothing but applied their effects (489c: Si's Jade Vessel
  listed from 3.06 s, her Artful Intent burst at value 1, first logged hit 5.96 s; b657 from 2.84 s; one-sided 9c0b
  +0.53%, 1cd1 +0.41%, 9847 +0.11%, db87 +0.10%), the base bigents (b657) and Hard 32 (1cd1) too, which name no
  shield in their text. Counted by cast, 489c (three of Si's casts) and db87 (one Camille ultimate, seven hits) don't
  agree on one rule. The boss's BuffData (`Json/BuffData/buff_eny_0127*`) is in the source but not fetched, and no
  network here: the count rule waits for it (docs/open-problems.md "Tower 19's shield stacks").
- **c28e's error is `window-reaction`.** Under `press` its status chain is the log's (Last Rite's 88.93 s
  Solidification appears; the replay-only 81.60 s consumption and 91.93 s burst go): c28e plain 575 → 832, +5.6 →
  +1.7%. The full measure of `press` alone against the default: development plain 84.9 → 85.0%, mismatch 3.6 →
  3.2%, |damage error| 1.4 → 1.5%; hold-out plain 75.9 → 75.6%, mismatch 9.0 → 8.9%, |damage error| 4.1 → 3.7%;
  better 1cd1, 2495, 543f, c28e; worse beff (−0.2 → −5.7%), e30b (−9.1 → −19.1%), 6a02, 6271. beff's and e30b's
  touches gave Cryo after a Corrosion at the logged press's own ms; c28e's press came 226 ms after its Corrosion and
  gave Nature: **a reaction at the press's instant gives the infliction it consumed**. With that rule
  (SAME_INSTANT_FRAMES 10: the replay places the cast from its touch, 5–9 frames after the reaction in beff and e30b,
  34 in c28e) beff reads plain 522 → 769, +0.1%, e30b 116 → 229, −0.5%, c28e as under `press`.
  The `press` default with that rule against the default (full measure, a variant patch): development plain 84.9 →
  86.0%, mismatch 3.6 → 3.3%, |damage error| 1.4 → 1.1% (5 better: 1cd1, 543f, beff, c28e, e30b; 6271 worse, 1.8 →
  2.1%; fc63 mixed, mismatch 180 → 91, 3.8 → 4.0%); hold-out plain 75.9 → 75.6%, mismatch 9.0 → 8.9%, |damage error|
  4.1 → 3.7% (2 better, 0 worse, 2 mixed).
- **c28e's SP: fixed.** The four TOPUPs (Last Rite 22.83 s 13.9 SP, Arcane 26.30 s 6.3, Last Rite 34.10 s 11.6, Si
  37.13 s 9.7: 41.5 short) were one battle skill too many: Tangtang's 20.84 s shot, frame 36 of her 18.82 s battle
  skill (shots at frames 27–36) behind Arcane's 20.33 s combo stop, missed its join by 40 ms (channel end 400 ms plus
  slack 400) and opened a second battle skill at frame 34 of the first, which is uncuttable to frame 50; the log has
  no Waterspout of a second cast. logcasts.ts placeWith `ownUncuttable` (one function, committed alone): a battle
  skill's landing that would start a new cast inside the running cast's uncuttable frames joins it. c28e TOPUPs 4 →
  0, plain 575 → 578, +5.6 → +4.8%; development c703 better, cb92 mixed (plain +1, 1.7 → 1.8%); hold-out plain 75.9
  → 76.0%, mismatch 9.0 → 8.9%, |damage error| 4.1 → 4.0% (2 better, 0 worse). tests/placement-cooldowns.test.ts.
- **The COOLDOWN pairs: open.** Tangtang's combo pairs 1.7 s apart (c28e 117.58 → 119.28 s) and 2.0 s (6271 90.62 →
  92.66 s) fit no recovery rate (40 layers still need 4.6 s): not a cap. Both jets of each pair are real combos (each
  deals Stagger 10; 6271's 101.5 s battle skill makes three Waterspouts, which needs both Whirlpools); no Si ultimate
  near either (her Proxy's Patronage cut goes to squad slot 0). cb92's Arcane: the placement put the cast at 122.17 s,
  5.55 s of log time after its 116.63 s event, past a stop.
- **The census and the fight-wide factors:** `gamedata stages --census` has Tower 19 as the only unread stage;
  `zmdlogs offsets --all`'s three stretches are known leads (6271 Tangtang's spout Susceptibility, 9847 Gilberta's
  Arts Susceptibility, fc63 `window-reaction` again).

**Scoreboard** (snapshots:update at the final code, docs/accuracy.md, against 7d6f560): development plain 84.9%,
mismatch 3.6%, |damage error| 1.4% (unchanged), within 5% 61 → 62; hold-out plain 75.9 → 76.0%, matched 88.5 →
88.7%, mismatch 9.0 → 8.9%, |damage error| 4.1 → 4.0%; all but the hold-outs within 5% 93 → 94. Per operator,
Tangtang's |damage error| 5.1 → 4.9%. Smoke and team-ab not run: no engine, timing or kit change (the placement is
the log check's only).

**Decisions:** nothing modelled for Tower 19 without its buff file (two logs contradict any count by cast; a guessed
rule would move four logs on a reading the data states). The same-instant rule touches actions.ts, casting.ts and
state.ts (the one-sided agent's files) and the reading's default: kept as a held-back diff for the lead,
docs/tried/2026-12-03-window-reaction-same-instant.diff, not applied.

**Dead ends:** SAME_INSTANT_FRAMES 3 moved nothing (the replay's cast is placed from its touch, frames after the
logged press). spview's "−10 combo" line in c28e is the stage's +10 SP granted after the cast's record, counted as a
spend (friction report point 3), not a stage rule.
