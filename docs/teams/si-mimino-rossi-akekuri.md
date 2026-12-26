<!-- scripts/team-pages.ts wrote each number with a comment behind it, from si-mimino-rossi-akekuri.forms; code at 0efb144c; seeds 512 from 400001, 128 from 400001, 256 from 31001, 128 from 31001, 32 from 500001; made of lists=e615f8b635 builds=8305c08a5a player=b4c416fd1a kits=32d54b1b72 core=268e4193ea -->
# Si, Mimino, Rossi, Akekuri (the owner's team, 2026-12-21)

**In short** (round 126, 2026-12-25): new lists, found with one ultimate at a time.
For a casual player [8 plain rules beside Mimino](#with-mimino), 66,640<!--mimino casual--> DPS over
300 s, and [9 beside Gilberta](#with-gilberta), 75,338<!--gilberta casual--> (+13.1%<!--gilberta/mimino casual-->). For a player who
reacts to everything in 0.3 s lists of their own, 87,857<!--mimino-fast tight--> beside
[Mimino](#if-you-react-fast-beside-mimino) and 100,816<!--gilberta-fast tight--> beside
[Gilberta](#if-you-react-fast-beside-gilberta), where there are also [six plain
rules](#the-plain-one-six-rules) for fast reactions. The two casual ones are the
plain versions, the ones to play first; one thing more to watch for,
[the 200 SP](#one-thing-more-the-200-sp), is beside them.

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
would cost today's lists −3.2% ± 0.0<!--mimino.weapon-4/mimino casual--> (casual) and −3.3% ± 0.0<!--mimino-fast.weapon-4/mimino-fast tight--> (fast).

**New gear is worth 4 to 7% more** to a casual player:
[five pieces, the same for both teams](#what-to-farm).

**Control Si.** [Akekuri costs a casual player 2 to 5%](#who-to-control).

**Gilberta in Mimino's place** is worth
[+13.1%<!--gilberta/mimino casual--> casually and +14.7%<!--gilberta-fast/mimino-fast tight--> played precisely](#is-mimino-the-best-for-her-slot).

> Some sections are older, and say so: the order in which to farm the gear, the
> lists searched for another operator controlled, and
> [the sweep of 26 operators](#the-sweep-of-26-operators-round-86).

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

**Team order: any of Si, Akekuri or Rossi first is the same** (measured
before round 91, not repeated). Slot 1
matters: Si's ultimate cuts its operator's combo cooldown, and with
Akekuri (Heat) there Si's battle skill inflicts Heat instead of Cryo.
Each order got its own search (32 seeds from 4001, the list as it was,
against Si first): Akekuri first −0.43% ± 1.09, Rossi first −0.73% ±
1.04, Mimino first −1.73% ± 0.98 (−0.84% ± 0.79 on 48 seeds from 2001
with the list a later search found for it). So Si stays first. The game's combo priority
setting (24 orders, 12 seeds): none beats the team order.

## What to play

At every moment, play the first of these that applies and can start; when
none does, Si's basic attacks (Si is the operator you control). Two ideas
carry the team, whoever is in the fourth slot:

- **Rossi's ultimate goes where it hits hardest.** Beside Mimino that is right behind
  Si's and Akekuri's ultimates; beside Gilberta it is her field.

- **SP is Si's first, then Rossi's.** Si's button tells which: it offers the
  battle skill, press it; it shows Initial Stroke, the SP is Rossi's.

### With Mimino

[The list](../../examples/variants/si-mimino-rossi-akekuri-casual.rules.json)
(round 126), the same in today's gear and in [the advised one](#what-to-farm).
Two units:

- **The big window: Si's ultimate, then Akekuri's, then Rossi's**, one after the
  other as each cinematic ends.
- **Akekuri's combo, then Mimino's battle skill**, one movement. That is the
  only time Mimino's battle skill is pressed, whatever it shows.

At every moment the first of these that applies and can start; else Si's
basic attacks:

1. A combo lights up: press it. Mimino's, Rossi's (both parts), Si's, and
   Akekuri's with **Mimino's battle skill right after it**. Don't press
   Akekuri's combo while she fires her flares: it ends her ultimate early. (If it
   happens to a casual player, nothing is lost.)
2. Si's **and** Akekuri's ultimates are both ready: **the big window**. If
   only one is ready, it waits. Rossi's goes only here, behind the two; if it isn't
   ready then, it waits for the next window.
3. Mimino's ultimate is ready: press it.
4. Si's button offers the battle skill: press it.
5. It shows Initial Stroke: Rossi's battle skill.

Never pressed: Akekuri's battle skill, Si's Initial and Final Stroke. No
opener: with full bars the big window comes by itself in the first seconds,
from empty bars the combos and battle skills carry the start.

**New against the list before:** Rossi's ultimate has no rule of its own any more
(before: whenever Akekuri's was running). With one ultimate at a time that needed a
look at what is still running; now it is the third press of the window. A casual
player loses about a percent with it (−0.9% ± 0.2<!--mimino/mimino-old casual-->), a fast one gains about one
(+1.0% ± 0.1<!--mimino/mimino-old tight-->), with one rule less.

*What it is worth.* 66,640<!--mimino casual--> DPS for a casual player, both starts, 512 seeds
from 400001 on which nothing was chosen.

*What each part is worth* (one thing changed at a time, casual, 256 seeds from 31001):

| Change | Casual player |
|---|---|
| Rossi's battle skill at every 100 SP | −5.8% ± 0.5<!--mimino.rossi-battle-every-100/mimino casual--> |
| no battle skill of Mimino's | −8.3% ± 0.4<!--mimino.no-mimino-battle/mimino casual--> |
| no ultimate of Mimino's | −5.4% ± 0.4<!--mimino.no-mimino-ult/mimino casual--> |
| all three ultimates each when it's ready | −0.3% ± 0.4<!--mimino.each-when-ready/mimino casual--> |
| Si's ultimate not waiting for Akekuri's | −0.4% ± 0.3<!--mimino.si-ult-ready/mimino casual--> |
| Akekuri's before Si's | −4.1% ± 0.4<!--mimino.akekuri-first/mimino casual--> |
| Rossi's not at once, but any time in Akekuri's ultimate | +1.0% ± 0.4<!--mimino.rossi-not-behind/mimino casual--> |
| ultimates before combos | +0.1% ± 0.1<!--mimino.ults-first/mimino casual--> |
| Akekuri's combo also during her ultimate | +1.1% ± 0.3<!--mimino.akekuri-combo-in-her-ult/mimino casual--> |

**The big window is a habit, not a gain, for a casual player**: pressing each ultimate as
it gets ready deals the same, as long as Akekuri's doesn't go before Si's. For a fast one
it is worth a lot ([below](#if-you-react-fast-beside-mimino)).

*Is there a better one?* Four searches from three starts and some 70 by hand: none
beats it by more than a percent for a casual player, but for
[the 200 SP](#one-thing-more-the-200-sp).

### If you react fast, beside Mimino

[The list](../../examples/si-mimino-rossi-akekuri.rules.json) (round 126), new, with
9 rules instead of the harder ones before. The combos and the big window are the
casual list's, but **the window doesn't wait**: as soon as Si's ultimate is ready, Si's,
Akekuri's and Rossi's, those that are ready. What comes on top is one sign on the
enemy, **the Stagger bar at half**:

- **Below half: Rossi's battle skill**, whatever Si's button shows. All SP goes there.
- **From half on: Si's battle skill when the button offers it**, and Rossi's while it
  shows Initial Stroke, as in the casual list.

As a list, the first that applies; else Si's basic attacks. The combo key fires the combo that lit up first, so the combo lines aren't an order
among combos: a line's place says only which other presses go before it.

1. Mimino's combo.
2. The Stagger bar is less than half full: Rossi's battle skill.
3. Rossi's combo (both parts).
4. Si's combo.
5. Si's button shows Initial Stroke: Rossi's battle skill.
6. Akekuri's combo, then Mimino's battle skill; not while Akekuri fires her flares.
7. Mimino's ultimate.
8. Si's ultimate is ready: Si's, then Akekuri's, then Rossi's.
9. Si's button offers the battle skill, and the bar is at half or more or the enemy has
   fewer than three Vulnerable: press it.

| You notice everything in | 0.1 s | 0.2 s | 0.3 s | 0.45 s | 0.6 s | as in the logs | casual |
|---|---|---|---|---|---|---|---|
| this list | 88,419<!--mimino-fast 0.1--> | 88,630<!--mimino-fast 0.2--> | **87,857<!--mimino-fast tight-->** | 86,428<!--mimino-fast 0.45--> | 85,115<!--mimino-fast 0.6--> | 71,511<!--mimino-fast logs--> | 66,056<!--mimino-fast casual--> |
| the casual list | 83,482<!--mimino 0.1--> | 83,737<!--mimino 0.2--> | 83,853<!--mimino tight--> | 82,361<!--mimino 0.45--> | 80,456<!--mimino 0.6--> | 72,204<!--mimino logs--> | 66,640<!--mimino casual--> |

So it is for someone who sees every sign at once; for a casual player it is worth
no more than the casual list.

*What each part is worth* (at 0.3 s, 128 seeds from 31001):

| Change | At 0.3 s |
|---|---|
| Rossi's battle skill not below half a bar | −7.3% ± 0.6<!--mimino-fast.no-rossi-below-half/mimino-fast tight--> |
| … below 40% / below 60% instead | 0.0% ± 0.3<!--mimino-fast.stg40/mimino-fast tight--> / −0.4% ± 0.2<!--mimino-fast.stg60/mimino-fast tight--> |
| Si's battle skill whatever the bar (rule 9) | −0.7% ± 0.2<!--mimino-fast.si-battle-always/mimino-fast tight--> |
| Akekuri's combo without Mimino's battle skill | −14.4% ± 0.3<!--mimino-fast.no-mimino-battle/mimino-fast tight--> |
| no ultimate of Mimino's | −5.9% ± 0.3<!--mimino-fast.no-mimino-ult/mimino-fast tight--> |
| Si's window only on a Staggered enemy | −1.8% ± 0.2<!--mimino-fast.ult-staggered/mimino-fast tight--> |
| the three ultimates each when it's ready | −14.0% ± 0.5<!--mimino-fast.each-when-ready/mimino-fast tight--> |

It needs today's gear: in the advised one it falls behind the casual list from empty
bars, and [another list](#a-list-of-its-own-mimino-precise) is the one to play.

*How it was found.* Four searches from the casual list, from the precise one before and
from the results, judged at reactions of 0.2 to 0.5 s. One ended 2 to 3% higher, on a rule
that counts 20 seconds in the head; a second off cost 6 to 13%, so it isn't kept.

### With Gilberta

[The list](../../examples/variants/si-gilberta-rossi-akekuri.rules.json), the
same in today's gear and in [the advised one](#what-to-farm). Round 126 searched
it again after round 124's rule (one ultimate at a time) and changed one thing:
Rossi's finish waits while Rossi's combo is lit. Two units:

- **Rossi's finish: Gilberta's ultimate, then Rossi's**, always together. Her
  field makes the enemy take more Arts damage, and Rossi's ultimate is what
  it is for. Rossi's bar decides when; hers is full by then.
- **SP: Si first, then Rossi.** Si's battle skill whenever the button offers
  it. Once it shows Initial Stroke instead, Rossi's battle skill with all the
  SP there is.

At every moment the first of these that applies and can start; else Si's
basic attacks:

1. A combo lights up: press it. Gilberta's, Rossi's (both parts), Si's and
   Akekuri's. Don't press Akekuri's combo while she fires her flares: it ends
   her ultimate early. (If it happens to a casual player, nothing is lost.)
2. Akekuri's ultimate is ready: press it. Si's the same.
3. Rossi's ultimate is ready and Rossi's combo isn't lit: **Rossi's finish**. If
   it is lit, the combo first. Cryo on the enemy doesn't matter.
4. Si's button offers the battle skill: press it.
5. It shows Initial Stroke: Rossi's battle skill.

Never pressed: the battle skills of Gilberta and Akekuri, Si's Initial and
Final Stroke. There is no opener and nothing to wait for: with full bars the
ultimates go off by themselves in the first seconds, from empty bars the
combos and battle skills carry the start. Only one ultimate can be shown at a
time: press the next as soon as the one before is over.

*What it is worth.* 75,338<!--gilberta casual--> DPS for a casual player (both starts, 512 seeds from
400001 on which nothing was chosen). Waiting for Rossi's combo is worth
+0.5% ± 0.3<!--gilberta/gilberta-old casual--> of it (as in the logs +1.8% ± 0.2<!--gilberta/gilberta-old logs-->).

*What each part is worth* (one thing changed at a time, casual, 256 seeds from 31001):

| Change | Casual player |
|---|---|
| no ultimate of Gilberta's | −22.2% ± 0.4<!--gilberta.no-gil-ult/gilberta casual--> |
| Rossi's ultimate waiting for Akekuri's | −9.1% ± 0.4<!--gilberta.rossi-waits-ake/gilberta casual--> |
| no ultimate of Si's | −7.6% ± 0.4<!--gilberta.no-si-ult/gilberta casual--> |
| no ultimate of Akekuri's | −7.2% ± 0.4<!--gilberta.no-ake-ult/gilberta casual--> |
| Gilberta's ultimate as soon as it is ready | −4.4% ± 0.4<!--gilberta.gil-when-ready/gilberta casual--> |
| Rossi's finish over a lit combo | −1.0% ± 0.4<!--gilberta.finish-over-combo/gilberta casual--> |
| Rossi's battle skill at every 100 SP | −1.6% ± 0.4<!--gilberta.rossi-every-100/gilberta casual--> |
| Si's ultimate only together with Akekuri's, the habit beside Mimino | −0.6% ± 0.4<!--gilberta.si-with-ake/gilberta casual--> |
| the finish before the other two ultimates | −0.1% ± 0.3<!--gilberta.finish-first/gilberta casual--> |
| ultimates before combos | −0.2% ± 0.1<!--gilberta.ults-before-combos/gilberta casual--> |
| Akekuri's combo also during her ultimate | −0.4% ± 0.3<!--gilberta.ake-in-her-ult/gilberta casual--> |

*Is there a better one?* Three searches from three starts (11,000 lists), one of
them the list for fast reactions below, and some 50 by hand: none beats it by
more than 1%, but for [the 200 SP](#one-thing-more-the-200-sp).

### If you react fast, beside Gilberta

[The list](../../examples/variants/si-gilberta-rossi-akekuri-precise-stronger.rules.json)
(round 126): 11 rules, no opener. If that is too much at first, there is
[a plain one of six](#the-plain-one-six-rules). The combos and Rossi's finish are
those of the casual list. What comes on top:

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
| this list | 99,808<!--gilberta-fast 0.1--> | 99,749<!--gilberta-fast 0.2--> | **100,816<!--gilberta-fast tight-->** | 97,421<!--gilberta-fast 0.45--> | 94,185<!--gilberta-fast 0.6--> | 81,926<!--gilberta-fast logs--> | 76,187<!--gilberta-fast casual--> |
| [the plain one](#the-plain-one-six-rules) | 94,290<!--gilberta-plain 0.1--> | 94,324<!--gilberta-plain 0.2--> | 95,164<!--gilberta-plain tight--> | 94,482<!--gilberta-plain 0.45--> | 92,813<!--gilberta-plain 0.6--> | 77,710<!--gilberta-plain logs--> | 72,202<!--gilberta-plain casual--> |
| the casual list | 90,007<!--gilberta 0.1--> | 90,243<!--gilberta 0.2--> | 89,888<!--gilberta tight--> | 88,814<!--gilberta 0.45--> | 88,136<!--gilberta 0.6--> | 81,399<!--gilberta logs--> | 75,338<!--gilberta casual--> |

A casual player gains +1.1% ± 0.3<!--gilberta-fast/gilberta casual--> with it, which isn't worth learning it for.

**Is it luck of the timing?** Partly, for the very fastest player, and only from
empty bars. From full bars the list deals much the same at 0.1, 0.2 and 0.3 s, and
less at 0.45 s: 108,020<!--gilberta-fast 0.1 full-->, 105,759<!--gilberta-fast 0.2 full-->, 105,234<!--gilberta-fast tight full-->, 99,497<!--gilberta-fast 0.45 full-->. (Until round 130
rule 3 also asked for an enemy without Combustion; on today's rules that made no
difference.) From empty bars it deals 91,595<!--gilberta-fast 0.1 zero--> at 0.1 s and 96,397<!--gilberta-fast tight zero--> at 0.3 s. Round 126 looked for
the reason: there the player at 0.1 s squeezed one more battle skill of Rossi's in at
24 s, just before Si's button came back, had no SP for Si's until 32 s, and the combos
stayed behind for the rest of the fight. Twelve rules against it (Rossi's battle skill not after so
many seconds, or only from 150 or 200 SP; Si's likewise) and a search made for
0.1 to 0.45 s cost more elsewhere than they gave. The casual list has no such step: it
deals about 90,000 up to 0.3 s and 2% less at 0.45 s, as lists do.

*What each part is worth* (at 0.3 s, 128 seeds from 31001):

| Change | At 0.3 s |
|---|---|
| Akekuri's battle skill after Gilberta's combo, not before it | −13.0% ± 0.4<!--gilberta-fast.akekuri-battle-after/gilberta-fast tight--> |
| Gilberta's ultimate as soon as it is ready | −11.3% ± 0.5<!--gilberta-fast.gil-when-ready/gilberta-fast tight--> |
| Si's ultimate as soon as it is ready | −5.8% ± 0.4<!--gilberta-fast.si-ult-when-ready/gilberta-fast tight--> |
| no battle skill of Rossi's at 250 SP | −5.7% ± 0.2<!--gilberta-fast.no-rossi-250/gilberta-fast tight--> |
| no battle skill of Akekuri's | −4.2% ± 0.4<!--gilberta-fast.no-akekuri-battle/gilberta-fast tight--> |
| Akekuri's ultimate as soon as it is ready | −2.3% ± 0.3<!--gilberta-fast.akekuri-ult-when-ready/gilberta-fast tight--> |
| Akekuri's battle skill at 100 SP already | −1.3% ± 0.3<!--gilberta-fast.akekuri-battle-100/gilberta-fast tight--> |
| the finish over Rossi's combo | −0.1% ± 0.2<!--gilberta-fast.finish-over-combo/gilberta-fast tight--> |

*Why it is so far ahead* (played in round 126, on the rules of that round, and not since:
0.3 s, from full energy, 64 seeds). The list before,
92,819 DPS until round 124, fell to 77,039 with that rule: Rossi's ultimate came
first and Gilberta's then had to wait until it was over, so Gilberta's came 3.6
times a fight instead of 10 and her field lay under less than half of what
Rossi's ultimate deals. Now both come 10 times, always in order:

| | before, with the rule | the casual list | this list |
|---|---|---|---|
| DPS | 79,292 | 89,218 | **106,209** |
| Gilberta's / Rossi's ultimate, a fight | 3.6 / 10.1 | 10 / 10 | 10 / 10 |
| Rossi's ultimate, damage under Gilberta's field | 45% | 99% | 99% |
| … on a Staggered enemy | 46% | 58% | **76%** |
| … under the Amp of Si's ultimate | 50% | 36% | **74%** |
| … on an enemy with Corrosion | 42% | 25% | **48%** |
| Si's / Rossi's combos a minute | 2.7 / 5.0 | 1.8 / 4.8 | 2.5 / 5.3 |
| DPS of Rossi's ultimate | 21,764 | 26,887 | **34,761** |
| DPS of Rossi's battle skill | 18,484 | 21,975 | 23,204 |
| DPS of Si's hits | 26,737 | 26,209 | 32,562 |
| credited to Gilberta | 8,879 | 16,042 | 19,447 |

So over a third of the way up is her field, which the casual list has too; the rest
is that Rossi's ultimate falls into the Stagger and into Si's ultimate, which waits
for that Stagger. (The casual list in the table is the one before this round's
change.)

*How it was found.* Three searches (43,000 lists) from the casual list, from
the precise one before with the finish mended, and from the result, judged at
reactions of 0.2 to 0.5 s; some 60 by hand. Searched again on round 129's rules (from
itself, the casual list and its stronger version): nothing better, but the plain one
below.

#### The plain one: six rules

[This list](../../examples/variants/si-gilberta-rossi-akekuri-precise.rules.json)
is easier than the other two beside Gilberta (complexity 40<!--gilberta-plain complexity-->, the one above
61<!--gilberta-fast complexity-->, the casual one 48<!--gilberta complexity-->) and deals +5.9% ± 0.2<!--gilberta-plain/gilberta tight--> more than
the casual list to a player who notices everything in 0.3 s, +5.3% ± 0.4<!--gilberta-plain/gilberta 0.6--> more at 0.6 s.
Against the list above it is −5.6% ± 0.2<!--gilberta-plain/gilberta-fast tight--> at 0.3 s and −1.5% ± 0.4<!--gilberta-plain/gilberta-fast 0.6--> at 0.6 s. Nothing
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
in. That is also why it is **not for a casual player** (−4.2% ± 0.3<!--gilberta-plain/gilberta casual--> against the casual
list, −4.5% ± 0.3<!--gilberta-plain/gilberta logs--> as in the logs): whoever notices late that the SP is there loses
the rhythm it lives on.

| Change | At 0.3 s |
|---|---|
| Rossi's battle skill only from 150 SP | −12.1% ± 0.3<!--gilberta-plain.from-150/gilberta-plain tight--> |
| Si's ultimate only after Akekuri's | −8.9% ± 0.4<!--gilberta-plain.si-ult-with-akekuri/gilberta-plain tight--> |
| Rossi's ultimate not tied to Gilberta's | −7.3% ± 0.3<!--gilberta-plain.rossi-ult-alone/gilberta-plain tight--> |
| Akekuri's ultimate without Si's right after | −2.2% ± 0.3<!--gilberta-plain.akekuri-ult-alone/gilberta-plain tight--> |

### One thing more: the 200 SP

The casual lists above are the plain versions, which the owner would probably play
(2026-12-25), with the stronger ones to ponder about. There is one such
thing beside each: **at 200 SP Rossi's battle skill too, whatever Si's button shows.**
DPS, both starts, 512 seeds from 400001:

| Beside | List | Casual | As in the logs | At 0.3 s | Casual, in the advised gear |
|---|---|---|---|---|---|
| **Gilberta** | [plain](../../examples/variants/si-gilberta-rossi-akekuri.rules.json), to play first | 75,338<!--gilberta casual--> | 81,399<!--gilberta logs--> | **89,888<!--gilberta tight-->** | 78,858<!--gilberta-geared casual--> |
| | [-stronger](../../examples/variants/si-gilberta-rossi-akekuri-stronger.rules.json), the 200 SP | **76,749<!--gilberta-stronger casual-->** (+1.9% ± 0.3<!--gilberta-stronger/gilberta casual-->) | 82,058<!--gilberta-stronger logs--> (+0.8% ± 0.3<!--gilberta-stronger/gilberta logs-->) | 87,922<!--gilberta-stronger tight--> (−2.2% ± 0.2<!--gilberta-stronger/gilberta tight-->) | 80,419<!--gilberta-geared-stronger casual--> (+2.0% ± 0.3<!--gilberta-geared-stronger/gilberta-geared casual-->) |
| **Mimino** | [plain](../../examples/variants/si-mimino-rossi-akekuri-casual.rules.json), to play first | 66,640<!--mimino casual--> | 72,204<!--mimino logs--> | 83,853<!--mimino tight--> | 71,253<!--mimino-geared casual--> |
| | [-stronger](../../examples/variants/si-mimino-rossi-akekuri-casual-stronger.rules.json), the 200 SP | **67,313<!--mimino-stronger casual-->** (+1.0% ± 0.3<!--mimino-stronger/mimino casual-->) | 72,447<!--mimino-stronger logs--> (+0.3% ± 0.3<!--mimino-stronger/mimino logs-->) | 84,417<!--mimino-stronger tight--> (+0.7% ± 0.2<!--mimino-stronger/mimino tight-->) | 71,592<!--mimino-geared-stronger casual--> (+0.5% ± 0.3<!--mimino-geared-stronger/mimino-geared casual-->) |

It catches the moments when you notice Si's button late and SP would spill.

## What to farm

The pieces are round 104's (2026-12-23), the casual numbers played again in
round 118 with its lists. Five pieces, for both teams and for casual and
precise play:

| Who | Off | On |
|---|---|---|
| Rossi | Type 50 Yinglung Radar T1 | **LYNX Slab** (MI Security stays complete) |
| Si | all four (the Type 50 Yinglung set goes) | **AIC Fieldwork Plate, Hands, Machete + LYNX Slab** (the AIC Fieldwork set) |

So two LYNX Slabs. Mimino, Gilberta and Akekuri keep what they wear. With
every piece fully artificed (both starts, 512 seeds from 400001, round 126's lists):

| Team | Player | Today | New gear, the same list | New gear, its own list |
|---|---|---|---|---|
| Gilberta | casual | 75,338<!--gilberta casual--> | **78,858<!--gilberta-geared casual--> (+4.7% ± 0.3<!--gilberta-geared/gilberta casual-->)** | |
| Gilberta | between the two (`logs`) | 81,399<!--gilberta logs--> | **85,172<!--gilberta-geared logs--> (+4.6% ± 0.3<!--gilberta-geared/gilberta logs-->)** | |
| Gilberta | precise | 100,816<!--gilberta-fast tight--> | **103,219<!--gilberta-geared-fast tight--> (+2.4% ± 0.1<!--gilberta-geared-fast/gilberta-fast tight-->)** | |
| Mimino | casual | 66,640<!--mimino casual--> | **71,253<!--mimino-geared casual--> (+6.9% ± 0.3<!--mimino-geared/mimino casual-->)** | |
| Mimino | between the two (`logs`) | 72,204<!--mimino logs--> | **76,373<!--mimino-geared logs--> (+5.8% ± 0.3<!--mimino-geared/mimino logs-->)** | |
| Mimino | precise | 87,857<!--mimino-fast tight--> | it needs its own | **[92,461<!--mimino-geared-fast tight-->](#a-list-of-its-own-mimino-precise) (+5.2% ± 0.1<!--mimino-geared-fast/mimino-fast tight-->)** |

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
+4.5% ± 0.1<!--mimino-geared-fast/mimino-geared-fast-old tight--> on the one before at 0.3 s and half as complicated (49<!--mimino-geared-fast complexity--> points instead of 93<!--mimino-geared-fast-old complexity-->).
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
| this list | 92,785<!--mimino-geared-fast 0.1--> | 92,346<!--mimino-geared-fast 0.2--> | 92,461<!--mimino-geared-fast tight--> | 91,817<!--mimino-geared-fast 0.45--> | 91,012<!--mimino-geared-fast 0.6--> |
| the casual list | 85,462<!--mimino-geared 0.1--> | 84,800<!--mimino-geared 0.2--> | 85,215<!--mimino-geared tight--> | 84,600<!--mimino-geared 0.45--> | 83,972<!--mimino-geared 0.6--> |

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

Since round 124 an ultimate waits until another operator's is over. The lists of
before were made when they could overlap. DPS over 300 s, both starts, the same
512 seeds from 400001, each list with the player it is for and today's builds throughout:

| Beside | List | the list before | the new list | the new one against it |
|---|---|---|---|---|
| Gilberta | casual | 74,961<!--gilberta-old casual--> | **75,338<!--gilberta casual-->** | +0.5% ± 0.3<!--gilberta/gilberta-old casual--> |
| Gilberta | casual, -stronger | 76,267<!--gilberta-stronger-old casual--> | **76,749<!--gilberta-stronger casual-->** | +0.6% ± 0.3<!--gilberta-stronger/gilberta-stronger-old casual--> |
| Gilberta | fast reactions | 74,973<!--gilberta-fast-old tight--> | **100,816<!--gilberta-fast tight-->** | **+34.5% ± 0.2<!--gilberta-fast/gilberta-fast-old tight-->** |
| Mimino | casual | 67,242<!--mimino-old casual--> | **66,640<!--mimino casual-->** | −0.9% ± 0.2<!--mimino/mimino-old casual--> |
| Mimino | casual, -stronger | 67,787<!--mimino-stronger-old casual--> | **67,313<!--mimino-stronger casual-->** | −0.7% ± 0.2<!--mimino-stronger/mimino-stronger-old casual--> |
| Mimino | fast reactions | 78,122<!--mimino-fast-old tight--> | **87,857<!--mimino-fast tight-->** | **+12.5% ± 0.2<!--mimino-fast/mimino-fast-old tight-->** |

By start (full / from zero): Gilberta casual 77,002<!--gilberta casual full--> / 73,674<!--gilberta casual zero-->, fast
105,234<!--gilberta-fast tight full--> / 96,397<!--gilberta-fast tight zero-->; Mimino casual 67,682<!--mimino casual full--> / 65,599<!--mimino casual zero-->, fast
88,747<!--mimino-fast tight full--> / 86,968<!--mimino-fast tight zero-->.

The precise player reacts to everything in about 0.3 s; the casual player
(docs/design/rules.md "The player model") notices a combo icon in about
1.2 s and an ultimate in about 2.6 s. All lists pass the example checks.

## Who to control

**Si.** Both starts, 128 seeds from 400001, each with Si's list:

| Controlled | Gilberta, casual | Gilberta, fast | Mimino, casual | Mimino, fast |
|---|---|---|---|---|
| **Si** | 75,338<!--gilberta casual--> | 100,816<!--gilberta-fast tight--> | 66,640<!--mimino casual--> | 87,857<!--mimino-fast tight--> |
| Akekuri | −3.7% ± 0.6<!--gilberta.akekuri-controlled/gilberta casual--> | −12.4% ± 0.4<!--gilberta-fast.akekuri-controlled/gilberta-fast tight--> | −2.4% ± 0.6<!--mimino.akekuri-controlled/mimino casual--> | −4.4% ± 0.3<!--mimino-fast.akekuri-controlled/mimino-fast tight--> |
| Gilberta or Mimino | −4.4% ± 0.6<!--gilberta.gilberta-controlled/gilberta casual--> | −10.8% ± 0.4<!--gilberta-fast.gilberta-controlled/gilberta-fast tight--> | −8.2% ± 0.7<!--mimino.mimino-controlled/mimino casual--> | −15.2% ± 0.4<!--mimino-fast.mimino-controlled/mimino-fast tight--> |
| Rossi | −10.1% ± 0.6<!--gilberta.rossi-controlled/gilberta casual--> | −23.3% ± 0.3<!--gilberta-fast.rossi-controlled/gilberta-fast tight--> | −4.4% ± 0.6<!--mimino.rossi-controlled/mimino casual--> | −10.3% ± 0.3<!--mimino-fast.rossi-controlled/mimino-fast tight--> |

So casually beside Gilberta, Akekuri or Gilberta costs 3 to 5%: take whichever feels
better. The fast lists are made for Si controlled.

Lists searched for the others in round 118, before the rule, brought Akekuri to −2.8%
and Rossi to −11.2% beside Gilberta (casual); they are in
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
| Rossi | 60.9%<!--gilberta casual Rossi own--> | 36.3%<!--gilberta casual Rossi credited--> | 62.6%<!--gilberta-fast tight Rossi own--> | 34.9%<!--gilberta-fast tight Rossi credited--> |
| Si | 32.4%<!--gilberta casual Si own--> | 32.1%<!--gilberta casual Si credited--> | 31.4%<!--gilberta-fast tight Si own--> | 32.3%<!--gilberta-fast tight Si credited--> |
| Gilberta | 4.2%<!--gilberta casual Gilberta own--> | 16.8%<!--gilberta casual Gilberta credited--> | 3.8%<!--gilberta-fast tight Gilberta own--> | 18.0%<!--gilberta-fast tight Gilberta credited--> |
| Akekuri | 2.5%<!--gilberta casual Akekuri own--> | 14.7%<!--gilberta casual Akekuri credited--> | 2.1%<!--gilberta-fast tight Akekuri own--> | 14.8%<!--gilberta-fast tight Akekuri credited--> |

With Mimino:

| Operator | casual: own hits | credited | fast: own hits | credited |
|---|---|---|---|---|
| Rossi | 58.9%<!--mimino casual Rossi own--> | 35.7%<!--mimino casual Rossi credited--> | 62.5%<!--mimino-fast tight Rossi own--> | 36.3%<!--mimino-fast tight Rossi credited--> |
| Si | 33.1%<!--mimino casual Si own--> | 35.5%<!--mimino casual Si credited--> | 30.3%<!--mimino-fast tight Si own--> | 33.7%<!--mimino-fast tight Si credited--> |
| Akekuri | 3.5%<!--mimino casual Akekuri own--> | 17.1%<!--mimino casual Akekuri credited--> | 3.0%<!--mimino-fast tight Akekuri own--> | 17.8%<!--mimino-fast tight Akekuri credited--> |
| Mimino | 4.5%<!--mimino casual Mimino own--> | 11.7%<!--mimino casual Mimino credited--> | 4.2%<!--mimino-fast tight Mimino own--> | 12.2%<!--mimino-fast tight Mimino credited--> |

SP a second: 14.9<!--gilberta casual SP--> (casual) and 15.3<!--gilberta-fast tight SP--> (fast) with Gilberta, 14.9<!--mimino casual SP--> and
15.4<!--mimino-fast tight SP--> with Mimino.

## Is Mimino the best for her slot?

**No: Gilberta is, with +13.1%<!--gilberta/mimino casual--> for a casual player.** Five candidates
for the slot, Si, Rossi and Akekuri unchanged, each with lists of its own for
each player, searched in round 126 with one ultimate at a time (Arcane's in round 135);
the owner's builds.
DPS over 300 s, both starts, 512 seeds from 400001, against Mimino's:

| In the slot | casual | full / from zero | fast (0.3 s) | full / from zero | Lists |
|---|---|---|---|---|---|
| **Gilberta** (P2) | **75,338<!--gilberta casual--> (+13.1% ± 0.4<!--gilberta/mimino casual-->)** | +13.8%<!--gilberta/mimino casual full--> / +12.3%<!--gilberta/mimino casual zero--> | **100,816<!--gilberta-fast tight--> (+14.7% ± 0.2<!--gilberta-fast/mimino-fast tight-->)** | +18.6%<!--gilberta-fast/mimino-fast tight full--> / +10.8%<!--gilberta-fast/mimino-fast tight zero--> | [casual](../../examples/variants/si-gilberta-rossi-akekuri.rules.json), [fast](../../examples/variants/si-gilberta-rossi-akekuri-precise-stronger.rules.json) |
| Arcane (P0) | 73,234<!--arcane casual--> (+9.9% ± 0.3<!--arcane/mimino casual-->) | +9.8%<!--arcane/mimino casual full--> / +10.0%<!--arcane/mimino casual zero--> | 92,694<!--arcane-fast tight--> (+5.5% ± 0.3<!--arcane-fast/mimino-fast tight-->) | +8.8%<!--arcane-fast/mimino-fast tight full--> / +2.2%<!--arcane-fast/mimino-fast tight zero--> | [casual](../../examples/variants/si-arcane-rossi-akekuri.rules.json), [fast](../../examples/variants/si-arcane-rossi-akekuri-precise-stronger.rules.json) |
| Pogranichnik (P0) | 71,618<!--pogranichnik casual--> (+7.5% ± 0.4<!--pogranichnik/mimino casual-->) | +7.1%<!--pogranichnik/mimino casual full--> / +7.8%<!--pogranichnik/mimino casual zero--> | 87,347<!--pogranichnik-fast tight--> (−0.6% ± 0.2<!--pogranichnik-fast/mimino-fast tight-->) | −1.8%<!--pogranichnik-fast/mimino-fast tight full--> / +0.6%<!--pogranichnik-fast/mimino-fast tight zero--> | [casual](../../examples/variants/si-pogranichnik-rossi-akekuri.rules.json), [fast](../../examples/variants/si-pogranichnik-rossi-akekuri-precise.rules.json) |
| Perlica (P5) | 68,166<!--perlica casual--> (+2.3% ± 0.3<!--perlica/mimino casual-->) | +2.8%<!--perlica/mimino casual full--> / +1.8%<!--perlica/mimino casual zero--> | 90,475<!--perlica-fast tight--> (+3.0% ± 0.2<!--perlica-fast/mimino-fast tight-->) | +3.0%<!--perlica-fast/mimino-fast tight full--> / +3.0%<!--perlica-fast/mimino-fast tight zero--> | [casual](../../examples/variants/si-perlica-rossi-akekuri.rules.json), [fast](../../examples/variants/si-perlica-rossi-akekuri-precise.rules.json) |
| **Mimino** (P5) | 66,640<!--mimino casual--> | 67,682<!--mimino casual full--> / 65,599<!--mimino casual zero--> | 87,857<!--mimino-fast tight--> | 88,747<!--mimino-fast tight full--> / 86,968<!--mimino-fast tight zero--> | [casual](../../examples/variants/si-mimino-rossi-akekuri-casual.rules.json), [fast](../../examples/si-mimino-rossi-akekuri.rules.json) |

- **The casual lists of the other three are Mimino's in shape**: Si's, Akekuri's and
  Rossi's ultimates as one window, SP to Si and then Rossi.
- **Why Gilberta.** Her ultimate's field makes the enemy take more Arts
  damage, her talent gives Rossi and Si ultimate energy, and she costs no
  SP. Holding the field for Rossi's ultimate is what helps both players.
- **Gilberta has been first with every list tried**, in rounds 86, 98, 106,
  118 and 126. How far first depends on the lists.
- **What can't be told**: a gap under 5% for a casual player or under 10% for a fast one,
  for another search can turn it round
  ([why](../design/rules.md#how-much-of-it-is-luck-round-141)). So for a fast player only
  Gilberta is surely ahead of Mimino.
- **Pogranichnik** is ahead of Mimino for a casual player; Perlica is too close to tell,
  and for a fast player both are.
  Pogranichnik's fast list is the hardest of the five
  (complexity 72<!--pogranichnik-fast complexity-->, the others at most 61<!--gilberta-fast complexity-->). His build has Thermite Cutter without
  dupes.
- **Arcane** is second for both players, for a fast one by too little to be sure. Until round 135 the row had Arcane behind
  Mimino: the build was a wrong copy of the owner's, with more Intellect than Will,
  which makes Arcane play another way. The owner's keeps Intellect just below Will;
  the lists press Arcane's combo and ultimate, never the battle skill. The fast list
  asks for complexity 50<!--arcane-fast complexity-->; [the plain one](../../examples/variants/si-arcane-rossi-akekuri-precise.rules.json)
  (34<!--arcane-plain complexity-->) deals 91,733<!--arcane-plain tight-->, +4.4% ± 0.1<!--arcane-plain/mimino-fast tight--> on Mimino's.
  Arcane's lists come from today's search and the others' from round 126's, which
  found less: how far Arcane is ahead of Pogranichnik and Perlica isn't settled.
- The lists of the three have the [200 SP](#one-thing-more-the-200-sp) in them, worth 1 to
  2% to a casual player; Mimino's and Gilberta's plain ones don't.

**Method.** For each candidate some 12 forms by hand with an answer to the new rule, then
one search for the casual player from the best plain one and one or two at reactions of 0.2
to 0.5 s. The table's seeds took part in none of it.

## The sweep of 26 operators (round 86)

*Of 2026-12-21, before the rules of rounds 91 to 97; only the five of the
section above were played again.*

Every operator the owner has, 26 of them, in Mimino's slot with Si, Rossi
and Akekuri unchanged, one search each, against the list of that round.
**For the top five the section above replaces these margins**; for the
others it is still the best there is, and Mimino's own list has gained
since, so those behind Mimino here are further behind now unless their
lists gain as much.

| # | In the slot | 32 seeds from 1001, same search for all | 48 from 2001, after a longer search | casual, 48 from 2001 | What it gives here |
|---|---|---|---|---|---|
| 1 | **Gilberta** (P2) | **+20.79% ± 1.00** | **+25.91% ± 0.73** | **+10.88% ± 0.96** (the plain list) | her ultimate's Arts Susceptibility, team energy and Arts DMG; no SP spent |
| 2 | Arcane (P0) | +8.45% ± 1.05 | +8.50% ± 0.73 | +7.69% ± 0.93 | Corrosion, Eternal Xiranite, SP from her combo |
| 3 | Pogranichnik (P0) | +7.06% ± 0.95 | +8.91% ± 0.85 | +2.30% ± 1.11 (−2.47% ± 1.03 on the longer search's list) | SP from all three of his skills (22% of the income), team ATK |
| 4 | Perlica (P5) | +7.87% ± 0.90 | +7.28% ± 0.82 | +0.48% ± 0.79 | Electrification, team ATK |
| 5 | Liino (P0) | +4.73% ± 0.90 | +4.31% ± 0.78 | −1.85% ± 0.94 | team ATK |
| 6 | Xaihi (P5) | +1.92% ± 0.74 | | | |
| 7 | Wulfgard (P5) | +1.00% ± 0.77 | | | |
| 8 | Da Pan (P5) | +0.70% ± 0.97 | | | |
| 9 | Endministrator (P4, the owner's gear) | +0.15% ± 1.04 | | | |
| 10 | **Mimino** | 0 (78,660) | 0 | 0 | |
| 11 | Antal (P5) | −4.05% ± 0.93 | | | |
| 12 | Chen Qianyu (P5) | −5.57% ± 1.06 | | | |
| 13 | Purrchena (P5) | −6.04% ± 0.98 | | | |
| 14 | Last Rite (P0) | −6.31% ± 0.83 | | | |
| 15 | Kay (P0) | −6.70% ± 0.99 | | | |
| 16 | Estella (P5) | −7.03% ± 0.70 | | | |
| 17 | Arclight (P5) | −7.75% ± 1.16 | | | |
| 18 | Typhoeus (P0) | −8.50% ± 0.94 | | | |
| 19 | Ember (P0) | −9.01% ± 0.99 | | | |
| 20 | Alesh (P5) | −9.30% ± 0.89 | | | |
| 21 | Ardelia (P0) | −10.62% ± 0.86 | | | |
| 22 | Lifeng (P0) | −10.81% ± 0.91 | | | |
| 23 | Catcher (P5) | −13.65% ± 0.97 | | | |
| 24 | Snowshine (P5) | −13.71% ± 0.92 | | | |
| 25 | Avywenna (P5) | −14.38% ± 0.78 | | | |
| 26 | Fluorite (P5) | −14.74% ± 0.85 | | | |
| 27 | Laevatain (P0) | −34.95% ± 1.10 | | | an artefact; −11.46% ± 0.94 without her ultimate |

One search each, at fast reactions: a gap under 10% can't be told, so of the places only Gilberta's
and those from Ardelia down stand against Mimino.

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

**Method.** Builds as round 80 (6★ at P0, Gilberta P2, 4★ and 5★ at
P5, placeholder gear fully upgraded). Each candidate's starting list is
the reference's with Mimino's ultimate and combo rules made the
candidate's; its battle skill was tried at 200 SP, once in 20 s, never,
and for those with a physical status when the enemy has no Vulnerable
(8 seeds), and the best start got round 80's search budget. The reference's
extra search in round 86 kept nothing, so it carries no advantage, and
Mimino searched again at the candidates' budget kept nothing either; seven
other ways to time her battle skill are ties or losses (never pressing it: −7.71% ± 0.87).
The top five then got the reference's budget (only Gilberta's and
Pogranichnik's lists changed). The rows played again on the code after
the sweep (the reference, Gilberta, Pogranichnik) gave the same numbers.

**Caveats.**

- **Placeholder gear** for every candidate but the Endministrator (and
  Gilberta's own build, above, which plays the same). A
  gear search for Gilberta wasn't run. Pogranichnik's build carries a
  second Thermite Cutter beside Akekuri's.
- **Logs behind each kit** (development logs; bias on matched hits):
  Gilberta 28 (−0.3%, spread 3.5%), Arcane 83 (−0.5%), Perlica 15 (0.0%),
  Pogranichnik 13 (−0.2%), Liino 36 (+0.1%), Rossi 19 (−0.3%), Akekuri 6
  (−0.9%), Mimino only 3 (−0.3%; her zone's reach is a reading, "team"
  the generous one). Gilberta's +26% is many times any of these.
- **The enemy stands still**: one that walks out of Gilberta's 5 s field
  would cost her some of it. Shields and heals aren't valued.
- **Laevatain's row is an artefact**, as in round 80: her ultimate keeps
  her the controlled operator (no swap back in the rule driver).
- **Ardelia** was played with one safety check off: an engine error in a
  jump during a time stop made two extra small landings and stopped the
  run (docs/open-problems.md, "A jump under a running hold skips too
  little"). It can't bridge 10%.
- **The example checks** flagged Arcane's combo and battle skill as
  ending her second ultimate's INT Amp in several of the checked runs: a
  loss already inside her numbers, not a gain. Da Pan's
  combo spending his Prep Ingredients is by design. The older check also refused Pogranichnik's longer list and
  passing edits for Mimino first by mistake (fixed in round 84); both
  were played again on the fixed code, and the numbers above are those.
  Antal's and Laevatain's searches met the same mistake and weren't
  repeated: they are far from the top.
- Whom to control wasn't varied (Si throughout).
