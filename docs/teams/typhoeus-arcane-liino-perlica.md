<!-- scripts/team-pages.ts wrote each number with a comment behind it, from typhoeus-arcane-liino-perlica.forms; code at b03b80a8 with uncommitted changes; seeds 512 from 400001, 256 from 31001, 128 from 400001, 128 from 31001, 32 from 500001; made of lists=701a587d23 builds=ea8aafe7f3 player=b4c416fd1a kits=4b7adcc866 core=c8cfa674f8 -->
# Typhoeus, Arcane (WILL), Liino, Perlica (2026-11-15)

**In short** (round 126, 2026-12-25), one ultimate at a time: for a casual player
[10 plain rules](#for-a-casual-player), 61,960<!--casual casual--> DPS over 300 s; the list is the
one of before, no search found a better plain one. For a player who reacts to
everything in 0.3 s [another](#with-fast-reactions), new and much simpler than the one
before, 77,009<!--fast tight--> DPS. Control Typhoeus: [nobody else comes near](#who-to-control).
Kay in Perlica's place plays 73,323<!--kay casual--> casually, +18.3%<!--kay/casual casual-->
([that team](typhoeus-arcane-liino-kay.md)).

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

**Arcane in INT mode (round 126).** With Arcane on the logs' Hot Work loadout (below) this
team's casual list, with Arcane's battle skill at 150 SP instead of 200, deals 64,503<!--arcane-int casual--> DPS
to a casual player, +4.1% ± 0.2<!--arcane-int/casual casual--> on the WILL team; for the fast player it is
−4.5% ± 0.1<!--arcane-int/fast tight--> against the WILL team's fast list. Arcane's combo then has to wait until 12 s
after her ultimate, or it ends the second part's Amp, and the game shows no sign for that: a
count in the head. Nobody has searched a list for it. So the Hot Work loadout isn't the
first thing to farm for this team, and the example stays WILL
([the INT list](../../examples/variants/typhoeus-arcane-int.rules.json), on
[its scenario](../../examples/variants/typhoeus-arcane-int.scenario.json)).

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

Typhoeus is the operator you control. At every moment play the first of
these that applies and can start; when none does, Typhoeus's basic attacks. One
ultimate at a time: while an operator's ultimate is shown, no other one can be
pressed.

### Which of the lists?

The two lists share their combos; the fast one is about when the ultimates go. DPS
over 300 s, both starts, 512 seeds from 400001 on which nothing was chosen:

| Player | casual list | [-stronger](#two-things-more-typhoeus-in-the-air-and-on-the-ground) | list for fast reactions |
|---|---|---|---|
| casual | 61,960<!--casual casual--> | **63,108<!--stronger casual-->** | 61,687<!--fast casual--> |
| as in the logs | 65,016<!--casual logs--> | **66,237<!--stronger logs-->** | 65,781<!--fast logs--> |
| everything in 0.3 s | 71,746<!--casual tight--> | 73,944<!--stronger tight--> | **77,009<!--fast tight-->** |
| rules, complexity | 10<!--casual rules-->, 46<!--casual complexity--> | 10<!--stronger rules-->, 53<!--stronger complexity--> | 10<!--fast rules-->, 57<!--fast complexity--> |

When in doubt take the casual one.

### For a casual player

[The list](../../examples/variants/typhoeus-arcane-liino-perlica-casual.rules.json)
(plain since round 123), close to
[the Kay team's](typhoeus-arcane-liino-kay.md). Two units:

- **Perlica's combo, then Typhoeus's battle skill**, one movement. This is
  the heart of the list and the only time Typhoeus's battle skill is pressed.
- **Typhoeus's combo, then Arcane's battle skill.**

At every moment the first of these that applies and can start; else
Typhoeus's basic attacks:

1. A combo lights up: press it, Typhoeus's and Perlica's with **the battle
   skill right after**. It doesn't matter whether Typhoeus is in the air.
2. Liino's ultimate is ready: press it. Perlica's and Arcane's (both parts) the
   same.
3. Typhoeus's ultimate is ready: press it when she has **no Hunting Arrows
   left**.
4. SP reaches 200: Arcane's battle skill.
5. Liino's battle skill whenever the button shows it (never End Stance) and
   there is SP for it.

Never pressed: Perlica's battle skill. No opener: with full bars the
ultimates go off one after another in the first seconds.

*What each part is worth* (one rule changed at a time, both starts, 256 seeds from
31001):

| Change | Casual player |
|---|---|
| Perlica's combo without Typhoeus's battle skill | −55.0% ± 0.2<!--casual.perlica-combo-alone/casual casual--> |
| no Arcane battle skill at 200 SP | −20.7% ± 0.4<!--casual.no-arcane-200/casual casual--> |
| Arcane's battle skill at 100 SP / at 250 SP | −5.1% ± 0.3<!--casual.arcane-100/casual casual--> / −1.2% ± 0.3<!--casual.arcane-250/casual casual--> |
| no battle skill of Liino's | −16.6% ± 0.3<!--casual.no-liino-battle/casual casual--> |
| Typhoeus's combo without Arcane's battle skill | −1.5% ± 0.3<!--casual.typhoeus-combo-alone/casual casual--> |
| Typhoeus's ultimate with arrows left | −2.7% ± 0.3<!--casual.typhoeus-ult-with-arrows/casual casual--> |
| Liino's ultimate waits for a 70% Stagger bar, as beside Kay | −1.4% ± 0.2<!--casual.liino-ult-70/casual casual--> |
| ultimates before combos | 0.0% ± 0.1<!--casual.ults-first/casual casual--> |

#### Two things more: Typhoeus in the air and on the ground

The list above is the plain version, to play first.
[The stronger one](../../examples/variants/typhoeus-arcane-liino-perlica-casual-stronger.rules.json)
is **+1.9% ± 0.2<!--stronger/casual casual-->** ahead for a casual player, +1.9% ± 0.2<!--stronger/casual logs--> as in the logs and
+3.1% ± 0.1<!--stronger/casual tight--> at 0.3 s. It has you watch where Typhoeus is:

- Perlica's ultimate only while Typhoeus hovers (+1.1%<!--casual.hover/casual casual--> by itself);
- Typhoeus's only when she stands on the ground (+0.4%<!--casual.ground/casual casual-->);
- and it opens with Perlica's battle skill (+0.2%<!--casual.opener/casual casual-->).

### With fast reactions

[The list](../../examples/typhoeus-arcane-liino-perlica.rules.json) (round 126). The
combos are the casual list's, no opener. What comes on top is one sign on the enemy,
**Electrification**, which Perlica puts there:

- **Liino's ultimate waits for Electrification** on the enemy.
- **Perlica's ultimate while Typhoeus hovers.**
- **Typhoeus's ultimate with Electrification on the enemy, when she stands on the
  ground.** Her arrows don't matter for it.
- **Typhoeus's combo only once her Hunting Arrows are gone.**
- Arcane's battle skill at 250 SP instead of 200, and then before the combos.

As a list, the first that applies. The combo key fires the combo that lit up first, so the combo lines aren't an order
among combos: a line's place says only which other presses go before it.

1. Perlica's ultimate when it's ready and Typhoeus hovers.
2. Typhoeus's combo when it's lit and she has no Hunting Arrows, then Arcane's battle
   skill.
3. Arcane's battle skill at 250 SP.
4. Arcane's combo.
5. Perlica's combo, then Typhoeus's battle skill.
6. Liino's combo.
7. Liino's ultimate when it's ready and the enemy has Electrification.
8. Arcane's ultimate when it's ready (both parts).
9. Typhoeus's ultimate when it's ready, the enemy has Electrification and she stands
   on the ground.
10. Liino's battle skill whenever her button shows it (never End Stance).

| You notice everything in | 0.1 s | 0.2 s | 0.3 s | 0.45 s | 0.6 s |
|---|---|---|---|---|---|
| this list | 77,139<!--fast 0.1--> | 77,037<!--fast 0.2--> | 77,009<!--fast tight--> | 75,777<!--fast 0.45--> | 75,298<!--fast 0.6--> |
| the casual list | 72,313<!--casual 0.1--> | 72,222<!--casual 0.2--> | 71,746<!--casual tight--> | 70,454<!--casual 0.45--> | 69,354<!--casual 0.6--> |

*What each part is worth* (at 0.3 s, 128 seeds from 31001):

| Change | At 0.3 s |
|---|---|
| Perlica's combo without Typhoeus's battle skill | −57.7% ± 0.2<!--fast.perlica-combo-alone/fast tight--> |
| Liino's ultimate whenever it's ready | −4.4% ± 0.2<!--fast.liino-ult-ready/fast tight--> |
| Perlica's ultimate whenever it's ready | +1.6% ± 0.2<!--fast.perlica-ult-ready/fast tight--> |
| Typhoeus's ultimate without Electrification | −7.2% ± 0.2<!--fast.typhoeus-no-elec/fast tight--> |
| … when she has no arrows, instead | −0.4% ± 0.2<!--fast.typhoeus-no-arrows/fast tight--> |
| … while Liino sings, instead | 0.0% ± 0.2<!--fast.typhoeus-song/fast tight--> |
| … also in the air | −6.3% ± 0.2<!--fast.typhoeus-in-air/fast tight--> |
| Typhoeus's combo as soon as it's lit | −0.3% ± 0.2<!--fast.typhoeus-combo-lit/fast tight--> |
| Arcane's battle skill at 200 / at 300 SP | −3.6% ± 0.3<!--fast.arcane-200/fast tight--> / −0.1% ± 0.2<!--fast.arcane-300/fast tight--> |

Since round 134 changed what a cut and a stop take from a cast, three signs of this list
no longer pay: Perlica's ultimate is better pressed at once than kept for the hovering,
Typhoeus's combo needn't wait for the last arrow, and 250 or 300 SP is the same. The list
hasn't been searched again since.

## Numbers

"The list before": the one there was until round 126, made while ultimates could
overlap. DPS over 300 s, both starts, the same 512 seeds, each list with the player it
is for:

| List | the list before | the new list | the new one against it |
|---|---|---|---|
| casual | 61,960<!--casual casual--> | the same | |
| casual, -stronger | 62,643<!--stronger-old casual--> | **63,108<!--stronger casual-->** | +0.7% ± 0.2<!--stronger/stronger-old casual--> |
| fast reactions | 77,045<!--fast-old tight--> | **77,009<!--fast tight-->** | 0.0% ± 0.1<!--fast/fast-old tight--> |

The new fast list deals as much as the one before (0.0%<!--fast/fast-old tight-->), with
57<!--fast complexity--> points of complexity instead of 75<!--fast-old complexity-->, and more for anyone slower: +7.1%<!--fast/fast-old casual--> for a
casual player, +4.9%<!--fast/fast-old logs--> as in the logs. By start, the casual list plays 63,617<!--casual casual full--> from
full energy and 60,304<!--casual casual zero--> from zero, the fast one 80,261<!--fast tight full--> and 73,756<!--fast tight zero-->.

*How they were found.* Seven searches (round 126), from the three lists there were and
from forms by hand with an answer to the new rule, and some 60 by hand.

The 60 s timelines in the scenario files (5,654,203<!--typhoeus-arcane-liino-perlica 60s--> full, 3,888,692<!--typhoeus-arcane-liino-perlica-zero 60s--> from
zero) are the best of 48 runs of each of today's lists, not searched (after
round 134's rule for cuts, which had left the ones before 13% and 5% lower; `node
scripts/probes/planning/timeline-from-list.ts`).

## Who contributes what

`efsim rules --contribution --by-kind`, both starts, each player's own list, 32 seeds
from 500001 ("credited": the damage an operator is responsible for, its buffs on the
others' hits included):

| Operator | casual: own hits | credited | fast: own hits | credited |
|---|---|---|---|---|
| Typhoeus | 79.8%<!--casual casual Typhoeus own--> | 41.7%<!--casual casual Typhoeus credited--> | 81.2%<!--fast tight Typhoeus own--> | 40.3%<!--fast tight Typhoeus credited--> |
| Liino | 4.0%<!--casual casual Liino own--> | 20.7%<!--casual casual Liino credited--> | 3.6%<!--fast tight Liino own--> | 22.4%<!--fast tight Liino credited--> |
| Arcane | 7.8%<!--casual casual Arcane own--> | 21.7%<!--casual casual Arcane credited--> | 7.5%<!--fast tight Arcane own--> | 23.1%<!--fast tight Arcane credited--> |
| Perlica | 8.5%<!--casual casual Perlica own--> | 15.9%<!--casual casual Perlica credited--> | 7.8%<!--fast tight Perlica own--> | 14.3%<!--fast tight Perlica credited--> |

SP: 12.9<!--casual casual SP--> a second (casual), 13.1<!--fast tight SP--> (fast).

## Who to control

**Typhoeus.** Only the controlled operator gets the shots in the air. The casual
player with the casual list, both starts, 128 seeds from 400001: Arcane −27.4% ± 0.4<!--casual.arcane-controlled/casual casual-->, Liino
−78.3% ± 0.4<!--casual.liino-controlled/casual casual-->, Perlica −20.5% ± 0.4<!--casual.perlica-controlled/casual casual-->.

(Perlica was at −73% until round 129, which put her attack chain right.) The list
isn't made for Liino controlled: Typhoeus then has arrows left and never gets to the
ultimate. A list searched for her in round 118 brings her to −36%; those of that round
for Arcane and Perlica no longer help (−27% and −28%; all three played again in round
130). They are in [examples/variants/controlled](../../examples/variants/controlled/), for the
comparison, not to play: they fail the example checks (Typhoeus's combo ends
the hovering of her own ultimate).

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
