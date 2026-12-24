# Typhoeus, Arcane (WILL), Liino, Kay (the owner's team)

**In short** (round 106, 2026-12-23, the rules since that round: pressing a
combo uses its icon up): 63,877 DPS over 300 s to a casual player and
81,514 to one who reacts to everything in 0.3 s. Two lists that differ in
one thing, when to press Arcane's ultimate: [what to play](#what-to-play).
The numbers are lower than on this page before because the simulator had
let Kay's and Liino's combos be pressed twice for one icon
([by how much](#numbers)).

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

Typhoeus is the operator you control. Start with **Liino's battle skill**
(her stance). Then at every moment play the first of these that applies and
can start; when none does, Typhoeus's basic attacks.

1. **The second part of Arcane's ultimate** as soon as her button shows it
   (Gloompurge Arcana).
2. Liino's ultimate when it's ready and the enemy's Stagger bar is at least
   70% full.
3. Arcane's ultimate when it's ready, Typhoeus is hovering and the enemy
   has a Nature infliction.
4. Kay's ultimate when it's ready and the enemy is Staggered.
5. **Typhoeus's combo whenever it lights up**, in the air or on the ground.
6. Typhoeus's ultimate when it's ready and the enemy has Electrification.
7. Kay's combo when it lights up.
8. Liino's combo when it lights up.
9. Kay's battle skill when she has no weapon in hand.
10. Liino's battle skill when the enemy's Stagger bar is below half, if her
    button shows it (never End Stance).
11. Arcane's combo when it lights up.
12. Typhoeus's battle skill when she is on the ground.
13. Arcane's battle skill at 200 SP.

That is the casual list: 13 rules, complexity 68, the plainest of those
that were level. **A player with fast reactions** has one rule less
(complexity 59): rules 1 and 3 become **Arcane's ultimate, whichever part
her button shows, whenever the enemy has a Nature infliction**, in the
place of rule 3. Whether Typhoeus hovers no longer matters.

A casual player loses about 1% with that list, and a fast one 1.5% with
the casual list: either is a small price for one list to remember.

**No press needs to be held back so that a combo lights up later.** A
trigger during a combo's cooldown is lost, so holding the press that caused
it until the combo is ready could seem worth it. For the four costliest
such pairs of each of four lists of this team and Perlica's (16 pairs, 8
seeds, both starts) it never was: the best gained 1.0% ± 1.0, eight lost
beyond the noise, up to 13.6% ± 1.8. Other pairs weren't tried.

## Numbers

Sustained DPS over 300 s, the mean of a full and an empty start, 128 seeds
from 40001 on which no list was chosen; ± paired, against the precise list
before (round 98's) under the same rules:

| List | casual | full / from zero | precise (0.3 s) | full / from zero |
|---|---|---|---|---|
| the precise one before | 62,847 | 64,044 / 61,649 | 78,543 | 79,677 / 77,409 |
| **the casual list** (as before) | **63,877 (+1.6% ± 0.5)** | +0.9% ± 0.7 / +2.5% ± 0.8 | 80,345 (+2.3% ± 0.3) | +1.7% ± 0.4 / +3.0% ± 0.4 |
| **the precise list** | 63,566 (+1.1% ± 0.6) | +0.9% ± 0.7 / +1.4% ± 0.8 | **81,514 (+3.8% ± 0.2)** | +2.3% ± 0.4 / +5.3% ± 0.3 |

**What the rule cost.** Until round 106 a pressed combo's icon stayed up,
so a player quick enough could press it again. On the same seeds the lists
of round 98 had played 65,518 (casual) and 86,716 (precise) that way: 2.5%
and 9.4% too much. With the precise one, Kay's combo was pressed 42 times a
fight then and 31 times under the rule, Liino's 12 and 8.

The search under the casual player kept nothing. The precise list is the
casual one with rules 1 and 3 made one, the plainest of those that
were level at the top, by the search and by hand. Letting Arcane's battle skill light
Kay's combo early was tried in several forms: it loses 3 to 10% to the
precise player and is worth nothing to the casual one.

## Who contributes what

`efsim rules --contribution --by-kind`, 8 seeds from 10001, full energy
("credited": the damage an operator is responsible for, its buffs on the
others' hits included;
["The contribution report"](../design/rules.md#the-contribution-report-round-75)):

| Operator | casual: own hits | credited | precise: own hits | credited |
|---|---|---|---|---|
| Typhoeus | 78.1% | 42.3% | 75.5% | 39.0% |
| Liino | 3.9% | 21.5% | 4.2% | 22.4% |
| Arcane | 6.2% | 18.6% | 5.8% | 19.4% |
| Kay | 11.8% | 17.6% | 14.4% | 19.1% |

The team is three buffers around Typhoeus: her basic attacks are 73% of the
casual player's damage, and nearly half of what her hits deal is her
teammates'. Kay's own damage is mostly the Arts Bursts her battle skill
sets off.

SP: 13.8 a second for the casual player (Typhoeus's attacks 5.1 of it,
skills 1.5).
