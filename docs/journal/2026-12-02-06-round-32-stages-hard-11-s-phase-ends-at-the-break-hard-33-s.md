## 2026-12-02: Round 32 (stages): Hard 11's phase ends at the break, Hard 33's shield SP

**Goal:** two stage mechanics the replay got wrong (round 32's stages agent, base 94e5426): Hard 11's ×0.1 phase
taking the breaking hit at ×1 (8bca's Liino bomb, 11.4 of Liino's 17.4 points of mean own error), and Hard 33's
shield break SP the replay never made.

**Found (the data):**
- Hard 11's boss (eny_0090_wgabyss_hdg011) is born with buff_eny_0091_wgshoal_hdg010, whose abilityEvent 21 finishes
  buff_eny_0090_wgabyss_State_Cold_hdg010 and whose 22 creates State_Normal. 21 is the Stagger break, 22 its recovery
  (21 ends buff_common_armor_elite; Tower 22's Inklion passive hides on 21 and shows on 22). State_Cold_hdg010's
  DamageTakenScalar attributes (4, 5, 6, 7, 48) are ×0.1 in formulaItem 8 (Multiply): the logs' ×0.1 on every
  element (not Ether, 60); it also has PoiseDamageTakenScalar +0.5, and the born buff PoiseRecTimeScalar +0.8 (the
  Stagger 10 → 18 s). Its start is the boss's skill (SkillData eny_0090_wgabyss_*, not fetched).
- Every Hard 11 log's breaking hit (its first bar-0 hit) reads ×0.1 (8bca 69.84 s Liino 4,425 for 44,248; c627
  59.23 s Arcane's seal 706 for 7,058; c6d8 75.59 s), the other hits of that ms ×1.3 (the Stagger's, before the log
  lists it) or ×1, so the break ends the phase after its own hit. The other stage windows (8915, 94e2, f4d7) don't
  end at a bar-0 hit.
- Hard 33: buff_common_enemy_numshield_zero (a number shield's count at 0) gives the team 20 natural SP
  (ObtainCostAction, atbGainMethod 0, targetSource 5); its `_first` variant (the stage's own unshielding) gives none.
  The slug's own shield files (buff_eny_0129_slwood_numshield*) aren't fetched.

**Done:**
- packages/data stageRules.ts `loadBreakPhases` (EnemyData.breakPhases) and `loadNumberShieldSp`
  (EnemyData.numberShield); gameData.ts applies the Hard 11 born buff's attribute scales as Tower 24's.
- A stageFactors entry names its phase (`endsAtBreak`): `to` is the log's break, and a logged hit there listing a
  Stagger bar is still inside (packages/logs stage.ts `stageFactorAt`, now the one window test of enginecheck.ts,
  logcheck.ts, statuspairs.ts, views.ts, burstsview.ts). 8bca, c627, c6d8 name it (c6d8's `to` 75592 → 75591).
  tests/stage-factors.test.ts checks the factor against the data and `to` against the log.
- targets.ts `shieldBreaks`: a target's first logged hit while another the log has hit is alive (to its kill, or its
  last hit with none) is a shield the hits broke; the per-target replay grants the 20 SP there (replaysteps.ts
  `shieldSpEvent`, replayrun.ts). tests/shield-sp.test.ts.
- `gamedata enemy` prints a break phase and a number shield; in-game test 119 (which unshielding gives the SP).

**Measured:** the phase (measure --base 94e5426): 8bca better (plain 468 → 469, mismatch 19 → 18, damage 2.8 → 1.2%),
c627 mixed (plain 448 → 449, mismatch 2 → 1, damage −0.9 → −1.2%: the 7,058 offset its deficit; per-hit |error| 1.94
→ 1.76%), hold-outs unchanged. The shield SP and the Stagger scale (--base d6a4f2f --split commits): no verdict moved;
the several-targets SP short 215 → 139 SP (6339 28 → 0, 7b54 18 → 0, f574 30 → 0); the Stagger scale moved nothing
(the replay holds the log's Stagger).

**Scoreboard** (snapshots:update from the final measure): development 1 better (8bca: plain 468 → 469, mismatch 19 →
18, damage 2.8 → 1.2%), 1 mixed (c627: plain 448 → 449, mismatch 2 → 1, damage −0.9 → −1.2%), groups unchanged
(plain 83.9%, mismatch 3.9%, mean |damage error| 1.4%; |matched| 1.39 → 1.37%); hold-outs unchanged. By operator,
Liino's mean |damage error| 16.3 → 9.3% (8bca's share 11.3 → 4.3; her 8bca own error +316.2 → +119.1%).

**Decisions:** the phase's end from the data, its start from the log (no file says when the boss enters it); the
break located by the log's bars, which the replay follows, rather than the replay's own Stagger window (it starts
after the break's 14-frame hold). The shield SP from the per-target assignment, a lower bound in shields (one broken
and restored before any logged hit isn't seen; 7b54's seven may count one the stage made: its first slug's death is
unlogged); not a registered reading: the data's grant is certain, and over-granted SP changes no logged damage.

**Dead ends / problems:** the boss's other buffs (State_Normal / _Weak, skill01_01–03, skill03_coldfire) carry no
damage-taken attribute: the Hard 11 bumps (c627 ×1.14 / ×1.39, c6d8 ×1.09) aren't theirs. Each measure queued 18 min
behind the other agents' runs. For the lead: tables.json globs Json/SkillData/eny_0090_wgabyss_* (the phase's start)
and Json/BuffData/buff_eny_0129_slwood_* (the slug's shield).
