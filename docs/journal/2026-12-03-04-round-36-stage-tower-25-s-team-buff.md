## 2026-12-03: Round 36 (stage): Tower 25's team buff

**Goal:** model Tower 25's stage buff (buff_tower_025_combo_cd_down_on_combo, the refresh's first lead,
docs/journal/2026-12-03-02-round-36-refresh-the-2026-12-03-logs-build-offsets-and-first.md) in the stage-rule
machinery, so a simulation against eny_0048_hvybow_tower025 gets it too; then rank what is left in the six logs (6271,
6a02, beff, c28e, c77c, cb92) and fit 6271's Kay (base main e71ab66, beside the error-kinds agent).

**Done:**
- **The link:** no table ties the stage to the buff; its id carries the stage number, and its feature text and param
  keys (dmg, cd, max_stack, atb) are the three indie_battletower025 stages'. A registry, stageRules.ts
  `STAGE_TEAM_BUFFS` (buff id → stage id prefix and the text it must read), names it; `loadStageTeamBuffs` reads the
  BuffData strictly (one DamageScaleProcessor on decorate mask 8192, one event 30 with CheckSkillType [6], only a
  CreateBuffAction and an ObtainCostAction; the child buff formulaItem 8, layered, no duration) and puts the numbers
  from the stages' params (they must agree; the buff's own blackboard, dmg 1 / cd 0.06 / max 30, is not what the logs
  fit) on `EnemyData.teamBuff` of the enemies only those stages list.
- **The engine:** the damage half is a static per-operator modifier (createContext, `stageTeamModifiers` in stage.ts:
  combo +0.5 in the damageBonus zone); the cast half is `withStageCast` (timeline/stagerules.ts, from runTriggers
  before the kits' triggers): 10 natural SP to the caster's team and one layer of buff_tower_025_combo_cd_down (no end,
  attribute 100 at 0.04, at most 40 across the team, the oldest dropped), then `rebaseCooldowns`.
- **The log check:** the primary reading's landings carry the bonus through createContext; the listing's readings
  (logcheck.ts checkLog, outside both agents' lists, one function committed alone) add `stageTeamModifiers` too
  (measured on its own: development 5 better, mismatches 6a02 32 → 9, c77c 49 → 17; hold-out 5 better; no total moves).
- **Attribute 100** named `ComboSkillCooldownReduction` (the name is ours; AttributeMetaTable: default 1, a lower bound,
  the combo-cooldown icon). Read as a second recovery rate beside attribute 93 (resources.ts `RATE_ATTRS`): rate =
  attr 93 × (1 + 0.04 n). The logged combo spacings decide it against a duration scale: c28e's tight pairs (Arcane
  81.03 → 90.43 s needs 9.18 s at the reading's rate against a 9.40 s gap, Tangtang 51.50 → 59.27 s 7.5 s against
  7.77 s); after the change 9 pairs sit within 0.5 s of slack.
- **6271's Kay:** `fit-build --operator chr_0040_sweetpie` gives attribute nodes 1 (70 of 83 hits, 1 of 1 clean,
  median ×1.0001; 0 of 83 as exported): the fixture's `buildOverrides`.
- tests/stage-team-buffs.test.ts (the data, the text in all three stages, the modifier, the SP, the layers and their
  cap, the rate); docs/design/data.md "A stage's team buff".

**Measured** (`measure --base e71ab66`, before the listing's readings): the six logs' COOLDOWN decisions 100 → 9; the SP the replay ran short at
logged casts 249 over 10 casts in 3 logs → 41 over 4 in c28e alone; scripts/probes/stages/tower25-combo.ts: 615 of 797
non-crit combo hits at the replay's value. Development 4 better (6a02, beff, c77c, cb92), 0 worse, 2 mixed (6271:
plain 436 → 604, −1.7 → +1.8%, per-hit error 4.60 → 1.49%; c28e: plain 549 → 575, −2.3 → +5.6%, per-hit 5.94 →
4.45%); hold-out 7 better, 0 worse (its moved logs' COOLDOWN −75). c28e's +5.6% is an offset undone: its total is
exactly 17 × Max HP (a capped kill), and Si (+4.1% matched; her listing-fallback attacks ×0.968, ultimates ×0.847)
and Tangtang (+3.3%) over-predict, which the missing combo bonus hid.

Scoreboard after merging main 9e311a7 (the error-kinds round; snapshots:update, docs/accuracy.md, both changes,
against 9e311a7): development plain 82.9 → 84.9%, mismatch 5.2 → 3.6%, |damage error| 1.6 → 1.4%, as other kit hit
93 → 96 (6271 mismatches 269 → 187, 6a02 62 → 9, beff 64 → 4, c28e 45 → 7, c77c 251 → 17, cb92 149 → 19); hold-out
plain 72.1 → 75.9%, mismatch 12.6 → 9.0%, |damage error| 5.2 → 4.1% (7 better, 0 worse); all but the hold-outs
matched 94.0%, within 5% 93 of 100. Per operator, Tangtang's |damage error| 3.9 → 5.1% (c28e's offset). Smoke
passed; team-ab: every team's own fight the same (neither faces this enemy).

**Decisions:** the stage's params, not the buff's blackboard (the logs fit +0.5; Tower 21's stageGainModifier reads
its stage the same way). A registry by buff id rather than matching any `buff_tower_<n>_*` by number: one stage buff
known, and the strict reader refuses a reshaped one instead of guessing. The layers are an ordinary ActiveBuff on the
team, so `zmdlogs` views and the rate's segments read them like any other attribute buff.

**Left** (docs/open-problems.md, the round 36 section): the 9 COOLDOWN pairs left (late: c28e Tangtang 118.40 s
−3.4 s, cb92 Arcane 124.90 s −4.8 s); c28e's 41 SP short at 22.8–37.1 s; Si's and Tangtang's over-prediction in c28e;
the probe's residuals (6a02 Si slashes ×1.500 / ×1.06, beff Typhoeus floating ×1.300, cb92 Last Rite ×0.934, c77c
Arcane's lasers a pairing).
