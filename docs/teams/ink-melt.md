<!-- scripts/team-pages.ts wrote each number with a comment behind it, from ink-melt.forms; code at ae0dbb71 with uncommitted changes; seeds 512 from 400001, 160 from 31001, 128 from 400001, 32 from 500001, 128 from 31001; made of lists=6ea1feff6a builds=2f9cc3cb43 player=40b92d04b7 kits=dc8d912fea core=62018dcb15 -->
# Ink Melt (Laevatain, Si, Wulfgard, Ardelia)

**In short** (round 151, 2026-12-27): one list for every player,
[10 rules](#what-to-play), new in this round. It deals
59,110<!--list casual--> DPS over 300 s to a casual player and 71,212<!--list tight--> to
one who reacts to everything in 0.3 s. **More comes from
[who stands in Wulfgard's place](#is-wulfgard-replaceable-2026-12-25)**: Arcane, Liino and Akekuri
all deal more.

EndfieldHub's top-rated team (2026-11-05 list), simulated under the
assumptions of the owner's first team
([estella-si-akekuri-arcane.md](estella-si-akekuri-arcane.md)): Rhodagn
Lv90, expected crits, with full ultimate energy at the start and from
zero. Files:
[ink-melt.scenario.json](../../examples/ink-melt.scenario.json),
[-zero](../../examples/ink-melt-zero.scenario.json) and
[the rule list](../../examples/ink-melt.rules.json).

## Builds

The 6-stars P0 with their signature weapons at 9/9/4, Wulfgard P5 with his at
9/9/9, as the owner has their 4- and 5-stars and every 5-star weapon (until
2026-12-25 the example had him at P0 and 9/9/4; the sections marked as older
are of that build). Level 90, skills 12, weapons at
90, full artifice; gear from `efsim gear` (below; base versions):

| Slot | Operator | Weapon | Gear |
|---|---|---|---|
| 1 | Laevatain | Forgeborn Scathe | Hot Work Exo-Rig, Gauntlets, Pyrometer; LYNX Slab |
| 2 | Si | Jade Vessel | Type 50 Yinglung Soft Armor, Gloves, Beacon; LYNX Slab |
| 3 | Wulfgard | Rational Farewell | Hot Work Exoskeleton, Power Bank ×2; Bonekrusha Wristband (until 2026-11-15: Hot Work Gloves) |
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
| no battle skill of Ardelia's | −18.9% ± 0.4<!--no-ardelia-b/list casual--> | −20.9% ± 0.2<!--no-ardelia-b/list tight--> |
| no battle skill of Si's | −29.3% ± 0.4<!--no-si-b/list casual--> | −29.4% ± 0.2<!--no-si-b/list tight--> |
| Si's battle skill last instead of first | −0.4% ± 0.2<!--si-b-last/list casual--> | −4.2% ± 0.2<!--si-b-last/list tight--> |
| Laevatain's battle skill also while the enemy burns | −3.8% ± 0.5<!--burning/list casual--> | −8.9% ± 0.3<!--burning/list tight--> |
| no ultimate of Wulfgard's | −2.5% ± 0.4<!--no-wulf-ult/list casual--> | −6.4% ± 0.2<!--no-wulf-ult/list tight--> |
| Wulfgard's ultimate as soon as it's ready | −2.8% ± 0.5<!--wulf-ready/list casual--> | −4.9% ± 0.3<!--wulf-ready/list tight--> |
| Laevatain's ultimate as soon as it's ready | −0.2% ± 0.4<!--laevatain-u-ready/list casual--> | −4.3% ± 0.2<!--laevatain-u-ready/list tight--> |
| Laevatain's combo also in her ultimate's form | −1.7% ± 0.4<!--twilight/list casual--> | −0.8% ± 0.2<!--twilight/list tight--> |
| Ardelia's ultimate too, when it's ready | −1.1% ± 0.4<!--ardelia-u/list casual--> | −2.1% ± 0.2<!--ardelia-u/list tight--> |

A casual player may press Laevatain's ultimate as soon as it is ready and loses nothing by it; a fast one
should wait for her combo first.

## Numbers

DPS over 300 s, 512 seeds from 400001 on which nothing was chosen. "The list before":
the one there was until round 151 (from round 126):

| Player | the list before | **the new list** | the new one against it |
|---|---|---|---|
| casual | 58,679<!--list-old casual--> | **59,110<!--list casual-->** | **+0.7% ± 0.2<!--list/list-old casual-->** |
| as in the logs | 61,669<!--list-old logs--> | **62,822<!--list logs-->** | +1.9% ± 0.2<!--list/list-old logs--> |
| everything in 0.3 s | 67,865<!--list-old tight--> | **71,212<!--list tight-->** | **+4.9% ± 0.1<!--list/list-old tight-->** |

By start: casual 60,953<!--list casual full--> from full energy and 57,268<!--list casual zero--> from
zero, at 0.3 s 75,181<!--list tight full--> and 67,242<!--list tight zero-->. By reaction (128 seeds): 70,768<!--list 0.1-->
at 0.1 s, 71,115<!--list 0.2--> at 0.2 s, 70,009<!--list 0.45--> at 0.45 s, 69,240<!--list 0.6--> at 0.6 s.

*How it was found* (round 151). Six searches from the list before found nothing. Then the look at who fits
Wulfgard's slot gave every operator the others' lists to start from, and Akekuri's, with Wulfgard in
her place, played 8% better at 0.3 s, for many more signs to watch. Twelve searches from it and its plainer
forms ended here, six more from here found nothing worth another sign.
[That first one](../../scripts/probes/planning/found-round-151/ink-melt.rules.json), with 72<!--list-most complexity--> points of
complexity against 52<!--list complexity-->, is +2.9%<!--list-most/list tight--> on this one at 0.3 s and −9.9%<!--list-most/list casual--> for a casual player.

**Star of Tomorrow suits Wulfgard better** than Rational Farewell: +2.6% ± 0.4<!--list.star-of-tomorrow/list casual--> casual
and +3.4% ± 0.2<!--list.star-of-tomorrow/list tight--> at 0.3 s with this very list, both weapons at 9/9/9 (128 seeds). The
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
| Laevatain | 58.5%<!--list casual Laevatain own--> | 43.0%<!--list casual Laevatain credited--> | 57.8%<!--list tight Laevatain own--> | 40.7%<!--list tight Laevatain credited--> |
| Si | 26.3%<!--list casual Si own--> | 32.0%<!--list casual Si credited--> | 27.4%<!--list tight Si own--> | 33.1%<!--list tight Si credited--> |
| Ardelia | 6.5%<!--list casual Ardelia own--> | 19.0%<!--list casual Ardelia credited--> | 6.1%<!--list tight Ardelia own--> | 20.3%<!--list tight Ardelia credited--> |
| Wulfgard | 8.7%<!--list casual Wulfgard own--> | 6.0%<!--list casual Wulfgard credited--> | 8.8%<!--list tight Wulfgard own--> | 5.9%<!--list tight Wulfgard credited--> |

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
| **Arcane** (P0, WILL) | **67,830<!--arcane casual-->** (+14.8% ± 0.3<!--arcane/list casual-->) | 70,688<!--arcane logs--> (+12.5% ± 0.2<!--arcane/list logs-->) | **80,866<!--arcane-fast tight-->** (+13.6% ± 0.2<!--arcane-fast/list tight-->) |
| **Liino** (P0) | **66,111<!--liino casual-->** (+11.8% ± 0.3<!--liino/list casual-->) | 68,948<!--liino logs--> (+9.8% ± 0.2<!--liino/list logs-->) | **82,154<!--liino-fast tight-->** (+15.4% ± 0.1<!--liino-fast/list tight-->) |
| Akekuri (P5) | 64,355<!--akekuri casual--> (+8.9% ± 0.3<!--akekuri/list casual-->) | 66,866<!--akekuri logs--> (+6.4% ± 0.2<!--akekuri/list logs-->) | 82,312<!--akekuri-fast tight--> (+15.6% ± 0.1<!--akekuri-fast/list tight-->) |
| Wulfgard (P5) | 59,110<!--list casual--> | 62,822<!--list logs--> | 71,212<!--list tight--> |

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
landings and her Medicant layers") and those of her two stances. **Much of the lead is that weapon**: another one costs her team, with JET −8.4% ± 0.0<!--liino.jet/liino casual-->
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

What it has that the one before hadn't: **Ardelia's ultimate** (−11.2% ± 0.2<!--akekuri-fast.no-ardelia-ult/akekuri-fast tight--> without rule 6's first
half), and Akekuri's **not when the enemy is about to be Staggered** (−6.4% ± 0.3<!--akekuri-fast.each-ready/akekuri-fast tight--> as soon as it is
ready): the Stagger lights Akekuri's combo, and that would end the ultimate early.

**Akekuri's Heat Infliction adds nothing.** The owner expected her to fit, as her battle
skill applies Heat Infliction and Laevatain feeds on it. Neither list presses it: at 0.3 s
it costs −7.9% ± 0.3<!--akekuri-fast.akekuri-battle/akekuri-fast tight--> right before her ultimate and −7.5% ± 0.3<!--akekuri-fast.akekuri-battle-200/akekuri-fast tight--> at 200 SP (in the
list before round 126, pressed often, 8 to 50%). Laevatain's Heat stacks matter, but she fills them herself: a press of
Akekuri's costs the same 100 SP as one of hers for the same one stack, and deals
about 20,000 against about 50,000. What Akekuri does give: team ATK (her weapon,
her ultimate), Frontiers' damage bonus and SP.

### Everyone else in the slot (2026-12-27)

`efsim slot` over the whole roster (docs/design/rules.md "Who fits this slot"): two to four
searches each, from the lists above and from each other's, 64 seeds, both starts, against the best list it
has for Wulfgard (at 0.3 s one with many more signs to watch than the one above, 3% ahead of it). Under 5%
(casual) and 10% (at 0.3 s) it can't tell: so Arcane, Akekuri and Liino are better than Wulfgard, and Perlica
to Gilberta about as good.

| In the slot | Casual | At 0.3 s |
|---|---|---|
| Arcane | +15.3% | +14.1% |
| Liino | +11.9% | +12.1% |
| Akekuri | +9.8% | +12.9% |
| Perlica | +4.6% | +3.0% |
| Rossi | +0.3% | −6.2% |
| Last Rite | −2.3% | −10.3% |
| Kay | −2.9% | −2.9% |
| Alesh | −3.2% | −6.6% |
| Gilberta | −4.7% | −8.0% |
| Typhoeus | −6.0% | −13.5% |
| Antal | −7.3% | −13.5% |
| nobody | −14.8% | −18.6% |

The others (Chen Qianyu, the Endministrator, Arclight, Lifeng, Estella, Purrchena, Mimino, Xaihi, Snowshine,
Pogranichnik, Da Pan, Fluorite, Avywenna, Catcher, Ember) are 8 to 14% behind for a casual player and 9 to 17%
(Ember 23%) at 0.3 s. They wear the gear of the teams they came from or a default, not gear chosen for this one.

**Without Wulfgard** the team loses far more than the report credits him
with: what his presses set up for the others (his combo's Heat Infliction, his
ultimate's Combustion) isn't credited (docs/design/rules.md "The contribution report",
"Not credited").

## Gear played by the rules (2026-11-16; the example keeps its gear)

*Both gear sections are of November 2026, before the rules of rounds 91 to
97, with the list of that time; not measured since. Read the gains as
hints, not as today's numbers.*

`efsim diagnose` and `efsim gear --rules` (docs/design/rules.md "Diagnosis,
marginal values, gear on rules"): the rule list below played over 300 s
on common seeds (8, more for noisy gains).

**What's inefficient:**

- Wulfgard's ultimate is the bottleneck: one Ultimate Gain Efficiency
  line on him is worth +6.6% ± 1.5 (16 seeds), five times his best damage
  line (main attribute +26.9%: +1.3%). His ultimate's buffs drive
  Laevatain, who deals 62% of the damage.
- Laevatain's own efficiency is worth less than nothing (−3.1% ± 1.1):
  her ultimate would come sooner but at worse moments for this list; her
  best lines are main attribute (+10.5% for +26.9%), Heat DMG (+6.7%) and
  DMG to Staggered (+5.8%). Si's efficiency likewise (−3.4% ± 1.1).
- Ardelia's ultimate is never cast (the list leaves it out on purpose:
  the search found it worth nothing), so her energy all overflows; it
  costs nothing but means her Ultimate Gain lines are dead weight.
- Wulfgard's combo is lit but unused 51 s of 300 (17%), Laevatain's 27 s.
- Team SP never reaches the cap.

**What to change:** Wulfgard's Bonekrusha Wristband → LYNX Gloves (an
Ultimate Gain Efficiency line for his Wristband's damage lines): his
ultimates go from 0.80 to 1.00 a minute, Laevatain's energy wasted at a
full bar from 8.8% to 5.4%. **+3.9% ± 1.0** on 24 fresh seeds (66,418 →
69,007; +2.1% ± 2.5 on 8 others, +7.3% ± 2.4 in the ascent, which is
biased up by choosing the best of many). Nothing else beyond the noise
(Si, Laevatain and Ardelia keep the logs' most common loadouts). The
rule-played gain is for a long fight; the example's 60 s timeline,
replayed with the LYNX Gloves, is 1.5% lower (4,661,951 against
4,732,088: it was searched with the Wristband, and full energy at the
start makes Wulfgard's efficiency worth less), so the example keeps the
Wristband. The earlier timeline-based choice (Hot Work Gloves →
Bonekrusha Wristband, +0.9%) is the opposite trade for the opposite
reason. 1,000 runs, 18 min on 3 workers.

## Gear from the logs and guide sites (2026-11-15)

The gear above was a template assumption (each operator's most common
loadout overall). `efsim gear` (docs/design/gear.md "Gear from the logs"), as
for the Typhoeus team: per operator the loadouts seen at least twice in
the log fixtures (hold-outs left out), counted by how many of the team's
other three the log has, and guide-site loadouts (EndfieldHub, looked up
by hand, facts only): the operator pages for
[Laevatain](https://endfieldhub.org/characters/laevatain),
[Si](https://endfieldhub.org/characters/si) (with a build for this very
team), [Wulfgard](https://endfieldhub.org/characters/wulfgard) (Laevatain
teams, by potential) and [Ardelia](https://endfieldhub.org/characters/ardelia),
the [Si build guide](https://endfieldhub.org/blog/best-si-build-arknights-endfield)
and the per-operator variants of [Best Gear Sets by
Operator](https://endfieldhub.org/database/gear-sets) (not tied to a
team); the [Si teams post](https://endfieldhub.org/blog/si-best-teams-arknights-endfield)
lists this team but no gear for it. Each scored by replaying the team's
example rotation with only that operator's gear swapped (pieces at full
artifice), coordinate ascent until nothing changes. Tables: the last
pass, full energy / from zero, against the chosen loadout.

Laevatain:

| Loadout | Source | Logs (0/1/2/3 teammates) | Full energy | From zero |
|---|---|---|---|---|
| **Hot Work Exo-Rig, Gauntlets, Pyrometer; LYNX Slab** (the logs' most common) | logs; EndfieldHub Laevatain (single target / boss) | 9 (1/4/4/0) | 4,732,088 | 4,642,409 |
| Hot Work Exoskeleton, Gauntlets, Pyrometer; LYNX Slab | EndfieldHub Laevatain (3+ enemies, with Gilberta) | | −5.3% | −5.1% |
| Hot Work Exo-Rig, Gauntlets, Pyrometer; Type 50 Yinglung Knife T1 | EndfieldHub gear sets (V1) | | −6.1% | −6.0% |
| Redeemer Armor; Hot Work Gauntlets, Pyrometer ×2 | logs; EndfieldHub Laevatain (2+ enemies) | 6 (1/3/2/0) | −7.2% | −7.2% |
| Tide Fall Light Armor; Hot Work Gauntlets, Pyrometer ×2 | logs | 2 (0/0/2/0) | −7.5% | −7.6% |
| Tide Fall Light Armor, Deepsink Gloves, Turbid Cutting Torch; Eternal Xiranite Rangefinder | EndfieldHub gear sets (V3) | | −11.3% | −15.0% |
| Redeemer Armor, Seal ×2; Eternal Xiranite Gloves | EndfieldHub Laevatain (full AoE) | | −23.2% | −23.2% |

Si:

| Loadout | Source | Logs | Full energy | From zero |
|---|---|---|---|---|
| **Type 50 Yinglung Soft Armor, Gloves, Beacon; LYNX Slab** (the logs' most common) | logs | 15 (7/5/3/0) | 4,732,088 | 4,642,409 |
| Type 50 Yinglung Soft Armor, Gloves, Beacon ×2 | logs | 3 (2/1/0/0) | −0.8% | −1.1% |
| Type 50 Yinglung Soft Armor, Beacon ×2; Eternal Xiranite Channeling Gloves (the same lines as Yinglung's Gloves) | EndfieldHub Si page and build guide (a teammate on Eternal Xiranite) | | −0.8% | −1.1% |
| Type 50 Yinglung Soft Armor, Beacon ×2; Rift Trekker Gloves | logs | 4 (2/0/2/0) | −2.5% | −2.9% |
| Type 50 Yinglung Soft Armor, Gloves, Beacon; Redeemer Seal | logs | 11 (7/2/2/0) | −2.8% | −3.3% |
| Eternal Xiranite MOD Armor, Channeling Gloves, Rangefinder ×2 | EndfieldHub Si page (no teammate on Eternal Xiranite) | | −3.2% | −3.6% |
| AIC Fieldwork Plate, Hands, Ember; Eternal Xiranite Power Core | EndfieldHub Si page (**this team**: Ultimate Gain) | | −10.4% | −11.4% |

Wulfgard (P0 here; few logs):

| Loadout | Source | Logs | Full energy | From zero |
|---|---|---|---|---|
| **Hot Work Exoskeleton, Power Bank ×2; Bonekrusha Wristband** | EndfieldHub Wulfgard (Laevatain teams, P0) | | 4,732,088 | 4,642,409 |
| Hot Work Exoskeleton, Gloves, Power Bank ×2 (the logs' most common; the example's until now) | logs | 2 (0/1/1/0) | −0.9% | −0.9% |
| Hot Work Exoskeleton, Gloves, Power Bank; Eternal Xiranite Heavy Slab | EndfieldHub gear sets (V2) | | −1.7% | −1.5% |
| Hot Work Exoskeleton, Pyrometer ×2; MI Security Gloves | logs | 2 (0/2/0/0) | −2.6% | −2.9% |
| Qingbo Heavy Armor, Gauntlets, Bamboo Cutter; Æthertech Watch | EndfieldHub gear sets (V1) | | −2.6% | −2.0% |
| Type 50 Yinglung Heavy Armor T1; LYNX Gloves; Æthertech Watch ×2 | EndfieldHub Wulfgard (Laevatain teams, P5 with OBJ) | | −4.0% | −3.2% |
| Type 50 Yinglung Heavy Armor T1; LYNX Gloves; Æthertech Watch; Eternal Xiranite Power Core | EndfieldHub Wulfgard (Laevatain teams, P5) | | −4.6% | −3.4% |

Ardelia:

| Loadout | Source | Logs | Full energy | From zero |
|---|---|---|---|---|
| **Hot Work Exo-Rig, Hands PPE, Insulation Slab; LYNX Slab** (the logs' most common) | logs | 2 (2/0/0/0) | 4,732,088 | 4,642,409 |
| Hot Work Exo-Rig, Gauntlets T1, Insulation Slab; Turbid Cutting Torch T1 | EndfieldHub gear sets (V3) | | −0.1% | −0.1% |
| Eternal Xiranite Armor, Gloves T1, Power Core T1; Hot Work Power Cartridge | EndfieldHub Ardelia (P4) | | −2.3% | −2.0% |
| Eternal Xiranite Armor, Gloves T1, Auxiliary Arm; Hot Work Power Cartridge | EndfieldHub Ardelia (more Arts Intensity) | | −2.3% | −2.0% |
| Eternal Xiranite Armor, Wraps, Auxiliary Arm; Hot Work Power Cartridge | EndfieldHub gear sets (V1) | | −2.3% | −2.1% |
| Eternal Xiranite Armor, Gloves T1, Power Core T1, Auxiliary Arm | EndfieldHub Ardelia (generic) | | −2.5% | −2.6% |
| Bonekrusha Poncho T1; Eternal Xiranite Gloves T1, Auxiliary Arm ×2 | EndfieldHub Ardelia (full energy) | | −2.9% | −3.2% |
| LYNX Cuirass, Gauntlets, Slab; Eternal Xiranite Power Core T1 | EndfieldHub gear sets (V2) | | −3.8% | −4.7% |
| Qingbo Light Armor; Catastrophe Gloves, Filter ×2 | logs | 2 (0/0/2/0) | −25.9% (without 15 steps) | −4.2% |
| Catastrophe Heavy Armor T1, Gauze Cartridge T1, Filter; Hot Work Gloves | logs | 2 (2/0/0/0) | −26.6% (without 15 steps) | −5.2% |

- **The sites against the logs:** for Laevatain the site's single-target
  pick is the logs' most common and wins; its multi-target ones lose
  5–23%. For Si the site's build for this team (AIC Fieldwork, for
  Ultimate Gain) loses 10–11% on a replay, and its general pick (Yinglung
  with Channeling Gloves) 0.8–1.1% against the logs' LYNX Slab variant.
  For Wulfgard the site's P0 pick for Laevatain teams (a Bonekrusha
  Wristband for Hot Work Gloves) beats the logs' Hot Work ×4 by 0.9%
  with both energies: the only change. For Ardelia the logs' Hot Work +
  LYNX Slab beats every site pick (Eternal Xiranite ones by 2–3%).
- Replays favour the gear the rotation was searched with: a loadout whose
  worth is earlier ultimates (Si's AIC Fieldwork, Ultimate Gain) can't show
  it on a fixed rotation, so its −10% is a lower bound.
- "Without 15 steps": the rotation couldn't be played with that loadout
  (Stagger and combo windows move), so it's the replay without the steps
  it couldn't play: a loose lower bound.

## EndfieldHub's numbers are not comparable

Their 53,914 is a spreadsheet model: a fixed 60 s rotation (1 ultimate, 3
battle skills, combos on cooldown, 3 basic chains each), no enemy DEF or
resistance (our Rhodagn's 100 DEF halves every hit), no gear, support
buffs assumed aligned with the carry's ultimate, no animation time.
Their ranking and ours agree that Ink Melt is strong; the absolute numbers
don't compare.
