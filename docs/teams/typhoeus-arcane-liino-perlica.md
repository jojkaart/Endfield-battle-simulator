# Typhoeus, Arcane (WILL), Liino, Perlica (2026-11-15)

**In short** (round 118, 2026-12-24): two new lists. For a casual player
[10 plain rules](#for-a-casual-player), 65,025 DPS over 300 s, 9.7% more than
the one before. For a player who reacts to everything in 0.3 s
[another](#with-fast-reactions), 80,573 DPS, 9.5% more than the one before.
Control Typhoeus: [nobody else comes near](#who-to-control). Kay in Perlica's
place plays 72,575 casually, 11.6% more
([that team](typhoeus-arcane-liino-kay.md)). Since round 123 (2026-12-25) the
casual list to play is a plainer version of that one, 64,021 DPS;
[the stronger one](#two-things-more-typhoeus-in-the-air-and-on-the-ground),
64,909, is beside it. The tables below are of the stronger one, unless they say
otherwise.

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

**Arcane in INT mode for a casual player (round 118): +3.6% ± 0.4.** The new
[casual list](#for-a-casual-player), played as it is with Arcane on the logs'
Hot Work loadout (below), makes 67,351 DPS against 65,025 (128 seeds from
70001; full +4.6% ± 0.6, from zero +2.5% ± 0.6). Arcane's combo then ends
the second part of their own ultimate's INT Amp in 5 of 6 checked fights; that
loss is inside the number, and waiting for it (combo only from 12 s after the
ultimate) gains nothing (+2.3% ± 0.5 against +4.0% ± 0.5, 96 seeds from
72001). Nobody has searched a list for it, and the precise player's
comparison below is still of the lists before.

**Arcane in INT mode, rules against rules (round 106's lists): no.**
With each mode's own searched list the INT team plays 73,087 precisely and
55,629 casually, **−1.5% ± 0.3 and +0.1% ± 0.6** against the WILL team (128
seeds from 40001, both starts; full energy −0.3% ± 0.3 precise, +1.4% ± 0.8
casual; from zero −2.6% ± 0.4 and −1.2% ± 0.8). So the Hot Work loadout
isn't worth farming for this team, and the example stays WILL.
[The INT list](../../examples/variants/typhoeus-arcane-int.rules.json) (on
[its scenario](../../examples/variants/typhoeus-arcane-int.scenario.json))
is round 106's list of this team with three differences: Arcane's battle
skill whenever the enemy has no Arts infliction, however many Signs there
are; Perlica's combo also without Arcane's battle skill first; and
**Arcane's combo only from 12 s after her ultimate**, because in INT mode
her combo ends the second part's Amp. The game shows no sign for that last
one: it is a count in the head, the only one in the team's lists. Until
round 106 this comparison had an INT list that cut that Amp in most fights
and wasn't searched under the rules since round 91 (2026-11-22: −1.9% ±
0.6).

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
these that applies and can start; when none does, Typhoeus's basic attacks.

### Which of the two lists?

**It depends on you here.** DPS over the whole 300 s, both starts, 128 seeds
from 70001:

| Player | casual list | fast list | the list before (both players') |
|---|---|---|---|
| casual | **65,025 (+9.7% ± 0.5)** | 58,726 (−0.9% ± 0.6) | 59,279 |
| between the two (`logs`) | **67,706 (+7.2% ± 0.4)** | 63,801 (+1.0% ± 0.6) | 63,185 |
| fast (0.3 s) | 74,774 (+1.6% ± 0.3) | **80,573 (+9.5% ± 0.2)** | 73,602 |
| rules, complexity | 10, 52 | 11, 75 | 11, 71 |

So the casual list costs a fast player 7.2% ± 0.2 and the fast list a casual
player 9.7%. When in doubt take the casual one.

### With fast reactions

Start with **Perlica's ultimate**. Three things to learn, then combos and
ultimates as they come:

- **Liino sings, then Typhoeus.** Liino's ultimate waits for a Stagger bar
  70% full and Typhoeus in the air. In the 15 s of her song, as soon as
  Typhoeus is on the ground: her ultimate and right behind it Arcane's
  combo. Typhoeus's ultimate waits for the song even when it's ready long
  before. You know the song by having just pressed it: her battle-skill
  button shows End Stance then, but also after her battle skill.
- **Perlica's combo lights up: Arcane's battle skill first, then the
  combo**, as one movement.
- **At 8 Signs neither Arcane's nor Typhoeus's battle skill** of its own.

As a list, the first that applies:

1. Liino's combo when it lights up.
2. Arcane's battle skill when Typhoeus has fewer than 8 Signs and there is
   no Arts infliction on the enemy.
3. Liino's ultimate when it's ready, Typhoeus is hovering and the enemy's
   Stagger bar is at least 70% full.
4. Perlica's ultimate when it's ready.
5. Typhoeus's ultimate when it's ready, she is on the ground and Liino is
   singing (her ultimate); Arcane's combo right after it.
6. When Perlica's combo lights up: Arcane's battle skill, then the combo.
7. Typhoeus's combo when it lights up, in the air or on the ground.
8. Liino's battle skill whenever her button shows it (never End Stance).
9. Arcane's combo when it lights up.
10. Arcane's ultimate when it's ready (both parts).
11. Typhoeus's battle skill when she is on the ground, the enemy has
    Electrification and she has fewer than 8 Signs.

Never pressed: Perlica's battle skill. 11 rules, complexity 75 (the list
before: 71).

### For a casual player

[The list](../../examples/variants/typhoeus-arcane-liino-perlica-casual.rules.json)
(round 118, plainer since round 123), close to
[the Kay team's](typhoeus-arcane-liino-kay.md). Two units:

- **Perlica's combo, then Typhoeus's battle skill**, one movement. This is
  the heart of the list and the only time Typhoeus's battle skill is pressed.
- **Typhoeus's combo, then Arcane's battle skill.**

At every moment the first of these that applies and can start; else
Typhoeus's basic attacks:

1. A combo lights up: press it, Typhoeus's and Perlica's with **their battle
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

#### Two things more: Typhoeus in the air and on the ground

The list above is the plain version, to play first. The stronger one has you
watch where Typhoeus is (round 123; both starts, 512 seeds from 300001, on which
nothing was chosen):

| What you watch for besides | Casual | As in the logs | If you react in 0.3 s | List |
|---|---|---|---|---|
| nothing: the version to play | **64,021** | 66,861 | 72,925 | [plain](../../examples/variants/typhoeus-arcane-liino-perlica-casual.rules.json) |
| Perlica's ultimate only while Typhoeus hovers | 64,576 (+0.9% ± 0.2) | 67,230 (+0.5% ± 0.2) | 73,295 (+0.5% ± 0.1) | |
| and Typhoeus's only when she stands on the ground | 64,909 (**+1.4% ± 0.2**) | 67,744 (**+1.3% ± 0.2**) | 74,803 (**+2.6% ± 0.1**) | [-stronger](../../examples/variants/typhoeus-arcane-liino-perlica-casual-stronger.rules.json) |

A search from the stronger list on round 124's Stagger found nothing better. What
follows is of the stronger list, in round 118.

*What it is worth.* **9.7% ± 0.5 more than the list before** (65,025 against
59,279 DPS, full and empty start alike), with 10 rules instead of 11 and no
Signs, Stagger bar or inflictions to read.

*Why it wins.* SP no longer sits at the cap (lost there: 0.07 a second instead
of 0.45), and the combos of Perlica and Liino come more often
(12.9 and 11.6 times in five minutes instead of 11.3 and 9.6).
Typhoeus's basic attacks, in the air above all, deal 11% more, and what
Perlica gives the others counts for a quarter more.

*What each part is worth* (one rule changed at a time, 96 seeds from 69001;
± about 0.5):

| Change | Casual player |
|---|---|
| Perlica's combo without Typhoeus's battle skill | **−60%** |
| no Arcane battle skill at 200 SP | −22% |
| Arcane's battle skill at 100 SP, not 200 | −5.5% |
| no battle skill of Liino's | −16% |
| Arcane's battle skill before Perlica's combo, as in the list before | −7.4% |
| Liino's ultimate waits for a Stagger bar at 70% and Typhoeus in the air, as before | −2.3% |
| Typhoeus's ultimate with arrows left | −1.6% |
| Perlica's ultimate at any time | −0.7% (−1.2% ± 0.3 on 192 seeds from 68001) |
| Typhoeus's combo without Arcane's battle skill | −0.3% |
| ultimates before combos | +0.3% ± 0.2 |

*How it was found.* About 25,000 lists by search from five starts (the list
before, the precise one, one made worse on purpose, two plain forms by hand)
and some 130 by hand. The searches from the older lists ended at 61,300 to
63,200 with a complexity of 55 to 91 as counted then (this one: 47); the plain forms, taken
from the Kay team's list, beat them all. The last search, from this list,
found nothing better; the search from a neighbour ended on a list about 1%
better with more to read (Perlica's ultimate on either of two signs, a third
unit, an opener).

## Numbers

Sustained DPS over 300 s for the precise player (0.3 s), the mean of a full
and an empty start, 128 seeds from 70001 on which no list was chosen; ±
paired, against round 106's list:

| List | Both starts | Full energy | From zero |
|---|---|---|---|
| round 106's, for both players then | 74,279 | 73,409 | 75,150 |
| **the precise list** | **81,325 (+9.5% ± 0.2)** | 81,938 (+11.6% ± 0.3) | 80,711 (+7.4% ± 0.4) |

For a casual player see [which of the two lists](#which-of-the-two-lists),
which counts the whole 300 s: from empty bars the precise list's opener can't
be pressed, and the 6 s it waits aren't in the numbers here.

**Why it gains.** Typhoeus's ultimate comes three times a fight instead of
four or five, each time inside Liino's song; the team presses its combos and
Arcane's ultimate a little more often. Typhoeus's basic attacks deal 62,394
DPS instead of 53,729 (16 seeds, full energy), and the song's Amp is behind
7,861 DPS instead of 5,258.

**What each part is worth** (one rule changed at a time, 96 seeds from
54001, both starts, paired against the list):

| Change to the precise list | Precise player |
|---|---|
| Typhoeus's ultimate not only while Liino sings | −8.6% ± 0.2 |
| Typhoeus's battle skill also at 8 Signs, as before | −7.6% ± 0.2 |
| Liino's ultimate whenever it's ready | −7.5% ± 0.2 |
| Arcane's battle skill (rule 2) also at 8 Signs | −6.2% ± 0.3 |
| Perlica's combo without Arcane's battle skill first | −4.7% ± 0.2 |
| no opener | −2.3% ± 0.2 |
| Arcane's combo not right behind Typhoeus's ultimate | −0.7% ± 0.1 |
| Liino's combo as the last rule | −0.4% ± 0.2 |

**How it was found.** Five searches from three starts (round 106's list,
one made worse on purpose, one that presses every button as it comes),
37,000 lists in all, and some 20 by hand; the last search found nothing
better one step away.

The 60 s timelines in the scenario files (5,945,619 full, 4,112,314 from
zero) are written down from runs of round 106's lists, not searched (again
in round 124, whose ultimates no longer overlap; `node
scripts/probes/planning/timeline-from-list.ts`).

## Who contributes what

`efsim rules --contribution --by-kind`, the precise list, 16 seeds from
10001, full energy ("credited": the damage an operator is responsible for,
its buffs on the others' hits included):

| Operator | Own hits | Credited |
|---|---|---|
| Typhoeus | 81.2% | 39.1% |
| Liino | 3.7% | 23.4% |
| Arcane | 7.1% | 22.1% |
| Perlica | 8.0% | 15.4% |

Typhoeus's basic attacks are 76% of the damage. The casual list under the
casual player (32 seeds from 1001): Typhoeus 79.5% of the hits and 40.8%
credited, Arcane 7.4% / 21.4%, Liino 4.2% / 21.6%, Perlica 8.8% / 16.3%.

## Who to control

**Typhoeus.** Only the controlled operator gets the shots in the air. The
casual player, both starts, 128 seeds from 70001; "own list": the best of a
dozen hand forms and a search from it (2,500 to 7,900 lists each):

| Controlled | with the casual list | with an own list |
|---|---|---|
| **Typhoeus** | **65,025** | |
| Arcane | 46,210 (−28.9% ± 0.4) | 46,806 (−28.0% ± 0.4) |
| Liino | 13,382 (−79.4% ± 0.3) | 40,888 (−37.1% ± 0.4) |
| Perlica | 18,126 (−72.1% ± 0.3) | 33,016 (−49.2% ± 0.3) |

The casual list isn't made for Liino or Perlica controlled: Typhoeus then has
arrows left and never gets to the ultimate. The own lists are in
[examples/variants/controlled](../../examples/variants/controlled/), for the
comparison, not to play: they fail the example checks (Typhoeus's combo ends
the hovering of her own ultimate, in 6, 1 and 1 of 6 runs).

Played precisely (32 seeds from 52001, both starts), the precise list with
someone else controlled: Arcane −35% ± 0.6, Perlica −78% ± 0.3, Liino −88% ±
0.3. A list searched for Arcane controlled (one search from this one, 5,600
lists) reaches 59,607 DPS, 26% behind Typhoeus's 81,043 on the same seeds
(96 from 30001).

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
