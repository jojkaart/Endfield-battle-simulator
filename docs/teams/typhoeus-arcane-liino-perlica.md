# Typhoeus, Arcane (WILL), Liino, Perlica (2026-11-15)

**In short** (round 98, 2026-12-23, the rules since rounds 97 and 99):
71,306 DPS over 300 s to a player who reacts to everything in 0.3 s, with
[the list below](#what-to-play), 12.9% more than the list here before and
easier to play. There is no list for the casual player.

The owner asked for this team next to the other two, under the same
conditions: Rhodagn Lv90, 60 s, expected crits, with full ultimate energy at
the start and from zero. Examples:
[typhoeus-arcane-liino-perlica.scenario.json](../../examples/typhoeus-arcane-liino-perlica.scenario.json),
[typhoeus-arcane-liino-perlica-zero.scenario.json](../../examples/typhoeus-arcane-liino-perlica-zero.scenario.json).

## Builds

The owner gave no builds. Ink Melt's assumptions: level 90, skills 12,
weapons at level 90, full artifice; 6-stars P0 with their signature weapon
at [9, 9, 4]. Perlica is a 5-star with no 6-star signature: P5 (the
roadmap's rule for 4- and 5-stars, the template's default, and every log
of her) with the weapon she runs in this team's logs, Stanza of
Memorials (5-star), fully refined [9, 9, 9]. Arcane is the owner's build
from the owner's team (WILL mode: Intellect 472.44 / Will 473.50, both
accessories' Intellect line at 0). Gear: `efsim gear` (below).

| Operator | Weapon | Gear |
|---|---|---|
| Typhoeus | Umbra of Frigid Eventide | Deep Rampart Armor, Gauntlets, Comms; Qingbo Bamboo Cutter |
| Arcane | Type 42: Solemn Phalanx | Eternal Xiranite Light Armor, Wraps, Auxiliary Arm ×2 (the owner's) |
| Liino | Bedazzling Night Debut | LYNX Gauntlets T1, LYNX Slab ×2; Eternal Xiranite Light Armor |
| Perlica (P5) | Stanza of Memorials | Pulser Labs Disruptor Suit, Gloves, Calibrator; LYNX Slab (2026-11-16, gear played by the rules; was Probe + Hot Work Power Cartridge) |

**Team order** matters only for combo icons that come up on the same
frame: no kit of this team (nor its gear or weapons) reads team slots
(only Si's does), but since round 55 one press of the shared combo key
fires the oldest icon up, and icons that come up together fire in team
slot order unless the game's combo priority setting (the scenario's
`comboPriority`) orders them (in-game test 126, engine assumption
`combo-queue` `queue`). tests/team-order.test.ts checks that every order
gives the same hits once the combo priority is kept; none of the 24
priorities beat team order in round 57 (not measured since).

**Controlled operator: Typhoeus.** The payoff table's basic-chain
ceilings: Typhoeus 537,961 (her aerial basic attacks while hovering,
which only the controlled operator gets: the hovering combo slot is made
only for her controlled), Perlica 48,512, Liino 40,297, Arcane 34,720.
Her Final Strikes also open Perlica's combo (the controlled operator's
Final Strike).

## Gear played by the rules (2026-11-16)

*Both gear sections are of November 2026, before the rules of rounds 91 to
99, with the lists of that time; not measured since. Read the gains as
hints, not as today's numbers.*

`efsim diagnose` and `efsim gear --rules` (docs/design/rules.md "Diagnosis,
marginal values, gear on rules"): the rule list below played over 300 s
on common seeds (8, more for noisy gains), 1,322 runs in 24 min on 3
workers.

**What's inefficient:**

- Typhoeus deals 80% of the damage; her best lines are main attribute
  (+14.7% for +26.9%), Nature DMG (+9.7%), Arts Intensity (+6.9%) and DMG
  to Staggered (+6.5%). Her Ultimate Gain Efficiency is worth nothing
  measurable (+0.9% ± 0.7).
- Perlica's ultimate sits ready 114 s of 300, held by its rule's
  condition (cast just before a grounded Typhoeus combo), and 40% of her
  energy overflows: her efficiency is worth nothing either (+0.6% ± 0.7).
- Liino's combo is lit but unused 96 s (32%).
- Arcane wastes 35% of her energy; more Intellect on her loses 3–4% (it
  flips her to INT mode on its own, without the gear below).

**What changed in the example:** Perlica's Pulser Labs Probe + Hot Work
Power Cartridge → Pulser Labs Calibrator + LYNX Slab (an Arts Intensity
line for main attribute +26.9%, an Agility line for more Intellect): **+0.87% ± 0.04**
on 8 fresh seeds (damage only, so nearly exact), and +0.3% / +0.6% on the
examples' 60 s rotations replayed (5,774,076 / 5,019,331).

**Arcane in INT mode, rules against rules (2026-11-22): no.** With each
mode's own searched list, the INT team loses: **−1.91% ± 0.60** on 64
fresh seeds (1001–1064) under the objective across starts (full energy
57,238 → 56,376, −1.51% ± 0.71; from zero 55,249 → 53,962, −2.33% ±
0.87). The INT list ([examples/variants/typhoeus-arcane-int.rules.json](../../examples/variants/typhoeus-arcane-int.rules.json),
on [examples/variants/typhoeus-arcane-int.scenario.json](../../examples/variants/typhoeus-arcane-int.scenario.json))
was found by the guided search from the WILL list (4 rounds, 26 min):
Arcane's battle skill also before Perlica's combo, and Typhoeus's flight
only once the Stagger bar is at least 70% full, +1.97% ± 0.81 over the
WILL list on the same INT gear (32 fresh seeds); the WILL list on INT
gear is −3.40% ± 0.78 against the WILL team (32). The +5.9% below was
the old WILL list's (before the searches of 2026-11-22, which gained
+8.6% on WILL), so the Hot Work loadout isn't worth farming for this
team. The example stays WILL.

**Measured 2026-11-16 (superseded above): Arcane in INT mode.** The ascent's biggest
gain is Arcane on the logs' Hot Work loadout (Exo-Rig, Hands PPE,
Insulation Slab + LYNX Slab, 3 logs): Intellect 813 against Will 363,
so INT mode. **+5.9% ± 0.7** on 24 fresh seeds (52,441 → 55,542): her
own damage rises from 7% to 23% of the team's, Typhoeus's falls 11%
(her WILL Susceptibility and burst Arts DMG Taken are gone), and her
energy waste drops from 35% to 16%. The list was searched for WILL mode,
so a list searched for INT mode may gain more (it doesn't: above).

## Gear from the logs and guide sites

`efsim gear` (docs/design/gear.md "Gear from the logs"): per operator the
loadouts seen at least twice in the log fixtures (hold-outs left out),
counted by how many of the team's other three the log has; the loadouts
of the screened ZMDLogs exports not imported (counts in brackets: with
0/1/2/3 teammates); and guide-site loadouts (EndfieldHub, looked up by
hand, facts only): [Typhoeus build guide](https://endfieldhub.org/blog/typhoeus-build-guide-weapons-gear-teams-endfield)
(single and multi-target), [Typhoeus best teams](https://endfieldhub.org/blog/typhoeus-best-teams-who-to-pair-endfield)
(Perlica's and Liino's in Typhoeus teams with Arcane), [Liino, Zhuang
Fangyi, Arcane & Perlica team guide](https://endfieldhub.org/blog/liino-zhuang-arcane-perlica-team).
Each scored by replaying the team's rotation with only that operator's
gear swapped; coordinate ascent until nothing changes; run on the
beam-12 rotations of both start energies, then again on the rotations
searched with the chosen gear (tables below: the last, full energy /
from zero, against the chosen loadout).

Typhoeus (logs: 19 battles with her, 11 with the Deep Rampart ×4 loadout):

| Loadout | Source | Logs (0/1/2/3 teammates) | Full energy | From zero |
|---|---|---|---|---|
| **Deep Rampart Armor, Gauntlets, Comms; Qingbo Bamboo Cutter** | EndfieldHub build guide (multi-target) | | 5,472,033 | 3,932,836 (−0.0%) |
| Deep Rampart Armor, Gauntlets, Comms; LYNX Slab | logs | 7 (0/0/7/0) | −0.1% | 3,932,887 |
| Deep Rampart Armor, Gauntlets, Comms ×2 (the logs' most common, with the team too) | logs; exports 2 (0/0/0/2) | 8 (0/0/6/2) | −2.0% | −2.1% |
| Bonekrusha Poncho T1; Deep Rampart Gauntlets, Comms ×2 | EndfieldHub build guide (single target) | | −6.8% | −6.5% |

Liino (29 battles):

| Loadout | Source | Logs | Full energy | From zero |
|---|---|---|---|---|
| **LYNX Gauntlets T1, Slab ×2; Eternal Xiranite Light Armor** (the logs' most common, with the team too) | logs; EndfieldHub best teams (Typhoeus, Arcane, Ardelia, Liino); exports 1 | 5 (1/1/3/0) | 5,472,033 | 3,932,887 |
| Eternal Xiranite Light Armor, Hands, Bracing Slab T1; LYNX Slab | logs | 2 (0/1/0/1) | −2.7% | −2.2% |
| Eternal Xiranite Light Armor, Hands, Auxiliary Arm; LYNX Slab | logs | 3 (0/1/1/1) | −2.7% | −2.3% |
| Eternal Xiranite Light Armor, Auxiliary Arm; LYNX Gauntlets T1, Slab | EndfieldHub best teams (faster-rotation variant) | | −3.4% | −2.5% |
| LYNX Cuirass T1, Gauntlets T1, Slab; Eternal Xiranite Auxiliary Arm | logs | 2 (0/0/2/0) | −4.1% | −2.9% |
| Eternal Xiranite Light Armor, Bracing Slab T1 ×2; LYNX Gauntlets T1 | logs | 2 (0/0/2/0) | −6.0% | −4.6% |
| LYNX Gauntlets T1, Aegis Injector ×2; Rift Trekker Light Armor | EndfieldHub (Liino, Zhuang Fangyi, Arcane, Perlica) | | −6.0% | −15.1% (searched) |
| Catastrophe Heavy Armor T1, Gloves, Filter; LYNX Slab | logs | 2 (0/0/2/0) | −11.6% (searched) | −16.9% (searched) |

Perlica (23 battles; few with this team):

| Loadout | Source | Logs | Full energy | From zero |
|---|---|---|---|---|
| **Pulser Labs Disruptor Suit, Gloves, Probe; Hot Work Power Cartridge** | EndfieldHub (Liino, Zhuang Fangyi, Arcane, Perlica) | | 5,472,033 | 3,932,887 |
| Pulser Labs Disruptor Suit, Calibrator ×2; Hot Work Gloves (the logs' most common with the whole team) | exports 2 (0/0/0/2), logs 1 (0/0/1/0) | | −1.5% | −1.8% |
| Pulser Labs Disruptor Suit, Calibrator ×2; Qingbo Gloves | logs; exports 1 | 2 (0/2/0/0) | −1.7% | −1.6% |
| Pulser Labs Disruptor Suit, Calibrator ×2; Eternal Xiranite Gloves T1 | EndfieldHub best teams (Typhoeus, Arcane, Gilberta, Perlica); exports 1 | | −1.7% | −1.6% |
| Qingbo Light Armor, Cask ×2; Hot Work Gloves | exports 1 (0/0/1/0) | | −5.0% | −5.0% |
| Qingbo Light Armor, Gloves, Cask; Pulser Labs Calibrator | exports 1 (1/0/0/0) | | −5.3% | −5.1% |

Overall (all her logs and ZMDLogs' profile counts) Perlica's most common
pieces are Qingbo's (combo cooldown); with this team players run Pulser
Labs, and Qingbo loses 5% here.

- **The sites against the logs:** for Typhoeus the guide's multi-target
  build (a Qingbo Bamboo Cutter as the fourth piece) beats the logs' most
  common Deep Rampart ×4 by 2.0% and ties the logs' Deep Rampart + LYNX
  Slab; its single-target build (Bonekrusha Poncho, for Ultimate Gain)
  loses 6.5–6.8%. For Perlica the team guide's Pulser Labs + Hot Work
  Power Cartridge beats the logs' choices by 1.5–1.8%. For Liino the
  site's pick for a Typhoeus team is the logs' most common and wins; the
  Rift Trekker healer build loses 6–15%.
- **Arcane** is kept on the owner's build. With full artifice, the logs'
  Tide Surge and Hot Work Exo-Rig loadouts would flip her to INT (Intellect
  812.80 / Will 362.50); every Eternal Xiranite alternative stays WILL.
- Scores: replays of a rotation searched with other gear (a lower bound
  for a loadout it doesn't suit); "searched": the rotation couldn't be
  played with it, so a beam-12 search against the chosen loadout's own.
  A first version compared a beam-6 search with a replay directly, and
  that search noise (two beam-6 searches of one team 50% apart) picked
  Rift Trekker for Liino from zero; beam-12 searches of both Liino
  loadouts settle it: 3,932,836 against 3,447,964 from zero, 5,472,033
  against 5,234,292 with full energy.

## What to play

Typhoeus is the operator you control. Start with **Liino's battle skill**
(her stance). Then at every moment play the first of these that applies and
can start; when none does, Typhoeus's basic attacks.

1. **Perlica's ultimate whenever it's ready.**
2. Arcane's battle skill when Typhoeus has fewer than 8 Signs and there is
   no Arts infliction on the enemy.
3. Liino's ultimate when it's ready, Typhoeus is hovering and the enemy's
   Stagger bar is at least 70% full.
4. Arcane's ultimate when it's ready and Typhoeus is hovering (both
   parts).
5. Typhoeus's ultimate when it's ready and she is hovering.
6. **Typhoeus's combo whenever it lights up**, in the air or on the ground.
7. Perlica's combo when it lights up.
8. Liino's combo when it lights up.
9. Liino's battle skill when the enemy's Stagger bar is below half, if her
   button shows it (never End Stance).
10. Arcane's combo when it lights up.
11. Typhoeus's battle skill when she is on the ground and the enemy has
    Electrification.

Never pressed: Perlica's battle skill. 11 rules, complexity 62 (the list
before: 87).

## Numbers

Sustained DPS over 300 s for the precise player (0.3 s), 48 seeds from
10001 on which no list was chosen; ± paired, against the example's list
before (round 61's) under the same rules:

| List | Both starts | Full energy | From zero |
|---|---|---|---|
| the one before | 63,137 | 63,869 | 62,405 |
| **the list** | **71,306 (+12.9% ± 0.6)** | 70,961 (+11.1% ± 0.8) | 71,651 (+14.8% ± 1.1) |
| the search's own (complexity 81) | 70,889 (+12.3% ± 0.6) | 70,851 (+10.9% ± 0.8) | 70,927 (+13.7% ± 1.1) |

**Most of the gain is from leaving things out.** The list with each of the
old one's parts put back, one at a time (so the last column doesn't add
up), on the same seeds:

| With | DPS | against the list before | so leaving it out is worth |
|---|---|---|---|
| Arcane's battle skill beside Liino's in rule 9 (below half Stagger) | 64,257 | +1.8% ± 0.7 | about 11 points |
| the Corrosion setup (Arcane's battle skill at 4 Electric stacks, else Perlica's from 200 SP) | 67,249 | +6.5% ± 0.7 | about 6 points |
| Perlica's ultimate before Typhoeus's combo on the ground | 69,692 | +10.4% ± 0.7 | about 3 points |
| Typhoeus's ultimate when Arcane's gauge is below half | 71,504 | +13.3% ± 0.6 | nothing |

What was added: rule 2, and Liino's ultimate waiting for the Stagger bar.

The 60 s timelines in the scenario files (4,994,780 full, 4,535,624 from
zero) are written down from runs of the lists, not searched (`node
scripts/probes/planning/timeline-from-list.ts`), or repaired from them.

## Who contributes what

`efsim rules --contribution --by-kind`, 8 seeds from 10001, full energy
("credited": the damage an operator is responsible for, its buffs on the
others' hits included):

| Operator | Own hits | Credited |
|---|---|---|
| Typhoeus | 78.8% | 40.4% |
| Liino | 5.3% | 23.3% |
| Arcane | 6.6% | 21.5% |
| Perlica | 9.4% | 14.9% |

Typhoeus's basic attacks are 73% of the damage.

## Payoffs and chains (2026-11-15)

`efsim payoffs` on the full-energy scenario with the chosen gear (16
steps, 15 chains). The ceilings say where the damage is: **Typhoeus's
basic chain while hovering**, 19,658 bare → 534,057 under the best bundle
(the hover from her battle skill or ultimate +417,865, Liino's Cosmovoice
Amp +179,087, Liino's weapon ATK +150,414, Electrification, her weapon's
Arts Intensity, Arcane's buffs and Perlica's Stanza ATK); then Perlica's
ultimate (31,150 → 193,897), Liino's ultimate (94,663 → 177,521),
Typhoeus's ultimate (14,454 → 92,774) and Perlica's battle skill
(10,869 → 67,658).

Chains, by damage per second of their span (merged: with setups and
fillers):

| Chain | Damage | Span | Merged |
|---|---|---|---|
| Perlica battle skill → Arcane battle skill → Arcane ultimate → Arcane combo | 194,887 | 2.4 s | 758,559 (Liino's ultimate +123,597 as a setup; Typhoeus's basic chain as filler +277,803) |
| Arcane battle skill → Arcane combo → Perlica battle skill | 104,692 | 1.7 s | 641,232 |
| Arcane battle skill → Arcane ultimate → Arcane combo → Perlica battle skill | 157,195 | 2.6 s | 775,991 |
| Arcane battle skill → Arcane ultimate → Arcane combo | 56,729 | 2.4 s | 882,555 (Perlica's battle skill as a setup +135,919, Perlica's ultimate as filler +241,797) |

The chains are the Nature side (Perlica's Electric battle skill, then
Arcane's Nature infliction, her combo's Nature Burst opening her own
window); Typhoeus's big payoff isn't a chain but a state (her hover), and
the Electrification window is Liino's ultimate or Perlica's combo (opened
by Typhoeus's Final Strike). The payoff table sees no Typhoeus combo from
the start: it needs 8 Signs (Nature Bursts) first.

## Kit checks behind these numbers (2026-11-15)

Before any search, as for Ink Melt: every log of these operators (fixtures/,
pending/, multi-target aside), `efsim zmdlogs check` and `efsim zmdlogs
timing`. Coverage of the four together was thin (one hold-out and one
multi-target log had all four), so five ZMDLogs logs with three or four of
them were imported (screened from 15 exports of Perlica's profile; one,
890b, drawn into the hold-out set); 9090 has the whole team.

- **Typhoeus's Barrage Array (fixed in the log check):** the kit buff had
  no `gameBuff`, so the check counted the logged debuff on top of the
  kit's: her bursts under it read ×1.07 over the log, and the buff timing
  report's top pattern ("starts early / ends late", 14 + 7 hits in five
  logs) was that double count. Mechanism: the data's aura
  (combo_persistentdamage's AuraAction creates exactly
  buff_chr_0034_typhoea_combo_enemy_debuff). The engine's own landings
  under it were right all along (1d91 11 of 15 bursts exact, bdf2 4 of 5,
  fc63 14 of 30, 00ae 7 of 13), so the team's numbers don't move; the
  check's do (below).
- **Whole-team log 9090:** hit by hit, Typhoeus 457 of 457 match, Perlica
  130 of 130, Arcane 371 of 372, Liino 171 of 172; the simulation of the
  logged casts is −2.3% in all (Typhoeus −2.7%, Arcane −4.5%, Liino −15%,
  Perlica −13%; the replay has 145 hits under Stagger where the log has
  208, and Perlica's talent and finisher need Stagger).
- **Perlica:** every hit kind is now in logs; her misfits come in runs of
  ×1.3–1.5 (or their inverse) where the replay's Stagger windows differ
  from the log's; fc63's ×0.934 on every hit is a build offset the export
  doesn't explain. No kit change.
- **Liino and Arcane (WILL):** no new lead in these logs; Arcane's WILL
  kit was checked for the owner's team (2026-11-12 to 11-15).
- **Hints without a mechanism** (docs/open-problems.md "Typhoeus, Arcane,
  Liino, Perlica"): Typhoeus's hover outlasting her logged shots (9090,
  1cd1: in-game test 42 decides), Liino −15% and Perlica −13% in 9090's
  totals, Perlica's fc63 offset.

Log check for these operators (development logs; hold-outs measured only;
mean |damage error| is each operator's total in the simulation of the
logged casts, d9e5 left out):

| Operator | Before (old logs) | After the fix (old logs) | New logs, first check → after | Hold-out before → after |
|---|---|---|---|---|
| Typhoeus | plain 39.5%, mismatch 20.1%, 9.7% | 42.3%, 19.1%, 10.1% | 63.9%, 8.0%, 3.6% → 65.9%, 8.0%, 4.0% | 70.6%, 3.5%, 3.9% → 75.5%, 1.4%, 3.1% |
| Liino | 30.8%, 26.7%, 18.0% | unchanged | 40.8%, 7.0%, 12.2% | 46.5%, 9.0%, 4.9% (+890b: 45.8%, 5.7%, 4.4%) |
| Perlica | 62.4%, 18.3%, 26.3% | unchanged | 46.8%, 35.9%, 6.9% | 62.1%, 10.3%, 5.9% (+890b: 65.2%, 12.5%, 5.8%) |
| Arcane | 58.3%, 19.0%, 15.1% | 58.3%, 19.0%, 15.2% | 59.2%, 6.7%, 3.8% → 59.4%, 6.7%, 3.9% | 67.9%, 4.2%, 4.2% → 68.0%, 4.0%, 4.3% |

Typhoeus's mean error rises a little: the double count had inflated her
simulated totals (bdf2 +5.0 → +0.2%, 92b4 +2.7 → +0.1%) and hidden
shortfalls (1cd1 −9.1 → −13.8%, af7b −4.1 → −8.0%, dbae −2.0 → −5.7%).
