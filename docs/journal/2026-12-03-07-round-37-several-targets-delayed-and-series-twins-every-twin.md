## 2026-12-03: Round 37 (several targets): delayed and series twins, every twin counted

**Goal** (the lead's brief, base main 7d6f560): the several-targets fights' log-only landings (7b54, 6339, f574, 9c6e,
aff7, e2db). The base kind table (mean % of a fight's logged total): log-only "landing a teammate's hit's" 5.20%, "a
landing the replay didn't land" 2.31%; the row's mean |damage error| 6.1%.

**Ranked** (`zmdlogs totals --all --side log --several`): e2db 32.73 s 10.1% (no landing), 7b54 48.06 s 6.9%, 6339
19.91 s 5.8%, f574 20.70 s 3.5 + 1.6%, f574 35.68 s 3.1%, aff7 22.47 s 2.9%, 9c6e 94.32 s 2.7% (teammate's hit's).

**Done:**
- **A delayed landing on the second target** (logcasts.ts placeWith `delayedAgain`, rule `later`): a used-up cast's
  landing on a timer each target runs (KitHit.enemyDelay: the Power Shot's burst) logged again before another cast of
  its operator, while an earlier landing of the cast was logged on more targets. e2db 32.60 / 32.73 s: the 32.33 s
  Power Shot's arrow on both Heavy Rams, its burst killing one and 167,325 (the replay's value) on the other 0.13 s
  later. e2db −10.3 → −2.2%.
- **A series' twin by time** (placeWith `byTime`): where the next slot is the same kit hit (a field's ticks), the
  value can't tell a twin from the next slot, so the alike-value condition (×1.25) is dropped there. 9c6e 54.63 /
  54.95 s, Barrage Array ticks on two Wanderers (554 and 785) were four slots: the array's 18 ticks ran out two early
  and its last two opened a combo 9.9 s inside its cooldown. 9c6e 4.8 → 4.4%.
- **Killing twins** (enginecheck.ts fightTotals `killedThere`): a twin that killed its target counts at no more than
  its capped value whatever its fit (it was only a kill of the matched hit's own uncapped value and crit).
- **Every twin counted** (several-targets `targets` now; the gated count is `targets-gated`, the default until now):
  the twins the gate left log-only were real landings on a second target whose state the replay's one enemy doesn't
  hold (aff7 22.47 s and 9c6e 94.32 s: Typhoeus's burst ×1.17 and ×1.30 under the reading; f574 20.70 s, three slugs);
  round 20's reason for the gate (7b54 15.80 s, a wrong pairing) is gone.
- scripts/probes/typhoeus/power-shot-bursts.ts.

**Measured** (against 7d6f560, every log): only the several-targets row moved; the hold-outs unchanged. The twin
rules alone: |damage error| 6.1 → 4.6% (e2db, 9c6e better); with killing twins 5.1% (7b54 2.3 → 8.6%, an offset
undone: its replay-only 6.8%, Si's 25.77 s Inksoul burst and Laevatain's ticks). The scoreboard (snapshots:update):
Verified, Development, Hold-out and Earlier pending unchanged; "Several targets under one enemy id: fights 6 → 6,
plain 81.7% → 81.8%, mismatch 8.0% → 7.9%, mean |damage error| 6.1% → 4.9%", 3 better, 2 worse (7b54 2.3 → 8.6%,
9c6e 4.9 → 10.7%: offsets undone, 9c6e's 77.70 s replay-only Power Shot burst, 9.7%), better aff7 −3.1 → 1.8%, e2db
plain 199 → 200, mismatch 16 → 15, −10.3 → −0.2%, f574 −15.7 → −7.8%; the shares "|matched| 2.37 → 2.58%,
replay-only 4.70 → 4.62%, log-only 7.88 → 1.92%, one-sided 6 → 4" (against main after the stage and one-sided merges). All but the hold-outs: within ±5% 94 → 93, mean 1.6 → 1.5%.

**Decisions:** the twins counted whatever their fit though the row's |damage error| would be lower gated (4.6%): a
landing the log shows on a second target dealt damage there, and its reading is closer to that hit than nothing in
every instance; what the gate hid is named (9c6e's 77.70 s burst, 7b54's replay-only). PlacedTwin keeps four rules:
the delayed twin is a `later` (a projectile's or a timer's later landing). The stage's HP restoration after a kill
(Hard 1, the lead's hint) moves no total: every logged hit is counted at its landing.

**Ruled out:** Arcane's 77.46 s Nature bursts taking 9c6e's Power Shot burst away (17 of 20 arrows with a
teammate's burst before hers keep hers: the probe). **Left** (docs/open-problems.md, the round-37 paragraph): 9c6e's
Hunting Arrows on two targets (its 77.36 s shots ×0.74 the Power Shot reading, no burst logged), 6339's Fixed DMG
Inksoul twin (5.8%), 7b54's 25.77 s Inksoul burst, aff7's and e2db's two Rams read as three and four targets.
