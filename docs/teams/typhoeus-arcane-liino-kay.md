<!-- scripts/team-pages.ts wrote each number with a comment behind it, from typhoeus-arcane-liino-kay.forms; code at 807e94c0; seeds 512 from 400001, 128 from 400001, 256 from 31001, 128 from 31001, 32 from 500001; made of lists=207f436495 builds=3abc1d92d3 player=459e0d3fa6 kits=5f269d8bf5 core=3250d206f4 -->
# Typhoeus, Arcane (WILL), Liino, Kay (the owner's team)

**In short** (round 126, 2026-12-25): new lists, made for one ultimate at a time.
For a casual player [11 plain rules](#for-a-casual-player), 74,527<!--casual casual--> DPS over
300 s; one of them is new to learn, Liino's and Kay's ultimates wait until the
enemy's Stagger bar is about three quarters full. For a player who reacts to
everything in 0.3 s [another](#with-fast-reactions), 93,452<!--fast tight--> DPS.
Control Typhoeus. Kay's gear is a placeholder.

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

Typhoeus is the operator you control, whoever plays. At every moment play the
first of these that applies and can start; when none does, Typhoeus's basic
attacks. One ultimate at a time: while an operator's ultimate is shown, no other
one can be pressed.

### Which of the lists?

**The casual one, if in doubt.** It is the easiest, and it deals more for anyone
who plays like the people in the logs or slower. DPS over 300 s, the mean of a
full and an empty start, 512 seeds from 400001 on which nothing was chosen
(round 126; every number on this page from here on is of these lists):

| Player | casual list | [-stronger](#one-thing-more-typhoeus-waits-too) | list for fast reactions |
|---|---|---|---|
| casual | 74,527<!--casual casual--> | **75,633<!--stronger casual-->** | 72,496<!--fast casual--> |
| as in the logs | 78,419<!--casual logs--> | **80,461<!--stronger logs-->** | 77,474<!--fast logs--> |
| everything in 0.3 s | 82,805<!--casual tight--> | 85,632<!--stronger tight--> | **93,452<!--fast tight-->** |
| rules, complexity | 11<!--casual rules-->, 56<!--casual complexity--> | 11<!--stronger rules-->, 62<!--stronger complexity--> | 11<!--fast rules-->, 68<!--fast complexity--> |

The list for fast reactions is worth it only for someone who sees every sign at
once, all fight long: then it is ahead of the casual one by +16.0%<!--fast/casual 0.1--> at 0.1 s,
+12.9%<!--fast/casual tight--> at 0.3 s and +6.6%<!--fast/casual 0.6--> at 0.6 s (0.1 and 0.6 s: 128 of the seeds).

### For a casual player

[The list](../../examples/variants/typhoeus-arcane-liino-kay-casual.rules.json).
Combos first, then ultimates, then battle skills. The one thing to watch on the
enemy is the Stagger bar.

**A combo that lights up**, at once:

1. **Typhoeus's: three presses as one movement.** Her combo, Arcane's battle
   skill, Arcane's combo. (If Arcane's combo isn't lit, leave it out.)
2. Arcane's, if it lights up by itself.
3. Kay's.
4. Liino's.

**An ultimate that is ready:**

5. **Liino's, and Kay's right behind it**, once the enemy's Stagger bar is about
   three quarters full or the enemy is Staggered. Kay's always waits for Liino's.
6. Arcane's, whichever part her button shows.
7. Typhoeus's, when she has no Hunting Arrow left, in the air or on the ground.

**Otherwise a battle skill:**

8. Liino's whenever her button shows it (never End Stance).
9. Kay's when she has no weapon in hand.
10. Typhoeus's when she stands on the ground and has a Hunting Arrow.
11. Arcane's at 250 SP. Don't leave this one out: now and then nothing else
    applies any more, and the fight stalls with SP full.

For Typhoeus, then: without arrows her ultimate; with arrows, on the ground, her
battle skill. There is no opener.

**New against the list before** (round 123's): the two ultimates wait for the
Stagger bar (5), and Arcane's battle skill waits for 250 SP, not 200 (11).

**The bar needn't be read exactly** (256 seeds from 31001):

| Liino's ultimate waits for a bar of | at once | 60% | 65% | 70% | 75% | 80% | 90% |
|---|---|---|---|---|---|---|---|
| against the list | −2.1% ± 0.3<!--casual.L-when-ready/casual casual--> | −0.5% ± 0.2<!--casual.bar-60/casual casual--> | −0.3% ± 0.3<!--casual.bar-65/casual casual--> | 0 | −0.4% ± 0.2<!--casual.bar-75/casual casual--> | −0.2% ± 0.3<!--casual.bar-80/casual casual--> | −1.5% ± 0.3<!--casual.bar-90/casual casual--> |

#### One thing more: Typhoeus waits too

The list above is the plain version, to play first.
[The stronger one](../../examples/variants/typhoeus-arcane-liino-kay-casual-stronger.rules.json)
has Typhoeus's ultimate wait for the same Stagger bar, and until she stands on the
ground: **+1.5% ± 0.2<!--stronger/casual casual-->** for a casual player, +2.6% ± 0.2<!--stronger/casual logs--> as in the logs,
+3.4% ± 0.2<!--stronger/casual tight--> at 0.3 s. Here too 60% to 80% will do.

### With fast reactions

[The list](../../examples/typhoeus-arcane-liino-kay.rules.json). Start with
**Liino's battle skill**. Then two things to learn, and combos as they light up:

- **Liino sings, then Kay, then Typhoeus.** Liino's ultimate when it's ready
  and Typhoeus has an arrow left, Kay's right behind it. Her song lasts about
  15 s. In that time Typhoeus shoots her arrows, and once she has none and
  stands on the ground, her ultimate. You know the song by having just pressed
  it: Liino's button shows End Stance then, but also after her battle skill.
- **Arcane's ultimate with Nature on the enemy.** Whichever part her button
  shows.

As a list, the first that applies:

1. Typhoeus's combo when it lights up, then Arcane's battle skill, then Arcane's
   combo, as one movement.
2. Arcane's combo when it lights up by itself.
3. Kay's battle skill when she has no weapon in hand and Liino's stance (from her
   battle skill, not her ultimate) is running.
4. Liino's combo when it lights up.
5. Liino's ultimate when it's ready and Typhoeus has a Hunting Arrow; Kay's right
   behind it.
6. Arcane's ultimate when it's ready and the enemy has a Nature infliction.
7. Typhoeus's ultimate when it's ready, Liino sings, and Typhoeus stands on the
   ground without arrows.
8. Kay's combo when it lights up.
9. Liino's battle skill whenever her button shows it (never End Stance).
10. Typhoeus's battle skill when she is on the ground and has a Hunting Arrow.
11. Arcane's battle skill at 300 SP.

**No press needs to be held back so that a combo lights up later.** A
trigger during a combo's cooldown is lost, so holding the press that caused
it until the combo is ready could seem worth it. For the four costliest
such pairs of each of four lists of this team and Perlica's (16 pairs, 8
seeds, both starts, round 98's lists) it never was: the best gained 1.0% ±
1.0, eight lost beyond the noise, up to 13.6% ± 1.8. Other pairs weren't
tried.

## Numbers

### The new lists against the ones before

Since round 124 an ultimate waits until another operator's is over. The lists of
before were made when they could overlap. DPS over 300 s, both starts, the same
512 seeds from 400001, each list with the player it is for:

| List | the list before | the new list | the new one against it |
|---|---|---|---|
| casual | 72,199<!--casual-old casual--> | **74,527<!--casual casual-->** | **+3.2% ± 0.2<!--casual/casual-old casual-->** |
| casual, -stronger | 72,439<!--stronger-old casual--> | **75,633<!--stronger casual-->** | **+4.4% ± 0.2<!--stronger/stronger-old casual-->** |
| fast reactions | 87,533<!--fast-old tight--> | **93,452<!--fast tight-->** | **+6.8% ± 0.2<!--fast/fast-old tight-->** |

By start, the casual list plays 77,063<!--casual casual full--> from full energy and 71,990<!--casual casual zero--> from zero, the
one for fast reactions 95,309<!--fast tight full--> and 91,594<!--fast tight zero-->.

**Why the casual list gains.** The ultimates come as often as before, but later:
45% of Typhoeus's damage now falls on a Staggered enemy, before 35 to 39%.

**Why the fast one gains.** Arcane's ultimate comes more often (3.0 presses a
minute instead of 2.4 from full energy), her combo too (3.2 instead of 2.4), and
from zero 60% of what Typhoeus's ultimate deals falls on a Staggered enemy,
before 42%.

### What each part is worth

One rule changed at a time, both starts, paired against the list. The casual list
for the casual player, 256 seeds from 31001:

| Change to the casual list | Casual player |
|---|---|
| Typhoeus's combo alone, no press behind it | −6.2% ± 0.3<!--casual.T-combo-alone/casual casual--> |
| no battle skill of Arcane's at 250 SP | −26.6% ± 1.2<!--casual.no-arcane-battle/casual casual--> (some fights stall) |
| no battle skill of Liino's | −15.8% ± 0.3<!--casual.no-liino-battle/casual casual--> |
| Typhoeus's battle skill without looking at her arrows | −5.3% ± 0.3<!--casual.tb-no-arrows/casual casual--> |
| Kay's battle skill at one weapon or none | −6.2% ± 0.3<!--casual.kay-1weapon/casual casual--> |
| Typhoeus's battle skill also in the air | −4.2% ± 0.3<!--casual.tb-air/casual casual--> |
| Liino's and Kay's ultimates without waiting for the bar | −2.1% ± 0.3<!--casual.L-when-ready/casual casual--> |
| Arcane's battle skill at 200 SP / at 300 SP | −1.8% ± 0.3<!--casual.arcane200/casual casual--> / −0.9% ± 0.3<!--casual.arcane300/casual casual--> |
| Typhoeus's ultimate whenever it's ready | −2.2% ± 0.2<!--casual.T-when-ready/casual casual--> |
| Kay's ultimate whenever it's ready | −1.5% ± 0.3<!--casual.kay-when-ready/casual casual--> |
| ultimates before combos | 0.0% ± 0.1<!--casual.ults-first/casual casual--> |
| Arcane's combo only behind Typhoeus's | −0.1% ± 0.2<!--casual.no-arcane-combo-alone/casual casual--> |

The list for fast reactions at 0.3 s, 128 seeds from 31001:

| Change to the list for fast reactions | At 0.3 s |
|---|---|
| Kay's battle skill in the song too | −6.7% ± 0.3<!--fast.kay-any-stance/fast tight--> |
| Liino's ultimate from a 70% Stagger bar, as in the casual list | −6.3% ± 0.2<!--fast.L-70/fast tight--> |
| Arcane's ultimate whenever it's ready | −3.0% ± 0.3<!--fast.arcane-when-ready/fast tight--> |
| Typhoeus's ultimate also outside the song | −3.2% ± 0.2<!--fast.T-not-in-song/fast tight--> |
| Liino's ultimate without looking at Typhoeus's arrows | −3.1% ± 0.3<!--fast.L-when-ready/fast tight--> |
| Arcane's battle skill at 250 SP | −2.2% ± 0.2<!--fast.arcane-250/fast tight--> |
| no battle skill of Liino's at the start | −1.9% ± 0.3<!--fast.no-opener/fast tight--> |
| no battle skill of Arcane's at 300 SP | −1.7% ± 0.3<!--fast.no-arcane-300/fast tight--> (and slower players' fights stall) |
| Typhoeus's ultimate also in the air | −1.4% ± 0.2<!--fast.T-air/fast tight--> |
| Kay's ultimate later in the song | +0.1% ± 0.2<!--fast.kay-later-in-song/fast tight--> |

**How they were found.** Eight searches (round 126), four for the casual player
and four for the fast one, from the lists there were, from one player's list
for the other and from forms made by hand with an answer to the new rule: about
67,000 lists in all, and some 100 by hand. The last search for each player, from
the best list there was, found nothing better.

*A known error in these numbers* (round 129, not yet closed): a skill pressed on the first
frame of a skill that forbids it, inside a combo's slow-down, still goes through. It
moves them by at most about 0.4%.

## Who contributes what

`efsim rules --contribution`, both starts, each player's own list, 32 seeds from
500001 ("credited": the damage an operator is responsible for, its buffs on the
others' hits included;
["The contribution report"](../design/rules.md#the-contribution-report-round-75)):

| Operator | casual: own hits | credited | fast: own hits | credited |
|---|---|---|---|---|
| Typhoeus | 75.7%<!--casual casual Typhoeus own--> | 39.0%<!--casual casual Typhoeus credited--> | 76.6%<!--fast tight Typhoeus own--> | 35.9%<!--fast tight Typhoeus credited--> |
| Liino | 3.4%<!--casual casual Liino own--> | 20.2%<!--casual casual Liino credited--> | 3.5%<!--fast tight Liino own--> | 23.9%<!--fast tight Liino credited--> |
| Arcane | 8.2%<!--casual casual Arcane own--> | 22.8%<!--casual casual Arcane credited--> | 7.7%<!--fast tight Arcane own--> | 23.1%<!--fast tight Arcane credited--> |
| Kay | 12.6%<!--casual casual Kay own--> | 18.0%<!--casual casual Kay credited--> | 12.2%<!--fast tight Kay own--> | 17.2%<!--fast tight Kay credited--> |

The team is three buffers around Typhoeus: her basic attacks are about 70% of the
damage, and half of what her hits deal is her teammates'. Kay's own
damage is mostly the Arts Bursts her battle skill sets off (7% of the team's).

SP: 14.1<!--casual casual SP--> a second for the casual player and 14.4<!--fast tight SP--> for the fast one.

## Who to control

**Typhoeus.** Only the controlled operator gets her shots in the air, and
those are most of the damage. The casual player with the casual list, both
starts, 128 seeds from 400001: Arcane −18.8% ± 0.4<!--casual.arcane-controlled/casual casual-->, Kay −26.5% ± 0.4<!--casual.kay-controlled/casual casual-->, Liino
−51.7% ± 0.4<!--casual.liino-controlled/casual casual-->. If you'd rather play someone else, Arcane costs least, with the
same list.

Lists searched for each of them in round 118, before the rule, are in
[examples/variants/controlled](../../examples/variants/controlled/). They are no
better any more for Arcane and Kay (round 126); Liino got −31.3% ± 0.4 with hers. They
fail the example checks (Typhoeus's combo ends the hovering of her own ultimate), so
they are kept apart from the lists to play.
