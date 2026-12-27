<!-- scripts/team-pages.ts wrote each number with a comment behind it, from typhoeus-arcane-liino-kay.forms; code at 9b606fdf with uncommitted changes; seeds 512 from 400001, 256 from 31001, 128 from 400001, 128 from 31001, 32 from 500001; made of lists=3585bcaabc builds=f4bc3cc95b player=459e0d3fa6 kits=4c26ed3b2f core=62018dcb15 -->
# Typhoeus, Arcane (WILL), Liino, Kay (the owner's team)

**In short** (round 151, 2026-12-27; the lists are round 144's and before, searched again). For a casual player
[plain rules](#for-a-casual-player), 73,027<!--casual casual--> DPS over 300 s: combos as they
light up, Liino's and Kay's ultimates once the enemy's Stagger bar is about three
quarters full, the rest as it is ready. For a player who reacts to everything in 0.3 s
[another](#with-fast-reactions), 92,411<!--fast tight--> DPS.
[Worth farming](#gear-what-to-farm-next): three pieces, two for Typhoeus and one for
Arcane, +4.4%<!--casual.gear-new/casual casual--> together.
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
the logs' loadouts and EndfieldHub's);
Arcane is the owner's build (WILL mode: Intellect 472.44 / Will 473.50,
both accessories' Intellect line at 0).

| Slot | Operator | Weapon | Gear | From |
|---|---|---|---|---|
| 1 | Typhoeus | Umbra of Frigid Eventide | Deep Rampart Armor, Gauntlets, Comms; Qingbo Bamboo Cutter | `efsim gear` (the Perlica team's page) |
| 2 | Arcane | Type 42: Solemn Phalanx | Eternal Xiranite Light Armor, Wraps, Auxiliary Arm ×2 | the owner's |
| 3 | Liino | Bedazzling Night Debut | LYNX Gauntlets T1, LYNX Slab ×2; Eternal Xiranite Light Armor | `efsim gear` (the Perlica team's page) |
| 4 | Kay | Sweet Deal | Frontiers Armor T1, Frontiers Compressed Slab ×2; Grizzled Edge Gauntlets T1 | a placeholder: `efsim gear --rules` (2026-11-28, +3.55% ± 0.70 over the logs' common Frontiers HVY + Hot Work Power Bank loadout) |

### Gear: what to farm next

Asked of `efsim gear-loop` for the casual player in round 144: every operator's gear
varied over the whole game's, then the list searched again on what it found. Two changes
pay, whoever plays, and the list stays the same with them. One change at a time, each
player with their own list, 256 seeds from 31001:

| Change | Casual player | At 0.3 s |
|---|---|---|
| **Typhoeus:** a second Deep Rampart Comms and Rift Trekker HVY Gauntlets, for the Qingbo Bamboo Cutter and the Deep Rampart Gauntlets | **+2.4% ± 0.0<!--casual.gear-typhoeus/casual casual-->** | **+2.6% ± 0.0<!--fast.gear-typhoeus/fast tight-->** |
| **Arcane:** an Eternal Xiranite Bracing Slab for one of the two Auxiliary Arms | **+1.9% ± 0.3<!--casual.gear-arcane/casual casual-->** | **+1.2% ± 0.1<!--fast.gear-arcane/fast tight-->** |
| Typhoeus: only a LYNX Slab for the Qingbo Bamboo Cutter | +1.6% ± 0.0<!--casual.gear-lynx/casual casual--> | +1.7% ± 0.0<!--fast.gear-lynx/fast tight--> |
| Kay: Bonekrusha Wristband for the Grizzled Edge Gauntlets | +0.1% ± 0.0<!--casual.gear-kay/casual casual--> | +0.1% ± 0.0<!--fast.gear-kay/fast tight--> |
| **the first two together** | **+4.4% ± 0.3<!--casual.gear-new/casual casual-->** | **+3.8% ± 0.1<!--fast.gear-new/fast tight-->** |

- **Arcane's one piece first**: for the effort nothing gives more. Their mode stays WILL
  (Will 473 → 616). Not both Arms: a second Bracing Slab adds nothing.
- **Typhoeus's two pieces belong together.** The second Comms alone gains nothing. The LYNX
  Slab is the short way with one piece, not a step on the way to the two.
- **Kay's Wristband and Liino's gear: leave them.** The best other gear for Liino loses 1.8%.
- **Arcane in INT mode** (the logs' Hot Work gear) is 2 to 5% behind beside Kay, its rules
  changed to suit it too. Beside Perlica it is another matter
  ([there](typhoeus-arcane-liino-perlica.md#gear-what-to-farm-next)).

What can be seen: a change that leaves every press where it was, as Typhoeus's does, shows to
a hundredth of a percent. One that moves the fight, as Arcane's does, from about half a
percent on. The examples keep the gear of the table above. Only Arcane's is known to be the owner's: what Typhoeus gains is against gear we chose for her.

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
(every number on this page from here on is of these lists):

| Player | casual list | [-stronger](#one-thing-more-typhoeus-waits-too) | list for fast reactions |
|---|---|---|---|
| casual | 73,027<!--casual casual--> | **74,067<!--stronger casual-->** | 69,411<!--fast casual--> |
| as in the logs | 77,026<!--casual logs--> | **78,629<!--stronger logs-->** | 74,347<!--fast logs--> |
| everything in 0.3 s | 82,346<!--casual tight--> | 85,206<!--stronger tight--> | **92,411<!--fast tight-->** |
| complexity | 53<!--casual complexity--> | 59<!--stronger complexity--> | 73<!--fast complexity--> |

The list for fast reactions is worth it only for someone who sees every sign at
once, all fight long: then it is ahead of the casual one by +12.1%<!--fast/casual 0.1--> at 0.1 s,
+12.2%<!--fast/casual tight--> at 0.3 s and +5.3%<!--fast/casual 0.6--> at 0.6 s (0.1 and 0.6 s: 128 of the seeds).

### For a casual player

[The list](../../examples/variants/typhoeus-arcane-liino-kay-casual.rules.json).
Combos first, then ultimates, then battle skills. The one thing to watch on the
enemy is the Stagger bar.

1. **A combo lights up: press it**, at once, whoever's it is. The key fires the oldest icon
   first, so there is nothing to choose. Behind **Typhoeus's** go two more presses, three
   as one movement: her combo, Arcane's battle skill, Arcane's combo. (If Arcane's combo
   isn't lit, leave it out.)

**An ultimate that is ready:**

2. **Liino's, and Kay's right behind it**, once the enemy's Stagger bar is about
   three quarters full or the enemy is Staggered. Kay's always waits for Liino's.
3. Arcane's, whichever part the button shows.
4. Typhoeus's, when she has no Hunting Arrow left, in the air or on the ground.

**Otherwise a battle skill:**

5. Liino's whenever her button shows it (never End Stance).
6. Kay's when she has no weapon in hand.
7. Typhoeus's when she has 4 Hunting Arrows.
8. Arcane's at 250 SP. Don't leave this one out: now and then nothing else
   applies any more, and the fight stalls with SP full.

For Typhoeus, then: without arrows her ultimate, with four her battle skill. There is
no opener.

**The bar needn't be read exactly** (256 seeds from 31001):

| Liino's ultimate waits for a bar of | at once | 60% | 65% | 70% | 75% | 80% | 90% |
|---|---|---|---|---|---|---|---|
| against the list | −1.8% ± 0.3<!--casual.L-when-ready/casual casual--> | −0.7% ± 0.3<!--casual.bar-60/casual casual--> | 0.0% ± 0.2<!--casual.bar-65/casual casual--> | 0 | +0.1% ± 0.2<!--casual.bar-75/casual casual--> | −0.3% ± 0.3<!--casual.bar-80/casual casual--> | −2.3% ± 0.3<!--casual.bar-90/casual casual--> |

#### One thing more: Typhoeus waits too

The list above is the plain version, to play first.
[The stronger one](../../examples/variants/typhoeus-arcane-liino-kay-casual-stronger.rules.json)
has Typhoeus's ultimate wait for the same Stagger bar, and until she stands on the
ground: **+1.4% ± 0.2<!--stronger/casual casual-->** for a casual player, +2.1% ± 0.2<!--stronger/casual logs--> as in the logs,
+3.5% ± 0.2<!--stronger/casual tight--> at 0.3 s. Here too 60% to 80% will do.

### With fast reactions

[The list](../../examples/typhoeus-arcane-liino-kay.rules.json) (round 144). Start with
**Liino's battle skill**. Then:

- **A combo lights up: press it**, at once, whoever's it is. Behind Typhoeus's goes
  Arcane's battle skill, one movement.
- **Liino sings, then Kay, then Typhoeus.** Liino's ultimate when it's ready and
  Typhoeus has an arrow left. The song lasts about 15 s. In it Kay's ultimate, some 3 s
  after Liino's, and Typhoeus shoots her arrows. Once she has none and stands on the ground
  (some 10 s after Liino's), her ultimate, with Arcane's combo right behind it if it is lit.
- **Arcane's ultimate with Nature on the enemy**, whichever part the button shows.

As a list, the first that applies:

1. A combo lights up: press it, Typhoeus's with **Arcane's battle skill right after**. The
   key fires the oldest icon first, so there is nothing to choose.
2. Kay has no weapon in hand and Liino's stance is running (from her battle skill, not
   her ultimate): Kay's battle skill.
3. Typhoeus has 4 Hunting Arrows: her battle skill.
4. Liino's ultimate is ready and Typhoeus has a Hunting Arrow: press it.
5. Arcane's ultimate is ready and the enemy has a Nature infliction: press it.
6. Typhoeus's ultimate is ready, Liino sings, and Typhoeus stands on the ground without
   arrows: press it, then Arcane's combo.
7. Liino's battle skill whenever her button shows it (never End Stance).
8. Kay's ultimate is ready and Liino sings: press it.
9. SP reaches 300: Arcane's battle skill.

You know the song by having just pressed it: Liino's button shows End Stance then, but also
after her battle skill.

**New against the list before** (round 126's): Kay's ultimate goes when the song is on, not
in one movement with Liino's; Arcane's combo no longer belongs behind Typhoeus's combo but
behind her ultimate; every combo comes before everything else, Kay's too; and Typhoeus's
battle skill goes by one number, 4 arrows.

**No press needs to be held back so that a combo lights up later.** A
trigger during a combo's cooldown is lost, so holding the press that caused
it until the combo is ready could seem worth it. For the four costliest
such pairs of each of four lists of this team and Perlica's (16 pairs, 8
seeds, both starts, round 98's lists) it never was: the best gained 1.0% ±
1.0, eight lost beyond the noise, up to 13.6% ± 1.8. Other pairs weren't
tried.

## Numbers

### The new lists against the ones before

DPS over 300 s, both starts, 512 seeds from 400001. **The one for fast reactions**: 90,841<!--fast-old tight-->
before round 144, now **92,411<!--fast tight-->**, **+1.7% ± 0.1<!--fast/fast-old tight-->**, for 73<!--fast complexity--> points of complexity
instead of 68<!--fast-old complexity-->. It is for fast reactions only: the casual player gets −2.6% ± 0.2<!--fast/fast-old casual-->
from the change.

**The casual lists play as they did.** Three searches from nothing (round 144) ended 7 to 8%
short of the plain one, two from the list itself found nothing better, nor did some twenty forms
by hand. Three searches of the casual lists and three of the fast one in round 151, after the rules that
a combo can't be pressed on some frames of its operator's own skills and that Typhoeus's battle
skill can't be pressed in the air, found nothing either (0.2% at most).

By start, the casual list plays 75,454<!--casual casual full--> from full energy and 70,600<!--casual casual zero--> from zero, the
one for fast reactions 95,616<!--fast tight full--> and 89,206<!--fast tight zero-->.

### What each part is worth

One rule changed at a time, both starts, paired against the list. The casual list
for the casual player, 256 seeds from 31001:

| Change to the casual list | Casual player |
|---|---|
| Typhoeus's combo alone, no press behind it | −5.4% ± 0.3<!--casual.T-combo-alone/casual casual--> |
| no battle skill of Arcane's at 250 SP | −25.2% ± 1.2<!--casual.no-arcane-battle/casual casual--> (some fights stall) |
| no battle skill of Liino's | −15.7% ± 0.3<!--casual.no-liino-battle/casual casual--> |
| Typhoeus's battle skill whenever she is on the ground, arrows or not | −5.5% ± 0.3<!--casual.tb-no-arrows/casual casual--> |
| Kay's battle skill at one weapon or none | −6.4% ± 0.3<!--casual.kay-1weapon/casual casual--> |
| Liino's and Kay's ultimates without waiting for the bar | −1.8% ± 0.3<!--casual.L-when-ready/casual casual--> |
| Arcane's battle skill at 200 SP / at 300 SP | −2.3% ± 0.3<!--casual.arcane200/casual casual--> / −0.9% ± 0.3<!--casual.arcane300/casual casual--> |
| Typhoeus's ultimate whenever it's ready | −1.7% ± 0.3<!--casual.T-when-ready/casual casual--> |
| Kay's ultimate whenever it's ready | −1.4% ± 0.2<!--casual.kay-when-ready/casual casual--> |
| ultimates before combos | 0.0% ± 0.1<!--casual.ults-first/casual casual--> |
| Arcane's combo only behind Typhoeus's | −0.3% ± 0.2<!--casual.no-arcane-combo-alone/casual casual--> |

The list for fast reactions at 0.3 s, 128 seeds from 31001:

| Change to the list for fast reactions | At 0.3 s |
|---|---|
| Liino's ultimate from a 70% Stagger bar, as in the casual list | −4.7% ± 0.2<!--fast.L-70/fast tight--> |
| Kay's battle skill in the song too | −6.8% ± 0.1<!--fast.kay-any-stance/fast tight--> |
| no battle skill of Arcane's at 300 SP | −3.6% ± 0.7<!--fast.no-arcane-300/fast tight--> (some fights stall, a slower player's more often) |
| Typhoeus's ultimate also outside the song | −2.8% ± 0.1<!--fast.T-not-in-song/fast tight--> |
| Kay's ultimate right behind Liino's, one movement | −2.6% ± 0.2<!--fast.kay-behind-liino/fast tight--> |
| Typhoeus's ultimate also in the air | −3.0% ± 0.2<!--fast.T-air/fast tight--> |
| Arcane's ultimate whenever it's ready | −1.8% ± 0.1<!--fast.arcane-when-ready/fast tight--> |
| Arcane's battle skill at 250 SP | −2.5% ± 0.1<!--fast.arcane-250/fast tight--> |
| Liino's ultimate without looking at Typhoeus's arrows | −0.7% ± 0.1<!--fast.L-when-ready/fast tight--> |
| no Arcane combo behind Typhoeus's ultimate | −0.3% ± 0.1<!--fast.T-alone/fast tight--> |
| no battle skill of Liino's at the start | −0.7% ± 0.1<!--fast.no-opener/fast tight--> |

**How the fast one was found** (round 144). Three searches from the list before found nothing
better, one from nothing ended 4.7% short. What it can't try is Kay's ultimate as a
rule of its own instead of right behind Liino's. Put in by hand that gave 1.1%, and two
searches from there gave this list and one 1% behind it.

## Who contributes what

`efsim rules --contribution`, both starts, each player's own list, 32 seeds from
500001 ("credited": the damage an operator is responsible for, its buffs on the
others' hits included;
["The contribution report"](../design/rules.md#the-contribution-report-round-75)):

| Operator | casual: own hits | credited | fast: own hits | credited |
|---|---|---|---|---|
| Typhoeus | 75.4%<!--casual casual Typhoeus own--> | 38.6%<!--casual casual Typhoeus credited--> | 76.4%<!--fast tight Typhoeus own--> | 35.7%<!--fast tight Typhoeus credited--> |
| Liino | 3.5%<!--casual casual Liino own--> | 20.5%<!--casual casual Liino credited--> | 3.7%<!--fast tight Liino own--> | 24.1%<!--fast tight Liino credited--> |
| Arcane | 8.4%<!--casual casual Arcane own--> | 22.9%<!--casual casual Arcane credited--> | 7.5%<!--fast tight Arcane own--> | 22.8%<!--fast tight Arcane credited--> |
| Kay | 12.7%<!--casual casual Kay own--> | 18.0%<!--casual casual Kay credited--> | 12.3%<!--fast tight Kay own--> | 17.3%<!--fast tight Kay credited--> |

The team is three buffers around Typhoeus: her basic attacks are about 70% of the
damage, and half of what her hits deal is her teammates'. Kay's own
damage is mostly the Arts Bursts her battle skill sets off (7% of the team's).

SP: 14.0<!--casual casual SP--> a second for the casual player and 14.4<!--fast tight SP--> for the fast one.

## Who to control

**Typhoeus.** Only the controlled operator gets her shots in the air, and
those are most of the damage. The casual player with the casual list, both
starts, 128 seeds from 400001: Arcane −17.8% ± 0.4<!--casual.arcane-controlled/casual casual-->, Kay −24.8% ± 0.4<!--casual.kay-controlled/casual casual-->, Liino
−50.1% ± 0.4<!--casual.liino-controlled/casual casual-->. If you'd rather play someone else, Arcane costs least, with the
same list.

Lists searched for each of them in round 118, before the rule, are in
[examples/variants/controlled](../../examples/variants/controlled/). They are no
better any more for Arcane and Kay (round 126); Liino got −31.3% ± 0.4 with hers. They
fail the example checks (Typhoeus's combo ends the hovering of her own ultimate), so
they are kept apart from the lists to play.
