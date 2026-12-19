# Mimino (chr_0039_mimino): gap report, batch 6

Operator Mimino (game 1.7's mid-version update of 2026-12-16, kept version
1.7.2: the game still says 1.7; CharacterTable rarity 5, Physical,
`weaponType` 6 Handcannon, main attribute Strength, sub attribute Will).
Equipment covered here ([batch-6.md](../batch-6.md)): `wpn_pistol_0013`
Star of Tomorrow, her signature and the update's only new weapon. No new
gear set (EquipTable unchanged: `efsim gamedata diff 1.7 1.7.2`).

Sources: rmxlinux 54b0ea0 ("Update 12/16") and 555me 76f796f (resource
version 12641590) TableCfg CharGrowthTable, CharacterPotentialTable,
PotentialTalentEffectTable, SkillPatchTable, WeaponBasicTable,
I18nTextTable_EN; Json/SkillData `chr_0039_mimino_*` (13 used skills and
the files they reach), `sk_wpn_pistol_0013`; Json/BuffData
`buff_chr_0039_mimino_*` (17), `buff_wpn_pistol_0013_up`. Values at skill
level 12 unless stated. Logs: none when the report was written; the
batch's logs are in the Verification section.

## Data overview

| File | Relevant actions |
|---|---|
| `attack1`–`attack3` | LaunchProjectile → `attackN_projhit` (0.30; 0.22 ×2; 0.51), mask 128, SP `atb` controlled-only |
| `attack4` | three LaunchProjectiles (4, 13, 20) → `attack4_projhit` 0.32 each (display 0.96); each projectile's hit and block alternatives land the same |
| `attack5` | Final Strike at 16, 1.06, poise 16 controlled-only, SP 16 |
| `power_attack` (finisher) | 9.0 at 20 |
| `normal_skill` (MOVE 1, Zone Marking) | 100 SP, cooldown 1 s; ObtainCostAction SP 50 at 0 (atbSourceType 3); projectile buff to 9, then LaunchProjectile → `normal_skill_projhit` (no damage, InterruptAction): on a hit `buff_chr_0039_mimino_normal_skill_frozen` on the enemy (20 s; the Defender) and `_linger` on her, at 30; blocked: `abilityrange01` (1.0, Vulnerable, a Temp DEF-Zone) |
| `buff_…_normal_skill_frozen` | start: ChangeSkillAction → `normal_skillcombo` (MOVE 2); abilityEvent 9 on `combo_skill_bombborn` (a combo projectile): SpawnAbilityEntity bomb02 (`normal_skill_abilityrange02`), ChangeSkill back, FinishBuff all; end: ChangeSkill back, the bomb removed |
| `normal_skillcombo` (MOVE 2, Zone Purging) | 50 SP, no cooldown; at 15: the bomb's `abilityrange01combo`: 1.0 (`atk_scale`), poise 10, Vulnerable (`buff_physical_no_guard`), InterruptAction; AuraAction 0–90 (radius 4.5 m) → `normal_skill_Aura` |
| `normal_skill_abilityrange02` (Armed DEF-Zone) | MoveTo the Defender 1–30; at 30: InterruptAction, `combo_skill_frozen`, Vulnerable, DamageAction `atk_scale2` 2.0 (P3 ×1.25), mask 4352 (battle skill), poise2 10; AuraAction 30–330 (radius 8 m) → `normal_skill_Aura02` |
| `buff_…_normal_skill_Aura` / `Aura02` | EnhancedAction subType 2 (Physical Amp) `physical_enhance` 0.07 / `physical_enhance2` 0.10; ShelterAction (Protection); kept `delaytime` s after leaving (talent 2: +0.5 / +1); stackingType 1, stackingKey `mimino_bomb_aura`, Aura02 `priority` 1 |
| `combo_skill` (Concentrating Fusillade) | cooldown 21 s (23 at L1–9, 22 at L10–11; P3 −2); TickIntervalActionV2 at 7 (1 tick: `projhit01` with energy `usp` 10, and `projhit`), at 8–36 (10 ticks every 0.1 s, two `projhit` each): 22 × 0.1; `projhit02` at 37, `atk_scale2` 1.0, poise 5; every projectile creates `combo_skill_bombborn` on its target |
| `ultimate_skill` (Direct LoS Firing) | 130 energy (P4 ×0.9), cooldown 20 s, slow-down 0–60; at 62: `vulnerable_physical` buff, then 2.4 with poise 15 and a forced Lift (`AirborneAction` forced); TickIntervalActionV2 81–133: 18 ticks × 2 `ult1_projhit`, 0.3 each (display 13.2 = 2.4 + 36 × 0.3); P5 ×1.1 on both scales |
| `buff_…_ultimate_skill_vulnerable_physical` | StoreAttributeValue of her sub attribute (Will) × `will_up` 0.0002, capped at `will_max` 0.12, + `vulnerable_physical` (0.10; P5 ×1.1) → child `_kid`: attribute 70 (Physical Susceptibility) for `duration` 12 s, stackingType 1 by rate |
| `sk_wpn_pistol_0013` (Star of Tomorrow) | secondary attribute +14% (L9); abilityEvent 206 with the Vulnerable tag, abilityEvent 126 any Arts Infliction → `buff_wpn_pistol_0013_up` on the team: attributes 50–54 +`dmg_up` 0.182 for 20 s, one layer (max_stack 1 from the skill) |

