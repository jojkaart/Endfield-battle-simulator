# Typhoeus, Arcane (WILL), Liino, Kay (the owner's team)

**Numbers from before round 124's rule on chained ultimates; being searched
again.**

**In short** (round 118, 2026-12-24): two new lists. For a casual player,
72,575 DPS over 300 s, 8.4% more than the one before, and easier: combos
first, then ultimates, then battle skills. For a player who reacts to
everything in 0.3 s, 89,321 DPS, 9.3% more. Control Typhoeus. Both:
[what to play](#what-to-play). Since round 124 Kay's combo deals the 5
Stagger a hit its skill table gives, which the simulator had left out: the
same lists make 73,411 ± 239 and 91,716 ± 210 (128 seeds from 1001; the
precise list +3.3% ± 0.6 against the code before). The tables below are
from before that, but those said to be of round 123. Round 123 searched the
casual list again on that rule and found nothing better, but one thing it can
do without: the version to play is that plainer one, 73,051 DPS, and
[the other is beside it](#one-thing-more-typhoeus-on-the-ground).

The team the owner plays now (the roadmap's "the owner tests Typhoeus,
Arcane, Liino and Kay", 2026-11-28; game 1.7). The Perlica team
([typhoeus-arcane-liino-perlica.md](typhoeus-arcane-liino-perlica.md))
with Kay in Perlica's place, under the same conditions: Rhodagn Lv90,
expected crits, with full ultimate energy at the start and from zero.
Files:
[typhoeus-arcane-liino-kay.scenario.json](../../examples/typhoeus-arcane-liino-kay.scenario.json),
[-zero](../../examples/typhoeus-arcane-liino-kay-zero.scenario.json),
[the casual list](../../examples/variants/typhoeus-arcane-liino-kay-casual.rules.json)
and [the precise one](../../examples/typhoeus-arcane-liino-kay.rules.json).

## Builds

Level 90, skills 12, weapons at level 90, full artifice, all P0 with
their signature weapons at [9, 9, 4] (the Perlica team's assumptions).
**Kay's build is a placeholder** (the owner, 2026-12-07: use the
placeholder builds for now): her potential and weapon are the owner's
(P0, Sweet Deal 9/9/4, confirmed 2026-12-01), her gear and artifice are
not. Typhoeus's and Liino's builds are the Perlica team's (gear from
`efsim gear`: the logs' loadouts and EndfieldHub's, that page's tables);
Arcane is the owner's build (WILL mode: Intellect 472.44 / Will 473.50,
both accessories' Intellect line at 0).

| Slot | Operator | Weapon | Gear | From |
|---|---|---|---|---|
| 1 | Typhoeus | Umbra of Frigid Eventide | Deep Rampart Armor, Gauntlets, Comms; Qingbo Bamboo Cutter | `efsim gear` (the Perlica team's page) |
| 2 | Arcane | Type 42: Solemn Phalanx | Eternal Xiranite Light Armor, Wraps, Auxiliary Arm ×2 | the owner's |
| 3 | Liino | Bedazzling Night Debut | LYNX Gauntlets T1, LYNX Slab ×2; Eternal Xiranite Light Armor | `efsim gear` (the Perlica team's page) |
| 4 | Kay | Sweet Deal | Frontiers Armor T1, Frontiers Compressed Slab ×2; Grizzled Edge Gauntlets T1 | a placeholder: `efsim gear --rules` (2026-11-28, +3.55% ± 0.70 over the logs' common Frontiers HVY + Hot Work Power Bank loadout) |

*What follows on gear, down to the pickups, is of 2026-12-08 to 2026-12-19:
the rules and lists of that time, not measured since. Read the gains as
hints, not as today's numbers; "the example's list" and the rule numbers
are of then.*

**Kay's gear on the guided list** (round 57 before rule 4 below; `efsim
gear --rules`, the other three kept; 2 passes, 852 runs, 8.5 min): the
placeholder stays within
0.2% of the best loadout tried. Bonekrusha Wristband in place of the
Grizzled Edge Gauntlets is +0.17% ± 0.02 (6 seeds; +0.18% on 6 fresh
ones, +0.16% from zero), too small to change a placeholder for; the
logs' Frontiers HVY loadouts lose 5.0–6.4%, Qingbo 6.6%, Hot Work
10–12%. Her best line is main attribute (+2.95% for +26.9%), then Arts
Intensity (+2.0%); Typhoeus's main attribute is worth +13.1%. On that
list Kay's ultimate sat ready 116 s of 300 (held by the cue of rule 7
below) and lost 40% of her energy at a full bar, so her Ultimate Gain
Efficiency was worth nothing (−0.63% ± 0.72 a line); rule 4 now presses
it on every Stagger, which may change that (not re-run).

**Gear to farm, on the round-61 list** (`efsim gear --rules`, every
operator varied, both starts; 2 passes, 1,442 runs; run at the base and
again on the code with round 61 agent A's Liino soundwave reach, the
same three changes both times; each change then measured alone on 32
fresh seeds, 1001–1032, both starts, the objective across starts; the
numbers here are the merged code's, the base's within 0.05 points):

| Change | Gain (objective) | Full energy | From zero |
|---|---|---|---|
| **Typhoeus:** Deep Rampart Gauntlets + Qingbo Bamboo Cutter → a second Deep Rampart Comms + Rift Trekker HVY Gauntlets (Deep Rampart Armor, Comms ×2 + Rift Trekker HVY Gauntlets, a loadout of 6 logs) | **+2.45% ± 0.00** | 96,175 → 98,550 | 96,726 → 99,070 |
| **Kay:** Grizzled Edge Gauntlets T1 → Bonekrusha Wristband | +0.23% ± 0.00 | 96,175 → 96,383 | 96,726 → 96,954 |
| Arcane (the owner's own): one Auxiliary Arm → an Eternal Xiranite Bracing Slab (Will 473 → 616, still WILL mode) | +0.45% ± 0.66 (noise) | +1.08% ± 0.74 | −0.04% ± 0.94 |
| Typhoeus's and Kay's together | **+2.67% ± 0.00** | 96,175 → 98,757 | 96,726 → 99,297 |
| All three | +3.12% ± 0.68 | 96,175 → 99,678 | 96,726 → 99,112 |

The ± 0.00 changes keep every press where it was (a stat change without
a timing change), so their seeds agree to the hundredth; Arcane's moves
her ultimate's timing and with it the fight. **Only gear to farm:**
Typhoeus's second Deep Rampart Comms and the Rift Trekker HVY Gauntlets
(+2.4%, both starts), then Kay's Bonekrusha Wristband (+0.2%: a
placeholder's). Liino keeps hers (the best alternative −0.06% ± 0.95).
The examples keep their gear: Typhoeus's is also the Perlica team's,
whose list hasn't been played with it. Marginal values on the list:
Typhoeus's main attribute +13.2% a line, DMG to Staggered +7.9%, Nature
DMG +7.3%; Arcane's Ultimate Gain Efficiency +3.76% ± 0.88 (her ultimate
energy is a bottleneck; 36% of it is lost at a full bar), then her
Will +2.5%; Liino's and Kay's efficiency lines are worth nothing (their
ultimates wait for their rules' Stagger conditions).

**Gear for a casual player** (round 71, 2026-12-19: `efsim gear-loop`,
player `casual`, docs/design/rules.md "The player model": a combo icon
noticed in about 1.2 s, the SP gauge then in about 3.6 s with 15% of its
moments missed at first, since 2026-12-24 as fast as an icon while no
combo is wanted, a corner bar mostly not watched; every
operator's gear varied from the whole game's gear, then the list
re-searched with it, until a round changed nothing; both starts, 4,410
runs in 20 min on 3 workers). It settled in two rounds on the same gear
as the round-61 table above, so the advice holds for a slower player
too:

| Operator | Wear | Instead of | Note |
|---|---|---|---|
| Typhoeus | Deep Rampart Armor, Comms ×2 + Rift Trekker HVY Gauntlets | Deep Rampart Gauntlets, Qingbo Bamboo Cutter | +2.33% ± 0.06 alone (6 seeds) |
| Arcane | the owner's (Eternal Xiranite Light Armor, Wraps, Auxiliary Arm ×2) | | tied: one Auxiliary Arm → Bracing Slab +0.26% ± 0.58; Bracing Slab ×2 + Rift Trekker Hands +0.17% ± 0.77 |
| Liino | the example's (LYNX Gauntlets T1, Slab ×2; Eternal Xiranite Light Armor) | | the logs' Eternal Xiranite loadouts −1.78% ± 0.64 |
| Kay | Frontiers Armor T1, Compressed Slab ×2 + Bonekrusha Wristband | Grizzled Edge Gauntlets T1 | +0.19% ± 0.01; the logs' Frontiers HVY loadout −3.62% ± 0.74 |

**What to farm:** the same as above, Typhoeus's second Deep Rampart
Comms and the Rift Trekker HVY Gauntlets first. The casual player also
gains from **one rule more at the end of the list: "SP at least 200:
Arcane's battle skill"** (a slow player lets SP sit at the cap 18% of
the fight; the rule spends it): +9.87% ± 1.12 on its own verification
seeds (32 from 2001). Gear and list together against the example's gear
and list, on 32 seeds from 3001 no choice was made on: 57,963 → 65,438
sustained DPS, **+12.90% ± 1.01** (full energy +14.39% ± 1.33, from zero
+11.39% ± 1.08). The rule is in both lists since round 98; the gear
isn't in the example. **The gain split** (32 seeds from 3001, both
starts' mean per seed; `tight` is the examples' precise player, 0.3 s ±
50% for every cue):

| Change against the example's gear and list | casual | tight |
|---|---|---|
| none | 57,963 | 94,959 |
| the gear alone (example list) | +2.60% ± 0.03 | +2.69% ± 0.02 |
| the new rule alone (example gear) | +10.08% ± 0.99 | −0.36% ± 0.55 (noise; from zero −1.37% ± 0.68) |
| both | +12.90% ± 1.01 | +2.25% ± 0.56 |

The gear is worth the same to both players; the rule is the casual
player's (it spends SP that a slow player lets sit at the cap) and costs
a precise player nothing beyond the noise. The casual player's team
plays 39% below the precise one's on the same gear and list, more than
the Si team's 21% (why was not followed; its list reads more gauge-class
cues, Typhoeus's hovering among them). Its one
cue a casual player watches badly is rule 6, Arcane's
ultimate gauge below half (a corner bar; dodging isn't modelled, so
looking at it costs nothing here).

Kay's Picnic Snacks and talent 2's waffles aren't eaten (kit assumption
`kay-pickups` `none`, the owner 2026-12-01: a pickup is a rare detour);
`all`, eating each as it lands, is the upper bound.

**Controlled operator: Typhoeus**, as in the Perlica team: her basic
attacks, most of them aerial shots while she hovers, deal about 70% of the
damage.

**Team order** matters only for combo icons that come up on the same
frame: no kit of this team reads team slots, but one press of the shared
combo key fires the oldest icon up, and icons that come up together fire
in team slot order unless the game's combo priority setting (the
scenario's `comboPriority`) orders them (in-game test
[126](../in-game-tests.md#test-126), round 55). Kay's and Arcane's combos
both light up on a Nature infliction, and Liino's on a teammate's
reaction, so their icons often come up together. tests/team-order.test.ts
checks every team order gives the same hits once the priority is kept.

The example sets no combo priority: the game's default, team slot order.
None of the 24 orders beat it in round 57 (not measured since).

## What to play

Typhoeus is the operator you control, whoever plays. Start with **Liino's
battle skill** (her stance). Then at every moment play the first of these
that applies and can start; when none does, Typhoeus's basic attacks.

### Which of the two lists?

**The casual one, if in doubt.** It is the easier of the two, and it deals
more for anyone who plays like the people in the logs or slower. DPS over
300 s, both starts, 128 seeds from 70001:

| Player | casual list | list for fast reactions |
|---|---|---|
| casual | **72,575** | 67,394 |
| as in the logs | **76,910** | 72,516 |
| everything in 0.3 s | 83,852 | **89,321** |
| rules, complexity | 11, 57 | 12, 66 |

The list for fast reactions is worth it only for someone who sees every sign
at once, gauges and buttons included, all fight long: then it is ahead by
12% at 0.1 s, 6% at 0.3 s and 1% at 0.6 s (32 seeds from 58001).

### With fast reactions

Two things to learn, then combos as they light up:

- **Liino sings, then Kay and Typhoeus.** Liino's ultimate the moment it's
  ready. Her song lasts about 15 s. In that time: Kay's ultimate, and, once
  Typhoeus stands on the ground and the enemy has Electrification,
  Typhoeus's ultimate and right behind it Kay's combo. You know the song by
  having just pressed it: her battle-skill button shows End Stance then, but
  also after her battle skill.
- **Kay's battle skill, then Arcane's ultimate.** When Kay has no weapon in
  hand, her battle skill; Arcane's ultimate, whichever part her button
  shows, while Kay holds at least two.

As a list, the first that applies:

1. Liino's ultimate when it's ready.
2. Arcane's combo when it lights up.
3. Liino's battle skill whenever her button shows it (never End Stance).
4. Arcane's ultimate when it's ready and Kay holds at least two weapons.
5. Kay's ultimate when it's ready and Liino is singing (her ultimate).
6. Typhoeus's combo when it lights up, in the air or on the ground.
7. Typhoeus's ultimate when it's ready, she is on the ground and the enemy
   has Electrification; Kay's combo right after it.
8. Kay's combo when it lights up.
9. Liino's combo when it lights up.
10. Kay's battle skill when she has no weapon in hand.
11. Typhoeus's battle skill when she is on the ground and her combo isn't
    lit.
12. Arcane's battle skill at 200 SP.

12 rules, about as hard as the list before (complexity 66, that one 68).

### For a casual player

Combos first, then ultimates, then battle skills. Nothing about the enemy
has to be watched: no Stagger bar, no inflictions.

**A combo that lights up**, at once:

1. **Typhoeus's: three presses as one movement.** Her combo, Arcane's battle
   skill, Arcane's combo. (If Arcane's combo isn't lit, leave it out.)
2. Arcane's, if it lights up by itself.
3. Kay's.
4. Liino's.

**An ultimate that is ready:**

5. **Liino's, and Kay's right behind it.** Kay's waits for Liino's.
6. Arcane's, whichever part her button shows.
7. Typhoeus's, when she has no Hunting Arrow left, in the air or on the ground.

**Otherwise a battle skill:**

8. Liino's whenever her button shows it (never End Stance).
9. Kay's when she has no weapon in hand.
10. Typhoeus's when she stands on the ground and has a Hunting Arrow.
11. Arcane's at 200 SP. Don't leave this one out: now and then nothing else
    applies any more, and the fight stalls with SP full.

For Typhoeus, then: without arrows her ultimate; with arrows, on the ground, her
battle skill.

#### One thing more: Typhoeus on the ground

The list above is the plain version, to play first. The stronger one has you
watch for one thing besides (round 123; both starts, 512 seeds from 300001, on
which nothing was chosen):

| What you watch for besides | Casual | As in the logs | If you react in 0.3 s | List |
|---|---|---|---|---|
| nothing: the version to play | **73,051** | 77,016 | 81,565 | [plain](../../examples/variants/typhoeus-arcane-liino-kay-casual.rules.json) |
| Typhoeus's ultimate only when she stands on the ground | 73,279 (+0.3% ± 0.2: not measurable) | 77,619 (**+0.8% ± 0.2**) | 83,980 (**+3.0% ± 0.1**) | [-stronger](../../examples/variants/typhoeus-arcane-liino-kay-casual-stronger.rules.json) |

So it is worth learning once the rest comes by itself; it pays the more, the faster
you react. (On 256 seeds from 200001 it was 1.1% ± 0.3 for the casual player.)
Arcane's combo when it lights up by itself (2) could go too, for 0.7% ± 0.2, but
"press every combo that lights up" is the easier habit.

**No press needs to be held back so that a combo lights up later.** A
trigger during a combo's cooldown is lost, so holding the press that caused
it until the combo is ready could seem worth it. For the four costliest
such pairs of each of four lists of this team and Perlica's (16 pairs, 8
seeds, both starts, round 98's lists) it never was: the best gained 1.0% ±
1.0, eight lost beyond the noise, up to 13.6% ± 1.8. Other pairs weren't
tried.

## Numbers

### The casual list

Of round 118, with Typhoeus's ultimate only on the ground. DPS over 300 s for the casual player (round 119's: an icon and,
while no combo is wanted, a gauge noticed at a glance), the mean of a full
and an empty start, 128 seeds from 70001 on which no list was chosen; ±
paired: 66,982 → **72,575, +8.4% ± 0.5** against the casual list before
(+9.4% ± 0.7 on 64 seeds from 80001).

**Why it gains.** Ultimates go off when they are ready instead of waiting
for a Stagger or an infliction: from full energy Typhoeus's 4.2 times a
fight for 2.5, Arcane's parts 12.3 for 7.5. Arcane's battle skill comes 23
times for 7. Typhoeus's comes 12 times for 27: the ones left out had no
Hunting Arrow (32 seeds from 10001).

**What each part is worth** (one rule changed at a time, 96 seeds from
67001, both starts, paired against the list):

| Change to the casual list | Casual player |
|---|---|
| no battle skill of Arcane's at 200 SP | −31.8% ± 2.5 (some fights stall) |
| Kay's battle skill at two weapons or fewer | −15.9% ± 0.5 |
| no battle skill of Liino's | −11.5% ± 0.4 |
| Kay's battle skill at one weapon or none | −5.7% ± 0.4 |
| Typhoeus's battle skill without looking at her arrows | −5.4% ± 0.5 |
| Typhoeus's battle skill also in the air | −3.6% ± 0.4 |
| Typhoeus's combo alone, no press behind it | −3.4% ± 0.5 |
| Typhoeus's ultimate whenever it's ready | −2.5% ± 0.4 |
| Typhoeus's combo and Arcane's battle skill, not Arcane's combo behind | −1.7% ± 0.5 |
| Typhoeus's ultimate also in the air | −1.1% ± 0.5 |
| Kay's ultimate whenever it's ready | −0.4% ± 0.5 (no difference) |
| ultimates before combos | 0.0% ± 0.2 (no difference) |

If the list is too much at first, press Typhoeus's ultimate whenever it's
ready: that costs least of what makes it easier.

**How it was found.** Eight searches from the casual list, the precise one,
one made worse on purpose and two shortened by hand, 43,000 lists in all, and
some 90 by hand. The best one found is 1.1% ahead of this list (73,397) but
harder: Liino's battle skill waits until Kay holds fewer than three weapons,
Kay's combo comes right behind Typhoeus's ultimate, and Arcane's ultimate
waits while Typhoeus's combo is lit. Not worth a second list.

### The precise list

DPS over 300 s for the precise player (0.3 s), the mean of a full
and an empty start, 128 seeds from 70001 on which no list was chosen;
± paired, against the precise list before (round 106's):

| List | Both starts | Full energy | From zero | Complexity |
|---|---|---|---|---|
| the precise one before | 81,715 | 81,979 | 81,451 | 68 |
| **the precise list** | **89,321 (+9.3% ± 0.3)** | 92,118 (+12.4% ± 0.4) | 86,523 (+6.2% ± 0.4) | 66 |

**Why it gains.** From full energy Liino's and Typhoeus's ultimates each
come about once more a fight (3.1 → 4.0 and 3.0 → 3.9 times), Kay's always
lands in Liino's song, and Arcane's comes 12.9 times instead of 10.2 (32
seeds). Typhoeus's basic attacks deal 65,073 DPS instead of 56,558 for it,
most of the gain; the song's Amp is behind 9,849 DPS instead of 6,713. From
zero only Arcane's ultimate comes more often (10.7 → 12.8), and the gain is
half as large.

**What each part is worth** (one rule changed at a time, 96 seeds from
54001, both starts, paired against the list):

| Change to the precise list | Precise player |
|---|---|
| Typhoeus's ultimate without waiting for Electrification | −8.8% ± 0.3 |
| Typhoeus's ultimate also in the air | −7.4% ± 0.3 |
| Kay's ultimate whenever it's ready | −5.7% ± 0.3 |
| Kay's ultimate while the enemy is Staggered, as before | −5.1% ± 0.3 |
| Liino's battle skill only below half Stagger, as before | −4.1% ± 0.4 |
| Arcane's ultimate whenever it's ready | −3.9% ± 0.4 |
| Liino's ultimate from 70% Stagger, as before | −3.3% ± 0.3 |
| no battle skill of Arcane's | −2.2% ± 0.3 |
| Kay's combo not right behind Typhoeus's ultimate | −1.9% ± 0.3 |
| Arcane's ultimate with a Nature infliction, as before | −1.4% ± 0.3 |
| Typhoeus's battle skill also while her combo is lit | −0.7% ± 0.2 |

Pressing Kay's ultimate straight after Liino's as one movement is easier to
remember but loses 4.2% ± 0.3 (96 seeds from 55001).

**How it was found.** Nine searches from five starts (the precise list, the
casual one, one made worse on purpose, one that presses every button as it
comes, and a plainer form made by hand), 72,000 lists in all, and some 35
by hand. The best one found plays 1.6% above this list with a rule more and
harder cues (91,105 against 89,681, 96 seeds from 53001).

## Who contributes what

`efsim rules --contribution --by-kind`, full energy, each player's own list;
casual 16 seeds from 1, precise 16 seeds from 10001
("credited": the damage an operator is responsible for, its buffs on the
others' hits included;
["The contribution report"](../design/rules.md#the-contribution-report-round-75)):

| Operator | casual: own hits | credited | precise: own hits | credited |
|---|---|---|---|---|
| Typhoeus | 74.6% | 38.1% | 76.7% | 36.9% |
| Liino | 4.2% | 21.8% | 4.0% | 25.3% |
| Arcane | 8.6% | 22.3% | 5.8% | 19.8% |
| Kay | 12.6% | 17.8% | 13.4% | 18.0% |

The team is three buffers around Typhoeus: her basic attacks are most of the
damage, and half of what her hits deal is her teammates'. Kay's own
damage is mostly the Arts Bursts her battle skill sets off.

SP: 14.5 a second for the precise player (Typhoeus's attacks 4.8 of it,
skills 2.3).

## Who to control

**Typhoeus.** Only the controlled operator gets her shots in the air, and
those are most of the damage. The casual player, both starts, 128 seeds from
70001; "own list": searched for that operator from Typhoeus's (one search
each, 2,000 to 5,900 lists; one more for Arcane from a list that presses
every button as it comes gave less, 56,338):

| Controlled | with the casual list | with an own list |
|---|---|---|
| **Typhoeus** | **72,575** | |
| Arcane | 57,975 (−20.1% ± 0.4) | 58,427 (−19.5% ± 0.4) |
| Kay | 53,025 (−26.9% ± 0.4) | 54,881 (−24.4% ± 0.4) |
| Liino | 37,008 (−49.0% ± 0.4) | 51,427 (−29.1% ± 0.4) |

If you'd rather play someone else, Arcane costs least, with the same list.
The own lists are in
[examples/variants/controlled](../../examples/variants/controlled/), apart
from the lists to play: they fail the example checks (Typhoeus's combo ends
the hovering of her own ultimate), so no test holds them to those.
The precise list isn't made for it: −74% with Arcane controlled (precise
player, 32 seeds from 52001).
