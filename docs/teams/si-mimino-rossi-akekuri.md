<!-- scripts/team-pages.ts wrote each number with a comment behind it, from si-mimino-rossi-akekuri.forms; code at 568ad0b7; seeds 512 from 400001, 128 from 400001, 256 from 31001, 128 from 31001, 32 from 500001; made of lists=7b5e34f6ad builds=483d9a5065 player=b4c416fd1a kits=ee1c09cfc9 core=62018dcb15 -->
# Si, Mimino, Rossi, Akekuri (the owner's team, 2026-12-21)

**In short** (round 151, 2026-12-27): new casual lists, and a new one for fast reactions
beside Mimino. For a casual player [8 rules beside Mimino](#with-mimino), 68,426<!--mimino casual--> DPS over
300 s, and [9 beside Gilberta](#with-gilberta), 80,644<!--gilberta casual--> (+17.9%<!--gilberta/mimino casual-->). For a player who
reacts to everything in 0.3 s lists of their own, 89,682<!--mimino-fast tight--> beside
[Mimino](#if-you-react-fast-beside-mimino) and 96,867<!--gilberta-fast tight--> beside
[Gilberta](#if-you-react-fast-beside-gilberta), where there are also [six plain
rules](#the-plain-one-six-rules) for fast reactions.

The team the owner plays now (game 1.7), Akekuri in the
Endministrator's place ([the old team's page](si-mimino-rossi-endmin.md)
has the sweep that found her, round 80). Rhodagn Lv90, 300 s, with full
ultimate energy at the start and from zero. Files:
[si-mimino-rossi-akekuri.scenario.json](../../examples/si-mimino-rossi-akekuri.scenario.json),
its [-zero](../../examples/si-mimino-rossi-akekuri-zero.scenario.json)
companion (no timeline rotation: the rule list plays the team),
and two rule lists:
[-casual](../../examples/variants/si-mimino-rossi-akekuri-casual.rules.json)
for a person,
[si-mimino-rossi-akekuri.rules.json](../../examples/si-mimino-rossi-akekuri.rules.json)
for the precise player (the example the tests play).

**Mimino is P5 with her weapon at full dupes** (the owner: so is every 5-star of
theirs, operator and weapon). Until 2026-12-25 the files had her at P0 and Star of
Tomorrow at 9/9/4. P5 is worth +1.55% ± 0.52 to the casual list and +2.15% ± 0.19 to
the precise one (128 seeds, before round 124's rule on ultimates); the weapon at 9/9/4
would cost today's lists −3.1% ± 0.0<!--mimino.weapon-4/mimino casual--> (casual) and −3.3% ± 0.0<!--mimino-fast.weapon-4/mimino-fast tight--> (fast).

**New gear is worth 4 to 6% more** to a casual player:
[five pieces, the same for both teams](#what-to-farm).

**Control Si.** [Who else costs what](#who-to-control).

**Gilberta in Mimino's place** is worth
[+17.9%<!--gilberta/mimino casual--> casually and +8.0%<!--gilberta-fast/mimino-fast tight--> played precisely](#is-mimino-the-best-for-her-slot),
+18.5%<!--gilberta-found/mimino-fast tight--> precisely with [a list that waits for the owner's word](#if-you-react-fast-beside-gilberta).

> Some sections are older, and say so: the order in which to farm the gear, the
> lists searched for another operator controlled, and the reasons behind
> [the sweep of 26 operators](#the-sweep-of-26-operators-round-151).

## Builds

Level 90, promotion 4, weapons at level 90, all gear fully upgraded.

| Slot | Operator | Potential | Skills | Weapon | Gear |
|---|---|---|---|---|---|
| 1 | Si | P0 | 12/12/12/12 | Jade Vessel 9/9/4 | Type 50 Yinglung Soft Armor, Beacon ×2, Rift Trekker Gloves |
| 2 | Mimino | P5 | 9/12/12/12 | Star of Tomorrow 9/9/9 | Eternal Xiranite Light Armor, HVY Gauntlets, Bracing Slab, Pulser Labs Armor Slab |
| 3 | Rossi | P0 | 12/12/12/12 | Lupine Scarlet 9/9/5 | MI Security Armor T1, Gloves T1, Scope T1, Type 50 Yinglung Radar T1 |
| 4 | Akekuri | P5 | 12/12/12/12 | Thermite Cutter 9/9/5 | Frontiers Protection Suit, Fiber Gloves T1, Extra O2 Tube T1, Redeemer Seal |

All four wear what the owner reported (2026-12-20, Akekuri's pieces
confirmed on 2026-12-22).

**Slot 1** matters: Si's ultimate cuts its operator's combo cooldown, and with
Akekuri (Heat) there Si's battle skill inflicts Heat instead of Cryo. What that comes to:
["Who to control"](#who-to-control). The game's combo priority
setting (24 orders, 12 seeds): none beats the team order.

## What to play

At every moment, play the first of these that applies and can start; when
none does, Si's basic attacks (Si is the operator you control). Two ideas
carry the team, whoever is in the fourth slot:

- **Rossi's ultimate goes where it hits hardest.** Beside Mimino that is right behind
  Si's and Akekuri's ultimates; beside Gilberta it is her field.

- **SP is Si's first, then Rossi's.** Si's button tells which: it offers the
  battle skill, press it; it shows Initial Stroke, the SP is Rossi's. At 200 SP it is
  Rossi's too, whatever the button shows: SP must not spill.

### With Mimino

[The list](../../examples/variants/si-mimino-rossi-akekuri-casual.rules.json)
(round 151), the same in today's gear and in [the advised one](#what-to-farm).
Two units:

- **The big window: Si's ultimate, then Akekuri's, then Rossi's**, one after the
  other as each cinematic ends; one that isn't ready is left out.
- **Akekuri's combo, then Mimino's battle skill**, one movement. That is the
  only time Mimino's battle skill is pressed, whatever it shows.

At every moment the first of these that applies and can start; else Si's
basic attacks:

1. A combo lights up: press it. Mimino's, Rossi's (both parts), Si's, and
   Akekuri's with **Mimino's battle skill right after it**. Don't press
   Akekuri's combo while she fires her flares: it ends her ultimate early. (If it
   happens to a casual player, nothing is lost.)
2. Si's ultimate is ready **and Si's combo is on cooldown**: **the big window**.
   If Si's combo is still to come, wait for it, press it, then the window: Si's
   ultimate cuts the cooldown of Si's combo, and a combo that is ready gets nothing
   from that. Akekuri's and Rossi's ultimates go only here, behind Si's; if one
   isn't ready then, it waits for the next window.
3. Mimino's ultimate is ready: press it.
4. Si's button offers the battle skill: press it.
5. It shows Initial Stroke, or SP is at 200: Rossi's battle skill.

Never pressed: Akekuri's battle skill, Si's Initial and Final Stroke. No
opener: from empty bars the combos and battle skills carry the start.

**New against the list before:** the window waits for Si's combo, no longer for
Akekuri's ultimate; and the 200 SP are in the list. +2.7% ± 0.3<!--mimino/mimino-old casual--> for a casual player,
+1.8% ± 0.3<!--mimino/mimino-stronger-old casual--> on the stronger list there was, which it replaces too. It is a list for casual
play: for a player who sees everything in 0.3 s it is −4.0% ± 0.2<!--mimino/mimino-old tight--> against the old one.

*What it is worth.* 68,426<!--mimino casual--> DPS for a casual player, both starts, 512 seeds
from 400001 on which nothing was chosen.

*What each part is worth* (one thing changed at a time, casual, 256 seeds from 31001):

| Change | Casual player |
|---|---|
| Rossi's battle skill at every 100 SP | −7.8% ± 0.5<!--mimino.rossi-battle-every-100/mimino casual--> |
| no battle skill of Mimino's | −7.7% ± 0.4<!--mimino.no-mimino-battle/mimino casual--> |
| no ultimate of Mimino's | −5.3% ± 0.4<!--mimino.no-mimino-ult/mimino casual--> |
| Akekuri's before Si's | −3.5% ± 0.4<!--mimino.akekuri-first/mimino casual--> |
| the window not waiting for Si's combo | −1.9% ± 0.4<!--mimino.si-ult-ready/mimino casual--> |
| Akekuri's and Rossi's ultimates each when it's ready | −2.0% ± 0.4<!--mimino.each-when-ready/mimino casual--> |
| no battle skill of Rossi's at 200 SP | −1.0% ± 0.4<!--mimino.no-200/mimino casual--> |
| the window waiting for Akekuri's ultimate too | +0.6% ± 0.3<!--mimino.wait-for-akekuri/mimino casual--> |
| Rossi's not at once, but any time in Akekuri's ultimate | −2.0% ± 0.4<!--mimino.rossi-not-behind/mimino casual--> |
| ultimates before combos | +0.1% ± 0.2<!--mimino.ults-first/mimino casual--> |
| Akekuri's combo also during her ultimate | +1.1% ± 0.3<!--mimino.akekuri-combo-in-her-ult/mimino casual--> |

*Is there a better one?* Seven searches from five starts (round 151): one ended on a
list with one condition more, worth nothing measurable, the others behind it.

### If you react fast, beside Mimino

[The list](../../examples/si-mimino-rossi-akekuri.rules.json) (round 151), 9 rules. **The
window doesn't wait**: as soon as Si's ultimate is ready, Si's, Akekuri's and Rossi's,
those that are ready. The rest is one sign on the enemy, **is it Staggered?**

- **Not Staggered: Rossi's battle skill**, at every 100 SP, whatever Si's button shows.
- **Staggered: Si's battle skill when the button offers it.** While it shows Initial
  Stroke, Rossi's, but **save the SP if Akekuri's ultimate is ready**, unless Si's combo
  is lit.

As a list, the first that applies; else Si's basic attacks. The combo key fires the combo that lit up first, so the combo lines aren't an order
among combos: a line's place says only which other presses go before it.

1. Mimino's combo.
2. The enemy isn't Staggered: Rossi's battle skill.
3. Rossi's combo (both parts).
4. Si's combo.
5. Si's button shows Initial Stroke, and Akekuri's ultimate isn't ready or Si's combo is
   lit: Rossi's battle skill.
6. Akekuri's combo, then Mimino's battle skill.
7. Mimino's ultimate.
8. Si's ultimate is ready: Si's, then Akekuri's, then Rossi's.
9. Si's button offers the battle skill: press it.

Against the list before it is +1.3% ± 0.1<!--mimino-fast/mimino-fast-old tight--> and a little plainer: no half bar to watch, no
Vulnerable to count.

| You notice everything in | 0.1 s | 0.2 s | 0.3 s | 0.45 s | 0.6 s | as in the logs | casual |
|---|---|---|---|---|---|---|---|
| this list | 89,995<!--mimino-fast 0.1--> | 89,951<!--mimino-fast 0.2--> | **89,682<!--mimino-fast tight-->** | 88,061<!--mimino-fast 0.45--> | 85,111<!--mimino-fast 0.6--> | 68,245<!--mimino-fast logs--> | 64,175<!--mimino-fast casual--> |
| the casual list | 85,457<!--mimino 0.1--> | 82,771<!--mimino 0.2--> | 80,783<!--mimino tight--> | 81,454<!--mimino 0.45--> | 80,987<!--mimino 0.6--> | 73,656<!--mimino logs--> | 68,426<!--mimino casual--> |

So it is for someone who sees every sign at once; a casual player deals less with it than
with the casual list, and sometimes cuts Akekuri's ultimate short.

*What each part is worth* (at 0.3 s, 128 seeds from 31001):

| Change | At 0.3 s |
|---|---|
| Rossi's battle skill not before the others outside a Stagger (rule 2) | −7.7% ± 0.5<!--mimino-fast.no-rossi-outside/mimino-fast tight--> |
| … only while the bar is below 50% / below 80% | −6.3% ± 0.4<!--mimino-fast.stg50/mimino-fast tight--> / −5.0% ± 0.4<!--mimino-fast.stg80/mimino-fast tight--> |
| not saving SP while Akekuri's ultimate is ready (rule 5) | −2.1% ± 0.3<!--mimino-fast.no-saving/mimino-fast tight--> |
| Akekuri's combo waiting for the end of her ultimate | 0.0% ± 0.0<!--mimino-fast.ake-waits/mimino-fast tight--> |
| Akekuri's combo without Mimino's battle skill | −15.0% ± 0.3<!--mimino-fast.no-mimino-battle/mimino-fast tight--> |
| no ultimate of Mimino's | −6.4% ± 0.2<!--mimino-fast.no-mimino-ult/mimino-fast tight--> |
| Si's window only on a Staggered enemy | −6.6% ± 0.2<!--mimino-fast.ult-staggered/mimino-fast tight--> |
| the three ultimates each when it's ready | −25.0% ± 0.3<!--mimino-fast.each-when-ready/mimino-fast tight--> |

It needs today's gear; in the advised one
[another list](#a-list-of-its-own-mimino-precise) is the one to play.

*How it was found.* Four searches, two from the list before and two from a better one
of round 147; three end on this list or within 2% behind it. Judged at reactions of 0.2 to 0.45 s
on seeds no search saw.

### With Gilberta

[The list](../../examples/variants/si-gilberta-rossi-akekuri.rules.json) (round 151),
the same in today's gear and in [the advised one](#what-to-farm). Two units:

- **Rossi's finish: Rossi's battle skill, Gilberta's ultimate, Rossi's ultimate**,
  one movement. Gilberta's field makes the enemy take more Arts damage, and Rossi's
  ultimate is what it is for; the battle skill before them still lands in it.
- **SP: Si first, then Rossi.** Si's battle skill whenever the button offers
  it. Once it shows Initial Stroke instead, Rossi's battle skill with all the
  SP there is. At 200 SP Rossi's in any case.

At every moment the first of these that applies and can start; else Si's
basic attacks:

1. A combo lights up: press it. Gilberta's, Rossi's (both parts), Si's and
   Akekuri's. Don't press Akekuri's combo while she fires her flares: it ends
   her ultimate early. (If it happens to a casual player, nothing is lost.)
2. Akekuri's ultimate is ready: press it. Si's the same.
3. Gilberta's ultimate is ready and Si's button shows Initial Stroke: **Rossi's finish**.
   Rossi's ultimate is nearly always ready by then; if not, it is left out.
4. Si's button offers the battle skill: press it.
5. It shows Initial Stroke, or SP is at 200: Rossi's battle skill.

Never pressed: the battle skills of Gilberta and Akekuri, Si's Initial and
Final Stroke. There is no opener and nothing to wait for: with full bars the
ultimates go off by themselves in the first seconds, from empty bars the
combos and battle skills carry the start. Only one ultimate can be shown at a
time: press the next as soon as the one before is over.

*What it is worth.* 80,644<!--gilberta casual--> DPS for a casual player (both starts, 512 seeds from
400001 on which nothing was chosen): +7.5% ± 0.3<!--gilberta/gilberta-old casual--> on the list before (as in the
logs +5.6% ± 0.3<!--gilberta/gilberta-old logs-->) and +4.8% ± 0.3<!--gilberta/gilberta-stronger-old casual--> on the stronger one there was, which it
replaces too. **New:** the finish begins with Rossi's battle skill, waits for Si's
battle skill to be out instead of for Rossi's bar and combo, and the 200 SP are in the list.

*What each part is worth* (one thing changed at a time, casual, 256 seeds from 31001):

| Change | Casual player |
|---|---|
| no ultimate of Gilberta's | −26.8% ± 0.3<!--gilberta.no-gil-ult/gilberta casual--> |
| no ultimate of Si's | −8.2% ± 0.4<!--gilberta.no-si-ult/gilberta casual--> |
| no ultimate of Akekuri's | −9.4% ± 0.4<!--gilberta.no-ake-ult/gilberta casual--> |
| Gilberta's and Rossi's ultimates each as soon as it is ready | −9.1% ± 0.4<!--gilberta.gil-when-ready/gilberta casual--> |
| the finish waiting for Rossi's ultimate too | −6.1% ± 0.3<!--gilberta.finish-both-ready/gilberta casual--> |
| the finish whatever Si's button shows | −2.4% ± 0.3<!--gilberta.finish-whatever-si-shows/gilberta casual--> |
| no battle skill of Rossi's before the two ultimates | −7.4% ± 0.4<!--gilberta.no-battle-in-finish/gilberta casual--> |
| the finish waiting while Rossi's combo is lit | +0.1% ± 0.2<!--gilberta.finish-after-combo/gilberta casual--> |
| no battle skill of Rossi's at 200 SP | −2.6% ± 0.4<!--gilberta.no-200/gilberta casual--> |
| Rossi's battle skill at every 100 SP | −5.0% ± 0.4<!--gilberta.rossi-every-100/gilberta casual--> |
| Si's ultimate only together with Akekuri's, the habit beside Mimino | −0.7% ± 0.4<!--gilberta.si-with-ake/gilberta casual--> |
| the finish before the other two ultimates | 0.0% ± 0.0<!--gilberta.finish-first/gilberta casual--> |
| ultimates before combos | −1.2% ± 0.2<!--gilberta.ults-before-combos/gilberta casual--> |
| Akekuri's combo also during her ultimate | −0.1% ± 0.3<!--gilberta.ake-in-her-ult/gilberta casual--> |

*Is there a better one?* Nine searches from six starts (round 151): the best three end
within 1% of each other, this one the easiest of them.

### If you react fast, beside Gilberta

[The list](../../examples/variants/si-gilberta-rossi-akekuri-precise-stronger.rules.json)
(round 126): 11 rules, no opener. If that is too much at first, there is
[a plain one of six](#the-plain-one-six-rules), and since round 149's rule it is only
about 1% behind. **A better one is found and waits for the owner's word**:
[this list](../../scripts/probes/planning/found-round-151/si-gilberta-rossi-akekuri-precise.rules.json)
deals 106,246<!--gilberta-found tight--> at 0.3 s (+9.7% ± 0.2<!--gilberta-found/gilberta-fast tight--> on this one, +11.0% ± 0.2<!--gilberta-found/gilberta-plain tight--> on the plain one)
and is easier than this one (complexity 45<!--gilberta-found complexity-->). Here Rossi's finish is Gilberta's
ultimate, then Rossi's. What comes on top of the casual list:

- **Gilberta's combo lights up and you have 150 SP: Akekuri's battle skill first,
  then Gilberta's combo.** It is the only time Akekuri's battle skill is
  pressed. Its Heat on the enemy lights Rossi's combo once more.
- **Si's ultimate only while the enemy is Staggered.**
- **Akekuri's ultimate once Gilberta's ultimate gauge is half full.** Anywhere
  from 45% to 60% is the same; at 40% it costs 2 to 4%, from 65% on 6 to 10%.
- **Rossi's finish waits while Rossi's combo is lit**: the combo first.
- **At 250 SP Rossi's battle skill too**, whatever Si's button shows.

As a list, the first that applies; else Si's basic attacks. The combo key fires the combo that lit up first, so the combo lines aren't an order
among combos: a line's place says only which other presses go before it.

1. Gilberta's combo is lit and you have 150 SP: Akekuri's battle skill.
2. Gilberta's combo.
3. 250 SP: Rossi's battle skill.
4. Si's combo.
5. Si's button offers the battle skill: press it.
6. Akekuri's combo.
7. Akekuri's ultimate, with Gilberta's gauge at half or more.
8. Si's ultimate, on a Staggered enemy.
9. Rossi's combo (both parts).
10. Gilberta's and Rossi's ultimates are both ready: Gilberta's, then Rossi's.
11. Si's button shows Initial Stroke: Rossi's battle skill.

*Who it is for.* DPS, both starts, 128 seeds from 400001 (0.3 s, the logs' and the
casual player: 512):

| You notice everything in | 0.1 s | 0.2 s | 0.3 s | 0.45 s | 0.6 s | as in the logs | casual |
|---|---|---|---|---|---|---|---|
| this list | 94,256<!--gilberta-fast 0.1--> | 94,820<!--gilberta-fast 0.2--> | **96,867<!--gilberta-fast tight-->** | 94,480<!--gilberta-fast 0.45--> | 93,228<!--gilberta-fast 0.6--> | 81,723<!--gilberta-fast logs--> | 75,779<!--gilberta-fast casual--> |
| [the plain one](#the-plain-one-six-rules) | 94,956<!--gilberta-plain 0.1--> | 94,805<!--gilberta-plain 0.2--> | 95,686<!--gilberta-plain tight--> | 95,785<!--gilberta-plain 0.45--> | 94,065<!--gilberta-plain 0.6--> | 77,534<!--gilberta-plain logs--> | 71,727<!--gilberta-plain casual--> |
| the casual list | 92,168<!--gilberta 0.1--> | 90,753<!--gilberta 0.2--> | 91,818<!--gilberta tight--> | 91,789<!--gilberta 0.45--> | 91,297<!--gilberta 0.6--> | 85,582<!--gilberta logs--> | 80,644<!--gilberta casual--> |

The casual list deals more for a casual player (this one −6.0%<!--gilberta-fast/gilberta casual--> against it) and as in
the logs. Round 149's rule cost this list 4%, most of what it was ahead of the plain one.

*What each part is worth* (at 0.3 s, 128 seeds from 31001):

| Change | At 0.3 s |
|---|---|
| Akekuri's battle skill after Gilberta's combo, not before it | −8.0% ± 0.4<!--gilberta-fast.akekuri-battle-after/gilberta-fast tight--> |
| Gilberta's ultimate as soon as it is ready | −8.5% ± 0.5<!--gilberta-fast.gil-when-ready/gilberta-fast tight--> |
| Si's ultimate as soon as it is ready | −3.4% ± 0.3<!--gilberta-fast.si-ult-when-ready/gilberta-fast tight--> |
| no battle skill of Rossi's at 250 SP | −2.2% ± 0.3<!--gilberta-fast.no-rossi-250/gilberta-fast tight--> |
| no battle skill of Akekuri's | −4.0% ± 0.4<!--gilberta-fast.no-akekuri-battle/gilberta-fast tight--> |
| Akekuri's ultimate as soon as it is ready | −3.1% ± 0.3<!--gilberta-fast.akekuri-ult-when-ready/gilberta-fast tight--> |
| Akekuri's battle skill at 100 SP already | −0.9% ± 0.3<!--gilberta-fast.akekuri-battle-100/gilberta-fast tight--> |
| the finish over Rossi's combo | −0.7% ± 0.2<!--gilberta-fast.finish-over-combo/gilberta-fast tight--> |

*Why Gilberta's ultimate first, then Rossi's.* Two ultimates can't be shown at once. With Rossi's
first, Gilberta's has to wait until it is over: Gilberta's came 3.6 times a fight instead of 10
(round 126), and the field lay under less than half of what Rossi's ultimate deals. What this list
adds to that is that Rossi's ultimate falls into the Stagger and into Si's ultimate, which waits
for that Stagger.

*How it was found.* By searches in round 126; five more in round 151 found nothing better than the
list that waits for the owner's word, two of them ending on it.

#### The plain one: six rules

[This list](../../examples/variants/si-gilberta-rossi-akekuri-precise.rules.json)
is easier than the other two beside Gilberta (complexity 40<!--gilberta-plain complexity-->, the one above
61<!--gilberta-fast complexity-->, the casual one 50<!--gilberta complexity-->) and deals +4.2% ± 0.2<!--gilberta-plain/gilberta tight--> more than
the casual list to a player who notices everything in 0.3 s, +3.0% ± 0.3<!--gilberta-plain/gilberta 0.6--> more at 0.6 s.
Against the list above it is −1.2% ± 0.2<!--gilberta-plain/gilberta-fast tight--> at 0.3 s and +0.9% ± 0.4<!--gilberta-plain/gilberta-fast 0.6--> at 0.6 s. Nothing
in it asks for an SP count, an ultimate gauge or the enemy's state:

1. A combo is lit: press the combo key, whoever's it is (Rossi's both parts).
2. Akekuri's ultimate is ready: Akekuri's, then Si's.
3. Gilberta's ultimate is ready: Gilberta's, then Rossi's.
4. Si's ultimate, when it is ready.
5. Si has no Artful Intent up: Si's battle skill.
6. Artful Intent is up: Rossi's battle skill.

Combos fire in the order they lit up, so there is nothing to choose among them, and
one that isn't pressed holds up all the later ones. That is also why Akekuri's is
pressed during her own ultimate here, although it ends her flares early: waiting for
their end gains nothing.

So SP is never saved: Si's battle skill, Rossi's, Si's, Rossi's, as fast as it comes
in. That is also why it is **not for a casual player** (−11.1% ± 0.3<!--gilberta-plain/gilberta casual--> against the casual
list, −9.4% ± 0.2<!--gilberta-plain/gilberta logs--> as in the logs): whoever notices late that the SP is there loses
the rhythm it lives on.

| Change | At 0.3 s |
|---|---|
| Rossi's battle skill only from 150 SP | −11.9% ± 0.3<!--gilberta-plain.from-150/gilberta-plain tight--> |
| Si's ultimate only after Akekuri's | −8.2% ± 0.4<!--gilberta-plain.si-ult-with-akekuri/gilberta-plain tight--> |
| Rossi's ultimate not tied to Gilberta's | −9.6% ± 0.4<!--gilberta-plain.rossi-ult-alone/gilberta-plain tight--> |
| Akekuri's ultimate without Si's right after | −1.8% ± 0.3<!--gilberta-plain.akekuri-ult-alone/gilberta-plain tight--> |

## What to farm

The pieces are round 104's (2026-12-23), the casual numbers played again in
round 118 with its lists. Five pieces, for both teams and for casual and
precise play:

| Who | Off | On |
|---|---|---|
| Rossi | Type 50 Yinglung Radar T1 | **LYNX Slab** (MI Security stays complete) |
| Si | all four (the Type 50 Yinglung set goes) | **AIC Fieldwork Plate, Hands, Machete + LYNX Slab** (the AIC Fieldwork set) |

So two LYNX Slabs. Mimino, Gilberta and Akekuri keep what they wear. With
every piece fully artificed (both starts, 512 seeds from 400001, today's lists):

| Team | Player | Today | New gear, the same list | New gear, its own list |
|---|---|---|---|---|
| Gilberta | casual | 80,644<!--gilberta casual--> | **84,277<!--gilberta-geared casual--> (+4.5% ± 0.3<!--gilberta-geared/gilberta casual-->)** | |
| Gilberta | between the two (`logs`) | 85,582<!--gilberta logs--> | **89,497<!--gilberta-geared logs--> (+4.6% ± 0.2<!--gilberta-geared/gilberta logs-->)** | |
| Gilberta | precise | 96,867<!--gilberta-fast tight--> | **100,369<!--gilberta-geared-fast tight--> (+3.6% ± 0.1<!--gilberta-geared-fast/gilberta-fast tight-->)** | |
| Mimino | casual | 68,426<!--mimino casual--> | **72,263<!--mimino-geared casual--> (+5.6% ± 0.3<!--mimino-geared/mimino casual-->)** | |
| Mimino | between the two (`logs`) | 73,656<!--mimino logs--> | **77,641<!--mimino-geared logs--> (+5.4% ± 0.3<!--mimino-geared/mimino logs-->)** | |
| Mimino | precise | 89,682<!--mimino-fast tight--> | it needs its own | **[92,135<!--mimino-geared-fast tight-->](#a-list-of-its-own-mimino-precise) (+2.7% ± 0.1<!--mimino-geared-fast/mimino-fast tight-->)** |

### In which order (casual)

| # | Do this | With Gilberta, in all | With Mimino, in all |
|---|---|---|---|
| 1 | Rossi: LYNX Slab for the Radar T1, once artificed | +2.5% | +3.6% |
| 2 | Si: AIC Fieldwork Machete **and** LYNX Slab for the two Beacons, together | +2.7% | +3.6% |
| 3 | Si: AIC Fieldwork Plate for the Soft Armor | +3.1% ± 0.4 | +3.5% ± 0.3 |
| 4 | Si: AIC Fieldwork Hands for the Rift Trekker Gloves (completes the set) | +5.2% ± 0.4 | +5.5% ± 0.3 |

(256 seeds from 130001, the same list in every step; round 118's lists, before round
124's rule, not measured since.)

- **Rossi's slab is the best single piece**, and Si's four pay only
  together: steps 2 and 3 gain next to nothing by themselves. The Machete
  alone loses 2.3%, the slab alone 1.3% (round 104), so keep the first of
  them in the bag until the other is there. Putting Si's four on in one go
  is just as good.
- **Artifice Rossi's slab before swapping.** With Mimino it beats the full
  Radar even bare (+1.6% casual, +1.4% precise) and gains about 0.9% a
  level. With Gilberta it is level bare for a casual player (+0.1%), and
  for a precise one it loses 1.4% bare and 0.5% at level 1, and is ahead
  from level 2 (+0.5%). Start with its last line, main attribute %: that
  one carries nearly all of the gain.
- **Played precisely, the same order.** With Mimino: +4.1%, +3.3%, +7.6%
  with the new rotation from step 3 on, +10.4% (with the lists of before
  round 118; the steps between weren't played again). So wait with step 2 for
  the Plate. With Gilberta, whose precise rotation stays: +1.4%, +1.7%,
  +1.8%, +3.4%.

### A list of its own: Mimino, precise

For the advised gear only, round 126
([the list](../../examples/variants/si-mimino-rossi-akekuri-new-gear-precise.rules.json)),
+4.4% ± 0.1<!--mimino-geared-fast/mimino-geared-fast-old tight--> on the one before at 0.3 s and half as complicated (49<!--mimino-geared-fast complexity--> points instead of 93<!--mimino-geared-fast-old complexity-->).
Open with **Mimino's battle skill**. Then the first that applies; else Si's basic attacks:

1. **Si's and Akekuri's ultimates are both ready: Si's, Akekuri's, Rossi's**, as in the
   casual list.
2. Mimino's combo, Mimino's ultimate, Rossi's combo (both parts), Si's combo, in this
   order.
3. Si's battle skill when the button offers it, from 150 SP, but **not while the
   Stagger bar is between 30 and 50%**.
4. Rossi's battle skill while Si's button shows Initial Stroke, and at 250 SP whatever
   it shows.
5. Akekuri's combo, then Mimino's battle skill.

| You notice everything in | 0.1 s | 0.2 s | 0.3 s | 0.45 s | 0.6 s |
|---|---|---|---|---|---|
| this list | 92,597<!--mimino-geared-fast 0.1--> | 92,085<!--mimino-geared-fast 0.2--> | 92,135<!--mimino-geared-fast tight--> | 91,475<!--mimino-geared-fast 0.45--> | 91,039<!--mimino-geared-fast 0.6--> |
| the casual list | 83,059<!--mimino-geared 0.1--> | 82,325<!--mimino-geared 0.2--> | 81,592<!--mimino-geared tight--> | 80,866<!--mimino-geared 0.45--> | 80,550<!--mimino-geared 0.6--> |

### Why these

- **The owner's idea, ultimates together, holds with Mimino**, in both gears,
  and not with Gilberta: her field does for Rossi's ultimate what Si's Amp
  does beside Mimino, and Rossi's bar fills faster than Si's there (34 s
  against 47 s, round 104), so waiting costs casts. **It would pay with every bar
  as fast as Rossi's**: with some three lines of Ultimate Gain Efficiency
  each on Si and Akekuri for nothing, all four together deal +12.7% ± 0.8 casually
  and +5.6% ± 0.4 at 0.3 s (2026-12-25). Gear can't do it: Akekuri already wears the
  most efficiency that keeps Frontiers, and the best real gear for a list that waits
  stays 5% (casual) and 9% (fast) behind the best for one that doesn't.
- **Only beside Gilberta, and only casually**, is another set better on Si:
  MI Security Overalls, Hands PPE and Armband with the LYNX Slab, +2.6% ± 0.5
  over the advised one. For the six fast rules it is 4.2% behind, beside Mimino 4.1%.
- **Si's set** gives Ultimate Gain Efficiency (28% → 46%, gear and set) and
  damage: the AIC Fieldwork set's 20% DMG and the lines.
- **The gear to farm stays**: `efsim gear-loop`, from today's gear, ended on
  gear only 1.2% ± 0.6 (Gilberta casual) and 0.6% ± 0.1 (Mimino precise)
  ahead of it with the same list (before round 106's rule).
- **The slab** wins by its main attribute %: without that line it would be
  6 to 10% behind the Radar (round 104). With it every seed's fight has the same
  presses at the same frames; the hits just deal more.
- **The other set of round 104** (Si in AIC Fieldwork Gloves, 2 Embers and
  Redeemer Armor), then 1.5% ahead for Gilberta with that round's list, is
  1.5% behind the one above with today's casually, and level for `logs` (128
  seeds from 70001). Nothing speaks for it any more.
- **Little or nothing** (round 104), tried beside other gear on Si: Gilberta's Eternal
  Xiranite Light Armor and Hot Work Gauntlets T1 (each alone within the
  noise, both together about +0.6%), Mimino's Eternal Xiranite Heavy Slab
  and Type 50 Yinglung Radar (both together about +0.5%).
- **How it was found.** Each change alone, whole-team combinations and the
  half-finished states, from the game's T4 pieces, all fully artificed
  (scripts/probes/gear). Si's set was picked out of six on 256 seeds from
  110001, as the one near the best in all four cases, before round 106's
  rule; the first table's seeds took part in no choice.

The scenarios:
[Gilberta](../../examples/variants/si-gilberta-rossi-akekuri-new-gear.scenario.json),
[Mimino](../../examples/variants/si-mimino-rossi-akekuri-new-gear.scenario.json).

## Numbers

### The new lists against the ones before

Since round 149 a combo can't be pressed on some frames of its operator's own skills;
the lists of before (round 126's) were made without that rule. DPS over 300 s, both
starts, the same 512 seeds from 400001, each list with the player it is for, all under
today's rules:

| Beside | List | the list before | the new list | the new one against it |
|---|---|---|---|---|
| Gilberta | casual | 75,044<!--gilberta-old casual--> | **80,644<!--gilberta casual-->** | **+7.5% ± 0.3<!--gilberta/gilberta-old casual-->** |
| Gilberta | casual, the stronger one | 76,954<!--gilberta-stronger-old casual--> | the same | +4.8% ± 0.3<!--gilberta/gilberta-stronger-old casual--> |
| Mimino | casual | 66,636<!--mimino-old casual--> | **68,426<!--mimino casual-->** | **+2.7% ± 0.3<!--mimino/mimino-old casual-->** |
| Mimino | casual, the stronger one | 67,229<!--mimino-stronger-old casual--> | the same | +1.8% ± 0.3<!--mimino/mimino-stronger-old casual--> |
| Mimino | fast reactions | 88,530<!--mimino-fast-old tight--> | **89,682<!--mimino-fast tight-->** | +1.3% ± 0.1<!--mimino-fast/mimino-fast-old tight--> |

By start (full / from zero): Gilberta casual 83,028<!--gilberta casual full--> / 78,260<!--gilberta casual zero-->, fast
98,390<!--gilberta-fast tight full--> / 95,343<!--gilberta-fast tight zero-->; Mimino casual 70,362<!--mimino casual full--> / 66,490<!--mimino casual zero-->, fast
92,270<!--mimino-fast tight full--> / 87,094<!--mimino-fast tight zero-->.

The precise player reacts to everything in about 0.3 s; the casual player
(docs/design/rules.md "The player model") notices a combo icon in about
1.2 s and an ultimate in about 2.6 s. All lists pass the example checks.

## Who to control

**Si, or Akekuri if you like that better.** Both starts, 128 seeds from 400001, each with Si's list:

| Controlled | Gilberta, casual | Gilberta, fast | Mimino, casual | Mimino, fast |
|---|---|---|---|---|
| **Si** | 80,644<!--gilberta casual--> | 96,867<!--gilberta-fast tight--> | 68,426<!--mimino casual--> | 89,682<!--mimino-fast tight--> |
| Akekuri | −4.8% ± 0.6<!--gilberta.akekuri-controlled/gilberta casual--> | −10.5% ± 0.4<!--gilberta-fast.akekuri-controlled/gilberta-fast tight--> | −1.3% ± 0.6<!--mimino.akekuri-controlled/mimino casual--> | −10.6% ± 0.5<!--mimino-fast.akekuri-controlled/mimino-fast tight--> |
| Gilberta or Mimino | −5.4% ± 0.6<!--gilberta.gilberta-controlled/gilberta casual--> | −7.8% ± 0.4<!--gilberta-fast.gilberta-controlled/gilberta-fast tight--> | −7.3% ± 0.5<!--mimino.mimino-controlled/mimino casual--> | −15.5% ± 0.5<!--mimino-fast.mimino-controlled/mimino-fast tight--> |
| Rossi | −13.9% ± 0.5<!--gilberta.rossi-controlled/gilberta casual--> | −19.2% ± 0.4<!--gilberta-fast.rossi-controlled/gilberta-fast tight--> | −3.7% ± 0.5<!--mimino.rossi-controlled/mimino casual--> | −16.3% ± 0.3<!--mimino-fast.rossi-controlled/mimino-fast tight--> |

So for a casual player Akekuri or Rossi costs little beside Mimino, Akekuri or Gilberta about 5%
beside Gilberta: take whichever feels better. The fast lists are made for Si controlled.

**With lists searched for Akekuri** (round 158, for the best place Akekuri had in quick searches of every operator controlled
and in slot 1, `efsim rules --guided --settle`) Si's lists still deal more, by less than can be told: beside Gilberta 4.7% ± 0.6 for a casual player
and 5.4% ± 0.3 at 0.3 s, beside Mimino 2.7% ± 0.6 and 3.7% ± 0.2. **Nobody else in slot 1 deals more than can be told either**, so Si stays there.
With the lists above, against Si:

| In slot 1 | Gilberta, casual | Gilberta, fast | Mimino, casual | Mimino, fast |
|---|---|---|---|---|
| Akekuri | +0.4% ± 0.4<!--gilberta.akekuri-slot1/gilberta casual--> | +0.5% ± 0.4<!--gilberta-fast.akekuri-slot1/gilberta-fast tight--> | +0.3% ± 0.5<!--mimino.akekuri-slot1/mimino casual--> | −0.4% ± 0.2<!--mimino-fast.akekuri-slot1/mimino-fast tight--> |
| Gilberta or Mimino | +0.2% ± 0.4<!--gilberta.gilberta-slot1/gilberta casual--> | −0.8% ± 0.3<!--gilberta-fast.gilberta-slot1/gilberta-fast tight--> | −0.7% ± 0.5<!--mimino.mimino-slot1/mimino casual--> | +0.1% ± 0.2<!--mimino-fast.mimino-slot1/mimino-fast tight--> |
| Rossi | −2.3% ± 0.5<!--gilberta.rossi-slot1/gilberta casual--> | −0.7% ± 0.4<!--gilberta-fast.rossi-slot1/gilberta-fast tight--> | −0.3% ± 0.6<!--mimino.rossi-slot1/mimino casual--> | −19.0% ± 0.3<!--mimino-fast.rossi-slot1/mimino-fast tight--> |

Only Mimino's fast list isn't to be played with Rossi there: it was made for Si in slot 1.

A list searched for Rossi in round 118 ended at −11.2% beside Gilberta (casual); it and the others of that round are in
[examples/variants/controlled](../../examples/variants/controlled/) for the comparison,
not to play.

**Why Si.** The controlled operator's whole basic chain lands: beside
Mimino, casually, control is worth about 6,000 DPS on Si's basic attacks
and 4,000 on Akekuri's (round 106, 8 seeds, full energy). The presses are
the same.

## Who contributes what

`efsim rules --contribution --by-kind`, both starts, each player's own list, 32 seeds
from 500001. "Credited" is the damage an operator is responsible for, its buffs on the
others' hits included. With Gilberta:

| Operator | casual: own hits | credited | fast: own hits | credited |
|---|---|---|---|---|
| Rossi | 63.0%<!--gilberta casual Rossi own--> | 37.2%<!--gilberta casual Rossi credited--> | 62.7%<!--gilberta-fast tight Rossi own--> | 35.4%<!--gilberta-fast tight Rossi credited--> |
| Si | 30.8%<!--gilberta casual Si own--> | 31.3%<!--gilberta casual Si credited--> | 31.2%<!--gilberta-fast tight Si own--> | 32.1%<!--gilberta-fast tight Si credited--> |
| Gilberta | 3.9%<!--gilberta casual Gilberta own--> | 17.2%<!--gilberta casual Gilberta credited--> | 3.8%<!--gilberta-fast tight Gilberta own--> | 17.6%<!--gilberta-fast tight Gilberta credited--> |
| Akekuri | 2.3%<!--gilberta casual Akekuri own--> | 14.3%<!--gilberta casual Akekuri credited--> | 2.3%<!--gilberta-fast tight Akekuri own--> | 14.9%<!--gilberta-fast tight Akekuri credited--> |

With Mimino:

| Operator | casual: own hits | credited | fast: own hits | credited |
|---|---|---|---|---|
| Rossi | 59.2%<!--mimino casual Rossi own--> | 36.9%<!--mimino casual Rossi credited--> | 62.2%<!--mimino-fast tight Rossi own--> | 36.8%<!--mimino-fast tight Rossi credited--> |
| Si | 33.0%<!--mimino casual Si own--> | 35.2%<!--mimino casual Si credited--> | 30.6%<!--mimino-fast tight Si own--> | 33.5%<!--mimino-fast tight Si credited--> |
| Akekuri | 3.5%<!--mimino casual Akekuri own--> | 16.0%<!--mimino casual Akekuri credited--> | 2.9%<!--mimino-fast tight Akekuri own--> | 17.8%<!--mimino-fast tight Akekuri credited--> |
| Mimino | 4.4%<!--mimino casual Mimino own--> | 11.8%<!--mimino casual Mimino credited--> | 4.3%<!--mimino-fast tight Mimino own--> | 11.9%<!--mimino-fast tight Mimino credited--> |

SP a second: 15.0<!--gilberta casual SP--> (casual) and 15.4<!--gilberta-fast tight SP--> (fast) with Gilberta, 14.8<!--mimino casual SP--> and
15.6<!--mimino-fast tight SP--> with Mimino.

## Is Mimino the best for her slot?

**No: Gilberta is, with +17.9%<!--gilberta/mimino casual--> for a casual player.** Five candidates
for the slot, Si, Rossi and Akekuri unchanged, each with lists of its own for
each player, all searched again in round 151 on today's rules; the owner's builds.
DPS over 300 s, both starts, 512 seeds from 400001, against Mimino's:

| In the slot | casual | full / from zero | fast (0.3 s) | full / from zero | Lists |
|---|---|---|---|---|---|
| **Gilberta** (P2) | **80,644<!--gilberta casual--> (+17.9% ± 0.3<!--gilberta/mimino casual-->)** | +18.0%<!--gilberta/mimino casual full--> / +17.7%<!--gilberta/mimino casual zero--> | **96,867<!--gilberta-fast tight--> (+8.0% ± 0.2<!--gilberta-fast/mimino-fast tight-->)** | +6.6%<!--gilberta-fast/mimino-fast tight full--> / +9.5%<!--gilberta-fast/mimino-fast tight zero--> | [casual](../../examples/variants/si-gilberta-rossi-akekuri.rules.json), [fast](../../examples/variants/si-gilberta-rossi-akekuri-precise-stronger.rules.json) |
| Arcane (P0) | 72,253<!--arcane casual--> (+5.6% ± 0.3<!--arcane/mimino casual-->) | +4.1%<!--arcane/mimino casual full--> / +7.2%<!--arcane/mimino casual zero--> | 94,212<!--arcane-fast tight--> (+5.1% ± 0.1<!--arcane-fast/mimino-fast tight-->) | +3.6%<!--arcane-fast/mimino-fast tight full--> / +6.6%<!--arcane-fast/mimino-fast tight zero--> | [casual](../../examples/variants/si-arcane-rossi-akekuri.rules.json), [fast](../../examples/variants/si-arcane-rossi-akekuri-precise.rules.json) |
| Pogranichnik (P0) | 66,095<!--pogranichnik casual--> (−3.4% ± 0.3<!--pogranichnik/mimino casual-->) | −4.7%<!--pogranichnik/mimino casual full--> / −2.0%<!--pogranichnik/mimino casual zero--> | 81,439<!--pogranichnik-fast tight--> (−9.2% ± 0.1<!--pogranichnik-fast/mimino-fast tight-->) | −8.6%<!--pogranichnik-fast/mimino-fast tight full--> / −9.8%<!--pogranichnik-fast/mimino-fast tight zero--> | [casual](../../examples/variants/si-pogranichnik-rossi-akekuri.rules.json), [fast](../../examples/variants/si-pogranichnik-rossi-akekuri-precise.rules.json) |
| Perlica (P5) | 67,737<!--perlica casual--> (−1.0% ± 0.3<!--perlica/mimino casual-->) | −1.9%<!--perlica/mimino casual full--> / 0.0%<!--perlica/mimino casual zero--> | 92,943<!--perlica-fast tight--> (+3.6% ± 0.2<!--perlica-fast/mimino-fast tight-->) | +3.3%<!--perlica-fast/mimino-fast tight full--> / +4.0%<!--perlica-fast/mimino-fast tight zero--> | [casual](../../examples/variants/si-perlica-rossi-akekuri.rules.json), [fast](../../examples/variants/si-perlica-rossi-akekuri-precise.rules.json) |
| **Mimino** (P5) | 68,426<!--mimino casual--> | 70,362<!--mimino casual full--> / 66,490<!--mimino casual zero--> | 89,682<!--mimino-fast tight--> | 92,270<!--mimino-fast tight full--> / 87,094<!--mimino-fast tight zero--> | [casual](../../examples/variants/si-mimino-rossi-akekuri-casual.rules.json), [fast](../../examples/si-mimino-rossi-akekuri.rules.json) |

- **The casual lists of the other three are Mimino's in shape**: Si's, Akekuri's and
  Rossi's ultimates as one window, SP to Si and then Rossi.
- **Why Gilberta.** Her ultimate's field makes the enemy take more Arts
  damage, her talent gives Rossi and Si ultimate energy, and she costs no
  SP. Holding the field for Rossi's ultimate is what helps both players.
- **Gilberta has been first with every list tried**, in rounds 86, 98, 106,
  118, 126 and 151. How far first depends on the lists. The fast row is the list there is
  today; with [the one that waits](#if-you-react-fast-beside-gilberta) it would be
  +18.5% ± 0.2<!--gilberta-found/mimino-fast tight-->.
- **What can't be told**: a gap under 5% for a casual player or under 10% for a fast one,
  for another search can turn it round
  ([why](../design/rules.md#how-much-of-it-is-luck-round-141)).
- **Arcane** is second for both players, at the edge of what can be told. The lists press
  Arcane's combo and ultimate, never the battle skill, and are the plainest of the five
  (complexity 35<!--arcane complexity--> and 37<!--arcane-fast complexity-->).
- **Perlica** is too close to Mimino to tell, for both players, and so is Pogranichnik, whom the owner doesn't
  play. His fast list is the hardest of the five (complexity 63<!--pogranichnik-fast complexity-->); he has
  Rapid Ascent at 9/9/5, for the Thermite Cutter is Akekuri's.

**Method.** Two or three searches for each candidate and player from the lists there were and the better
ones known, and two more from the other candidates' lists; each winner judged on seeds no search saw.
The table's seeds took part in none of it.

## The sweep of 26 operators (round 151)

Every operator the owner has, 26 of them, in Mimino's slot with Si, Rossi and Akekuri
unchanged, on today's rules: two or more searches each for the casual player and as many for
the one who sees everything in 0.3 s, then every operator's best list on the same 64 seeds from
9001, both starts, against Mimino's best. For the five of the
[section above](#is-mimino-the-best-for-her-slot) its numbers are the surer ones. In round 157
those 10 to 20% behind got two more searches, one of them from the simplest lists there are, to see
whether a better operator was hidden there: **none was**. (Not Catcher, Snowshine, Avywenna and
Fluorite: with the lists they have they do little more than an empty place.)

| In the slot | casual | fast (0.3 s) |
|---|---|---|
| **Gilberta** (P2) | **+16.7% ± 0.9** | **+19.1% ± 0.6** |
| Arcane (P0) | +7.2% ± 0.8 | +6.8% ± 0.5 |
| Pogranichnik (P0) | +4.4% ± 1.0 | −1.7% ± 0.4 |
| Da Pan (P5) | +1.9% ± 0.8 | −1.8% ± 0.3 |
| Laevatain (P0) | +0.2% ± 0.8 | −5.6% ± 0.4 |
| **Mimino** (P5) | 0 | 0 |
| Perlica (P5) | −1.8% ± 1.0 | +4.2% ± 0.4 |
| Chen Qianyu (P5) | −3.4% ± 0.9 | −8.4% ± 0.3 |
| Liino (P0) | −4.5% ± 0.8 | −4.5% ± 0.3 |
| Endministrator (P4) | −6.1% ± 1.0 | −6.8% ± 0.5 |
| Wulfgard (P5) | −7.3% ± 0.8 | −5.4% ± 0.3 |
| Last Rite (P0, with Khravengger, which the owner doesn't have) | −7.5% ± 0.8 | −12.8% ± 0.3 |
| Lifeng (P0) | −8.4% ± 0.8 | −15.6% ± 0.3 |
| Estella (P5) | −9.1% ± 0.9 | −14.1% ± 0.3 |
| Typhoeus (P0) | −9.8% ± 0.8 | −13.1% ± 0.3 |
| Ember (P0) | −10.2% ± 0.9 | −13.8% ± 0.4 |
| Xaihi (P5) | −10.2% ± 0.7 | −14.6% ± 0.3 |
| Purrchena (P5) | −11.8% ± 0.9 | −14.2% ± 0.5 |
| Antal (P5) | −12.7% ± 0.9 | −14.0% ± 0.3 |
| Arclight (P5) | −13.2% ± 0.8 | −12.6% ± 0.3 |
| Catcher (P5) | −13.2% ± 0.8 | −16.5% ± 0.3 |
| Alesh (P5) | −13.4% ± 0.8 | −8.9% ± 0.3 |
| Ardelia (P0) | −13.8% ± 0.9 | −16.0% ± 0.4 |
| Kay (P0) | −14.1% ± 0.8 | −14.7% ± 0.3 |
| Snowshine (P5) | −14.6% ± 0.8 | −15.0% ± 0.3 |
| Avywenna (P5) | −15.2% ± 0.9 | −17.4% ± 0.3 |
| Fluorite (P5) | −15.4% ± 0.9 | −17.1% ± 0.3 |
| nobody | −17.9% ± 0.8 | −18.4% ± 0.3 |

**How to read it.** Another search can move a row by a few points, so a gap under 5% (casual)
or 10% (fast) can't be told. Ahead of Mimino for both players: only **Gilberta** surely.
Arcane is the next best guess. From Pogranichnik down to Liino any of them is as good as
Mimino, as far as this tells, for a casual player; from the Endministrator down they are worse. For a
fast player that begins at Last Rite, all but Alesh. An empty slot costs 18%: that is all the fourth
operator is worth beside these three, Gilberta's apart.

**Laevatain** was last by far in round 86's sweep (−35%), because the simulated player of
that round couldn't take control back after her ultimate. That is mended, and she is level
with Mimino. For a casual player she is better controlled herself: the same list then deals
about 5% more than Mimino's best (round 157), still 10% less than Gilberta's.

**What the slot needs, and why Mimino falls short.** Rossi deals over
half of the damage and lives on SP. Mimino's battle skill takes a net 50
SP about 15 times a fight, about eight of Rossi's battle skills. What
she gives for it (Physical Amp and Susceptibility, 2.3% of the damage)
raises Physical damage alone, and Si's is Cryo, Rossi's ultimate and Wolven
Ambrage Heat. Nearly two thirds of what Mimino is credited with is her weapon's
and her gear set's, which another wearer of the set gives too.

**Rossi doesn't need her Vulnerable.** Rossi's own battle skill Lifts,
which leaves a Vulnerable stack for the next one. Presses a fight (6
seeds, both starts; Gilberta with the precise player's list):

| In the slot | Rossi's battle skill | with Wolven Ambrage | her combo, part 1 + 2 | her ultimate |
|---|---|---|---|---|
| Mimino | 30.3 | 29.8 | 14.2 + 13.0 | 8.6 |
| Gilberta | 38.4 | 37.4 | 16.3 + 14.7 | 10.5 |
| Arcane | 30.2 | 28.9 | 15.7 + 13.9 | 8.8 |
| Perlica | 29.8 | 28.7 | 15.9 + 13.9 | 8.8 |
| Liino | 35.6 | 33.3 | 15.3 + 13.3 | 9.2 |
| Pogranichnik | 38.3 | 27.6 | 13.3 + 10.9 | 8.9 |
| Endministrator | 31.3 | 30.4 | 14.4 + 13.0 | 8.5 |
| Chen Qianyu | 27.8 | 27.3 | 13.5 + 11.9 | 8.3 |

Only Pogranichnik costs her some: his Breach eats the Vulnerable stacks,
and a quarter of her battle skills go without Ambrage.

**What Gilberta does.** She never presses her battle skill, so Rossi
gets the SP Mimino spent. Her talent gives Guards, Casters and
Supporters (Rossi and Si) ultimate energy, two more Rossi ultimates a
fight; her ultimate's field makes the enemy take more Arts damage (6.5%
of the team's damage, two thirds of it on Rossi's Heat hits); her weapon
raises the team's Arts DMG (2.6%). Rossi's ultimate deals 29,344 DPS with
her (the precise list, full energy), 17,339 with Mimino.

**Playing with Gilberta**: [the lists above](#with-gilberta).

**With the owner's own Gilberta nothing changes** (2026-12-22, on round
88's engine and both players as they were then; the section above has
the owner's): P2,
skills 12/12/12/12, Delivery Guaranteed 9/9/4, Eternal Xiranite Armor,
Gloves T1 and Auxiliary Arm ×2, fully upgraded, against the placeholder
the table above played. 48 seeds from 15001, both starts, against
Mimino's list:

| Gilberta's build | precise | casual |
|---|---|---|
| placeholder | +14.24% ± 0.57 (100,999) | +14.36% ± 1.19 (75,713) |
| **the owner's** | **+14.30% ± 0.62** (101,046) | **+14.80% ± 1.21** (76,001) |

The committed scenarios
([full](../../examples/variants/si-gilberta-rossi-akekuri.scenario.json),
[zero](../../examples/variants/si-gilberta-rossi-akekuri-zero.scenario.json))
hold the owner's build since then.

**Her gear matters, and Mimino's fits her.** Her build in this paragraph
is P2 with the placeholder: three Eternal Xiranite pieces and
energy lines. In **Mimino's own four pieces** she keeps the gain: plain
list +17.26% ± 0.86, precise +24.79% ± 0.69, casual +9.58% ± 0.91. With
no gear at all she only ties Mimino (+0.98% ± 0.92); at P0 she would lose
about 3 points (+17.93% ± 0.96 against +20.79%).

**Caveats.**

- **The builds**: the owner's pieces where they named them (the team's three, Gilberta, Arcane,
  the Endministrator, Estella), our choice for the others, all fully upgraded. Nobody's gear
  was searched for this slot.
- **The enemy stands still**: one that walks out of Gilberta's 5 s field
  would cost her some of it. Shields and heals aren't valued.
- Whom to control wasn't varied (Si throughout).
- The paragraphs from "What the slot needs" on are of round 86 to 88 (2026-12-21 and
  2026-12-22), with the lists and rules of those days: read their numbers for the reasons, not for
  today's DPS.
