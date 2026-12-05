## 2026-12-05: Round 49: missed hits out of the fight totals

Goal: the owner's question (2026-12-05): "do we still count missed hits as errors? ... we should probably not count
as that. Unless there's a serious chance it hides real errors." A logged hit's verdict never counted a replay-only
landing; the fight totals (Mean |damage error|, Within 5%) did. Decide which whiffs can hide a real error, leave the
rest out of the totals, measure it.

Done:
- **Every development whiff row classified** (63 rows in 30 fights at 742795d, `zmdlogs totals --all --json`'s
  `own.verdict`; docs/open-problems.md "Missed hits"): 18 export gaps (Yvonne's ult_layers, Purrchena's
  ult_spell_vulnerable, Mi Fu's normalskill_3: listed in none of their fights), 12 twins (Li Zhiyan's combo booms in
  ten fights, Pogranichnik's Decisive Assault), 10 triggers', 2 of a press the log confirms nowhere (2ffa's
  Endministrator ultimates from buff_common_originum_frozen), 6 a match hides (9d9b's 9-Sunderblade final, c4f3's
  second battle-skill hit, 0c14's lift 0.1 s late, three c627 shots), 1 a roll (ad7f's Rare Fin slam), 14 plausible
  misses (13 Tangtang battle-skill shots, a channel whose logged casts have 1 to 5 shots; abfd's Yvonne combo
  explosion).
- **Two verdict fixes** (onesided.ts ownEffects): a buff the fight never lists is untestable (the export's gap, round
  33's lesson), and no bar step for a Stagger of unknown amount proves nothing (cb92's Si mark burst, 3.75%).
- **totals-whiffs** (replay assumption, default `left-out`): onesided.ts whiffsLeftOut keeps counted a twin, a
  trigger's, an unlogged cast's, one a logged hit of its operator fits better than its own match, and one an undecided
  roll may have made; the rest leave the totals (TotalsComparison.leftOut `whiff`) by a second pass of fightTotals, their
  effects kept. The left-out rows stay in the one-sided list marked `leftOut` (kindShares and the kinds views skip
  them; `totals --whiffs` and measure's whiff line show them). tests/leave-out-examples.test.ts re-runs the cited
  example (c627 4.70 s), as tests/exemption-examples.test.ts does the verdict exemptions'.
- **Measured** (scratch/measure/2026-12-05T15-06-32): hold-outs 4 landings left out in 3 fights, 2 better, none worse,
  mean |damage error| 3.5% unchanged; development 2 better (7910, c703), 3 worse (2495 −2.1 → −2.2%, 6271 −0.3 → −0.8%,
  c627 −1.3 → −1.6%; the last two an offset undone: the shots had offset log-only hits the replay didn't land); earlier
  pending mean 1.2 → 1.1% (abfd 3.5 → 3.2%); no verdict moved. Scoreboard after snapshots:update: mean |damage error| development 0.9% unchanged, hold-out 3.5% unchanged,
  earlier pending 1.2 → 1.1%; replay-only shares development 0.96 → 0.94%, hold-out 3.10 → 3.09%, earlier 0.60 →
  0.59%; plain and mismatch unchanged everywhere.

Decisions:
- The suspects are rules by kind of row, never a fight list (the owner's "never by fight"): each rule names its
  development rows in whiffsLeftOut's comment and open-problems.
- Undecided rows stay counted (0.77% development, 2.83% hold-outs at the base): the replay can't tell a whiff from a
  hit at the wrong time or one too many (Liino's beats, round 38).
- Tangtang's shots are left out although they recur in five fights: the kit already models them as a channel landing
  on an enemy in reach late, and the logs' casts land 1 to 5 shots (19 of 59 all five), so the count is the enemy's
  place. The kit's first frames (27–32 of the channel) are the open point.
- The miscount rule also keeps c627's 54.97 s shots (the logged shot matched 8.8% off, the replay-only one 2.4%): a
  conservative margin, not tuned.

Problems:
- The verdict and the row contexts exist only after the counting loop, so the leave-out is a second fightTotals pass
  (friction report point 1). measure's worker reads leave-outs only through totalsLeaveOuts' spans, so the per-hit
  leave-out is an entry with `perHit` and no frame (point 2).
- Thirteen related test files at load 9 timed out three tests at 60 s; alone they passed.
