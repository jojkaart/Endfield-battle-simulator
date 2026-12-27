<!-- scripts/team-pages.ts wrote each number with a comment behind it, from estella-si-akekuri-arcane.forms; code at ba3cde97; seeds 512 from 400001, 160 from 31001, 128 from 400001, 32 from 500001; made of lists=81332682ac builds=198aa8b2ac player=b4c416fd1a kits=a82779e314 core=62018dcb15 -->
# Estella, Si, Akekuri, Arcane (the owner's team, 2026-11-14)

**In short** (round 154, 2026-12-27): one rule list for everybody,
[below](#what-to-play). It deals 43,971<!--list casual--> DPS over 300 s to
a casual player, and **47,352<!--list.si casual--> if you control Si instead of Estella** ([why](#who-to-control)). For a player who
reacts to everything in 0.3 s there is [a second list](#if-you-react-fast), with 54,393<!--fast tight--> (Estella
controlled). **Rossi in Arcane's place brings over a third more** ([who fits the slots](#who-fits-the-slots)), but then it is hardly
Estella's team any more. The first piece [to farm](#what-to-farm) is Estella's Grizzled Edge Gauntlets.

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

## Who fits the slots

Estella stays, it is her team. `efsim slot` tried everybody on the owner's roster in each of the other
three slots (2026-12-27): two to four searches each, from the lists above and from each other's, 64 seeds,
both starts, Estella controlled. In brackets, at 0.3 s. A gap says something from 5% for a casual player and
10% at 0.3 s ([why](../design/rules.md#how-much-of-it-is-luck-round-141)); below that it can't tell.

| Instead of … | Arcane | Akekuri | Si |
|---|---|---|---|
| **Rossi** | **+33.7%** (+31.5%) | **+30.0%** (+25.0%) | **+13.5%** (+11.4%) |
| Last Rite | −0.6% (−4.7%) | **+33.3%** (+17.4%) | −10.3% (−10.5%) |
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
Whoever isn't in one of the owner's teams wears gear chosen for another team or a default, Last Rite and
Laevatain too: for them the gaps are less sure than for Rossi, whose build is the owner's.

**Rossi beats whoever stands there in every slot.** In Akekuri's, Last Rite does as well, and at 0.3 s Laevatain too. The three
better teams played again on fresh seeds, 512 from 400001, both starts, Estella controlled:

| Team | Casual | As in the logs | At 0.3 s |
|---|---|---|---|
| Estella, Si, Akekuri, **Rossi** | **60,064<!--rossi casual-->** | 63,481<!--rossi logs--> | **72,275<!--rossi-fast tight-->** |
| Estella, Si, Arcane, **Last Rite** | 57,099<!--lastrite casual--> | 59,306<!--lastrite logs--> | 64,133<!--lastrite-fast tight--> |
| Estella, Si, Arcane, **Rossi** | 56,613<!--rossi-for-akekuri casual--> | 59,296<!--rossi-for-akekuri logs--> | 67,336<!--rossi-for-akekuri-fast tight--> |
| Estella, Si, Akekuri, Arcane | 43,971<!--list casual--> | 46,318<!--list logs--> | 54,393<!--fast tight--> |

For a casual player Rossi in Arcane's place is just far enough ahead of the other two to say so; at 0.3 s it can't be told from
Rossi in Akekuri's. With Si controlled today's team is at 47,352<!--list.si casual-->, so the lead shrinks to about a quarter:
beside Rossi it is Estella who is better controlled, by 1 to 4% for a casual player and 7 to 11% at 0.3 s (128 seeds).

**What it does to Estella.** The new damage is Rossi's or Last Rite's, not Estella's. With Rossi the SP goes into Rossi's
battle skill: Estella's is never pressed, so hardly anything freezes solid, and that is what lights Estella's
combo. What is left of Estella are the basic attacks and the ultimate, with Rossi 10.6%<!--rossi casual Estella credited--> of the
damage instead of 25.9%<!--list casual Estella credited-->. Whoever wants to play Estella keeps the team above; whoever
wants the most from Si, Akekuri and Rossi puts [Gilberta or Mimino](si-mimino-rossi-akekuri.md) beside them, not
Estella: both deal more still.

### With Rossi in Arcane's slot

[The list](../../examples/variants/estella-si-akekuri-rossi.rules.json) for everybody. No opener. The first that
applies; else Estella's basic attacks:

1. The combos as they light up: Akekuri's (not during Akekuri's ultimate, which it would end), Si's, Rossi's.
2. Every ultimate when it is ready: Akekuri's, Si's, Estella's, Rossi's.
3. Si's battle skill when the button offers it.
4. **At every 100 SP: Rossi's battle skill.**

Without Estella's ultimate it is simpler still and costs about 2%.
[The fast one](../../examples/variants/estella-si-akekuri-rossi-precise.rules.json) is worth
+11.8% ± 0.1<!--rossi-fast/rossi tight--> to a player who reacts in 0.3 s, for hardly more to watch (complexity
45<!--rossi-fast complexity--> against 42<!--rossi complexity-->), and −1.8% ± 0.2<!--rossi-fast/rossi casual--> to a casual one. Three things differ:

- **Rossi's and Si's ultimates go together**: when both are ready, Rossi's, then Si's.
- Akekuri's ultimate waits until SP is below 100.
- Right behind Si's combo: Rossi's battle skill.

The ultimates come before the combos there.

### With Last Rite in Akekuri's slot

Last Rite in slot 1, so Si's battle skill puts Cryo on the enemy.
[The list](../../examples/variants/estella-si-lastrite-arcane.rules.json) for everybody:

1. Every ultimate when it is ready: Si's, Arcane's, Last Rite's.
2. The combos as they light up, and **right after Arcane's: Last Rite's battle skill**.
3. Si's battle skill when the button offers it.
4. At every 100 SP: Last Rite's battle skill.

Estella only attacks here. Estella's ultimate when it is ready adds about 1% for a casual player.
Control Si instead of Estella for +1.6% ± 0.4<!--lastrite.si/lastrite casual--> (casual).
[The fast one](../../examples/variants/estella-si-lastrite-arcane-precise.rules.json) (+3.1% ± 0.1<!--lastrite-fast/lastrite tight-->
at 0.3 s, −5.3% ± 0.2<!--lastrite-fast/lastrite casual--> casual) starts with Arcane's ultimate and saves: Last Rite's ultimate
first; Si's and Last Rite's battle skills only from 200 SP, Estella's at 250; the combos before all of these;
Arcane's and Si's ultimates when nothing else is due.

### With Rossi in Akekuri's slot

[The list](../../examples/variants/estella-si-rossi-arcane.rules.json) is that of Arcane's slot with Arcane in place of
Akekuri: every ultimate when it is ready, the combos as they light up, Si's battle skill when the button offers
it, Rossi's at every 100 SP. [The fast one](../../examples/variants/estella-si-rossi-arcane-precise.rules.json)
(+6.9% ± 0.2<!--rossi-for-akekuri-fast/rossi-for-akekuri tight--> at 0.3 s) holds Si's ultimate until the enemy's Stagger bar is 85% full
and Rossi's while there is Cryo on the enemy, and puts Estella's ultimate right behind Si's combo.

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
- **Pieces for several teams.** The LYNX Slab for Si is the one the Rossi teams want on Si too; the rest of Si's set for those
  teams doesn't suit this one. The best single piece of the owner's whole roster stays Rossi's LYNX Slab: with Rossi in
  Arcane's slot +3.4% ± 0.0<!--rossi.slab/rossi casual-->, in Akekuri's +3.1% ± 0.0<!--rossi-for-akekuri.slab/rossi-for-akekuri casual-->, and about as much in the Gilberta and Mimino
  teams.
- **Only for this team.** Once Rossi or Last Rite is in it, Estella's gauntlets bring nothing (−0.3% ± 0.0<!--rossi.gauntlets/rossi casual--> and
  0.0% ± 0.0<!--lastrite.gauntlets/lastrite casual-->), because Estella's damage is then mostly basic attacks. Decide on the team before farming.

(The two gear sections of November 2026, measured with older lists and rules, are gone; `git show
337c6e26:docs/teams/estella-si-akekuri-arcane.md` has them.)
