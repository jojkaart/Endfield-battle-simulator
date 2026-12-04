## 2026-12-03: Round 38 slow-downs: Si's batched combo slashes, the fight's opening, Liino's one-sided split

**Goal:** round 38's slow-downs agent (base 778220a): lead 1, the trigger and entity hits held into a combo's
slow-down (round 37: 65 of 73 development twin-like log-side hits in or beside a stop, Arcane's explosion late only
beside Si's, Ardelia's and Perlica's combos), the rule without a wider pairing window; lead 2, Liino's one-sided share
(development |damage error| 8.5%), how much lead 1 explains and what remains.

**Found, held back: Si's combos are placed 8 frames late.** Her slashes at frames 14–23 land in her 24-frame
slow-down and are logged at one ms in 53 of 60 isolated combos (her cast event with them, +0.67 s median); the
placement dates the batch by its first slot, so her casts and their stops come 273 ms late
(scripts/probes/combo-hold/batched-starts.ts). Dated by the batch's latest slot (logcasts.ts ownSlowdownBatchFrame,
docs/tried/2026-12-03-si-batched-combo-starts.diff): −5 ms, the later slashes fit, ad7f's explosion pairs. Measured
against 778220a (scratch/measure/2026-12-03T19-35-45): development 8 better, 7 worse, 3 mixed, plain 85.0 → 85.1%,
mismatch 3.5 → 3.6%; hold-out 7 better, 3 worse, 3 mixed, plain 76.1 → 76.3%, mismatch 8.9 → 9.0%. On main after
the round's window agent (f3b624c), snapshots:update: development 11 better, 5 worse, 2 mixed but plain 86.1 →
86.0%, matched 93.9 → 93.7%, mismatch 3.3 → 3.4%; hold-out plain 75.9 → 76.0%, mismatch 8.8 → 8.9%, |damage error|
3.6 → 3.7%. The worse: db87 (Laevatain's press at 40.78 s, before Si's combo at 40.90 s, placed at 41.53 s after it,
a Yinglung Edge layer lost), 6a02 and c7dd (Corrosion a tick off near Si's combos), 802e, 2ffa: they read well only
with the stop in the wrong place, so the world is held longer at Si's combo than the ComboSkill guess says. Combo-curve
`middle`, combo-operator-hold `4f` and `plateau-0.7` measured on top of the rule, each worse for every combo
(docs/design/assumptions.md); a Si-only curve is the next check (open-problems, round 37's entry, item 2).

**Done (kept):**
- **A tail cut drops a detached landing a hold moved past it** (advance.ts, the jump case: one function, committed
  alone): under the batch rule c83c's Si combo final, due at 56.44 s when cast, inside the 56.70 s cut, was held to
  56.90 s and landed (374k replay only); the old placement had dropped it by coincidence (tests/tail-cuts.test.ts
  pinned the case). No verdict moves without the rule.
- **Engine assumption `fight-opening`** (replay-assumptions.ts, enginecheck.ts openingAway, replayrun.ts): `absent`
  makes the enemy away until 0.15 s before the first logged hit (Liino's volley checks CheckSquadInFight; 64
  replay-only development landings before their fight's first hit, Σ 1.83%). Measured mixed (development 3 better, 4
  worse; b657 and 7b54 lose plain hits with their opening landings' SP), so the default stays `there`.
- **Liino** (scripts/probes/onesided/liino-split.ts): beats and finale net +3.71 points summed over 18 fights
  (+4.94 replay-only, −1.23 log-only), volleys +0.91, the rest (the opening) +0.91; 30 of 38 replay-only no-cast beats
  behind Typhoeus (Σ 3.58). Lead 1 moves none of her 11 stop twins.

**Scoreboard:** the groups unchanged against main (snapshots:update after merging f3b624c, again after 572a1b2): development 3 better
(8056, 8555, 9c0b |damage error| 0.1–0.2 points), hold-out 1 better, earlier abfd 2.2 → 1.3%, verified 40d9 0.1 → 0.2%
(the tail-cut fix and fight-opening's wiring; plain and mismatch the same in every group, verified |damage error| 1.4 → 1.5%). smoke passed
(advance.ts); team-ab: every team's fight unchanged.

**Decisions:** the batch rule dropped to docs/tried though its mechanism is shown: on the current code it costs
development plain and the hold-outs' mismatch and |damage error|, and its losses name the next error (the hold at Si's
combo), not a flaw of the rule. No exemption for Liino's beats: judged per hit by the effects the kit attaches to it,
a beat has its damage alone, so every one is undecided, never a whiff; an exemption over them would hide the
twin-like timing errors, and replay-only totals have no UnquantifiedReason place (open-problems "Liino's own damage
error", round 38).

**Dead ends:** a bound "the batch ends by the slow-down's end" rejected a8fc (mid-frame sampling puts the 24-frame
curve's last frame below 1 at 21, the batch runs to 23). The global curve and hold readings (above).
