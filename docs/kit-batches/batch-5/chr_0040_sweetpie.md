# Kay (chr_0040_sweetpie): gap report, batch 5

Operator Kay (game 1.7; Nature; CharGrowthTable `charTypeId` Natural,
`weaponType` 5 Polearm, rarity 6, "Nature element vanguard"). Equipment
covered here ([batch-5.md](../batch-5.md)): `wpn_lance_0017` Sweet Deal (her
signature: 16 of 39 ZMDLogs samples, 2026-11-28), `wpn_lance_0018` Raid Comet
(1.7, polearm), and the 1.7 sword `wpn_sword_0025` Lunar Calling (no polearm
user; listed for the batch). No new gear set in 1.7 (EquipSuitTable has the
same 24 sets, their effects unchanged; 15 new pieces in three of them:
Frontiers `suit_atb01` six, `suit_usp02` one, the general `suit_generaltype`
three, and five more `parts_wuling` pieces). Kay's common loadout in the
screened logs: Frontiers armor, gloves and kit (`atb01_body_06`, `_hand_04`,
`_edc_07`, all new in 1.7) with Hot Work's power cartridge
(`fire_natr01_edc_01`).

Sources: rmxlinux 19d202b (1.7) TableCfg CharGrowthTable,
CharacterPotentialTable, PotentialTalentEffectTable, SkillPatchTable,
WeaponBasicTable, I18nTextTable_EN; Json/SkillData `chr_0040_sweetpie_*` (38
files), `sk_wpn_lance_0017/0018`, `sk_wpn_sword_0025`; Json/BuffData
`buff_chr_0040_sweetpie_*` (13), `buff_delay_trigger_chr_0040_sweetpie_*` (3),
`buff_wpn_lance_0017_*`, `_0018_*`, `buff_wpn_sword_0025_*`. Values at skill
level 12 unless stated. Logs: nine 1.7 ZMDLogs details screened
(`zmdlogs screen`, 2026-11-28: parser v60; all with Kay, none importable
yet only for want of her kit), read for the questions below (the screening
notes stay in the session's scratch folder).

## Data overview

| File | Relevant actions |
|---|---|
| `attack1`, `attack2` | DamageAction at 5 (`attack2` 5 / 10), mask 128, `atb` (0) if controlled |
| `attack3` | LaunchProjectile at 9 → `attack2_projhit` (0.15 each; display 0.60: four). The compiler sees one landing; every logged attack 3 lands four `attack2_projhit` hits (af7c: 4 per cast) |
| `attack4` | 6 hits 14–31, 0.15 each (display 0.90) |
| `attack5` | Final Strike at 20, 1.32, poise 17 controlled-only, SP 20 controlled-only |
| `power_attack` (finisher) | hit at 38, 9.0; `buff_common_power_attack_disable_cast_skill` (1.7 common buff) |
| `normal_skill` (Really Heavy Bash) | 100 SP; hit at 6 `atk_scale_1` 0.6 (team energy at 6); salvages at 3–18 / 9–24 / 15–30 (each a FindTarget of her spawned weapon entities, spawnedObjectType 512: FinishOwner of one, `weapon_count` +1, `weapon_recycle_buff` +1, and with talent 1 `combo_skill_atk_up` on the team); at 48: Nature Infliction (once per cast: `normal_skill_ishit`), SaveBuffStackNumAdvanced of `weapon_recycle_buff` → `buff_stack`, damage `atk_scale` 2.4 + `atk_scale_per_weapon` 1.0 × min(stacks, 3), poise 10; at ≥ 3 stacks `buff_common_fire_fire_burning_triggered` (forced Combustion, `duration_burning` 5 s); FinishBuffAdvanced all `weapon_recycle_buff` |
| `combo_skill` (Really Kwik Smash) | cooldown 6 s; three paths by the target's distance (< 4 m, 4–6 m, > 6 m: JumpToAction 414 / 185 / none), each a DelayTriggerAction (`buff_delay_trigger_…_combo_skill_01/02/03`, 0.27 s) → LaunchProjectile → `combo_skill_projhit` / `_2` / `_3` |
| `combo_skill_projhit(_2, _3)` | (same values) DamageAction `atk_scale` 0.7, poise 5, mask 12288; `buff_common_natural_natural_triggered` (forced Nature Burst); SP `atb` 12 (type 3), energy `usp` 5; then one `weapon_count` used (FinishBuffAdvanced 1) and a weapon entity thrown 8–12 m away (`combo_skill_weapon_leave_abilityrange`, 300 s) |
| `combo_skill_weapon_leave_abilityrange` (×3) | AuraAction: the controlled operator touching it salvages it (`weapon_count` +1, `weapon_recycle_buff` +1, talent 1's team buff) |
| `ultimate_skill` (Really Sweet Combi-Bonker!) | 150 energy (P4 ×0.85), cooldown 20 s; UltimateTimeAction 0–74; hits at 95 (1.6, Nature Infliction), 111 (2.0), 138 (2.4, poise 20, SP `atb` 30 before its damage); at 139 three Picnic Snacks thrown (`ult_skill_weapon_leave(_2,_3)_abilityrange`) |
| `ult_skill_weapon_leave*_abilityrange` | AuraAction: the controlled operator touching one: HealAction (`heal_base` 405 + Agility × `heal_sub_multi` 0.95) and SP `atb_food` 10 |
| `passive_default` | the fight starts with 3 `weapon_count`; leaving battle salvages every thrown weapon; abilityEvent 31 (a battle skill) ends `normal_skill_ishit` |
| `passive_talent2(_2)` (Have a Waffle!) | a Stagger or a Stagger Node (`passive_talent2_signal`) with talent 2, once per `cd` 15 s → a Picnic Waffle (as a snack: heal + `atb_food`) |
| `buff_…_combo_skill_atk_up` (talent 1) | attributes 51, 52, 53 Heat / Electric / Cryo DMG and 54 Nature DMG twice, `atk_up` each; stackingType 11, `stack` 3 layers on their own timers, key `NormalSkillCtrl` with priority `atk_up` (one wielder's) |
| `sk_wpn_lance_0017` (Sweet Deal) | attribute 44 Ultimate Gain +50.4% (L9); abilityEvent 142 (obtains SP) with CheckObtainAtbType [3], method checked (natural) and a 0.1 s marker → `buff_wpn_lance_0017_atkup` on the team (ATK +5.6%, 30 s, `max_stack` 3); abilityEvent 127 (applies an Arts Burst) → `buff_wpn_lance_0017_spellup` on the team (Arts DMG +16.8%, 15 s) |

## Mechanics

| # | Mechanic (source) | Status | Kit field / what's missing |
|---|---|---|---|
| 1 | Attacks 1, 2, 4, 5 (Final Strike poise / SP controlled-only) | supported (data) | draft hits |
| 2 | Attack 3: four `attack2_projhit` landings at 9 | supported; **data** | `count: 4` with `dataOverride` (the compiler sees one LaunchProjectile; every logged attack 3 lands four, logged under `attack2_projhit`) |
| 3 | Finisher (power attack, 9.0 at 38) | supported (data) | not in the screened logs |
| 4 | Dive attack | supported (damage) | not a rotation step (S10) |
| 5 | Weapons: 3 at the fight's start, one used per combo, salvaged back | supported | kit stack `weapons` (`initial` 3, `max` 3); the combo hit's `gains` −1 |
| 6 | Hot Edgy Naives: +1 per weapon salvaged (`weapon_recycle_buff`, at most 3) | supported | kit stack `naives` (`max` 3); the salvage's `gains` +1 |
| 7 | Salvage by the battle skill: every thrown weapon, at frames 3 / 9 / 15 (one per window) | supported | battle-skill cast triggers at 3 / 9 / 15 (salvage_1–3): weapons +1, naives +1, talent 1's team layer, each only while a thrown weapon lies (`weapons below 3` on the actions, judged when the salvage runs: 2026-12-01, a trigger's own `if` was judged at the cast, so one weapon in hand salvaged three) |
| 8 | Salvage by touch (the controlled operator walks to the weapon, 8–12 m away) | **gap** (G1) | a position and a walk: not in the model. The logs: of 37 salvages in the nine logs, 33 are within 1.5 s of a battle-skill event and 4 apart (in 3 of the 9 logs); the interim: salvage only by the battle skill (not a registered reading yet: a second reading, a touch some seconds after the throw, needs the engine object below). Round 32 (2026-12-02): trigger `touch_salvage` on the weapon's aura skill (combo_skill_weapon_leave_abilityrange: weapon, naive, Arsenal layer; no SP), which no cast lands; the log check's replay fires it where a Bottomless Arsenal layer starts with no battle skill of hers within 1.5 s (choices.ts loggedPickups: 2495 9.95 s, 2ca3 37.69, 50.09 s); a simulation still has no touch |
| 9 | Battle skill: hit at 6 (0.6), bash at 48: 2.4 + 1.0 × min(naives, 3), Nature Infliction, then all naives consumed; at 3 naives forced Combustion (5 s) | supported | bash value `{sum: [atk_scale, {product: [atk_scale_per_weapon, {min: [{stackCount: naives}, 3]}]}]}` (`dataOverride` scale: the compiler's two branches), `applies` forcedReaction combustion `if: {stack: naives, atLeast: 3}`, a `gains` −all after the damage. Logs: af7c 21.27–21.61 s three salvages, 22.73 s bash, Combustion ticks from 23.73 s |
| 10 | Combo trigger: "While Kay has ≥ 1 Weapon and either Nature Infliction is applied OR Arts Burst DMG is dealt" | supported | `on: inflictionApplied [natural]` and `on: burst` (any element, `by: anyone`) → `openCombo` with `if: {stack: weapons, atLeast: 1}` |
| 11 | Combo: 0.7 Nature hit, poise 5, SP 12 (natural, type 3), energy 5, forced Nature Burst; cooldown 6 s | supported (data, after G2) | compiled once the compiler follows DelayTriggerAction (G2, done): `combo_skill_projhit` at 16 on the no-jump path, its SP (natural, type 3: Sweet Deal's trigger sees it) and energy; `frames` written (two distance branches land at 16) |
| 12 | Combo's three paths by distance (< 4, 4–6, > 6 m): the same values, different cast lengths and throw times | supported (G3, 2026-12-01) | a hit per path (`projhit` 16, `projhit_2` 209, `projhit_3` 436, each with its launch and SP), the jumps 0 → 185 / 414 under kit assumption `kay-combo-path` (`far` the default, `mid`, `near`; the logs: 30 / 14 / 1); the log check takes each cast's path from its landing's key (engine paths.ts landingPathJumps) |
| 13 | Forced Nature Burst on the combo hit (and Typhoeus's Signs from it) | supported (new, shared) | `applies` `{kind: forcedBurst, element: natural}`: a burst of the element without an infliction (status.ts, 2026-11-28), its damage, delay and log key any burst's. Logs: af7c 4.28 s and the others land with the log (±10 ms) |
| 14 | Talent 1 (Bottomless Arsenal): each salvage → team Arts DMG +`atk_up`, Nature +`atk_up` more, `duration`, 3 layers each its own timer; P1 +0.02 / +10 s | supported | team buff (zones `damageBonus` per element, Nature twice), `maxStacks` 3, layered on own timers (stackingType 11, the loader's) |
| 15 | P1 (Wildness Ignited): 1 naive at the fight's start (`start_fight_buff`) | supported | `naives.initial` `{if potentialAtLeast 1}` |
| 16 | P2: Strength +20, Nature DMG +10% | supported (data) | stat panel |
| 17 | P3: battle skill per-naive ×1.2, ultimate ×1.2 | supported (data) | skill values |
| 18 | P4: ultimate cost ×0.85 | supported (data) | skillParam |
| 19 | P5 (Kwikker Smash): combo cooldown −1 s, combo ×1.2, SP ×1.3 | supported (data) | skillParam / values |
| 20 | Ultimate: three hits (1.6 Nature Infliction / 2.0 / 2.4 poise 20), SP 30 before the last hit's damage, time stop 0–74 | supported (data) | draft hits; SP `spBeforeDamage` |
| 21 | Picnic Snacks (3 per ultimate): touched by the controlled operator → heal and SP 10 each | **gap** (G1) | pickups: the compiler places them at frame 148 as if touched at once (AuraAction run at its start); no log shows heals or SP. An assumption `kay-pickups` (`none`, the default: no snack SP; `all`, the upper bound: all three at the throw; test 114 on 2026-12-01: they give SP; the owner the same day: rarely picked up at once, a detour that pauses basic attacks) |
| 22 | Talent 2 (Have a Waffle!): a Stagger or a Stagger Node → a Picnic Waffle, once per cd (the file's 15; talent 2 sets 30 at level 1, 20 at level 2) | supported (2026-12-01) | triggers waffle_staggered / waffle_node (`on: staggered` / `staggerNode`, talent 2 ≥ 1), one cooldown as kit buff waffle_cd (the talent's timed marker); its SP under row 21's reading (test 114: picking it up gives SP) |
| 23 | Sweet Deal: Ultimate Gain +50.4%, team ATK +5.6% ×3 layers 30 s on her natural skill SP (type 3), team Arts DMG +16.8% 15 s on an Arts Burst she applies | supported | as Lustrous Carmine (`on: sp natural sourceTypes [3]`, `cooldown` 0.1) and `on: burst` by self (her forced bursts) |
| 24 | Raid Comet (`wpn_lance_0018`): Nature DMG and Arts DMG buffs | supported (expected) | to check in the kit phase (2 of 39 samples) |
| 25 | Lunar Calling (`wpn_sword_0025`): Electric DMG, team ATK | supported (expected) | not a polearm: no Kay log; in the kit phase |
| 26 | Hit-stops (0.1–0.4 s HitStopAction) | gap (known) | Ti1b, as every operator |

Counts: supported 20 (rows 1–7, 9, 10, 12–20, 23; 24, 25 expected),
**gap 2** (G1: rows 8, 21, 22; the known hit-stop row 26), **data 2** (rows 2,
11 G2), **unique? 0**, **unknown 0** (the pickups' timing is G1's
reading, not a fact a log records).

## Gaps

### G1. Pickups on the battlefield (a weapon to salvage, a snack to eat)

- **family:** *new* (battlefield objects): no kit so far depends on the
  controlled operator touching something (Ardelia's Mr. Dolly heals do, but
  heals aren't simulated, batch-4 Ardelia row 12).
- **feature:** a pickup is an engine object with a spawn time, a
  touch time and an effect (a kit action list). The simulation has no
  positions, so the touch time is a reading. Built: the kit assumption
  `kay-pickups` (in-game test 114, 2026-12-01: picking a snack or a waffle
  up gives SP; `none`, the default: no pickup SP; `all`, the upper bound: the
  three snacks eaten as they land, +30 SP per ultimate, and talent 2's Picnic
  Waffle at the Stagger or Stagger Node that drops it, +10 SP, once per its
  cooldown (30 / 20 s at talent 2 levels 1 / 2). `all` was the default for a
  day; the owner, 2026-12-01: "It's quite rare that the snacks are picked up
  immediately. The player has to go out of their way to pick them up. Often
  this means pausing basic attacks for that."); when they're eaten stays an
  assumption. Weapons come back by the battle skill only (what the logs show
  players do: 33 of 37 salvages). Not built: a touch salvage some seconds
  after the throw (`after <s>`).
- **evidence:** `combo_skill_weapon_leave_abilityrange` and
  `ult_skill_weapon_leave*_abilityrange` AuraAction on the controlled
  operator; CharGrowthTable: "Kay salvages the said Weapon when the
  controlled operator touches it", "When the controlled operator touches a
  Picnic Snack and picks it up, Kay … recovers some SP".
- **impact:** SP 10 per snack (30 per ultimate, 10 per waffle): about a
  third of a battle skill per ultimate; touch salvages give a naive and a
  team-buff layer earlier than the battle skill would (4 of 37 logged).
  Team numbers (Typhoeus, Arcane, Liino, Kay; team-ab, 32 seeds): `none`
  69,843 full energy, 67,883 from zero; `all` 70,412 (+0.81%), 70,185
  (+3.39%).
- **design, not built (2026-12-01): a pickup as a choice with a cost.**
  What the owner describes (a detour that pauses basic attacks, taken when
  it's worth it) as the smallest model:
  - *The object.* A kit action `drop` (`{kind: "drop", pickup, count}`)
    in the trigger that makes it (the snacks at the ultimate's frame 148,
    talent 2's waffle at its Stagger or Stagger Node) puts pickups on the
    ground: a new TimelineState field (owner, id, count, from; they lie
    for the fight: the snack entity's durationFrame is 9000). A kit's
    `pickups` list names each (label, the detour's seconds D).
  - *The detour.* A rotation action `{operator: <controlled>, skill:
    "pickup"}`, a third pseudo-action beside DODGE and JUMP
    (timeline/rules.ts, context.ts timingOf: D frames, exclusive, the
    basic chain not kept; situation.ts reads it as kind `none`), legal
    only for the controlled operator while a pickup lies. Nothing else
    costs basic-attack time without dealing damage: the perfect dodge is
    forced by an enemy attack, a swap costs none, there is no walk; the
    dodge's pseudo-action is the pattern to follow. At its end a
    `pickup` BattleEvent (the toucher, the owner, the pickup, how many);
    kit triggers on it (`on: {event: "pickup", pickups: [...]}`) hold
    today's actions (sp atb_food `by: controlled`; the heal isn't
    simulated). The reading `kay-pickups` `detour` swaps the snacks' and
    waffles' sp actions for drops.
  - *One trip or three.* My reading: one detour collects all three
    snacks (they are thrown together, ult_skill_weapon_leave, _2, _3 at
    frame 139, and the owner speaks of one detour, "pausing basic attacks
    for that"); test 115 (b) asks.
  - *The choice.* The rule driver: a press `cast: "pickup"` for the
    controlled operator and a cue `pickups` (lying on the ground: as
    visible as a combo lighting up), with schemas/rules.schema.json; the
    rule search's natural edits gain "when a pickup lies (and SP is
    below n), pick up", so a list takes it only where whole fights score
    better; the beam search's legalActions add it. D from test 115 (the
    placeholder until then: the break-even's 1 s).
  - *Touch salvages later.* A thrown weapon would be a `drop` too (the
    combo's `combo_skill_weapon_leave_abilityrange`), its pickup trigger
    the salvage's gains; a touch salvage replaces the battle skill's for
    that weapon (the owner, 2026-12-01: "Picking up Kay's weapons is
    something you only want to do if you don't intend to use her battle
    skill to automatically collect them"), not an extra on top: the weapons
    stack would count the weapons on the ground and salvage_1–3 collect
    only those still lying.
  - *Why not built now:* it spans the timeline (a pseudo-action, a state
    field, an event, the kit model, schema and compiler) and the rule
    driver and both searches, for a choice the break-even says is seldom
    worth it in the owner's Kay team: an SP from a pickup is worth about
    0.03 s of Typhoeus's basic attacks from a full-energy start (64,000
    damage a second as controlled), 0.135 s from zero energy
    (scripts/probes/kay/pickup-value.ts), so three snacks pay for a trip
    under about 0.9 s (full) to 4 s (zero), a waffle under 0.3 to 1.35 s.
    A team whose controlled operator deals less a second, or a test 115
    answer of a short trip, makes it worth building.

### G2. DelayTriggerAction isn't followed by the compiler (done 2026-11-28)

- **family:** data compilation.
- **feature:** skillCompile.ts follows a DelayTriggerAction's buff
  (`buff_delay_trigger_*`, a timed buff whose buffEvent 1
  ExecuteDelayTriggerBuffActions runs once at its `duration`) as actions at
  the action's frame + the buff's duration, so the combo's projectile
  landings compile (frames, SP, energy, the forced burst).
- **evidence:** `chr_0040_sweetpie_combo_skill` timelineActions 16–18;
  `buff_delay_trigger_chr_0040_sweetpie_combo_skill_01` (duration 0.267 s,
  maxTriggerCnt 1).
- **impact:** without it the kit checks nothing of the combo against the
  data, and the combo's SP has no kind or source type (Sweet Deal's ATK
  trigger, natural skill SP only, never fired). Done: skillCompile.ts runs a
  DelayTriggerAction as CreateBuffAction and ExecuteDelayTriggerBuffActions
  as its action list; skillData.ts reachedFiles follows it.

### G3. The combo's path by distance (done 2026-12-01)

- **family:** timing (one enemy at a fixed distance).
- **feature:** the kit picks the path (CheckDistanceCondition is undecided:
  skillTypes.ts); the paths' landings come 16 / 24 / 22 frames after the
  press (past 6 m / 4–6 m / under 4 m), their interrupt frames 34 / 38 / 31
  after it and the casts end at 224 / 268 / 130 frames.
- **evidence:** combo_skill timelineActions 4, 6, 8, 16–18 (DelayTriggerAction
  at 9 / 201 / 427, the delay buffs' triggerInterval 0.233 / 0.267 / 0.30 s,
  each LaunchProjectile its own projectile and skill `combo_skill_projhit`,
  `_2`, `_3`); the logs' 30 / 14 / 1. Off the field Kay first teleports a
  random 2–8 m from her target (timelineActions 3), so the path there is a
  chance; in her three fixtures every combo is off the field (Typhoeus
  controlled): 15 far, 4 at 4–6 m.
- **impact:** the combo's animation lock and the landing's delay (~0.3–1 s);
  values are the same on every path. In the log check before 2026-12-01 a
  landing of `projhit_2` had no kit hit: its weapon was never thrown (af7c
  16.19 s), its burst and SP missing, and Kay's simulated total 32.8% low in
  af7c.
- **built (2026-12-01):** a kit hit per path (each `launch` its
  DelayTriggerAction's frame, so a jump over it drops it, and `sp: atb` on
  each: the engine's default gives a skill's atb to its first hit, which the
  jumped paths drop); `KitSkill.jumps` entries may carry a `reading` (listed
  only under that reading of a kit assumption; no `if`: always where listed):
  `kay-combo-path` `far` (the default, the usual path), `mid`, `near`. The
  log check: a jump the kit lists under a reading is decided by
  the cast's landings' kit frames (engine paths.ts landingPathJumps: of the
  paths from its frame, the only one that plays them all), the other paths'
  hits dropped; the placement reads a first landing on a jumped path from
  the press (paths.ts pathElapsed, logcasts.ts startFor).

## Verification

The nine screened 1.7 logs (Typhoeus, Arcane, Liino and Kay in four of them;
Rhodagn, the Tower 21 and Dungeon 2 bosses) can check every row but 21 and 22
once her kit exists: hits by value, the salvages' timing by the team buff's
lanes, the bash's naives by its value, the Combustion. In-game (no log
records them): whether a Picnic Snack's SP reaches the team at once, and how
long a touch salvage takes on average.