## Mechanics

| # | Mechanic (source) | Status | Kit field / what's missing |
|---|---|---|---|
| 1 | Attacks 1–5, the finisher, the dive (Final Strike poise / SP controlled-only) | supported (data) | hits with their frames; attack 4's block alternatives left out (one enemy) |
| 2 | MOVE 1: 100 SP, 50 back at once | supported | trigger `normal_skill_f0` (`sp` 50) |
| 3 | The Portable Defender sticks (20 s) | supported | enemy buff `defender` (gameBuff `…_normal_skill_frozen`) from a detached cast trigger at 30 (launch 9) |
| 4 | MOVE 1 / MOVE 2 swap while it sticks | supported | `available` on both (Si's pattern) |
| 5 | MOVE 1's blocked path (a hit, Vulnerable, a Temp DEF-Zone at once) | not modelled | one enemy, always hit: the skill has no hits |
| 6 | MOVE 2: 1.0, Vulnerable, the Defender detonated, a Temp DEF-Zone | supported | the hit at 15; trigger `temp_zone` ends `defender`, gives `temp_zone` |
| 7 | Combo trigger: Lift, Knock Down, Solidification or Immobilization on an enemy with the Defender | supported (text) | triggers `combo_window_physical` / `_solidification` / `_immobilization`, `by: anyone`, `if: buffActive defender`; no TriggerComboSkillAction in her files states it |
| 8 | Combo: 22 × 0.1 barrage, 1.0 Defender shot, energy 10 | supported **after G1** | hits `projhit01`, `projhit` (21), `projhit02` |
| 9 | The combo sets the Defender off: the Armed DEF-Zone's explosion (2.0 battle-skill DMG, Vulnerable) and 10 s of Physical Amp | supported | triggers `defender_set_off` (endBuff at 7) and `armed_zone_explosion` (hit and `armed_zone` at 37, detached from 7) |
| 10 | The explosion's time: the text's "explodes after a 1.5s delay" against the data's bomb (30 frames after its spawn at the combo's first projectile: 1.23 s after the press) | supported (logs) | data's frames: her three logs' explosions land 1.0 s after the combo's first projectile hit |
| 11 | A second Vulnerable stack at the explosion (`combo_skill_frozen`'s own `buff_physical_no_guard`, beside abilityrange02's) | **unknown** | one stack (the text's "applies 1 stack"); the logs' Crushes after it: 5 fit one, 2 read less; in-game test 138 |
| 12 | Who stands in a DEF-Zone (aura buffs, radius 4.5 / 8 m), and the Amp kept delaytime s after (talent 2) | **gap** (G2) | kit assumption `mimino-zone-reach`: `team` (default) or `none`; the zone's own life, then a linger buff (`temp_zone_linger`, `armed_zone_linger`) for delaytime; the logs' teammates fit `team` (1.000), in-game test 139 for one outside |
| 13 | Temp and Armed DEF-Zone in one stack group, Aura02's literal priority 1 | **gap** (G3, kit interim) | the Temp zone isn't given while the Armed one lasts (`if: not buffActive armed_zone`) |
| 14 | Protection (ShelterAction), the DashRecover buffs (stamina) | not simulated | damage taken and dodges' stamina aren't modelled |
| 15 | Ultimate: 2.4 with forced Lift, 36 × 0.3 barrage | supported **after G1** | hits `hit`, `ult1_projhit` |
| 16 | Ultimate's Physical Susceptibility, Will-scaled, 12 s | supported | enemy buff `ult_susceptibility` (gameBuff `…_vulnerable_physical_kid`), `beforeDamage` on the charge hit; her Will read at application |
| 17 | P1 (stamina), talent 1 (DashRecover) | not simulated | stamina |
| 18 | P2: Strength +15, Physical DMG +8% | supported (data) | stat panel |
| 19 | P3: combo cooldown −2 s, Armed explosion ×1.25, Shelter2 ×1.25 | supported (data) | skillParam / values |
| 20 | P4: ultimate cost ×0.9 | supported (data) | skillParam |
| 21 | P5: ultimate scales ×1.1, Susceptibility ×1.1 | supported (data) | values |
| 22 | Talent 2 (Expertise Honing): Shelter +, `delaytime` +0.5 / +1 s | supported (data) | the zones' durations read `delaytime` |
| 23 | Hit-stops and her own dilations (layer 1) | gap (known) | Ti1b, as every operator |
| E1 | Star of Tomorrow: secondary attribute +14% | supported (data) | stat panel |
| E2 | On the wielder's Vulnerable: team Physical and Arts DMG +18.2%, 20 s, one layer | supported | trigger `on: vulnerable` by self, `beforeDamage` (abilityEvent 206: before output) |
| E3 | On the wielder's Arts Infliction: the same buff | supported | `on: inflictionApplied` (`reactions`) by self |

Counts: supported 17 (rows 1–4, 6–9, 15, 16, 18–22, E1–E3), **gap 3** (G1
done, G2, G3), **unknown 2** (rows 10, 11), not modelled or simulated 4
(rows 5, 14, 17, 23).

## Gaps

### G1. TickIntervalActionV2 isn't followed by the compiler (done 2026-12-18)

- **family:** data compilation.
- **feature:** skillCompile.ts runs a TickIntervalActionV2 with `tickMode`
  1 as ticks every `tickInterval` from the timeline action's start,
  `totalTickCount` of them (ticks()); another mode (the Si boss's 2) is
  still walked once.
- **evidence:** `chr_0039_mimino_combo_skill` timelineActions 11–12,
  `chr_0039_mimino_ultimate_skill` 6–7; SkillPatchTable display 3.2
  (combo: 22 × 0.1 + 1.0) and 13.2 (ultimate: 2.4 + 36 × 0.3).
- **impact:** without it her combo compiled 3 of 22 projectiles and her
  ultimate 2 of 36 (the type was listed as uninterpreted, for the Si
  boss). Nothing compiled for an existing kit moves (identity: 0 of 100
  development replays differ).

### G2. Who stands in a DEF-Zone

- **family:** positions (as Kay's pickups, batch 5 G1, and Liino's
  soundwave reach).
- **feature:** the kit assumption `mimino-zone-reach` (`team` default:
  every operator inside for the zone's life; `none`: the lower bound).
  Built as `reading`s on the zone buff actions.
- **evidence:** AuraAction of `abilityrange01combo` (radius 4.5 m, 3 s) and
  `abilityrange02` (radius 8 m, 10 s), targetFactionType 4 (the team).
- **impact:** Physical Amp 0.07 / 0.10 on every Physical hit of whoever is
  inside: in examples/mimino-chen.scenario.json the team's Physical hits
  inside the zones.

### G3. A stack group's literal priority (kit interim)

- **family:** buff stacking.
- **feature:** BuffData stackingType 1 with a literal `priority` (no
  priority key): Aura02 (priority 1) outranks Aura (0) in group
  `mimino_bomb_aura`. The loader reads only priority keys, and a group
  without one lets the latest instance act. The kit's interim: the Temp
  zone isn't given while the Armed one lasts. A shared feature if another
  buff group uses a literal priority.
- **evidence:** `buff_chr_0039_mimino_normal_skill_Aura02` stackingSettings
  `priority 1`.
- **impact:** MOVE 2 inside an Armed DEF-Zone would otherwise drop the
  team's Physical Amp from 0.10 to 0.07 for 3 s.

## Verification

No log of her existed when the report was written. Her first three
development logs (2523b9b80572, 4aa7d619dcbd, 9238ef988b17; game 1.7.2)
then decided: the explosion's time (row 10), the zones reaching the
teammates who fight at the enemy (row 12: their hits fit at 1.000 in 2523
and 9238), a teammate's Lift or Knock Down opening her combo (2 of 61
windows shut), and two fixes (the Defender's set-off logged as a battle
skill event, no press: KitTrigger.loggedCastEvent; the zones' Amp kept
delaytime s after the zone ends, as linger buffs); her bias +4.04% →
−0.33% (docs/open-problems.md "Mimino (game 1.7.2): her first logs").
In-game tests for what no log records: 137 (a combo's Armed zone after
MOVE 2), 138 (the explosion's Vulnerable stacks), 139 (a teammate outside
a zone); docs/in-game-tests.md.
