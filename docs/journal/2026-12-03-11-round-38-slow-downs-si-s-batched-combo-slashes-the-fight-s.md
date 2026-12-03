## 2026-12-03: Round 38 slow-downs: Si's batched combo slashes, the fight's opening, Liino's one-sided split

**Goal:** round 38's slow-downs agent (base 778220a): lead 1, the trigger and entity hits held into a combo's
slow-down (round 37: 65 of 73 development twin-like log-side hits in or beside a stop, Arcane's explosion late only
beside Si's, Ardelia's and Perlica's combos), the rule without a wider pairing window; lead 2, Liino's one-sided share
(development |damage error| 8.5%), how much lead 1 explains and what remains.

**Done:**
- **Si's combo starts from their batched slashes** (logcasts.ts ownSlowdownBatchFrame, in placeHits' startFor): a
  cast's first landing inside its own slow-down that the log batches with its next landings of the key is dated by
  the batch's latest slot. Her slashes at frames 14–23 land in her 24-frame slow-down and are logged at one ms in 53 of
  60 isolated combos; placed from frame 14 her casts and their stops came 8 frames (273 ms) late, −5 ms now
  (scripts/probes/combo-hold/batched-starts.ts; tests/logcasts-stops.test.ts: a8fc, 2ffa, 0c14 alone).
- **A tail cut drops a detached landing a hold moved past it** (advance.ts, the jump case: one function, committed
  alone): c83c's Si combo final, due at 56.44 s when the earlier cast was made, inside the 56.70 s cut, was held to
  56.90 s and landed (374k replay only); the base's later start had dropped it by coincidence. tests/tail-cuts.test.ts
  already pinned the case.
- **Engine assumption `fight-opening`** (replay-assumptions.ts, enginecheck.ts openingAway, replayrun.ts): `absent`
  makes the enemy away until 0.15 s before the first logged hit (Liino's volley checks CheckSquadInFight; 64
  replay-only development landings before their fight's first hit, Σ 1.83%). Measured mixed (development 3 better, 4
  worse; b657 and 7b54 lose plain hits with their opening landings' SP), so the default stays `there`.
- Re-measured on Si's corrected starts: combo-curve `middle`, combo-operator-hold `4f` and `plateau-0.7`, each worse
  (docs/design/assumptions.md).
- **Liino** (scripts/probes/onesided/liino-split.ts): beats and finale net +3.71 points summed over 18 fights
  (+4.94 replay-only, −1.23 log-only), volleys +0.91, the rest (the opening) +0.91; 30 of 38 replay-only no-cast beats
  behind Typhoeus (Σ 3.58). Lead 1 moves none of her 11 stop twins.

**Measured** (scratch/measure/2026-12-03T19-35-45, the final code but a registry string, against 778220a):
development 8 better, 7 worse, 3 mixed, plain 85.0 → 85.1%, mismatch 3.5 → 3.6%; hold-out 7 better, 3 worse, 3
mixed, plain 76.1 → 76.3%, mismatch 8.9 → 9.0%; verified 40d9 better; earlier 9555 worse, abfd better. The worse:
db87 (Laevatain's press before Si's combo now placed after it, a Yinglung Edge layer lost), 6a02 and c7dd (Corrosion
a tick off near Si's combos), 802e, 2ffa, 8915, e989. Scoreboard (snapshots:update after merging main at c0e561e,
the round's stages agent; docs/accuracy.md): development 10 better, 5 worse, 3 mixed, plain 85.0 → 85.1%, matched
93.4 → 93.2%, mismatch 3.5 → 3.6%, |damage error| 1.3%, within ±5% 63 → 62 (c28e 4.9 → 5.7%, its plain 576 → 623);
hold-out 6 better, 3 worse, 4 mixed, plain 76.1 → 76.3%, matched 88.7 → 88.6%, mismatch 8.9 → 9.0%, |damage error|
4.0 → 4.1%, as other kit hit 68 → 65; verified |damage error| 1.5 → 1.4%, as other kit hit 1 → 2; all but the
hold-outs plain 85.2 → 85.3%, matched 94.0 → 93.9%. smoke passed (advance.ts); team-ab: every team's fight unchanged.

**Decisions:** kept the batch rule though seven development logs read worse: the later slashes, the explosion
(ad7f) and the probe's −5 ms all say the old start was 8 frames late, and the losses read well only with the stop
in the wrong place (open-problems item 2, round 37's entry: the world held longer at Si's combo than the curve says
is the lead, a Si-only curve the next check). No exemption for Liino's beats: judged per hit by the effects the kit
attaches to it, a beat has its damage alone, so every one is undecided, never a whiff; an exemption over them would
hide the twin-like timing errors, and replay-only totals have no UnquantifiedReason place (open-problems "Liino's
own damage error", round 38).

**Dead ends:** a bound "the batch ends by the slow-down's end" rejected a8fc (mid-frame sampling puts the 24-frame
curve's last frame below 1 at 21, the batch runs to 23). The global curve and hold readings (above).
