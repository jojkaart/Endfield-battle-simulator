<!-- scripts/team-pages.ts wrote each number with a comment behind it, from estella.forms; code at de1823a0; seeds 512 from 400001, 32 from 500001, 160 from 31001, 128 from 400001; made of lists=a4dc8eccca builds=500adee153 player=b00d46bf98 kits=9004f618a1 core=62018dcb15 -->
# A good team for Estella

**In short** (round 159, 2026-12-28). The question was which three of the owner's operators make a team that is good *and* in which
her own skills matter. All 1,540 trios beside Estella were played, without the male operators, and the best searched properly.
**No team is both at once.** The more damage a team deals, the smaller her part of it. Three are worth playing, against
[today's team](estella-si-akekuri-arcane.md) with Arcane:

| Beside Estella and Si | Casual | At 0.3 s | Her share | Her battle skill, combo, ultimate in 300 s |
|---|---|---|---|---|
| **[Rossi and Akekuri](#the-strongest-with-rossi-and-akekuri)**: the strongest | **61,082<!--rossi casual-->** | **74,659<!--rossi-fast tight-->** | 14.6%<!--rossi casual Estella credited--> | 6, 5, 5 |
| **[Arcane and Kay](#in-between-with-arcane-and-kay)**: in between | 47,879<!--kay casual--> | 55,801<!--kay tight--> | 23.6%<!--kay casual Estella credited--> | 22, 2, 4 |
| *Akekuri and Arcane: today's team* | 43,971<!--today casual--> | 54,393<!--today-fast tight--> | 25.9%<!--today casual Estella credited--> | 12, 10, 5 |
| **[Akekuri and the Endministrator](#the-most-of-estella-with-the-endministrator)**: the most of Estella | 38,238<!--endmin casual--> | 51,489<!--endmin-fast tight--> | 31.3%<!--endmin casual Estella credited--> | 15, 10, 6 |
| *the same with another sword on the Endministrator* | 43,757<!--endmin.sword casual--> | 60,886<!--endmin-fast.sword tight--> | 29.1%<!--endmin.sword casual Estella credited--> | as above |

- **Play the one with Rossi and Akekuri.** The page of today's team says Estella's battle skill is never pressed there and
  only the attacks and the ultimate are left. That was the search's doing: with the list below she plays her
  whole kit, and a casual player loses nothing by it.
- **To have her as one of the two who do the damage: with Arcane and Kay.** It deals a little more than today's team to a casual player, and
  [nobody but the four strongest damage dealers](#is-she-the-right-one-for-the-place) would do better in her place. But it is nearly all
  battle skill: her combo hardly ever lights up. For the whole kit at that share today's team stays a good one.
- **The Endministrator only after changing the sword once.** With Prominent Edge, which the owner has on them, the team is
  behind today's (at 0.3 s by too little to tell); with Eminent Repute it is level for a casual player, ahead for a fast one, and she does more in it than in any
  other good team.

DPS over 300 s, Estella controlled, the mean of a start with full and one with empty ultimates, on seeds nothing was chosen on. "Her
share" is the damage she is responsible for, what her debuffs add to the others' hits included. A gap between two teams
means something from 5% for a casual player and 10% at 0.3 s ([why](../design/rules.md#how-much-of-it-is-luck-round-141)). The
simulator's own error on each of these operators is under 1% ([accuracy](../accuracy.md)), smaller than any gap that counts here.

**What she needs.** Her battle skill puts Cryo on the enemy. If another element is there, it freezes solid
(Solidification), which lights her combo; the combo lifts the enemy, shatters the ice and leaves it open to
Physical damage, which makes her ultimate lift it once more. So somebody has to keep another element on the enemy: Si does, with
Heat when a Heat operator stands in slot 1 (with anybody else there it is Cryo too), and that is why Si and Akekuri are in most of her
good teams.

## The strongest: with Rossi and Akekuri

Slots: Akekuri, Si, Estella, Rossi, as [here](../../examples/variants/estella-si-akekuri-rossi.scenario.json). [The
list](../../examples/variants/estella-si-akekuri-rossi-kit.rules.json), no opener. Always the first that applies; else Estella's basic
attacks:

1. **The combos as they light up**: Akekuri's (not during Akekuri's ultimate, which it would end), Si's, Rossi's, Estella's.
   **Right after Rossi's first combo press: Estella's battle skill**, as one movement, if there are 100 SP. Rossi's combo
   has two presses; it is the first one.
2. Every ultimate when it is ready: Rossi's, Si's, Akekuri's, Estella's.
3. Si's battle skill when the button offers it (no Artful Intent running).
4. At every 100 SP: Rossi's battle skill.

**With fast reactions** [three things more](../../examples/variants/estella-si-akekuri-rossi-kit-precise.rules.json)
(+7.5% ± 0.2<!--rossi-fast/rossi tight--> at 0.3 s, −1.3% ± 0.2<!--rossi-fast/rossi casual--> for a casual player): Rossi's ultimate and Si's go
together, Rossi's first, when both are ready; Estella's waits while the enemy is Staggered; and so does Rossi's battle skill below 150 SP.

**What her own skills cost or give.** The lists that are only after damage leave her battle skill and combo out:

| Player | with her whole kit | without the battle skill and combo | |
|---|---|---|---|
| casual | 61,082<!--rossi casual--> | 60,064<!--rossi-without casual--> | +1.7% ± 0.2<!--rossi/rossi-without casual--> |
| as in the logs | 64,373<!--rossi logs--> | 63,481<!--rossi-without logs--> | +1.4% ± 0.2<!--rossi/rossi-without logs--> |
| everything in 0.3 s | 74,659<!--rossi-fast tight--> | 76,501<!--rossi-without-fast tight--> | −2.4% ± 0.1<!--rossi-fast/rossi-without-fast tight--> |

For a casual player it is free, for a fast one it costs little, and her share goes from
10.6%<!--rossi-without casual Estella credited--> to 14.6%<!--rossi casual Estella credited-->. The two lists without are on
[the other page](estella-si-akekuri-arcane.md#with-rossi-in-arcanes-slot). Rossi stays the main damage dealer all the same: about
half of it.

*What each part is worth* (one thing changed at a time, 160 seeds, against the list):

| Change | Casual player | At 0.3 s |
|---|---|---|
| no battle skill of hers | −2.5% ± 0.4<!--no-estella-battle/rossi casual--> | −4.3% ± 0.3<!--no-estella-battle/rossi tight--> |
| it comes after either of Rossi's presses | −3.9% ± 0.4<!--after-second/rossi casual--> | −3.4% ± 0.3<!--after-second/rossi tight--> |
| the pair at any SP | −3.5% ± 0.4<!--below-100/rossi casual--> | −3.7% ± 0.3<!--below-100/rossi tight--> |
| no ultimate of hers | −3.4% ± 0.4<!--no-estella-ult/rossi casual--> | −4.7% ± 0.3<!--no-estella-ult/rossi tight--> |
| Rossi's and Si's ultimates together, once both are ready | −1.6% ± 0.4<!--rossi-pair/rossi casual--> | +3.3% ± 0.3<!--rossi-pair/rossi tight--> |
| Rossi's battle skill only at 150 SP | −1.7% ± 0.4<!--rossi-slashes-150/rossi casual--> | −0.7% ± 0.3<!--rossi-slashes-150/rossi tight--> |

## In between: with Arcane and Kay

Slots: Arcane, Si, Kay, Estella, as [here](../../examples/variants/estella-si-arcane-kay.scenario.json). [One
list](../../examples/variants/estella-si-arcane-kay.rules.json) for everybody, the simplest on this page to press, no opener:

1. The combos as they light up.
2. **Kay's battle skill when the enemy has 3 stacks of an element.**
3. Every ultimate when it is ready: Arcane's, Si's, Kay's, Estella's.
4. Si's battle skill when the button offers it.
5. At every 100 SP: **Estella's battle skill**.

She is the one who piles up Cryo here, and Kay's battle skill turns the pile into Corrosion, which with Arcane makes every
Arts hit count for more. That is worth a lot (below) and is her work, but it is one button: Si's battle skill puts Cryo on the enemy
here, as hers does, so it seldom freezes, and her combo comes two or three times in 300 s.

| Change | Casual player | At 0.3 s |
|---|---|---|
| no battle skill of Kay's | −46.1% ± 0.3<!--kay-none/kay casual--> | −51.2% ± 0.2<!--kay-none/kay tight--> |
| Kay's at 2 stacks / at 4 | −0.5% ± 0.4<!--kay-at-2/kay casual--> / −3.1% ± 0.4<!--kay-at-4/kay casual--> | −3.7% ± 0.3<!--kay-at-2/kay tight--> / −1.0% ± 0.2<!--kay-at-4/kay tight--> |
| Kay's whenever Kay holds no weapon | −5.8% ± 0.4<!--kay-empty/kay casual--> | −3.3% ± 0.3<!--kay-empty/kay tight--> |
| Estella's battle skill only at 150 SP | −2.6% ± 0.4<!--kay-estella-150/kay casual--> | −2.2% ± 0.3<!--kay-estella-150/kay tight--> |
| Estella's only onto another element, to freeze | −48.5% ± 0.4<!--kay-only-freeze/kay casual--> | −54.6% ± 0.2<!--kay-only-freeze/kay tight--> |

## The most of Estella: with the Endministrator

Slots: Akekuri, Si, the Endministrator, Estella, as
[here](../../examples/variants/estella-si-akekuri-endmin.scenario.json). [The
list](../../examples/variants/estella-si-akekuri-endmin.rules.json) for a casual player, no opener:

1. Every ultimate when it is ready: Si's, Akekuri's, the Endministrator's, Estella's.
2. The combos as they light up (Akekuri's not during Akekuri's ultimate). **Right after the Endministrator's: the Endministrator's battle
   skill**, pressed only there.
3. **Estella's battle skill when there is Heat on the enemy**, from 100 SP.
4. Akekuri's battle skill at 200 SP, not during Akekuri's ultimate.
5. Si's battle skill when the button offers it.

Here her kit works as its texts read: Heat from Si and Akekuri, her Cryo onto it, the enemy freezes, combo, ultimate, and the
Endministrator crushes what she has lifted.

**With fast reactions** [another list](../../examples/variants/estella-si-akekuri-endmin-precise.rules.json) is worth
+24.1% ± 0.1<!--endmin-fast/endmin tight--> (and −4.4% ± 0.2<!--endmin-fast/endmin casual--> to a casual player). It has more to watch
(complexity 75<!--endmin-fast complexity--> against 54<!--endmin complexity-->): Si's combo goes before the ultimates and Estella's
ultimate waits for 100 SP; her battle skill waits until her combo is off cooldown; Akekuri's while the Stagger bar
is above 70%; Si's while there is Heat on the enemy; and at 250 SP on an enemy without Vulnerable the Endministrator's comes by itself.

**The sword.** With **Eminent Repute** (the owner has it at two dupes, and nobody in the owner's teams wears it) for Prominent Edge, the same
lists deal +14.4% ± 0.0<!--endmin.sword/endmin casual--> for a casual and +18.3% ± 0.0<!--endmin-fast.sword/endmin-fast tight--> for a fast player: when the
Endministrator crushes, it raises the ATK of all four, and here that comes right after each of the Endministrator's combos. The Endministrator is in none of the
teams the other pages recommend, so it is one switch and not one to undo.

| Change | Casual player | At 0.3 s |
|---|---|---|
| the Endministrator's combo without the battle skill | −9.1% ± 0.4<!--endmin-no-pair/endmin casual--> | −7.0% ± 0.2<!--endmin-no-pair/endmin tight--> |
| Estella's battle skill at every 100 SP, Heat or not | −18.3% ± 0.3<!--endmin-estella-any/endmin casual--> | −21.7% ± 0.2<!--endmin-estella-any/endmin tight--> |
| no battle skill of Akekuri's | −16.8% ± 0.4<!--endmin-no-akekuri/endmin casual--> | −12.4% ± 0.2<!--endmin-no-akekuri/endmin tight--> |

## Is she the right one for the place?

A team fits her if it would be hardly better with somebody else in her place. For each team, the best other operator there with a list
of their own, a casual player, whoever does best controlled:

| Beside | with Estella | the best other one | deals |
|---|---|---|---|
| Si, Akekuri, Rossi | 61,082<!--rossi casual--> | [Gilberta](si-mimino-rossi-akekuri.md#with-gilberta) | 80,644<!--gilberta casual--> |
| Si, Arcane, Kay | 47,879<!--kay casual--> | Typhoeus | 71,579<!--typhoeus casual--> |
| Si, Akekuri, Arcane | 43,971<!--today casual--> | Rossi | 72,253<!--arcane-rossi casual--> |
| Si, Akekuri, the Endministrator | 38,238<!--endmin casual--> | Rossi | 62,852<!--endmin-rossi casual--> |

So by damage alone she is never the right one, and least far off with Rossi and Akekuri: a quarter less, where the
other three lose a third and more. The same look on simple lists at 50 weaker trios in which she does 30 to 70% of the damage found no better place: 21 to
49% behind the best other one in every one.

**It is four operators who are ahead of her**: Rossi, Typhoeus, Laevatain and Last Rite, in nearly every trio. When none of them is in the team, because
they play elsewhere or because Estella is to be the one who hits, she holds her own. Here everybody with Si controlled, who is best in all of these,
a casual player:

| Beside | with Estella | the best other one but those four | deals |
|---|---|---|---|
| **Si, Arcane, Kay** | **53,413<!--kay.si-own casual-->** | Liino | 53,230<!--liino-kay casual--> |
| Si, Akekuri, Arcane | 47,352<!--today.si casual--> | Kay | 52,167<!--akekuri-kay casual--> |

So **with Arcane and Kay nobody but those four would be better in her place**. In today's team Kay would be, by a tenth, and beside the
Endministrator by about 5%.

## Who to control

Estella everywhere above, as the owner plays her. For whoever likes Si as well, the presses are the same and only the basic attacks are Si's:

- **With Rossi and Akekuri: Estella.** With the same presses Si costs −2.6% ± 0.5<!--rossi.si/rossi casual--> for a casual player and
  −10.8% ± 0.4<!--rossi.si/rossi tight--> at 0.3 s, Akekuri −3.9% ± 0.4<!--rossi.akekuri/rossi casual-->, Rossi −7.0% ± 0.5<!--rossi.rossi/rossi casual-->.
- **With Arcane and Kay**, Si gives +4.9% ± 0.4<!--kay.si/kay casual--> (casual) and +4.6% ± 0.3<!--kay.si/kay tight--> (at 0.3 s) with the same list, and
  +11.0% ± 0.5<!--kay.si-own/kay casual--> and +9.8% ± 0.3<!--kay.si-own/kay tight--> with two waits that Estella controlled gains nothing from: Si's ultimate
  from 70% of the Stagger bar on, and Estella's battle skill only while Si's Artful Intent runs.
- **With the Endministrator**, Si gives +4.0% ± 0.4<!--endmin.si/endmin casual--> and +5.4% ± 0.3<!--endmin.si/endmin tight-->; another search with Si controlled found nothing better.
- In [today's team](estella-si-akekuri-arcane.md#who-to-control) Si gives a casual player +7.7% ± 0.2<!--today.si/today casual-->.

## What to farm

Everybody wears what the other pages have them in; for the Endministrator that is the owner's own set. The gear loop hasn't been run on
the teams with Kay and the Endministrator; the pieces known from the other pages were tried, one at a time:

| Change (one piece) | Rossi and Akekuri | Arcane and Kay | the Endministrator |
|---|---|---|---|
| **Rossi: LYNX Slab** for the Type 50 Yinglung Radar T1 | **+3.0% ± 0.0<!--rossi.slab/rossi casual-->** | – | – |
| **Estella: Swordmancer TAC Gloves** for the Æthertech Light Gloves | **+1.7% ± 0.0<!--rossi.tac-gloves/rossi casual-->** | **+1.1% ± 0.0<!--kay.tac-gloves/kay casual-->** | **+2.5% ± 0.0<!--endmin.tac-gloves/endmin casual-->** |
| Estella: Grizzled Edge Gauntlets for the same | −0.5% ± 0.3<!--rossi.gauntlets/rossi casual--> | +0.3% ± 0.2<!--kay.gauntlets/kay casual--> | +1.8% ± 0.3<!--endmin.gauntlets/endmin casual--> |

- **Rossi's slab first**, then the TAC Gloves; together +4.7% ± 0.0<!--rossi.slab-gloves/rossi casual-->. Both are what [the page of today's
  team](estella-si-akekuri-arcane.md#what-to-farm-for-the-better-teams) names for its better teams.
- The gauntlets are the better pair in today's team alone (+4% there). One pair for all of her teams: the TAC Gloves.

## How it was looked for

- **Every trio, on simple lists**: 1,540 of them, Estella controlled, a casual player, each on a few plain lists of the kind "combos,
  ultimates, battle skills in this order", with the habits each operator's page knows. Checked on the teams
  that round 154 had searched (one of the three beside her swapped), the order came out right (rank correlation 0.90), the damage 7% short on average.
  Liino, Mimino and Kay came out too low, so their teams were played again with better habits.
- **Whole searches** for the 17 best, by damage and by her share, from several beginnings; then a search that keeps only lists in which her
  battle skill and her combo are pressed at least four times each. That one found the list with Rossi.
- **The teams where she does the most** (45 to 70% of the damage) deal 16,000 to 30,000: the others only help her there, and
  that isn't enough.
- **The Physical team her texts suggest**, with the Endministrator and Chen Qianyu beside Akekuri, deals about 37,000 after a quick search, with
  Eminent Repute on one of the two: behind today's team too.
- Others that were good: Rossi and Gilberta beside Si (59,000, she 10%), Rossi and Gilberta beside Akekuri (53,000, 15%), Rossi and
  Arcane beside Si (54,000, 15%), Laevatain and Arcane beside Si (52,000, 10%).
- Not tried: gear of other sets for the Endministrator, and an enemy that isn't alone.
