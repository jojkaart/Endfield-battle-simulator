## 2026-12-04: Round 39 stages: Hard 18's shields from the enrage skill

**Goal (round 39, the stages agent, base 4283614):** Hard 18's shield windows from the newly fetched boss skills in
place of 8915's fitted stageFactors; the boss rush's Rhodagn; Gloomwald's Rage's later phases.

**Hard 18 (8915).** SkillData eny_0082_hsbear_skill06_hdg018 is the Skydrummer's enrage: over its frames 15–73
buff_eny_0082_hsbear_skill06 scales every damage ×0.1 (ratio_damagetaken −0.9, the product zone) beside the calm
shield buff_eny_0082_hsbear_hdg018_shield (×0.5 from the fight's start: the level's, no fetched file creates it); at
frame 112 it finishes the calm shield and creates buff_eny_0082_hsbear_skill06_hdg018, whose ×0.2 shield holds
5 + phase stacks + Vortices layers, each Arts Reaction or Physical Status on the boss taking one, or to the Stagger
break; its end restarts the 30 s cooldown. packages/data stageRules.ts loadEnrageShields reads it into
EnemyData.enrage (refusing another shape); engine stage.ts enrageWindows / enrageEnd give the windows and the count's
end. A fixture's stageFactors entry may now name the skill (`from` the cast, `to` the enraged shield's end: the two
moments the AI decides, aiconf_eny_0082_hsbear_hdg018 in neither source), expanded by packages/logs stage.ts
stageFactorsOf, which stageFactorAt reads. 8915's three fitted windows became one entry: the cast at 37.267 s
(bounded by its hits to (37.253, 37.280] s under the data's frames), the end at 86.768 s, which a test checks is the
replay's 5th counted event after the switch (Si's Combustion 54.17 s, Wulfgard's 63.33, Arcane's Corrosions 81.57
and 85.60, Liino's forced Electrification 86.77: 0 Vortices). Every hit takes the factor it took before: 669 of 777
plain with the rule, the same with the fitted windows, 158 with none (damage +61.3% then, +1.1% with it). A
simulation reads it too: an enemy action `enrage` (TimelineState.enrage, timeline/stagerules.ts enrageModifiers in
damageOptions; a break recorded by dealPoise), gated on the scenario casting it, so no team run or replay moves.
8f32 (Tower 7's variant) never enrages: its stage text says so, and its skill trades no shield.

**The boss rush (lead 2).** Rhodagn's nine fetched buffs change no damage on either side (skill13_dungeon's team
aura is MoveSpeed −0.5); his poise rules are buff_eny_0051_rodin_recoverpoise (below 70% HP a hit on an empty bar
ends the Stagger) and SkillData eny_0051_rodin_changemodel (his second phase: the bar back to full), both of which the
replay follows from the log's bars. The stage's errors stay the three fights' kit errors (e82d, 543f, 4e5e). In-game
test 100: the snap is the phase-change move, timed by his AI; ready: does it come with his change of look.

**Gloomwald's Rage (lead 3).** skill11 re-creates the number shield mid-fight (Hard 32: 8 or 16 stacks), AI-timed;
none of the seven development fights shows one (scripts/probes/stages/bigents-gaps.ts: their stretches over 3 s are
ultimates' stops). A simulation still deals the opening in full (`openingShield` unread there): not built.

**Measured:** snapshots:update: "No log's verdicts moved" (every group unchanged, the hold-outs too); `measure
--logs 8915` against 4283614: unchanged. team-ab: every team's own fight the same (identity). smoke: pass (742
tests).

**Problems:** the hold-outs gain nothing (the cast moment must be in the fixture, and no hold-out names it); the
first schema draft's `oneOf` needed `type` and `properties` beside `required` for ajv's strict mode.
