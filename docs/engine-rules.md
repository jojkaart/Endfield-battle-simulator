# Engine rules

What the engine (`packages/engine/src`) implements today, rule by rule, for
comparison with community sources. Each rule says what the code does, not
what the game should do. Tags come from
[combat-mechanics.md](combat-mechanics.md) where it has the rule
([SETTLED] / [DATA] / [ASSUMED] / [OPEN]); untagged rules have no entry there.
Where the code and that document differ, this file follows the code.
Attribute numbers are the game's attribute types (`attributes.ts`). Frames
are at 30 FPS.

## D. Damage formula and zones

- D1. One hit = ATK × scale × (1 + ΣdamageBonus) × crit × (1 + Σamp) × (1 + Σsusceptibility) × (1 + ΣdamageTaken) × Π(1 + multiplicative_i) × DEF factor × RES factor. [SETTLED]
- D2. Final damage per hit is `Math.round(exact)` (nearest integer; exact .5 rounds up). Damage is computed in doubles. [SETTLED]
- D3. Damage bonus zone: one additive pool of element DMG (attributes 50–55), skill-type DMG (17 basic, 32 battle, 33 combo, 28 ultimate), DMG vs Staggered (61, only while Staggered) and generic "DMG +x%" buffs; a modifier counts when its element, skill type, kind and decoration filters all match the hit. [SETTLED]
- D4. Amp zone (attributes 64–69, per element): 1 + Σ, separate from damage bonus; amps from different operators add. [SETTLED]
- D5. Susceptibility zone (attributes 70–75, per element): 1 + Σ, separate; instances from two sources add. [SETTLED]
- D6. Damage-taken zone: 1 + Σ, separate; holds Breach, Electrification and "target takes DMG +x%" effects. [SETTLED]
- D7. Multiplicative zone: each modifier multiplies as × (1 + v): Stagger (+0.3), finisher (attribute 27 − 1), Link, and effects written in this zone. [SETTLED]
- D8. ATK% from buffs adds to the panel's ATK% before the attribute bonus: ATK = ((operator base + weapon base) × (1 + panel ATK% + buff ATK%) + flat ATK) × attribute bonus. [SETTLED]
- D9. Attribute bonus = 1 + 0.005 × main attribute + 0.002 × secondary attribute + Σ (ATK-per-point factor, attributes 76–79) × its attribute's points; constants are BattleConst `atkRateOfMain` / `atkRateOfSub` (float32 0.0049999999, 0.0020000001). [SETTLED]; per-point factors [ASSUMED]
- D10. The attribute bonus uses each attribute's whole-number part (floored), including attributes added by buffs (buff points or % of the panel line are added, then floored). [SETTLED]
- D11. Panel line total = ((base + Σadd) × (1 + Σpercent) + Σflat) × Πmultiply, clamped to AttributeMetaTable limits; formula slots 5 add, 6 percent, 7 flat, 8 multiply, 0 treated as add. ATK lines with add or multiply parts are refused. [DATA]
- D12. Scale = product of the hit's blackboard keys at the skill's level after potentials × literal `factor` × `scaleValue` × matching `extraScale` parts. Values come from SkillPatchTable per level. [DATA]
- D13. `base` replaces ATK as what the scale multiplies (e.g. 300 + 5 × DEF); all other zones apply as usual. [DATA]
- D14. Fixed DMG hits (`fixedDamage`) deal exactly their value: every zone ×1, no crit, DEF, RES or Stagger. [DATA]
- D15. Reactions, bursts, Combustion ticks, physical-status hits, Shatter and hits marked `status`/`reaction` have no skill type: no skill-type DMG, but element DMG of their element, DMG vs Staggered, Amp, Susceptibility, damage taken and multiplicative modifiers apply. [SETTLED]
- D16. Hits of damage type `none` (weapon and gear-set procs) take no skill-type DMG. [DATA]
- D17. A hit's skill type comes from its decorate-mask kind (basic 128, battle 256, combo 8192, ultimate 512); `damageType` overrides only where the mask lacks it. [DATA]
- D18. Decorations: Final Strike (bit 2097152), finisher (skillSpecification 8), dive (1024); a modifier with `decorations` acts only on landings with one of them; `onlyKinds` limits it to kinds (burst, reaction, combustionTick, lift, knockdown, crush, breach, shatter). [DATA]
- D19. Arts Intensity (attribute 87) does not act on direct skill hits; it scales only reaction, burst, Combustion-tick, physical-status and Shatter damage, and status strength (A31, A38). [SETTLED]
- D20. Arts reaction, burst and Shatter damage × attribute 49 (IgniteDamageScalar) = 1 + (Lv − 1) / 196 (1.4541 at Lv 90). [SETTLED]
- D21. Physical-status hits (Lift, Knock Down, Crush, Breach, and `status: "crush"` skill hits) × attribute 25 = 1 + (Lv − 1) / 392 (1.2270 at Lv 90). [SETTLED]
- D22. Direct skill hits have no level coefficient; there is no enemy level multiplier. [SETTLED]
- D23. A `status: "crush"` skill hit (e.g. "Crush DMG" hits) takes Crush's level coefficient and × (1 + AI/100), and no skill-type DMG. [SETTLED]
- D24. `zoneScale` multiplies every modifier of the named zone reaching that hit by its value. [DATA]
- D25. Modifiers with a `when` condition are judged on the enemy and buffs as the damage is computed, i.e. after the hit's own applications and before-damage buffs.
- D26. Weakness (attribute 62) and Protection (attribute 63) are ×1 in damage; they are only buff categories for triggers. [ASSUMED]
- D27. Burst DMG (attributes 35–38) and Arts-reaction DMG (56–59) are not modelled: a panel or kit buff carrying one is refused. [ASSUMED]
- D28. Damage-reduction phases, enemy shields and number shields are not modelled. [ASSUMED]

