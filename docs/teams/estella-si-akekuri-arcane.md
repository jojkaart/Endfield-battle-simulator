<!-- scripts/team-pages.ts wrote each number with a comment behind it, from estella-si-akekuri-arcane.forms; code at 568ad0b7; seeds 512 from 400001, 160 from 31001, 128 from 400001, 32 from 500001; made of lists=01682f763e builds=0b107556b4 player=6205de0bb1 kits=07d9ddb2a7 core=62018dcb15 -->
# Estella, Si, Akekuri, Arcane (the owner's team, 2026-11-14)

**In short** (rounds 154 and 156, 2026-12-27): one rule list for everybody,
[below](#what-to-play). It deals 43,971<!--list casual--> DPS over 300 s to
a casual player, and **47,352<!--list.si casual--> if you control Si instead of Estella** ([why](#who-to-control)). For a player who
reacts to everything in 0.3 s there is [a second list](#if-you-react-fast), with 54,393<!--fast tight--> (Estella
controlled).

**Three other teams with Estella and Si deal more**, a tenth to four tenths of it, but then little of it is Estella's: Rossi in
Arcane's or Akekuri's slot, or Last Rite in Akekuri's. [Which one to play](#the-better-teams-and-which-one-to-play): the one with
Rossi and Akekuri, for either player. The first piece [to farm](#what-to-farm) is Estella's Grizzled Edge Gauntlets for
this team, and Rossi's LYNX Slab for [the others](#what-to-farm-for-the-better-teams).

**Newer (round 159): [a good team for Estella](estella.md)**, with a list for Rossi and Akekuri in which she presses her battle skill and
combo too, at no loss to a casual player. The lists for the better teams on this page leave both out.

Files:
[estella-si-akekuri-arcane.scenario.json](../../examples/estella-si-akekuri-arcane.scenario.json)
(full ultimate energy at the start),
[-zero](../../examples/estella-si-akekuri-arcane-zero.scenario.json) and
[the rule list](../../examples/estella-si-akekuri-arcane.rules.json).
The builds are the owner's of 2026-11-14: Estella P5, JET 9/9/5; Si P0,
Jade Vessel 9/9/4; Akekuri P5, Thermite Cutter 9/9/5; Arcane P0, Solemn
Phalanx 9/9/4; the owner's gear pieces, weapons at 90 assumed. Akekuri wears
what the owner confirmed on 2026-12-22, Frontiers Protection Suit, Fiber Gloves T1,
Extra O2 Tube T1 and Redeemer Seal, as in every other team (until round 135 the
Blight RES Gloves and the plain Extra O2 Tube).
Artifice is assumed full except Arcane's accessories' Intellect
lines: the owner tunes her to the most Intellect just below Will
(2026-11-15), which with these pieces is Intellect 472.44 against Will
473.50, WILL mode (open-problems "Arcane's Array Arcana on a knife edge").
Akekuri is in slot 1 (the owner, 2026-11-15): Si's battle skill inflicts
Heat (the slot-1 operator's element) and Akekuri gets Si's combo cooldown
cut. Estella is the controlled operator. The order of the team was measured
in round 57 (none of the 24 combo priorities beat it) and not since.

## What to play

Start with **Akekuri's ultimate**. Then at every moment play the first of
these that applies and can start; when none does, Estella's basic attacks. One
ultimate at a time: while an operator's ultimate is shown, no other one can be
pressed.

1. **Si's ultimate when it's ready, then Estella's** (if Estella's isn't ready, Si's
   alone).
2. Akekuri's ultimate when it's ready and SP is below 150.
3. The combos as they light up: Si's, Estella's, Arcane's, Akekuri's (Akekuri's not
   during Akekuri's ultimate, which it would end). **Right after
   Arcane's combo: Estella's battle skill**, as one movement; that is the only time
   Estella's is pressed.
4. Si's battle skill at 150 SP when her button offers it. Leave Initial
   and Final Stroke alone: Artful Intent runs its 20 s and bursts by
   itself.
5. Akekuri's battle skill at 200 SP, not during her ultimate.
6. Arcane's ultimate when it's ready (her second part too, when the button
   lights up).

Never pressed: Arcane's battle skill. Nothing to count in the head and no stacks to
watch.

*What each part is worth* (one thing changed at a time, both starts, 160 seeds from
31001, paired against the list):

| Change | Casual player | At 0.3 s |
|---|---|---|
| Arcane's combo without Estella's battle skill | −49.9% ± 0.3<!--arcane-combo-alone/list casual--> | −52.7% ± 0.2<!--arcane-combo-alone/list tight--> |
| no battle skill of Akekuri's | −26.9% ± 0.4<!--no-akekuri-battle/list casual--> | −26.3% ± 0.2<!--no-akekuri-battle/list tight--> |
| Akekuri's battle skill at 150 SP / at 250 SP | −0.3% ± 0.4<!--akekuri-battle-150/list casual--> / −3.2% ± 0.4<!--akekuri-battle-250/list casual--> | −1.2% ± 0.2<!--akekuri-battle-150/list tight--> / +0.5% ± 0.2<!--akekuri-battle-250/list tight--> |
| Si's battle skill at 100 SP / at 200 SP | −0.3% ± 0.4<!--si-battle-100/list casual--> / −3.0% ± 0.4<!--si-battle-200/list casual--> | −1.0% ± 0.3<!--si-battle-100/list tight--> / −7.2% ± 0.3<!--si-battle-200/list tight--> |
| Si's and Estella's ultimates only on a Staggered enemy | −0.4% ± 0.4<!--si-ult-staggered/list casual--> | +1.0% ± 0.3<!--si-ult-staggered/list tight--> |
| Estella's ultimate alone waits for the Stagger | +1.0% ± 0.4<!--estella-ult-staggered/list casual--> | +2.5% ± 0.2<!--estella-ult-staggered/list tight--> |
| Akekuri's ultimate as soon as it's ready | −2.0% ± 0.4<!--akekuri-ult-ready/list casual--> | −5.8% ± 0.2<!--akekuri-ult-ready/list tight--> |
| Akekuri's ultimate only on a Staggered enemy | −3.0% ± 0.4<!--akekuri-ult-staggered/list casual--> | −5.8% ± 0.2<!--akekuri-ult-staggered/list tight--> |
| Arcane's ultimate only on a Staggered enemy | −1.5% ± 0.4<!--arcane-ult-staggered/list casual--> | −1.4% ± 0.2<!--arcane-ult-staggered/list tight--> |

### If you react fast

[A second list](../../examples/variants/estella-si-akekuri-arcane-precise.rules.json)
is worth +9.6% ± 0.1<!--fast/list tight--> more to a player who reacts in 0.3 s and less than the first
to a casual one (−9.2% ± 0.2<!--fast/list casual-->). Its signs are harder to watch (complexity 52<!--fast complexity--> against 46<!--list complexity-->),
so the list above stays the one to learn first. Start with **Akekuri's ultimate** here too.
As a list, the first that applies; else Estella's basic attacks:

1. Si's combo.
2. Si's ultimate is ready and Arcane's combo isn't lit: press it.
3. Akekuri's ultimate is ready and Si's combo lights up: press it.
4. Estella's combo, then **Estella's ultimate** if it is ready.
5. Arcane's combo, then **Estella's battle skill**, while SP is below 200.
6. Arcane's ultimate when it's ready.
7. Si's battle skill at 150 SP when her button offers it.
8. Akekuri's battle skill at 200 SP, once Si's combo is off cooldown.
9. Akekuri's combo, not during Akekuri's ultimate.

What differs from the list for everybody: Estella's ultimate goes behind Estella's own combo, not
behind Si's ultimate; Akekuri's waits for Si's combo to light up instead of for low SP; and
Arcane's combo waits while there are 200 SP to spend.

Nothing waits for the Stagger.

## Numbers

DPS over 300 s, 512 seeds from 400001 on which nothing was chosen:

| Player | the list for everybody | for fast reactions |
|---|---|---|
| casual | **43,971<!--list casual-->** | 39,933<!--fast casual--> |
| as in the logs | **46,318<!--list logs-->** | 43,799<!--fast logs--> |
| everything in 0.3 s | 49,630<!--list tight--> | **54,393<!--fast tight-->** |

By start, the list for everybody: casual 44,587<!--list casual full--> from full energy and
43,356<!--list casual zero--> from zero, at 0.3 s 50,447<!--list tight full--> and 48,813<!--list tight zero-->.

| You notice everything in | 0.1 s | 0.2 s | 0.3 s | 0.45 s | 0.6 s |
|---|---|---|---|---|---|
| for everybody | 49,964<!--list 0.1--> | 49,441<!--list 0.2--> | 49,630<!--list tight--> | 49,507<!--list 0.45--> | 49,304<!--list 0.6--> |
| for fast reactions | 54,690<!--fast 0.1--> | 54,659<!--fast 0.2--> | 54,393<!--fast tight--> | 53,420<!--fast 0.45--> | 51,936<!--fast 0.6--> |

*How they were found.* The list for everybody by a search in round 135, the fast one in
round 147. Seven searches in round 151 and those of round 154, from other operators' lists too, found nothing
better for either player.

The 60 s timelines in the scenario files (3,306,338<!--estella-si-akekuri-arcane 60s--> full, 2,965,391<!--estella-si-akekuri-arcane-zero 60s--> from
zero) are written down from runs of earlier lists, not searched.

## Who to control

**Si, if you like either.** The presses stay the same, only the basic attacks between them are Si's.
Both starts, against Estella controlled:

| Controlled | Casual player | At 0.3 s, the fast list |
|---|---|---|
| **Si** | **47,352<!--list.si casual-->** (+7.7% ± 0.2<!--list.si/list casual-->) | 55,656<!--fast.si tight--> (+2.3% ± 0.1<!--fast.si/fast tight-->) |
| Estella | 43,971<!--list casual--> | 54,393<!--fast tight--> |
| Akekuri | −3.4% ± 0.5<!--list.akekuri/list casual--> | −8.2% ± 0.2<!--fast.akekuri/fast tight--> |
| Arcane | −0.7% ± 0.4<!--list.arcane/list casual--> | −3.5% ± 0.2<!--fast.arcane/fast tight--> |

The controlled operator's whole basic chain lands: Si's is worth about 7,400 DPS more in
your hands, Estella's about 4,600. Both lists were searched again with Si controlled and stayed as
they are (round 154). Everything else on this page has Estella controlled, as the owner plays her.
Akekuri in slot 1, the owner's choice, is the best there is. With the lists above (the fast one at 0.3 s) Si there deals
−7.3%<!--list.si-slot1/list casual--> and −15.4%<!--fast.si-slot1/fast tight-->, Estella −8.0%<!--list.estella-slot1/list casual--> and
−24.6%<!--fast.estella-slot1/fast tight-->, Arcane −8.9%<!--list.arcane-slot1/list casual--> and −20.9%<!--fast.arcane-slot1/fast tight-->; with lists
searched for each it is less, but nobody does better (round 158).

## Who fits the slots

Estella stays, it is her team. `efsim slot` tried everybody on the owner's roster in each of the other
three slots (2026-12-27): two to four searches each, from the lists above and from each other's, 64 seeds,
both starts, Estella controlled. In brackets, at 0.3 s. A gap says something from 5% for a casual player and
10% at 0.3 s ([why](../design/rules.md#how-much-of-it-is-luck-round-141)); below that it can't tell.

| Instead of … | Arcane | Akekuri | Si |
|---|---|---|---|
| **Rossi** | **+33.7%** (+31.5%) | **+30.0%** (+25.0%) | **+13.5%** (+11.4%) |
| Last Rite, with Khravengger | −0.6% (−4.7%) | +33.3% (+17.4%) | −10.3% (−10.5%) |
| Laevatain | +8.7% (+12.1%) | +16.4% (+21.5%) | −4.5% (−14.6%) |
| Kay | −23.9% (−18.5%) | +6.6% (−9.6%) | −21.8% (−26.9%) |
| Alesh | −19.0% (−19.1%) | +1.8% (+2.7%) | −36.5% (−31.7%) |
| Wulfgard | −11.8% (−15.2%) | −2.3% (−5.1%) | −27.3% (−31.9%) |
| Liino | −10.9% (−12.6%) | −1.8% (−13.1%) | −24.8% (−35.1%) |
| Perlica | −9.3% (−7.3%) | −8.4% (−9.7%) | −22.2% (−25.9%) |
| Gilberta | −14.1% (−15.9%) | −5.7% (−13.2%) | −30.0% (−35.6%) |
| Da Pan | −7.3% (−13.8%) | −18.4% (−22.3%) | −24.4% (−27.0%) |
| Mimino | −14.8% (−13.6%) | −18.5% (−26.9%) | −31.8% (−35.4%) |
| Pogranichnik | −14.7% (−4.8%) | −20.6% (−26.9%) | −29.4% (−29.8%) |
| nobody | −31.1% (−32.2%) | −28.7% (−31.6%) | −44.6% (−51.7%) |

The others (Chen Qianyu, the Endministrator, Ardelia, Lifeng, Typhoeus, Ember, Purrchena, Catcher, Snowshine,
Fluorite, Arclight, Xaihi, Avywenna, Antal) are 13 to 32% behind Arcane or Akekuri and 28 to 49% behind Si.
The rows that are ahead and most of the close ones were searched once more by themselves. That changed only two, both in Akekuri's slot at 0.3 s: Kay is
level with Akekuri there (−1%), Perlica 6% behind.
**All of it with Estella controlled.** With Si controlled today's team gains 7.7%, Laevatain's in Arcane's slot 0.5% (each the
same list as before): of that lead over Arcane 1 to 2% is left for a casual player, which can't be told from level. At 0.3 s it
stays at about 10%.
Whoever isn't in one of the owner's teams wears gear chosen for another team or a default, Laevatain too: for them the gaps
are less sure than for Rossi and Last Rite, whose gear is the owner's.

**Rossi beats whoever stands there in every slot.** Last Rite's row is out of date: it has Khravengger, and the owner's
Last Rite has Sundered Prince (2026-12-28). With that and Estella controlled, Last Rite is level with Akekuri; with
Last Rite controlled well ahead (below).

### The better teams, and which one to play

Round 156 (2026-12-27) searched the three better teams again and tried Rossi and Last Rite together. 512 fresh seeds
from 400001, both starts, each team with its own list for either player and the operator controlled who does best.
Last Rite has the owner's weapon, Sundered Prince without dupes; the lists were searched with Khravengger:

| Team | Controlled | Casual | As in the logs | At 0.3 s | Estella's share of the damage |
|---|---|---|---|---|---|
| Arcane, **Last Rite**, Si, Estella | Last Rite | **55,573<!--lastrite casual-->** | 57,168<!--lastrite logs--> | 60,761<!--lastrite-fast tight--> | 5.9%<!--lastrite casual Estella credited--> |
| the same team | Estella | 43,950<!--lastrite.estella casual--> | 45,714<!--lastrite.estella logs--> | 49,769<!--lastrite-fast.estella tight--> | 11.0%<!--lastrite.estella casual Estella credited--> |
| Akekuri, Si, Estella, **Rossi** | Estella | 60,064<!--rossi casual--> | 63,481<!--rossi logs--> | **76,501<!--rossi-fast tight-->** | 10.6%<!--rossi casual Estella credited--> |
| **Rossi**, Si, Estella, Arcane | Estella | 58,449<!--rossi-for-akekuri casual--> | 61,764<!--rossi-for-akekuri logs--> | 70,380<!--rossi-for-akekuri-fast tight--> | 10.4%<!--rossi-for-akekuri casual Estella credited--> |
| **Rossi**, Si, Estella, **Last Rite** | Last Rite | 54,051<!--both casual--> | 57,170<!--both logs--> | 63,534<!--both-fast tight--> | 4.3%<!--both casual Estella credited--> |
| Akekuri, Si, Estella, Arcane | Si / Estella | 47,352<!--list.si casual--> / 43,971<!--list casual--> | 46,318<!--list logs--> | 55,656<!--fast.si tight--> / 54,393<!--fast tight--> | 25.9%<!--list casual Estella credited--> (Estella controlled) |

The team is written in its slot order: whose element Si's battle skill takes is decided by slot 1.

**Which one to play:**

- **To have Estella do a good part of the damage: the team this page is about**, with about a quarter of it. In the three better
  teams Estella deals 5 to 11% with the lists here, which press little of hers but the ultimate. With Rossi and Akekuri [a newer
  list](estella.md#the-strongest-with-rossi-and-akekuri) presses her whole kit, for about 15%.
- **The most damage: with Rossi and Akekuri, for either player.** A casual player has 8% more than with Last Rite and Arcane, a
  fast one a quarter more. Rossi and Arcane come next: 3% behind for a casual player, which can't be told from level, and 8% at
  0.3 s, which is no proof either. Rossi's build is the owner's.
- **Last Rite and Arcane only for the fun of controlling Last Rite.** The weapon decides it. With Khravengger the team would be
  the best for a casual player (15% more, 63,900) and still behind Rossi's at 0.3 s (71,600). Each dupe of Sundered Prince
  gives about 2%: 59,200 at four, 61,300 at five, level with Rossi's for a casual player (128 seeds).
- **Not Rossi and Last Rite together**: no more than Last Rite and Arcane, and behind both of Rossi's teams. Both live off
  the same SP. The best lists give all of it to Rossi: Last Rite's battle skill is never pressed, so Last Rite's ultimate
  doesn't fill again, and Rossi's combo uses up the Cryo that Last Rite's combo waits for. Last Rite is left with basic
  attacks. With the SP for Last Rite instead it is worse still.
- Whoever wants the most from Si, Akekuri and Rossi, with or without Estella, puts
  [Gilberta or Mimino](si-mimino-rossi-akekuri.md) beside them: both deal more still.

**What it does to Estella.** The new damage is Rossi's or Last Rite's, not Estella's. With the lists on this page the SP goes into
Rossi's battle skill: Estella's is never pressed, so hardly anything freezes solid, and that is what lights Estella's
combo. What is left of Estella are the basic attacks and the ultimate. It needn't be so beside Rossi and Akekuri: pressed right
after Rossi's first combo press, her battle skill costs a casual player nothing ([the list](estella.md#the-strongest-with-rossi-and-akekuri)).

### With Rossi in Arcane's slot

[The list](../../examples/variants/estella-si-akekuri-rossi.rules.json) for everybody. Control Estella; Si does as well for
a casual player (−1.7% ± 0.5<!--rossi.si/rossi casual-->), not for a fast one (−14.1% ± 0.4<!--rossi-fast.si/rossi-fast tight-->). No opener. The first that
applies; else Estella's basic attacks:

1. The combos as they light up: Akekuri's (not during Akekuri's ultimate, which it would end), Si's, Rossi's.
2. Every ultimate when it is ready: Akekuri's, Si's, Estella's, Rossi's.
3. Si's battle skill when the button offers it.
4. **At every 100 SP: Rossi's battle skill.**

Without Estella's ultimate it is simpler still and costs about 2%.
[The fast one](../../examples/variants/estella-si-akekuri-rossi-precise.rules.json) is new in round 156. It is worth
+18.4% ± 0.2<!--rossi-fast/rossi tight--> to a player who reacts in 0.3 s, for hardly more to watch (complexity
44<!--rossi-fast complexity--> against 42<!--rossi complexity-->), and −4.1% ± 0.3<!--rossi-fast/rossi casual--> to a casual one:

1. Si's ultimate when it is ready.
2. The combos as they light up: Rossi's, Si's, Akekuri's (not during Akekuri's ultimate).
3. **Akekuri's ultimate, then Rossi's right behind it**, when there is no Heat on the enemy. Rossi's is pressed only there.
4. Estella's ultimate when it is ready.
5. Si's battle skill when the button offers it and there is no Heat on the enemy, then Rossi's combo if it lights up.
6. At every 100 SP: Rossi's battle skill.

### With Last Rite in Akekuri's slot

**Control Last Rite**, and put Arcane in slot 1: Si's ultimate then shortens the cooldown of Arcane's combo, and Si's battle
skill puts Cryo on the enemy, as it does for every slot-1 operator who isn't a Heat one. Last Rite's basic attacks are the
biggest part of the damage here, and only the controlled operator lands the whole chain.
[The list](../../examples/variants/estella-si-lastrite-arcane.rules.json) for everybody (complexity 30<!--lastrite complexity-->, the
plainest on this page); else Last Rite's basic attacks:

1. The combos as they light up: Arcane's, Last Rite's, Si's. **Right after Last Rite's: Last Rite's ultimate**, if it
   is ready.
2. **Save up to 200 SP, then two battle skills in a row**: Si's and Last Rite's when Si's button offers it, else Last Rite's
   and Estella's.
3. Arcane's ultimate when it is ready.
4. Si's ultimate when it is ready, then Estella's.

A fast player plays the same. [The other list](../../examples/variants/estella-si-lastrite-arcane-precise.rules.json), made for
Khravengger, has one rule more: when Last Rite's combo lights up below 150 SP, Last Rite's battle skill comes first and the
combo behind it. With Sundered Prince that is
−0.8% ± 0.1<!--lastrite-fast/lastrite tight--> at 0.3 s and nothing for a casual player (+0.1% ± 0.2<!--lastrite-fast/lastrite casual-->).

If you want to control Estella in this team, take [a list of its
own](../../examples/variants/controlled/estella-si-lastrite-arcane-estella.rules.json) (−20.9% ± 0.2<!--lastrite.estella/lastrite casual--> for a
casual player): every ultimate and every combo as it comes, right after Arcane's combo Last Rite's battle skill, Si's battle
skill when the button offers it, Last Rite's at every 100 SP. [For a fast
one](../../examples/variants/controlled/estella-si-lastrite-arcane-estella-precise.rules.json) (−18.1% ± 0.1<!--lastrite-fast.estella/lastrite-fast tight-->):
Arcane's ultimate first, the battle skills only from 200 SP, no ultimate of Estella's. The gap is this wide because
Sundered Prince raises ATK after a Final Strike, the last hit of the basic chain, which only the controlled operator lands.

### With Rossi in Akekuri's slot

[The list](../../examples/variants/estella-si-rossi-arcane.rules.json) for everybody, new in round 156. Control Estella (Si: −1.8% ± 0.6<!--rossi-for-akekuri.si/rossi-for-akekuri casual-->
for a casual player, −19.4% ± 0.5<!--rossi-for-akekuri-fast.si/rossi-for-akekuri-fast tight--> at 0.3 s):

1. The combos as they light up: Rossi's, Si's, Arcane's. **Right after Si's: Si's ultimate**, if it is ready; it is pressed
   only there.
2. Rossi's ultimate when it is ready and there is no Cryo on the enemy.
3. Si's battle skill when the button offers it and there is no Heat on the enemy.
4. Arcane's ultimate when it is ready.
5. At every 100 SP: Rossi's battle skill.
6. Estella's ultimate when it is ready.

[The fast one](../../examples/variants/estella-si-rossi-arcane-precise.rules.json)
(+5.0% ± 0.1<!--rossi-for-akekuri-fast/rossi-for-akekuri tight--> at 0.3 s, −7.0% ± 0.3<!--rossi-for-akekuri-fast/rossi-for-akekuri casual--> for a casual player) presses Si's ultimate only when the enemy's
Stagger bar is 85% full, and still right after Si's combo. At 200 SP Rossi's battle skill goes before everything, and behind each battle
skill comes Rossi's combo if it lights up. Estella's ultimate is not pressed.

### Rossi and Last Rite together

For comparison, not to play (above): [a list for a casual
player](../../examples/variants/estella-si-rossi-lastrite.rules.json) and [one for a fast
one](../../examples/variants/estella-si-rossi-lastrite-precise.rules.json), Rossi in slot 1, Last Rite controlled. Two orders
of the team and each of the four controlled were searched (Si only for a casual player), 19 searches in all, also from the
list that makes Last Rite strong beside Arcane. With Estella controlled it is 4 to 7% less. Better gear adds 9% for a casual
player and 4% at 0.3 s, about as much as to the other teams, so it stays behind.

## Who contributes what

`efsim rules --contribution --by-kind` of the list for everybody, both starts, 32
seeds from 500001 ("credited": the damage an operator is responsible for, its buffs
on the others' hits included):

| Operator | casual: own hits | credited | at 0.3 s: own hits | credited |
|---|---|---|---|---|
| Si | 41.8%<!--list casual Si own--> | 36.5%<!--list casual Si credited--> | 44.4%<!--list tight Si own--> | 38.4%<!--list tight Si credited--> |
| Estella | 42.7%<!--list casual Estella own--> | 25.9%<!--list casual Estella credited--> | 40.8%<!--list tight Estella own--> | 24.6%<!--list tight Estella credited--> |
| Akekuri | 8.3%<!--list casual Akekuri own--> | 19.4%<!--list casual Akekuri credited--> | 7.5%<!--list tight Akekuri own--> | 18.1%<!--list tight Akekuri credited--> |
| Arcane | 7.2%<!--list casual Arcane own--> | 18.2%<!--list casual Arcane credited--> | 7.3%<!--list tight Arcane own--> | 18.9%<!--list tight Arcane credited--> |

**Arcane is worth more to this team than the credited share says**: it loses about 27% without
Arcane, its list searched again (round 131), because the others use up the inflictions
Arcane puts on the enemy, and that damage counts as theirs. For Estella it is the other
way round, about 13%: the SP Estella spends would go to the others.

SP: 14.2<!--list casual SP--> a second (casual), 14.2<!--list tight SP--> (at 0.3 s).

## What to farm

`efsim gear-loop` (2026-12-27) looked for better gear from today's, for a casual and for a fast player, with Estella and
with Si controlled, and searched the list again with what it found. **The lists stay the same with every set below.** Akekuri keeps
what is worn now: nothing found is worth 1%.
Gains with every piece fully artificed, both starts, 128 seeds from 400001, against today's gear:

| Change | Estella controlled, casual | at 0.3 s | Si controlled, casual | at 0.3 s |
|---|---|---|---|---|
| **1. Estella: Grizzled Edge Gauntlets** for the Æthertech Light Gloves (one piece) | **+4.0% ± 0.3<!--list.gauntlets/list casual-->** | +5.0% ± 0.2<!--fast.gauntlets/fast tight--> | **+4.1% ± 0.3<!--list.si.gauntlets/list.si casual-->** | +3.6% ± 0.3<!--fast.si.gauntlets/fast.si tight--> |
| **2. Si: Type 50 Yinglung Hands PPE and LYNX Slab** for the Rift Trekker Gloves and one Beacon, together | +1.8% ± 0.4<!--list.si-pieces/list casual--> | +0.3% ± 0.3<!--fast.si-pieces/fast tight--> | **+4.6% ± 0.5<!--list.si.si-pieces/list.si casual-->** | +2.4% ± 0.3<!--fast.si.si-pieces/fast.si tight--> |
| **1 and 2, three pieces** | +6.0% ± 0.4<!--list.gauntlets-si-pieces/list casual--> | +4.4% ± 0.3<!--fast.gauntlets-si-pieces/fast tight--> | **+8.1% ± 0.5<!--list.si.gauntlets-si-pieces/list.si casual-->** | +6.9% ± 0.3<!--fast.si.gauntlets-si-pieces/fast.si tight--> |
| 3. Estella: AIC Fieldwork Assault Armor, Assault Gloves, Assault Push Knife and LYNX Slab (all four, in place of 1) | +5.0% ± 0.4<!--list.estella-aic/list casual--> | +5.7% ± 0.2<!--fast.estella-aic/fast tight--> | +7.6% ± 0.5<!--list.si.estella-aic/list.si casual--> | +6.1% ± 0.3<!--fast.si.estella-aic/fast.si tight--> |
| 2 and 3, six pieces | +7.4% ± 0.4<!--list.estella-aic-si-pieces/list casual--> | +7.5% ± 0.3<!--fast.estella-aic-si-pieces/fast tight--> | +11.4% ± 0.5<!--list.si.estella-aic-si-pieces/list.si casual--> | +11.3% ± 0.3<!--fast.si.estella-aic-si-pieces/fast.si tight--> |
| Arcane: Eternal Xiranite Bracing Slab for one Auxiliary Arm | +1.1% ± 0.4<!--list.bracing-slab/list casual--> | −3.8% ± 0.2<!--fast.bracing-slab/fast tight--> | +1.1% ± 0.5<!--list.si.bracing-slab/list.si casual--> | −2.3% ± 0.3<!--fast.si.bracing-slab/fast.si tight--> |
| Si: the set to farm for [the Rossi teams](si-mimino-rossi-akekuri.md#what-to-farm) (AIC Fieldwork and LYNX Slab) | −7.3% ± 0.4<!--list.si-aic/list casual--> | −10.1% ± 0.3<!--fast.si-aic/fast tight--> | −1.6% ± 0.4<!--list.si.si-aic/list.si casual--> | −5.3% ± 0.3<!--fast.si.si-aic/fast.si tight--> |

- **The gauntlets first**: one piece, the best single one there is, for either player and whoever is controlled. Estella's
  Yinglung set stays complete. They give Arts Intensity and Physical DMG, which raise the hits that shatter and
  lift the enemy.
- **Si's two pay only together.** The Hands PPE alone does nothing much, and the slab alone loses about 5%, because it breaks the
  Yinglung set. Keep the first in the bag until the other is there.
  They are the two that Si wears in [Ink Melt](ink-melt.md#what-to-farm) already, and for a player who controls Si they are worth as
  much as the gauntlets.
- **Arcane's slab: not for this team.** It is what [Kay's Typhoeus team](typhoeus-arcane-liino-kay.md) wants; here it gives a
  casual player 1% and costs a fast one more.
- **The four AIC pieces pay only complete**, but for the gloves; each of the others alone loses 1.5 to 3%. For what they add on
  the gauntlets, three pieces more, they come last.
- **Decide on the team before farming.** The gauntlets are for this one alone: with Rossi or Last Rite in it they bring
  nothing, with [Estella's whole kit](estella.md#what-to-farm) pressed beside Rossi neither.
- The LYNX Slab for Si is the one the Rossi teams want on Si too; the rest of Si's set for those teams doesn't suit this one.

### What to farm for the better teams

The same loop over the three better teams for both players (round 156), 128 seeds from 400001, each piece alone against today's
gear, casual / at 0.3 s. The lists stay the same with these too.

| Change (one piece each) | Rossi for Arcane | Rossi for Akekuri | Last Rite for Akekuri |
|---|---|---|---|
| **Rossi: LYNX Slab** for the Type 50 Yinglung Radar T1 | **+3.4% ± 0.0<!--rossi.slab/rossi casual-->** / +2.3% ± 0.0<!--rossi-fast.slab/rossi-fast tight--> | **+3.0% ± 0.0<!--rossi-for-akekuri.slab/rossi-for-akekuri casual-->** / +2.4% ± 0.0<!--rossi-for-akekuri-fast.slab/rossi-for-akekuri-fast tight--> | – |
| **Estella: Swordmancer TAC Gloves** for the Æthertech Light Gloves | +1.9% ± 0.0<!--rossi.tac-gloves/rossi casual--> / +1.5% ± 0.0<!--rossi-fast.tac-gloves/rossi-fast tight--> | +1.7% ± 0.0<!--rossi-for-akekuri.tac-gloves/rossi-for-akekuri casual--> / +1.4% ± 0.0<!--rossi-for-akekuri-fast.tac-gloves/rossi-for-akekuri-fast tight--> | 0.0% ± 0.0<!--lastrite.tac-gloves/lastrite casual--> / 0.0% ± 0.0<!--lastrite-fast.tac-gloves/lastrite-fast tight--> |
| Estella: Grizzled Edge Gauntlets for the same | −0.3% ± 0.0<!--rossi.gauntlets/rossi casual--> / −0.3% ± 0.0<!--rossi-fast.gauntlets/rossi-fast tight--> | −0.2% ± 0.0<!--rossi-for-akekuri.gauntlets/rossi-for-akekuri casual--> / 0.0% ± 0.0<!--rossi-for-akekuri-fast.gauntlets/rossi-for-akekuri-fast tight--> | −0.2% ± 0.0<!--lastrite.gauntlets/lastrite casual--> / −0.1% ± 0.0<!--lastrite-fast.gauntlets/lastrite-fast tight--> |
| Arcane: Eternal Xiranite Bracing Slab for one Auxiliary Arm | – | −0.2% ± 0.5<!--rossi-for-akekuri.bracing-slab/rossi-for-akekuri casual--> / −4.2% ± 0.3<!--rossi-for-akekuri-fast.bracing-slab/rossi-for-akekuri-fast tight--> | +1.2% ± 0.4<!--lastrite.bracing-slab/lastrite casual--> / +1.4% ± 0.3<!--lastrite-fast.bracing-slab/lastrite-fast tight--> |
| *Last Rite: Khravengger for Sundered Prince (the owner doesn't have it)* | – | – | +14.7% ± 0.4<!--lastrite.khravengger/lastrite casual--> / +18.2% ± 0.2<!--lastrite-fast.khravengger/lastrite-fast tight--> |

- **Rossi: the LYNX Slab, before anything else.** One piece, 2 to 4% in every team Rossi is in, the Gilberta and Mimino teams too.
  Rossi's other three pieces, MI Security, stay. A second Scope T1 in that place is worth 0.5 to 1% less. The Frontiers
  Armor T2 pays only beside that second Scope, and in the Gilberta team not even then (−9 to −20%): leave it.
- **Estella: which gloves depends on the team.** The gauntlets are for this page's team alone (+4 to 5% there); there the TAC
  Gloves give +2.5% ± 0.0<!--list.tac-gloves/list casual--> / +2.3% ± 0.0<!--fast.tac-gloves/fast tight-->. With Rossi the gauntlets bring nothing and the TAC Gloves 1.4 to 1.9%.
  **If you change between the teams, the TAC Gloves are the pair that helps in all of them.** With Last Rite
  controlled neither matters.
- **Last Rite: Tide Surge stays.** Wave Swell Heavy Armor, Gauntlets, Hanging River O2 Tube and the LYNX Slab, what the owner's
  Last Rite wears (2026-12-28). The loops tried 41 builds, all with Khravengger, from every set, for both players, with Estella and with Last Rite controlled: the nearest other
  mixture of Tide Surge pieces is 1% behind, the nearest other set (AIC Fieldwork or Type 50 Yinglung) 8 to 10%. The weapon matters
  more: against Khravengger the team deals 13% less with the owner's Sundered Prince or with Amaranthine Tassel, and 19% less with the
  best 5★ (Seeker of Dark Lung at full dupes).
- **Arcane's slab** is for the team with Last Rite only, and small there: +2% (casual) and +1% (at 0.3 s) with both Auxiliary Arms
  replaced. Beside Rossi, and in this page's team, it costs a fast player 4%.
- **Si**: nothing that helps everywhere. The two pieces of the table above give 1% (casual) and cost a fast player 3 to 7%.

(The two gear sections of November 2026, measured with older lists and rules, are gone; `git show
337c6e26:docs/teams/estella-si-akekuri-arcane.md` has them.)
