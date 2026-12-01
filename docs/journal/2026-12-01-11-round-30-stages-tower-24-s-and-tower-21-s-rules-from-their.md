## 2026-12-01: Round 30 stages: Tower 24's and Tower 21's rules from their BuffData, Tower 24's Stagger doubled

**Goal:** the stages' rules against the game's own stage buffs, now fetched (`buff_tower_*`, 13c7fd2): Tower 24's
status rules (read from text in the stages round), Tower 21's "SP Regen Rate", the Tower 24 guards, 8bca's and
c627's Hard 11 leftovers (open-problems "The 1.7 log refresh" items 1, 4–7); base main 13c7fd2.

**Which buff is which stage:** Tower 21 (Dominance File, param `atb` −0.3) is buff_tower_021_atb_gain_up (key
`atb`); Tower 22 (`poise`, `cd`) buff_tower_022_extra_poise_on_skill_dmg_hit; Tower 23 (several enemies, a free
ultimate after a group) buff_tower_023_ultimate_double_cast*; Tower 24 (Siege File) the born buff
buff_tower_023_no_guard_on_consume_inflict_enemy and the team's buff_tower_023_no_guard_on_consume_inflict; Tower 25
(`dmg`, `cd`, `max_stack`, `atb`) buff_tower_025_combo_cd_down_on_combo. No development log is on Tower 22, 23 or 25.

**Done:**
- **Tower 24's rule read from its BuffData** (packages/data stageRules.ts `loadStageBornBuffs`): the born buff saves
  the fight's first infliction (abilityEvent 121, CheckSpellInflictionType mask 15, once); the team buff's events 212
  and 213 (consumed / absorbed; nothing else listens to them) give per Arts Infliction stack one
  buff_physical_no_guard stack, per Vulnerable stack one infliction of the saved element (a Switch on the stacks,
  option n doing n inflictions, all four elements), each with `atb` (10) SP per stack, as the text said. One
  correction: the SP's atbGainMethod is 0, **natural SP**, not returned (EnemyStatusRules.spKind). Measured: no
  verdict moved, SP short unchanged.
- **Tower 24's Stagger twice as long:** the born buff's attributeModifier is PoiseRecTimeScalar (31) formulaItem 1
  +1, so 12 s, not the template's 6 s (Tower 22's buff: +1.5). The four logs' Stagger windows: the engine's own ran
  6.5–11 s short before, now 0.6–3.6 s short in three and 3.1 s long in f4d7 (cut by its calm hit). 2495 −6.3 →
  −6.0%; nothing else moved.
- **Tower 21's SP from its BuffData:** buff_tower_021_atb_gain_up is the data's only atbGainModifier:
  allowedGainMethods [0], allowedSourceTypes [3], param `atb`: natural SP from skills × 0.7 (Pogranichnik's,
  Camille's, Kay's, Xaihi's skill SP), not the regeneration (StageSp.filteredGain; enemies.ts stageGainModifier;
  resources.ts gainSp takes the grant's source type, landing.ts and actions.ts pass it, each committed alone).
  Measured against the Stagger commit: no verdict moved; the logged casts' SP short 96 → 124 (9c13 23 → 51, its Kay's
  SP; 44 with `kay-pickups all`), where the regeneration reading (docs/tried/2026-12-01-tower21-sp-regen.diff) gave
  229 over ten logs.
- In-game test 117: what the data says added (no guard in the stage's buffs; the operators' `reduceDamageForGuard`
  flags don't explain the split hits).

**Decisions:** the rule follows the data and throws on a shape it doesn't know; the stage text stays as the test's
cross-check, its params (atb1, atb2) must equal the buff's blackboard. Tower 21's reading kept although 9c13's
shortfall grows: the data names its filter exactly, the six fights a regeneration cut made short stay paid, and
9c13 was short before.

**Not modelled, with why:** the guards (c703 4.5–5.8 s, 2495 3.5–4.7 s, 2de9 41.7–42.7 s): the boss's own skill, not
in the fetched data, and hits at one ms split both ways (2de9 42.65 s, 2495 3.49–3.72 s): a side, test 117. 8bca's
68.53–69.72 s ×1.56 is fixed already at the base (Liino's ultimate amp and ATK now in the replay); 8bca 69.84 s and
c627 59.23 s are each the Stagger break's ms: the breaking hit ×0.1 (Liino's bomb 4,425; Arcane's seal 706), the
hits after it in that ms ×1.3 (Staggered) before the log lists Staggered (70.46 / 59.35 s); the stageFactors'
ms bound can't split one ms, and the replay's 8bca window starts at 70.33 s. c627's ×1.14 / ×1.39 and like bumps
(c6d8 40.34 s ×1.09, 8bca 5.76 s ×1.09): team-wide, differing factors; the Hard 11 boss's own buffs
(buff_eny_0090_wgabyss_State_*_hdg010, buff_eny_0091_wgshoal_hdg010, its born buff) are in the source but not
fetched (a tables.json glob for the lead; no network here).

**Dead ends / problems:** the stages round's "no BuffData" for Hard 11's born buff meant "not fetched"
(`data-ls`); a blob not local can't be read without the network (GIT_NO_LAZY_FETCH=1 says so).