## C. Crit

- C1. Crit rate = attribute 9 total (operator base 0.05 from CharacterTable + sources), clamped to [0, 1]. [SETTLED]
- C2. Crit DMG = attribute 10 total (default 0.5 + sources); a crit is × (1 + crit DMG). [SETTLED]
- C3. Crit modes: `expected` × (1 + rate × crit DMG) (default), `always` × (1 + crit DMG), `never` ×1, `rolled`: crit when a uniform draw in [0, 1) < rate; `distribution`: `expected`, but the hits and statuses a crit-triggered effect could fire on (C8) are rolled. [SETTLED] for the multiplier
- C4. Every hit can crit (skill hits, bursts, reactions, physical-status hits, Shatter) except Combustion ticks and Fixed DMG. [DATA] (each status's DamageAction takes its operator's Crit Rate as it is; the tick's alone multiplies it by 0. The logs show crits of every one but Breach's)
- C5. In `expected` mode no hit counts as a crit for `crit: true` triggers; in `distribution` mode only the rolled hits (C8) can. [ASSUMED]
- C6. Rolled crits use a seeded mulberry32 stream (`crit`), one draw per damaging landing (ticks included); in `distribution` mode one per rolled hit or status (C8) only.
- C7. Crit stats on a Combustion tick come from the applier's snapshot (B21) but are not used, since ticks can't crit.
- C8. A kit hit rolls its crit in `distribution` mode when some team trigger on crits (`on: {event: hit, crit}`) matches its hit event on every other filter of `on` and on `by`; the trigger's `if`, cooldown and counts aren't judged (a hit may roll that no trigger would fire on). A status's own damage (reactions, bursts, physical statuses, Shatter) rolls there too when such a trigger hears any crit of its operator: one without `kinds`, `skills` or another filter a status fails (C11).
- C11. Who hears a status's crit: a trigger on abilityEvent 44 ("the holder scores a critical hit") whose damage mask is off hears every crit of its holder, a status's too: Lupine Scarlet's layer (wpn_sword_0022) and MI Security's ATK (suit_criti01). One with a mask hears the skill kinds in it and no status, whose damage carries a bit of its own instead (Lift 2^15, Knock Down 2^16, Crush 2^14, Breach 2^30, Shatter 2^27): Artzy Tyrannical (battle, combo) and Rossi's Seething Blood (battle, combo, ultimate). [DATA], Lupine Scarlet's also [LOGS] (scripts/probes/crits/status-crit-layers.ts: at 35 moments with a Lift that crit 61 crits and 61 layers, at 16 with one that didn't 7 and 7)
- C9. A hit's distribution (docs/design/damage.md "Damage distributions"): with expected crits and a crit rate strictly between 0 and 1, two values, v without the crit and v(1 + crit DMG) with it (HitDamage.critSpread), mean the expected value; otherwise all at its value. Independent across hits.
- C10. The distribution's bounds are two battles: crits `never` with the fewest landed counts (K38), and `always` with the most. This assumes crit-triggered effects only raise damage. With dodges or trigger chances, over the K seeded battles' never / always battles.

## R. Resistance, defense, level

- R1. DEF factor = 1 / (1 + 0.01 × DEF) (BattleConst `efficiencyOfDEF`); every enemy has DEF 100 at every level, so ×0.5. [SETTLED]
- R2. Negative DEF would use 2 − 0.99^(−DEF); no buff in the data lowers DEF. [DATA]
- R3. No DEF shred or DEF-ignore zone exists in the pipeline.
- R4. RES factor = (100 − enemy resistance points + Σ ignoreResistance) / 100, per hit element; points are attributes 94–99 (physical, natural, cryst, pulse, fire, ether). [SETTLED]
- R5. No floor: shredded resistance below 0 makes the factor exceed ×1. [SETTLED]
- R6. Scalar attributes 80–85 (1 − points/100) are ignored; the points count. [SETTLED]
- R7. Resistance points are level-independent per enemy (stage variants via template `attrModifiers`). [DATA]
- R8. Corrosion's shred enters the ignoreResistance zone and applies to every element, Physical and Ether included. [SETTLED] for 94–98
- R9. Operator level enters damage only through attributes 25 and 49 (D20, D21) and stats; enemy level only selects the enemy's level row (DEF, HP). [SETTLED]

## A. Arts inflictions, bursts, reactions, statuses

- A1. Arts elements: Heat (fire), Electric (pulse), Cryo (cryst), Nature (natural); the enemy holds at most one infliction element at a time. [DATA]
- A2. An infliction lasts 20 s (600 frames) and holds at most 4 stacks. [SETTLED]
- A3. Fresh infliction on a clean enemy: min(4, stacks) stacks, no damage. [SETTLED]
- A4. Same element again: stacks add (capped at 4), the 20 s timer resets, and one Arts Burst triggers, even at 4 stacks. [SETTLED]
- A5. Arts Burst: 160% ATK of that element (base 1.6, independent of stacks) × attribute 49 × (1 + AI/100). [SETTLED]
- A6. A burst lands 30 frames (1.0 s, `buff_common_<e>_<e>_triggered` triggerInterval) after its infliction, on the inflicting operator's clock (T14); its damage uses the buffs and enemy state at landing. [SETTLED]
- A7. Different element: the current infliction is consumed and the reaction of the new element triggers at level = consumed stacks (1–4); the new element is not left as an infliction. [SETTLED]
- A8. Reaction initial hit: (80% + 80% × level) ATK of the new element (1.6 / 2.4 / 3.2 / 4.0) × attribute 49 × (1 + AI/100). [SETTLED]
- A9. Element → reaction: Heat Combustion, Electric Electrification, Cryo Solidification, Nature Corrosion. [SETTLED]
- A10. Forced reaction: consumes nothing, leaves the infliction as it was, no initial hit, level 1 unless the kit says (or the stacks a preceding consume took). [DATA]
- A11. A forced reaction's `durationKey` sets its duration, `scaleKey` (`extra_scaling`) multiplies its strength, `extraSeconds` lengthens that application. [DATA]
- A12. One instance per reaction status; reapplying replaces it with the new level, applier, AI and a fresh duration (no level max-merge). [ASSUMED]
- A13. Reaction statuses coexist with each other and with a new infliction.
- A14. `consumeInfliction` removes stacks without a reaction (optionally only some elements, at most `stacks`; the rest keeps its timer). [DATA]
- A15. Kit element `"enemy"` applies the enemy's current element (nothing without one); `"window"` the latest element the owner's combo trigger saw since the cast, else the window opener's, else the enemy's current. [SETTLED] for Arcane; latest vs first opener [OPEN]
- A16. A hit's applications take effect before its own damage (the hit sees the new status) unless marked `afterDamage`. [SETTLED]
- A17. The reaction's initial hit lands after the triggering hit's damage, on the enemy state that hit saw; buffs that `beforeDamage` triggers apply act on it. [SETTLED]
- A18. Reaction and burst damage belongs to the operator whose hit applied the infliction (its panel and buffs).
- A19. Combustion: lasts 10 s at every level (code keeps 10 s; the buff file says 11 s). [SETTLED]
- A20. Combustion tick: (12% + 12% × level) ATK Heat (0.24 / 0.36 / 0.48 / 0.60) × attribute 49 × (1 + AI/100), every 30 frames from application, the last on the end frame: 10 ticks. [SETTLED]
- A21. Combustion ticks can't crit and take no skill-type DMG. [SETTLED]
- A22. Combustion ticks snapshot the applier's attacker side at application (ATK%, attributes, DMG bonus, Amp, crit stats, Arts Intensity); defender side (Susceptibility, damage taken, multiplicative incl. Stagger, resistance) is read at each tick. [SETTLED]
- A23. A new Combustion (reaction or forced) restarts ticks and retakes the snapshot; a Heat infliction alone does not change a running Combustion. [OPEN] (458b)
- A24. A forced Combustion's `scaleKey` multiplies each tick.
- A25. Electrification: Arts damage taken (damage-taken zone) +12 / 16 / 20 / 24% by level × (1 + 2·AI / (AI + 300)) × scaleKey, AI = applier's at application. [SETTLED]
- A26. Electrification applies to Heat, Electric, Cryo and Nature hits only (not Physical, not Ether). [OPEN]
- A27. Electrification lasts 12 / 18 / 24 / 30 s by level. [SETTLED]
- A28. Corrosion lasts 15 s at every level. [SETTLED]
- A29. Corrosion shred (resistance points) by level: start 3.6 / 4.8 / 6 / 7.2; +0.84 / 1.12 / 1.4 / 1.68 per full second elapsed; cap 12 / 16 / 20 / 24; all × (1 + 2·AI / (AI + 300)) of the applier at application. [SETTLED]
- A30. The shred ramps in whole-second steps (floor of elapsed seconds); each step adds then clamps to the cap. [SETTLED] (fits logs); under slow-downs and freezes [OPEN]
- A31. Arts Intensity effect on status strength: × (1 + 2·AI / (AI + 300)), approaching ×3; on damage: × (1 + AI/100). [SETTLED] (every development log, 2026-11-16: combat-mechanics §3.7)
- A32. Corrosion carry-over: a new Corrosion while one runs starts from max(running shred now, own start), then ramps to its own cap, which its first tick clamps to. [SETTLED]
- A33. Corrosion's own initial hit sees the Corrosion that was on the enemy before (not its own shred) and not the buffs its status triggers. [SETTLED]
- A34. Talent `statusTweaks`: `capScale` multiplies Corrosion's cap, `extraSeconds` lengthens the status; a forced Corrosion's `extra_scaling` multiplies start, per-second gain and cap. [DATA]
- A35. Corrosion's ramp does not advance during time stops, slow-downs or freezes (its start is shifted with the enemy clock).
- A36. Solidification lasts 5.75 / 6.75 / 7.75 / 8.75 s by level (native settings say 6–9 s). [OPEN]
- A37. Solidification has no damage modifier and does not freeze or control the enemy in the engine.
- A38. Shatter: a physical status, a Vulnerable stack added directly, or a physical status's stack-only add on a Solidified enemy consumes the Solidification: (120% + 120% × its level) Physical (2.4 / 3.6 / 4.8 / 6.0) × attribute 49 × (1 + AI/100), after the status's own hit; Vulnerable is unaffected. [DATA]
- A39. Every damage-dealing status event's attacker is its applier (the operator whose hit triggers the reaction or applies the physical status; for Shatter, the physical status's, not the Solidification's), with its Arts Intensity then; status-dealt damage deals no Stagger but a Lift's and a Knock Down's (P6). [SETTLED] for whose AI (combat-mechanics §3.7)

## P. Physical statuses

- P1. Vulnerable: max 4 stacks, 20 s; each new stack sets the shared timer to max(current end, now + 20 s). [DATA]
- P2. Only physical-status applications and direct Vulnerable applications add stacks; plain Physical hits add none. [DATA]
- P3. A physical status on an enemy without Vulnerable only adds 1 stack (no status, no hit), unless it is a forced Lift or Knock Down. Crush and Breach have no forced form. [DATA]
- P4. Lift: +1 Vulnerable (not consumed), status 3 s, hit 120% ATK Physical × attribute 25 × (1 + AI/100), level 1 regardless of stacks. [DATA]
- P5. Knock Down: same as Lift with a 10 s status. [DATA]
- P6. A Lift or Knock Down that lands deals Stagger of its own beside the hit's: its buff's `poise` (10 for both) × (1 + its applier's AI/200) × their attribute 26 × the enemy's attribute 24; none for a refused one (P3), none on a Staggered enemy. [SETTLED] by the bar (round 124: 205 of 236 on 73 one-target fights leave nothing on the bar, at AI 0 to 107.6; 24 of the 31 others have a cause of their own, a stage's rule or an AI the replay has wrong first, 7 are open). Until then "none", settled 2026-11-11 from what the log's lines list: a line shows the applying hit's Stagger on the status too, so "the Lift's is the hit's" in 155 of 156 cases said nothing of a second amount. Only the bar's fall from line to line does (combat-mechanics §5).
- P7. Crush: consumes all n Vulnerable stacks (n ≥ 1), hit (150% + 150% × n) (3 / 4.5 / 6 / 7.5) × the action's `damageMultiplier` × attribute 25 × (1 + AI/100); status 3 s. [DATA]
- P8. Breach: consumes all n stacks, hit (50% + 50% × n) (1 / 1.5 / 2 / 2.5) × attribute 25 × (1 + AI/100); the hit sees no Breach, neither its own nor the one it replaces. [SETTLED] (combat-mechanics §4)
- P9. Breach debuff: Physical damage taken +12 / 16 / 20 / 24% by n × (1 + 2·AI / (AI + 300)) × `extra_scaling`; lasts 12 / 18 / 24 / 30 s by n (buff file default 15 s); a new Breach replaces the old. [DATA]; AI scaling [SETTLED]; duration [ASSUMED]
- P10. One instance per physical status; reapplying replaces it.
- P11. Physical-status hits can crit, take element (Physical) DMG, Amp, Susceptibility, damage taken and Stagger's ×1.3, and no skill-type DMG.
- P12. Physical statuses run on the enemy clock (held by time stops and freezes).
- P13. Control statuses (Immobilization etc.) last their seconds or skill value; with `freezes` they stop the enemy's clock unless it is control-immune (S12, N9, T12). [OPEN]

## S. Stagger

- S1. Stagger HP = enemy attribute 20; an enemy with 0 can't be Staggered. [DATA]
- S2. Stagger per hit = the kit hit's `poise` × attacker attribute 26 (default 1, min 0, buff filters judged per landing) × enemy attribute 24 (default 1). [SETTLED]
- S3. Kit hits with `poise`, Lift and Knock Down (P6) deal Stagger; bursts, reactions, Combustion, Crush, Breach and Shatter deal none (their buffs have no Stagger unit, and the bar falls by the hit's alone). [SETTLED]
- S4. A hit and the reaction it causes are one Stagger event (the hit's), though the log lists it on both lines. A Lift or Knock Down is an event of its own (P6), before the hit's: its damage, its Stagger, what it sets off, the hit's damage, the hit's Stagger. A bar it breaks raises the hit's damage by S7, not its own. [SETTLED] (round 124: the hit behind is × 1.3 in 10 of the 11 Lifts seen to break a bar, in the eleventh, 0c14 80.48 s, both are × 1.3)
- S5. Final Strikes marked `poiseControlledOnly` deal Stagger only if their operator was controlled at the cast. [SETTLED]
- S6. Stagger is dealt after the hit's damage: the hit that breaks the bar doesn't get the ×1.3.
- S7. At 0 the enemy is Staggered: multiplicative × (1 + 0.3) on every hit (`buff_common_poise_break_damage_taken_scale` dmg_up 0.3), separate from "DMG vs Staggered" bonuses (damage-bonus zone). [SETTLED]
- S8. While Staggered the enemy takes no Stagger. [SETTLED]
- S9. Stagger duration = enemy attribute 21 × attribute 31 seconds (21 is 6–24 s by enemy, most 6, 7 or 9; default 10; 31 default 1), on the enemy's clock. [SETTLED] for the base; extra 0.3–2.3 s in logs [OPEN]
- S10. The bar never recovers by itself; it refills to full when a Stagger ends, or on a scenario `recover` action (boss refills). [SETTLED]; Rhodagn's comes with his phase change below 70% HP, whose moment is his AI's [OPEN]
- S10a. Rhodagn's two parts (`eny_0051_rodin`; round 124, his data and the logs), neither in the engine: (1) from his HP at 70% (`buff_eny_0051_rodin_recoverpoise`), while his bar is empty, any damage ends his Stagger at once; (2) his move `eny_0051_rodin_changemodel` refills the bar whole and ends that buff, so part 1 lasts only from 70% HP to that move, once a fight, and the Staggers after it run their length (the logs' five after it, all below 70%, do). The move is his AI's: 0–9 s after 70% in the logs. [DATA] A simulation leaves both out: he has 2.29 M HP and an example team deals 15–28 M in 300 s, so in a fight he survives they would act once, and one refill 2, 5 or 9 s after 70% prices so (paired change of the team's damage, 6 seeds, se 0.7–3.4 points):

  | team | 2 s | 5 s | 9 s |
  |---|---|---|---|
  | Estella | −0.1% | −0.2% | +2.7% |
  | Ink Melt | −10.2% | −4.9% | −6.1% |
  | Si, Mimino, Rossi, Akekuri | +6.5% | +5.4% | +3.2% |
  | Typhoeus, Kay | +2.7% | +2.7% | +2.1% |
  | Typhoeus, Perlica | −3.5% | −6.3% | −11.6% |

  The sign goes with where the refill falls in a list, not with the team. The unaided run of a log takes the refills its bar shows (packages/logs stage.ts `loggedRefills`).
- S11. Stagger Nodes (`poiseKnotPctList`, e.g. 50%) raise a `staggerNode` event when the bar passes them from above; no damage effect. [DATA]
- S12. Time stops and freezes extend a running Stagger (its end is on the enemy clock). [SETTLED]
- S13. Finisher (`power_attack`, skillSpecification 8): only on a Staggered enemy, once per Stagger, and not while the attack input is an enhanced basic attack (a skillSpecification 1 attack of the battle skill's or ultimate's skill group whose kit condition holds: Laevatain's Twilight, Yvonne's ultimate, Zhuang Fangyi's Empyrean, Typhoeus's hover; timing.ts `enhancedBasic`, in-game test 108). [DATA] (the Talos Wiki's Stagger article; logs)
- S14. Finisher damage × enemy attribute 27 (1 / 1.25 / 1.5 / 1.75; Common 1, Advanced 1.25, Elite/Alpha 1.5, Boss 1.75 typical), multiplicative zone. [DATA]
- S15. Finisher SP: the enemy's `breakingAttackedAtbObtain` (25 / 35 / 50 / 100), natural SP, atbSourceType 0, at the finisher's first landing. [DATA]; source type [ASSUMED]

## T. Time

- T1. Integer frames at 30 FPS; seconds convert with round(s × 30). [SETTLED]
- T2. Projectile travel isn't in the data: hits land at kit frames (launch frame or log-read). [DATA]
- T3. Ultimate time stops (`UltimateTimeAction`) and global `TimeDilationAction` slow-downs scale time for everyone but the caster; the lowest scale counts where they overlap. What the caster has thrown before an ultimate (projectiles, entities) isn't spared by it; most combos' slow-downs spare it. [DATA] An ultimate starts only once no other's cinematic runs, mostly its stop's length (`ultimate-in-stop`, the logs since round 124; the length is UltimateShowAction's); any other skill starts inside one too. [SETTLED]
- T4. Combo slow-down curve `ComboSkill`: 0.01 for the first 40% of its duration, linear to 1 at 93%, 1 after. [DATA]; linear ramp [ASSUMED]
- T5. Lost frames = Σ(1 − scale) over the slow-down's frames (rounded); everything after the start on a held clock is shifted by that many frames.
- T6. Held by others' stops/slow-downs (world clock): enemy statuses, inflictions, Vulnerable, Combustion ticks, debuffs (every operator's), Stagger timer, combo windows, Link stacks, energy blocks, every buff (caster's own included, in its own combo slow-down too); not SP (K2). [ASSUMED] for buffs; the caster's own buff in its own ultimate's stop: Estella's Physical Susceptibility held fits c4f3 (5 of 6 combos with her ultimate after). A buff created while a stop or slow-down runs is held by the rest of it (engine assumption buff-in-stop, reading held; runs: the rule until 2026-11-18): Laevatain's Twilight, created at her ultimate's frame 0, outlasts the unheld reading in all 7 closed windows (tests 18, 21); Typhoeus's Hail of Arrows window, created inside two teammates' stops, needs it in d9e5 (test 46) [SETTLED] by the logs for these; Twilight is still 0.1–4.6 s longer than modelled [OPEN]. Freezes hold less: T12.
- T7. Held for each non-caster operator: its hits on the way, delayed actions, current action and chain windows. [ASSUMED]
- T8. Cooldowns run on raw time through stops and slow-downs. [SETTLED] by the logs (test 18, 2026-11-16): 58 combo pairs come back within their cooldown less 0.3 s to their cooldown plus the others' ultimate stops between (Typhoeus 17.1 s apart with cooldown 17 s across 4.9 s of stops in 9c6e; Gilberta 19.2 / 19 s across 4.8 s in fc63), none needs the stops added
- T9. An operator inside its own ultimate's stop isn't held by another's stop or slow-down until its own stop ends. [SETTLED] for three logs; reach [OPEN]
- T10. Hit-stop, entity-layer dilation and `SetIgnoreGlobalTimeScaleAction` aren't modelled. [OPEN]
- T11. Enemy-clock waits (`enemyDelay` hits, enemy buffs' triggerInterval) are held by every time stop, the caster's own included. [SETTLED]
- T12. Freezes: a `freezes` control stops the enemy clock and every operator's debuffs on it for its duration (overlaps count once), unless control-immune (N9); on a control-immune enemy it holds only the freezing operator's own debuffs (Si's Artful Intent, Jade Vessel, her weapon's; Tangtang's for her stare), each operator's overlapping freezes counting once. Fits: b6aa, 489c, 791 (others' debuffs held), the immune Chiliarch and eny_0134 in c3c7, 4a64 (others' not), Artful Intent ends in abfd, c3c7, 0c14 (Si's held). [SETTLED] bosses freeze (test 104, the owner); [OPEN] why an immune enemy still holds the freezer's own (test 37)
- T13. Haste (attribute 92, Si's talent, Tangtang's water) doesn't play casts faster, nor change cooldowns: basic-attack steps in the 5 s after Si's Inksoul ends (30%) are 0.995× as far apart as elsewhere (95% 0.95–1.02; 0.77 if sped), cast hit spreads 1.07× (in-game test 19, 2026-11-16). Taken as movement speed, not modelled. [SETTLED] by the logs for attacks; cooldowns [ASSUMED]
- T14. Arts Burst clock: held by others' stops/slow-downs (including ones already running), not by its own operator's, nor by freezes. [SETTLED]
- T15. Order within a frame: bursts, status ticks, buff expiries, delayed actions, team energy, enemy actions, buff ticks, hits, after-hits actions, jumps, teammates' attacks. [ASSUMED]
- T16. Hits at one frame land in operator-ID order; otherwise in scheduling order. [ASSUMED]
- T17. A buff is active from its application frame up to (not including) its end frame; a periodic tick on the end frame happens before it ends.
- T18. Perfect dodge (with `dodge.chance`, at an enemy attack on the controlled operator): +7 natural SP, world slowed by an 18-frame curve (about 15 frames lost, dodger and cooldowns exempt), dodger frozen ~10 frames, 15-frame dodge action, `perfectDodge` event. [DATA]; 7 or 7.5 SP [OPEN]
- T19. No dodge during an ultimate before its exclusive frame, in the air, or when the current skill would counter the attack. [DATA]
- T20. Dives: the landing starts 22 frames (0.73 s) after the jump (fall begins at frame 2), from jump height 2.1 m, gravity 40, plunge at 0.6 m, 0.633 s hover, fall 60 m/s. [ASSUMED]
- T21. Food buffs last 300 s from the fight's start; after that the panel without the food is used. [DATA]

## K. Casting

- K1. Team SP: max 300, start 200, regenerates 8/s (8/30 per frame), regeneration paused 0.5 s (15 frames) after any spend; a later spend never shortens a running pause. [ASSUMED] max, start, rate; pause 0.5 s [OPEN] (666bj's in-game test; the logs rule out 1.5 s; test 102)
- K2. SP regen and its pause run on raw time, through others' time stops and slow-downs, as cooldowns do. [SETTLED] by the logs (the replay's SP shortfalls at the 0.5 s pause, 2026-11-12: 20 → 13 of 38 logs short)
- K3. SP cost = table cost (SkillPatchTable, costType 1) + attribute 45 of panel and buffs, at least 0; a cost above 300 can't be cast; casts wait for SP. [DATA]
- K4. SP above 300 is lost. [DATA]
- K5. Natural SP (regen, finisher SP, perfect dodge, `atbGainMethod` 0) gives ultimate energy when spent; returned SP (skills' `atb`, method 1, default) is spent first and gives none. [DATA]
- K6. A skill's `atb` arrives at its first landing unless the kit names the hit (`hit.sp`). [ASSUMED] timing
- K7. `spBeforeDamage`: the hit's SP and its triggers come before its damage. [DATA]
- K8. SP grants marked controlled-only (`onlyExecuteWhenSourceIsMainChar`) are given only while that operator is controlled. [DATA]
- K9. Ultimate energy: max = the ultimate's cost (costType 0); start 0 unless the scenario says; no passive gain; casting spends the full cost. [DATA]
- K10. Team energy: each team member gains 0.065 × natural SP spent by a battle skill, at the cast or split at the skill's `buff_common_obtain_ultimate_sp` frames. [ASSUMED] rate; [DATA] frames
- K11. Fixed energy grants (`usp`, commonly 10 on combos) × attribute 44 (default 1) unless `ignoreUspGainScalar`; energy is capped at max. [DATA]
- K12. Energy blocks (`RefrainObtainUsp`, `energyBlockSeconds`, `blocksEnergy` buffs) stop the owner's gain; `useUspRecoverTag` grants ignore them. [DATA]
- K13. Potentials change cost and cooldown via `skillParamModifier` (paramType 1 cost, e.g. ×0.85 ultimate cost at P4; 2 cooldown). [DATA]
- K14. Cooldowns (SkillPatchTable, seconds → frames) start at the cast; combo cooldowns × attribute 47 (ComboSkillCooldownScalar). [DATA]
- K15. Combo cooldowns run at attribute 93's recovery rate (default 1) when a kit buff changes it; progress is kept across rate changes. [DATA]
- K16. A `cooldownGroup` puts every member on its own cooldown when one is cast. [DATA]
- K17. Cooldown cuts by fraction are of the skill's full cooldown, applied only to a running cooldown. [OPEN]
- K18. Combo window: opened by the kit's trigger (`openCombo`) for 6 s (180 frames), per operator, on the world clock; a new trigger while open restarts the 6 s. [ASSUMED] Casting the combo uses it up: the next press needs a new trigger. [SETTLED] by the logs (rounds 102, 106)
- K19. A trigger while every combo the window is for is on cooldown doesn't open it (what it saw is still recorded). [ASSUMED]
- K19a. The end of a combo's cooldown is an event of its operator's kit (`comboCooldownEnded`), once for each cooldown and after everything else of its frame; Typhoeus's window opens there while she holds 8 Signs. [SETTLED] for her by the logs (round 99, 22 of 22 cooldown ends)
- K20. An operator's own combo opens its window like any other event, where its cooldown lets it (K19). [SETTLED] by the logs (rounds 102, 106)
- K21. A kit with no `openCombo` trigger allows its combo whenever it is off cooldown. [ASSUMED]
- K22. Action gates: a skill may start after the current action's duration, inside a window (`AllowNextSkillAction`) that lists it, from the current action's exclusive frame, or at once if it outranks it. [DATA]
- K23. Priorities by skillSpecification: basic 1, battle 2, finisher 2, combo 5, ultimate 7, dive always; others 2. [ASSUMED]
- K24. Starting a skill ends the current one: its pending hits, delayed cast actions and `endsWithCast` buffs are cancelled, except detached hits (launched projectiles). [DATA]
- K25. `cantCastSkill` channels (and a finisher's disable-cast frames) block every cast of that operator whatever the priority; `cantSwitchPosition` blocks swaps. [DATA]; ultimates in a `cantCastSkill` channel [OPEN] (test 15); a finisher's disable-cast frames don't hold an ultimate, which cuts the finisher [LOGS] (engine assumption `finisher-ultimate`, 2026-11-23)
- K26. A swap costs no time and doesn't stop the old operator's action; basic attacks and dives need the operator to be controlled; casting a basic attack or dive makes it controlled; `takesControl` ultimates take control. [ASSUMED]
- K27. Chains: a chain step (attack2…) starts only while an earlier step's window lists it; an attack input during that window is that step. [DATA]
- K28. `dontInterruptCombo` skills keep the chain's next step until 1 s (30 frames) after their exclusive time; other skills clear it. [ASSUMED] 1 s
- K29. Teammates attack on their own (default on): when not controlled and their action is over, they run their basic chain at its windows and pause 6.5 s (195 frames) after a full chain, so they attack about 43% of their free time while the controlled operator attacks, as the logs (in-game test 101, 2026-11-16); their own skills cut it at once. [SETTLED] pace and share; [ASSUMED] one fixed pause (the logs: two thirds of full chains go straight on, the rest wait a heavy-tailed pause; the share varies with the fight and the operator)
- K30. Teammates' hits get no Final-Strike Stagger and no controlled-only SP or effects. [DATA]
- K31. Link: a team stack lasting 15 s, given only by a kit `link` action (data ComboAction) or a buff counting as Link; ordinary combos give none. [SETTLED]
- K32. The next battle skill or ultimate by anyone uses all Link stacks (counted up to 4): multiplicative +30 / 45 / 60 / 75% (battle, 0.15 + 0.15n) or +20 / 30 / 40 / 50% (ultimate, 0.1 + 0.1n) on that cast's hits only, until its last hit. [SETTLED] one stack on an ultimate; per-stack [OPEN]
- K33. A follow-up cast (a skill casting another) costs nothing, starts no cooldown and uses no Link.
- K34. Triggers: `cooldown` (seconds; per subject optional), `maxCount` per fight, `maxPerCast`, `chance` rolled after `if` (a miss starts no cooldown). [DATA]
- K35. Triggers of different operators on one event run in team order; each judges its `if` on the state at the event, before any trigger acts. [ASSUMED]
- K36. Heals are events without amounts; operator HP isn't tracked (low-HP conditions never hold, full-HP ones always do). [ASSUMED]
- K37. One enemy; every hit lands on it (but K38).
- K38. A skill hit with `landedCount` (Ardelia's sheep) lands a random number N of its L planned landings (its frames less those the cast's jumps decided at the cast skip: 11 below P3, 14 from P3), N from the observed counts, each equally likely (`fromPotential` from a potential on). `expected` / `distribution` / `never` / `always` crits: all L land, damage and Stagger × E[N] / L (a `multiplicative` modifier); the distribution counts the cast's landings as one random sum. `rolled`: N drawn and N of the L landings chosen uniformly (stream `landed`). Bound battles (`landedCounts` least / most): the first min / max N. Log replays land every planned one (the log shows which). [ASSUMED] counts from 21 logged casts (in-game test 96)
- K39. A buff can make the attack input another basic attack (`ComboCacheAction`: Yvonne's Final Strike after her talent, her ultimate's last shot). Of two on at once the first given counts. [DATA] each; [ASSUMED] which of two: no source says

## B. Buffs

- B1. Plain buffs (stacking types 0, 4, 7, 9): a new instance from the same owner replaces the active one; instances from different owners add. [DATA]
- B2. A priority key alone doesn't make a group: type 0 with a key from two sources adds. [SETTLED]
- B3. Layered buffs (types 2, 11; `maxStacks`): each layer has its own timer; at the maximum the oldest layer goes; modifiers add per layer. [DATA]
- B4. Shared-timer layers (types 8, 10; `sharedTimer`): each new layer resets every layer's end to its own. [DATA]; kit buffs [OPEN]
- B5. Stack groups (type 1, or type 11 with a priority key and one instance): instances from different owners don't add; only the highest-priority instance acts, whole; ties and groups without a key go to the latest applied. [DATA]
- B6. Instances with a priority (`instances` n): at most n per owner; at the limit the weakest (ties: oldest) goes, so a weaker new one doesn't replace a stronger one. With maxStackCnt 0 (no limit) every instance stays and only the strongest acts: Arcane's Solemn Phalanx (buff_wpn_funnel_0016_will_dmg / _will_atk), Ardelia's (funnel_0013_valid), Xaihi's (funnel_0010_atk_up) and funnel_0008 are listed up to 4 times on a hit while the damage fits one (log ×3, engine ×1: 105 of 129 hits exact in 012a, 49 of 61 in b6aa, 26 of 27 in 9555; funnel_0008 ×3: 33 of 34 in d774; funnel_0010 ×2: 131 of 148 in abfd). Logs also list an elemental Susceptibility or Amp once per element (Arts Susceptibility: four entries), which isn't four instances. [DATA] [SETTLED] (2026-11-14)
- B7. Type 2 with one literal layer on others is one instance whoever applies it. [SETTLED]
- B8. `stackingKey` joins buffs of different files into one (all foods share one key: one food per operator). [DATA]
- B9. A team buff with recipients keeps layers per recipient set.
- B10. Duration and values are fixed at application, at the applier's levels and situation; duration 0 means not applied; no duration means until ended. [DATA]
- B11. Buffs run on the world clock: others' time stops lengthen them. [ASSUMED]; Si's ultimate Amp across ultimates [SETTLED] by db87's damage (the log's listing runs 0.5–2.5 s longer than the damage)
- B12. `extendBuff` adds seconds to every layer of an active buff; `endBuff` ends all or the oldest layers. [DATA]
- B13. `endsWithCast` buffs end when the owner's current skill ends or the owner starts another. [DATA]
- B14. Targets: `self` (owner's hits), `team` (all members, or `recipients` judged at application), `enemy` (every team member's hits on it). [DATA]
- B15. `consumedBy`: inactive until the next cast of those kinds by someone it reaches; then it acts only on that cast's hits, each however late it lands (it ends the frame after the cast's last hit has landed: a stop that holds the caster more than the world, a replayed landing at its logged frame), or with `whileCasting` also on every hit of the caster until the cast ends. Link likewise. [DATA]; the late landings [SETTLED] (0eef, bdf2, 9a80)
- B16. By default a hit's buffs act from the next hit (applied after its damage). [DATA]
- B17. `beforeDamage` buffs act on the hit that applies them. Order within a landing: cast SP, applications, before-damage triggers on what they caused, stack gains, before-damage buffs, `spBeforeDamage` SP, damage, `afterDamage` applications, other buffs, hit SP, energy, reaction/burst/status damage, Stagger, then triggers. [DATA]
- B18. Buff modifiers reach a hit only if active at its landing frame (no snapshot), except snapshots below. [SETTLED]
- B19. Buffs and amps of the same zone add within the zone; buffs of different zones multiply (D1).
- B20. Buffs carrying Strength / Agility / Intellect / Will (points or % of the panel line) raise ATK through the attribute bonus, floored. [DATA]
- B21. Snapshot: only Combustion and `atkSnapshot` periodic hits (Rossi's bleed) keep the attacker side (ATK%, attributes, DMG bonus, Amp, crit rate, crit DMG, Arts Intensity) from application. [SETTLED]
- B22. A periodic buff ticks every `every` seconds from application (or at once with `tickOnApply`), including a tick on its end frame (not with `noTickAtEnd`: Liino's Cosmovoice song, ten beats in 15 s at 1.5 s, never eleven in the logs). [DATA]
- B23. Ultimate-gain efficiency (44), SP cost (45), Stagger efficiency (26), Haste (92) and combo recovery (93) on buffs are read where the game reads them, not as damage zones. [DATA]
- B24. Electrification's, Corrosion's and Breach's strengths are fixed at application by the applier's AI, not updated later. [SETTLED]

## E. Equipment

- E1. Weapon base ATK by weapon level adds to operator base ATK before ATK%. [DATA]
- E2. Weapon skills: three (two for 3-star), each at its build level; their permanent stat modifiers are panel lines at that level; conditional parts are equipment kits. [DATA]
- E3. The engine doesn't enforce weapon breakthrough bounds or potential on skill levels; those are build inputs. A weapon of another type is a warning only.
- E4. Equipment effects are wielder-relative and generic; values come from the equipment's own skills at the build's levels. [DATA]
- E5. Gear lines: line 0 fixed, lines 1–3 by artifice level 0–3. [DATA]
- E6. Gear sets: active with `piecesRequired` pieces (3 for all 24 sets; no 2-piece effects); identical pieces each count. [DATA]; duplicates [OPEN]
- E7. Set skill stat modifiers are panel lines; conditional set effects are equipment-kit triggers. [DATA]
- E8. Food: one per operator; its attribute modifiers are panel lines for its duration (300 s) from the fight's start; a food's DEF +x% (formula item 1) is kept out and refused by readers. [DATA]; DEF% [OPEN]
- E9. Flat ATK (e.g. the stew's +180) goes in the flat slot, after ATK% and before the attribute bonus. [SETTLED]
- E10. Talents default to their highest level, attribute nodes to all available at the promotion; potentials P1–Pn apply in order. [DATA]
- E11. Effects under an `activeCondition` apply only when the kit's meaning of it holds on the stat panel. [DATA]

## N. Enemies

- N1. Enemy level comes from the scenario (stage's level); it selects the level row (DEF, HP). [DATA]
- N2. DEF is 100 at every level for every enemy in the data. [SETTLED]
- N3. Resistances are per-element points (attributes 94–99), level-independent. [SETTLED]
- N4. Stage variants use templates with `attrModifiers`: add, × (1 + v) or × v; Stagger HP × 0 on unstaggerable variants. [DATA]
- N5. Ranks (`displayType`): 0 Common, 1 Elite, 2 Boss, 3 Advanced, 4 Alpha; super armor (initial, while Staggered) is visible only to kit predicates. [DATA]
- N6. Enemy HP isn't simulated: HP fraction is a scenario input (1 by default) for HP conditions.
- N7. Born buffs, shields, number shields and damage-reduction phases aren't modelled. [ASSUMED]
- N8. Enemy attacks and charges are scenario inputs on the enemy's clock; enemy damage isn't simulated.
- N9. Control immunity: the scenario says; else the enemy's `controlImmune` (packages/data/src/enemyFacts.ts, from the logs: Chiliarch, c3c7; the enemy Si, eny_0134, 4a64); every other enemy freezes, bosses too (test 104, the owner 2026-11-16: most bosses do). An immune enemy still holds the freezing operator's own debuffs (T12). [SETTLED] the default; the list [OPEN] (two enemies, one log each)
- N10. Boss Stagger refills (second lives, Rhodagn) are scenario `recover` actions, not automatic. [SETTLED] in logs; Rhodagn's cause [DATA] (test 100), its moment [OPEN]
- N11. Finisher multiplier (attribute 27) and finisher SP are per enemy (S14, S15). [DATA]
