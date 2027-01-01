<!-- scripts/team-pages.ts wrote each number with a comment behind it, from ink-melt.forms; code at 990c6be9; seeds 512 from 400001, 160 from 31001, 128 from 400001, 32 from 500001, 128 from 31001; made of lists=18d1a29b85 builds=34db0c12f1 player=40b92d04b7 kits=9f717908e4 core=307f154f21 -->
# Ink Melt (Laevatain, Si, Wulfgard, Ardelia)

**In short** (round 158, 2026-12-28): **play it with Arcane in Wulfgard's place**
([the lists](#is-wulfgard-replaceable-2026-12-25)). That deals 68,528<!--arcane casual--> DPS over 300 s to a casual
player and 81,694<!--arcane-fast tight--> to one who reacts to everything in 0.3 s, with
[a list](../../examples/variants/ink-melt-arcane.rules.json) as plain as the team's own. Liino or Akekuri there do about as well.
With Wulfgard, whom the owner doesn't play, it is 59,769<!--list casual--> and 72,148<!--list tight-->, one list of
[10 rules](#what-to-play) for every player. [To farm](#what-to-farm) for it: two pieces of Si's.

EndfieldHub's top-rated team (2026-11-05 list), simulated under the
assumptions of the owner's first team
([estella-si-akekuri-arcane.md](estella-si-akekuri-arcane.md)): Rhodagn
Lv90, expected crits, with full ultimate energy at the start and from
zero. Files:
[ink-melt.scenario.json](../../examples/ink-melt.scenario.json),
[-zero](../../examples/ink-melt-zero.scenario.json) and
[the rule list](../../examples/ink-melt.rules.json).

## Builds

The 6-stars P0 with their signature weapons at 9/9/4, Ardelia with hers at 9/9/5 (the owner has a dupe), Wulfgard P5 with his at
9/9/9, as the owner has their 4- and 5-stars and every 5-star weapon. Level 90,
skills 12, weapons at 90, full artifice. Laevatain's, Wulfgard's and Ardelia's gear is our choice (2026-11-15), and so is
Si's here, which the owner doesn't have yet ([What to farm](#what-to-farm), 2026-12-27); base versions:

| Slot | Operator | Weapon | Gear |
|---|---|---|---|
| 1 | Laevatain | Forgeborn Scathe | Hot Work Exo-Rig, Gauntlets, Pyrometer; LYNX Slab |
| 2 | Si | Jade Vessel | Type 50 Yinglung Soft Armor, Gloves, Beacon; LYNX Slab |
| 3 | Wulfgard | Rational Farewell | Hot Work Exoskeleton, Power Bank ×2; Bonekrusha Wristband |
| 4 | Ardelia | Dreams of the Starry Beach | Hot Work Exo-Rig, Hands PPE, Insulation Slab; LYNX Slab |

Laevatain in slot 1 turns Si's infliction to Heat and gives Laevatain her
combo cooldown cut. Si's ultimate gives the team Cryo and Heat Amp
whatever her battle skill does.

The team order was measured in round 57 (none of the game's 24 combo
priorities beat it) and not since.

## What to play

Laevatain is the operator you control. There is no opener. At every moment play
the first of these that applies and can start; when none does, Laevatain's basic
attacks. One ultimate at a time: while an operator's ultimate is shown, no other
one can be pressed. The combo key fires the combo that lit up first, so the combo lines aren't an order
among combos: a line's place says only which other presses go before it.

1. Si's battle skill when her button offers it (Artful Intent, not a stroke).
2. Si's ultimate when it's ready.
3. Si's combo when it lights up.
4. **Ardelia's combo is lit and Wulfgard's ultimate is ready: his ultimate**, then her combo.
5. Ardelia's combo.
6. Wulfgard's combo.
7. **Laevatain's ultimate when it's ready and her combo isn't lit.** If it is lit, the combo first.
8. The enemy has Corrosion: Ardelia's battle skill. Her combo has just put it
   there, so the two go together.
9. The enemy isn't burning (no Combustion): Laevatain's battle skill, not while she is
   in her ultimate's form.
10. Laevatain's combo, not while she is in her ultimate's form.

Never pressed: Ardelia's ultimate and Wulfgard's battle skill.

**What to look at** is the enemy: Corrosion on it means Ardelia's battle skill, no fire on it
Laevatain's. There is no SP to count and no pair of ultimates to line up any more, as the list
before had.

*What each part is worth* (one thing changed at a time, both starts, 160 seeds from
31001, paired against the list):

| Change | Casual player | At 0.3 s |
|---|---|---|
| no battle skill of Ardelia's | −19.8% ± 0.4<!--no-ardelia-b/list casual--> | −21.9% ± 0.2<!--no-ardelia-b/list tight--> |
| no battle skill of Si's | −29.2% ± 0.5<!--no-si-b/list casual--> | −29.2% ± 0.2<!--no-si-b/list tight--> |
| Si's battle skill last instead of first | −0.4% ± 0.3<!--si-b-last/list casual--> | −4.2% ± 0.2<!--si-b-last/list tight--> |
| Laevatain's battle skill also while the enemy burns | −4.0% ± 0.5<!--burning/list casual--> | −9.1% ± 0.3<!--burning/list tight--> |
| no ultimate of Wulfgard's | −2.6% ± 0.4<!--no-wulf-ult/list casual--> | −6.6% ± 0.2<!--no-wulf-ult/list tight--> |
| Wulfgard's ultimate as soon as it's ready | −2.9% ± 0.5<!--wulf-ready/list casual--> | −5.0% ± 0.3<!--wulf-ready/list tight--> |
| Laevatain's ultimate as soon as it's ready | −0.2% ± 0.4<!--laevatain-u-ready/list casual--> | −4.3% ± 0.2<!--laevatain-u-ready/list tight--> |
| Laevatain's combo also in her ultimate's form | −1.7% ± 0.4<!--twilight/list casual--> | −0.8% ± 0.2<!--twilight/list tight--> |
| Ardelia's ultimate too, when it's ready | −1.2% ± 0.4<!--ardelia-u/list casual--> | −2.1% ± 0.2<!--ardelia-u/list tight--> |

A casual player may press Laevatain's ultimate as soon as it is ready and loses nothing by it; a fast one
should wait for her combo first.

## Numbers

DPS over 300 s, 512 seeds from 400001 on which nothing was chosen. "The list before":
the one there was until round 151 (from round 126):

| Player | the list before | **the new list** | the new one against it |
|---|---|---|---|
| casual | 59,352<!--list-old casual--> | **59,769<!--list casual-->** | **+0.7% ± 0.2<!--list/list-old casual-->** |
| as in the logs | 62,441<!--list-old logs--> | **63,574<!--list logs-->** | +1.8% ± 0.2<!--list/list-old logs--> |
| everything in 0.3 s | 68,850<!--list-old tight--> | **72,148<!--list tight-->** | **+4.8% ± 0.1<!--list/list-old tight-->** |

By start: casual 61,635<!--list casual full--> from full energy and 57,903<!--list casual zero--> from
zero, at 0.3 s 76,186<!--list tight full--> and 68,110<!--list tight zero-->. By reaction (128 seeds): 71,664<!--list 0.1-->
at 0.1 s, 72,059<!--list 0.2--> at 0.2 s, 70,940<!--list 0.45--> at 0.45 s, 70,139<!--list 0.6--> at 0.6 s.

*How it was found* (round 151). Six searches from the list before found nothing. Then the look at who fits
Wulfgard's slot gave every operator the others' lists to start from, and Akekuri's, with Wulfgard in
her place, played 8% better at 0.3 s, for many more signs to watch. Twelve searches from it and its plainer
forms ended here, six more from here found nothing worth another sign.
[That first one](../../scripts/probes/planning/found-round-151/ink-melt.rules.json), with 72<!--list-most complexity--> points of
complexity against 52<!--list complexity-->, is +3.1%<!--list-most/list tight--> on this one at 0.3 s and −10.0%<!--list-most/list casual--> for a casual player.

**Star of Tomorrow suits Wulfgard better** than Rational Farewell: +2.6% ± 0.4<!--list.star-of-tomorrow/list casual--> casual
and +3.3% ± 0.2<!--list.star-of-tomorrow/list tight--> at 0.3 s with this very list, both weapons at 9/9/9 (128 seeds). The
example keeps his own weapon. The owner has a Star of Tomorrow at full dupes, on Mimino,
who isn't in this team.

The 60 s timelines in the scenario files are written down from runs of earlier lists,
not searched.

## Who contributes what

`efsim rules --contribution --by-kind`, both starts, 32 seeds from 500001
("credited": the damage an operator is responsible for, its buffs on the others'
hits included):

| Operator | casual: own hits | credited | fast: own hits | credited |
|---|---|---|---|---|
| Laevatain | 58.5%<!--list casual Laevatain own--> | 42.7%<!--list casual Laevatain credited--> | 57.8%<!--list tight Laevatain own--> | 40.3%<!--list tight Laevatain credited--> |
| Si | 26.3%<!--list casual Si own--> | 31.8%<!--list casual Si credited--> | 27.3%<!--list tight Si own--> | 32.9%<!--list tight Si credited--> |
| Ardelia | 6.5%<!--list casual Ardelia own--> | 19.6%<!--list casual Ardelia credited--> | 6.1%<!--list tight Ardelia own--> | 21.0%<!--list tight Ardelia credited--> |
| Wulfgard | 8.7%<!--list casual Wulfgard own--> | 5.9%<!--list casual Wulfgard credited--> | 8.7%<!--list tight Wulfgard own--> | 5.8%<!--list tight Wulfgard credited--> |

**Wulfgard is worth more to this team than what he is credited with**: it loses about 15%
without him (casual, its list searched again), because the others use up the
Heat he puts on the enemy, and that damage counts as theirs.

SP: 12.5<!--list casual SP--> a second (casual), 13.0<!--list tight SP--> (fast).

## Is Wulfgard replaceable? (2026-12-25)

**Yes: with Arcane, Liino or Akekuri in his slot the team deals more**, for a casual player as
for a fast one, and at 0.3 s the three do about the same. All lists, Wulfgard's too, were searched
again in round 151 (2026-12-27). DPS over 300 s, both starts, 512 seeds from 400001, against Wulfgard's
list above:

| In the slot | Casual | As in the logs | At 0.3 s |
|---|---|---|---|
| **Arcane** (P0, WILL) | **68,528<!--arcane casual-->** (+14.7% ± 0.3<!--arcane/list casual-->) | 71,469<!--arcane logs--> (+12.4% ± 0.2<!--arcane/list logs-->) | **81,694<!--arcane-fast tight-->** (+13.2% ± 0.2<!--arcane-fast/list tight-->) |
| **Liino** (P0) | **66,916<!--liino casual-->** (+12.0% ± 0.3<!--liino/list casual-->) | 69,854<!--liino logs--> (+9.9% ± 0.2<!--liino/list logs-->) | **83,236<!--liino-fast tight-->** (+15.4% ± 0.1<!--liino-fast/list tight-->) |
| Akekuri (P5) | 65,110<!--akekuri casual--> (+8.9% ± 0.3<!--akekuri/list casual-->) | 67,714<!--akekuri logs--> (+6.5% ± 0.2<!--akekuri/list logs-->) | 83,457<!--akekuri-fast tight--> (+15.7% ± 0.1<!--akekuri-fast/list tight-->) |
| Wulfgard (P5) | 59,769<!--list casual--> | 63,574<!--list logs--> | 72,148<!--list tight--> |

**At 0.3 s the three are level**: Akekuri's fast list is new, more than a tenth better than the one before.
For a casual player Arcane is a little ahead of Akekuri, by about as much as can be told. A gap between two
of them means something from about 5% for a casual player and 10% at 0.3 s
([why](../design/rules.md#how-much-of-it-is-luck-round-141)).

Each has a list for the casual player (played as in the logs too) and one for fast
reactions: [Arcane's](../../examples/variants/ink-melt-arcane.rules.json) and
[the fast one](../../examples/variants/ink-melt-arcane-precise.rules.json),
[Liino's](../../examples/variants/ink-melt-liino.rules.json) and
[the fast one](../../examples/variants/ink-melt-liino-precise.rules.json),
[Akekuri's](../../examples/variants/ink-melt-akekuri.rules.json) and
[the fast one](../../examples/variants/ink-melt-akekuri-precise.rules.json). The slot left
empty is −16.7% ± 0.1<!--empty-slot/list tight--> at 0.3 s (`efsim slot`'s list, searched for the three who
are left).

**Arcane's list for a casual player is Wulfgard's with Arcane's presses in place of his**
(rule 4 with one difference: the ultimate as soon as it is ready, not only when Si's combo
is lit). Arcane's battle skill is never pressed.

**Who to control with Arcane: Laevatain or Si**, whichever you like better. For a casual player the same list deals about as much with
either (Si −1.1% ± 0.5<!--arcane.si-controlled/arcane casual-->). At 0.3 s the fast list is made for Laevatain (Si −9.5% ± 0.4<!--arcane-fast.si-controlled/arcane-fast tight-->);
lists searched for Si end level with it, but ask for more signs to watch, so they aren't kept. **Laevatain has to stand in slot 1**:
with these lists Si there deals −23.0%<!--arcane.si-slot1/arcane casual--> for a casual player and −19.9%<!--arcane-fast.si-slot1/arcane-fast tight--> at 0.3 s,
Arcane −22.6%<!--arcane.arcane-slot1/arcane casual--> and −21.9%<!--arcane-fast.arcane-slot1/arcane-fast tight-->, Ardelia
−22.7%<!--arcane.ardelia-slot1/arcane casual--> and −21.9%<!--arcane-fast.ardelia-slot1/arcane-fast tight-->. Lists searched for each of them don't
make up for it (round 158).

**Why Arcane, and only with this build.** Will above Intellect (WILL mode) lets the combo light on any
Arts Infliction and repeat it: another stack of Heat for Laevatain, who fights with it. The
ultimate and the weapon (Solemn Phalanx) then raise the Arts damage the enemy takes, which is most
of what this team deals: of what Arcane is credited with, four fifths is on teammates' hits. With both
Auxiliary Arms at 3/3/3 instead of the owner's 3/0/3, Intellect is the higher one, and the same
search ended 7% behind Wulfgard (casual) and 12% (at 0.3 s). Arcane is also in the owner's Estella
and Typhoeus teams. No development log has the four together, so nothing real confirms it yet.

**Liino's list for a casual player**, the first that applies; else Laevatain's basic
attacks:

1. Liino's battle skill whenever her button shows it (never End Stance), unless
   Laevatain's combo is lit.
2. Si's and Laevatain's ultimates both ready: Si's, then Laevatain's.
3. Liino's ultimate when it's ready, then Laevatain's battle skill.
4. SP at 250: Laevatain's battle skill.
5. Si's battle skill when her button offers it.
6. The enemy has Corrosion: Ardelia's battle skill.
7. The combos as they light up: Laevatain's, Si's, Liino's, Ardelia's.
8. From 150 SP with a Heat infliction on the enemy: Laevatain's battle skill, then her
   combo if it is lit.

The fast one (10 rules) presses Liino's battle skill unless Liino's own combo is lit, and
holds Liino's ultimate for 150 SP: then Liino's battle skill (if the button shows it), the
ultimate, Laevatain's battle skill, one after the other. Si's and Laevatain's ultimates start,
both ready, only while Laevatain's combo isn't lit, with that combo right behind them if it lights up.
Ardelia's battle skill waits while Laevatain's combo is lit or the enemy has Electrification,
and Ardelia's ultimate goes right behind Ardelia's combo. Laevatain's battle skill goes at 150 SP
while Si's combo isn't lit, whatever is on the enemy, with Laevatain's combo behind it.

**Arcane's fast list** (new, 10 rules, much plainer than the one before for 1% less) has no pairs to
keep in mind: every ultimate when it is ready, Arcane's once a Heat infliction is on the enemy. Si's battle
skill whenever the button offers it, before anything else; Ardelia's on Corrosion; Laevatain's combo only
below 100 SP; Laevatain's battle skill at every 100 SP that are left.

**Why Liino, who boosts Nature and Electric.** That part does little here. Her ATK
buffs have no element: her weapon's (Bedazzling Night Debut: each heal raises the
healed operator's ATK, stacked and nearly always up; checked by damage on
the logs, [open problems](../open-problems.md), "Liino: her one-sided
landings and her Medicant layers") and those of her two stances. **Much of the lead is that weapon**: another one costs her team, with JET −8.5% ± 0.0<!--liino.jet/liino casual-->
(casual) and −9.2% ± 0.0<!--liino-fast.jet/liino-fast tight--> (at 0.3 s), with Valiant −13.0% ± 0.1<!--liino.valiant/liino casual--> and −13.3% ± 0.0<!--liino-fast.valiant/liino-fast tight-->,
the lists unchanged. No development log has Laevatain and
Liino in one team, so nothing real confirms this pairing yet. On an enemy with more Heat
Resistance her lead grows a little (from 9% at 0 to 13% at 50, measured with other lists).

**Akekuri's fast list** (new, 11 rules). Start with **Laevatain's ultimate**. Then the first that applies;
else Laevatain's basic attacks:

1. Laevatain's ultimate is ready and Laevatain's combo isn't lit: press it, then Akekuri's combo if
   it is lit.
2. Si's ultimate when it is ready.
3. The enemy has Corrosion and SP is below 250: Ardelia's battle skill.
4. Akekuri's ultimate is ready and the enemy's Stagger bar is below 85%: press it.
5. Laevatain's combo. Si's.
6. Ardelia's combo is lit and Ardelia's ultimate is ready: the combo, the ultimate, Laevatain's battle
   skill, one movement. Else Ardelia's combo alone.
7. Akekuri's combo.
8. Si's battle skill when the button offers it, below 250 SP.
9. The enemy isn't burning (no Combustion): Laevatain's battle skill.

What it has that the one before hadn't: **Ardelia's ultimate** (−11.3% ± 0.3<!--akekuri-fast.no-ardelia-ult/akekuri-fast tight--> without rule 6's first
half), and Akekuri's **not when the enemy is about to be Staggered** (−6.4% ± 0.3<!--akekuri-fast.each-ready/akekuri-fast tight--> as soon as it is
ready): the Stagger lights Akekuri's combo, and that would end the ultimate early.

**Akekuri's Heat Infliction adds nothing.** The owner expected her to fit, as her battle
skill applies Heat Infliction and Laevatain feeds on it. Neither list presses it: at 0.3 s
it costs −8.0% ± 0.3<!--akekuri-fast.akekuri-battle/akekuri-fast tight--> right before her ultimate and −7.6% ± 0.3<!--akekuri-fast.akekuri-battle-200/akekuri-fast tight--> at 200 SP (in the
list before round 126, pressed often, 8 to 50%). Laevatain's Heat stacks matter, but she fills them herself: a press of
Akekuri's costs the same 100 SP as one of hers for the same one stack, and deals
about 20,000 against about 50,000. What Akekuri does give: team ATK (her weapon,
her ultimate), Frontiers' damage bonus and SP.

### Everyone else in the slot (2026-12-27)

`efsim slot` over the whole roster (docs/design/rules.md "Who fits this slot"): two to four
searches each, from the lists above and from each other's, 64 seeds, both starts, against the best list it
has for Wulfgard (at 0.3 s one with many more signs to watch than the one above, 3% ahead of it). Under 5%
(casual) and 10% (at 0.3 s) it can't tell: so Arcane, Akekuri and Liino are better than Wulfgard, and Perlica
to Gilberta about as good. In round 157 those 10 to 20% behind at 0.3 s got two more searches, one of them from the
simplest lists there are: Antal gained 6 points, the others 2 at most, and none is ahead of Wulfgard.

| In the slot | Casual | At 0.3 s |
|---|---|---|
| Arcane | +15.3% | +14.1% |
| Liino | +11.9% | +12.1% |
| Akekuri | +9.8% | +12.9% |
| Perlica | +4.6% | +3.0% |
| Rossi | +0.3% | −6.2% |
| Last Rite (with Khravengger, which the owner doesn't have) | −2.3% | −10.3% |
| Kay | −2.9% | −2.9% |
| Alesh | −3.2% | −6.6% |
| Gilberta | −4.7% | −8.0% |
| Typhoeus | −6.0% | −13.5% |
| Antal | −7.3% | −7.4% |
| nobody | −14.8% | −18.6% |

The others (Chen Qianyu, the Endministrator, Arclight, Lifeng, Estella, Purrchena, Mimino, Xaihi, Snowshine,
Pogranichnik, Da Pan, Fluorite, Avywenna, Catcher, Ember) are 8 to 14% behind for a casual player and 9 to 17%
(Ember 23%) at 0.3 s. They wear the gear of the teams they came from or a default, not gear chosen for this one.

**Without Wulfgard** the team loses far more than the report credits him
with: what his presses set up for the others (his combo's Heat Infliction, his
ultimate's Combustion) isn't credited (docs/design/rules.md "The contribution report",
"Not credited").

## What to farm

**Si's Type 50 Yinglung Gloves (Hands PPE) and LYNX Slab**, the two pieces that Si wears on this page and not yet in the
owner's other teams, where it's the Rift Trekker Gloves and a second Beacon. They are the same two that
[Estella's team](estella-si-akekuri-arcane.md#what-to-farm) wants, and only pay together. What the team deals without them,
both starts, 128 seeds from 400001:

| In Wulfgard's slot | Casual | At 0.3 s |
|---|---|---|
| Arcane | −1.6% ± 0.3<!--arcane.si-today/arcane casual--> | +0.2% ± 0.4<!--arcane-fast.si-today/arcane-fast tight--> |
| Liino | −2.0% ± 0.2<!--liino.si-today/liino casual--> | −2.1% ± 0.0<!--liino-fast.si-today/liino-fast tight--> |
| Akekuri | −1.8% ± 0.2<!--akekuri.si-today/akekuri casual--> | −3.5% ± 0.3<!--akekuri-fast.si-today/akekuri-fast tight--> |
| Wulfgard | −1.3% ± 0.4<!--list.si-today/list casual--> | −4.1% ± 0.2<!--list.si-today/list tight--> |

The AIC Fieldwork set that [the Rossi teams](si-mimino-rossi-akekuri.md#what-to-farm) want on Si costs 3 to 6% in every one of these four.

**Laevatain, Ardelia and Wulfgard: nothing.** What they wear is only our choice, so a better set would simply replace it here.
`efsim gear-loop` (2026-12-27) looked for one, for a casual and for a fast player, in this team and with each of the three in
Wulfgard's slot, and searched the list again for what it found.

One set beats today's, **and only beside Wulfgard**: Laevatain in **AIC Fieldwork Plate, Gloves and Machete**, with the LYNX Slab
that is already there. Fully artificed, both starts, 128 seeds from 400001, against Hot Work with the same list:

| In Wulfgard's slot | Casual | At 0.3 s |
|---|---|---|
| Wulfgard | **+2.3% ± 0.5<!--list.laevatain-aic/list casual-->** | **+4.1% ± 0.2<!--list.laevatain-aic/list tight-->** |
| Arcane | −6.7% ± 0.3<!--arcane.laevatain-aic/arcane casual--> | −12.5% ± 0.3<!--arcane-fast.laevatain-aic/arcane-fast tight--> |
| Liino | −4.6% ± 0.4<!--liino.laevatain-aic/liino casual--> | −11.0% ± 0.2<!--liino-fast.laevatain-aic/liino-fast tight--> |
| Akekuri | −6.3% ± 0.3<!--akekuri.laevatain-aic/akekuri casual--> | −8.6% ± 0.3<!--akekuri-fast.laevatain-aic/akekuri-fast tight--> |

- **Why it turns.** Hot Work gives its wearer +50% Heat DMG for 10 s when *they* set the enemy on fire (Combustion). Beside Wulfgard his
  ultimate often does that, and Laevatain's set sleeps. With anyone else in the slot the fire is hers. AIC Fieldwork's
  bonus is smaller, but always on.
- **So the example keeps Hot Work**: with it Laevatain can go into the three better teams as they are. Whoever stays with Wulfgard
  and has the AIC pieces anyway can wear them, all three at once: any one of them alone loses 5 to 10%, because it breaks Hot Work.
- With its own search the new set got the same list for a casual player. At 0.3 s one list was 1.6% better in it, a few signs simpler too.
- **Everybody else keeps what they wear.** Ardelia's and Wulfgard's other sets are worth 1.3% at most, for four pieces, and only
  at 0.3 s; Liino's best new set is +1.2% ± 0.4 for four pieces.

(The two gear sections of November 2026, with the logs' and the guide sites' loadouts, were measured with older lists and rules
and are gone; `git show 337c6e26:docs/teams/ink-melt.md` has them.)

## EndfieldHub's numbers are not comparable

Their 53,914 is a spreadsheet model: a fixed 60 s rotation (1 ultimate, 3
battle skills, combos on cooldown, 3 basic chains each), no enemy DEF or
resistance (our Rhodagn's 100 DEF halves every hit), no gear, support
buffs assumed aligned with the carry's ultimate, no animation time.
Their ranking and ours agree that Ink Melt is strong; the absolute numbers
don't compare.
