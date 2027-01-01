<!-- scripts/team-pages.ts wrote each number with a comment behind it, from typhoeus-arcane-liino-perlica.forms; code at 990c6be9; seeds 512 from 400001, 256 from 31001, 128 from 400001, 128 from 31001, 32 from 500001; made of lists=fd19b4ae8f builds=8fbe5dff6e player=b4c416fd1a kits=b29123bb83 core=307f154f21 -->
# Typhoeus, Arcane (WILL), Liino, Perlica (2026-11-15)

**In short** (round 151, 2026-12-27; the lists are round 144's and before, searched again). For a casual player
[plain rules](#for-a-casual-player), 61,218<!--casual casual--> DPS over 300 s: every press as soon as it
lights up or is ready, with two things to look at, Typhoeus's arrows and the SP. For a player
who reacts to everything in 0.3 s [three things more](#with-fast-reactions), 78,118<!--fast tight--> DPS.
[Worth farming](#gear-what-to-farm-next) first, whoever plays: two pieces for
Typhoeus. Control Typhoeus: [nobody else comes near](#who-to-control).
Kay in Perlica's place plays 73,027<!--kay casual--> casually, +19.3%<!--kay/casual casual-->
([that team](typhoeus-arcane-liino-kay.md)). Without Liino, [Gilberta](#who-fits-the-other-slots-2026-12-27) does about
as well.

The owner asked for this team next to the other two, under the same
conditions: Rhodagn Lv90, 60 s, expected crits, with full ultimate energy at
the start and from zero. Examples:
[typhoeus-arcane-liino-perlica.scenario.json](../../examples/typhoeus-arcane-liino-perlica.scenario.json),
[typhoeus-arcane-liino-perlica-zero.scenario.json](../../examples/typhoeus-arcane-liino-perlica-zero.scenario.json).

## Builds

The owner gave no builds. Ink Melt's assumptions: level 90, skills 12,
weapons at level 90, full artifice; 6-stars P0 with their signature weapon
at [9, 9, 4]. Perlica is a 5-star with no 6-star signature: P5 (the
roadmap's rule for 4- and 5-stars, the template's default, and every log
of her) with the weapon she runs in this team's logs, Stanza of
Memorials (5-star), fully refined [9, 9, 9]. Arcane is the owner's build
from the owner's team (WILL mode: Intellect 472.44 / Will 473.50, both
accessories' Intellect line at 0). Gear: `efsim gear`.

| Operator | Weapon | Gear |
|---|---|---|
| Typhoeus | Umbra of Frigid Eventide | Deep Rampart Armor, Gauntlets, Comms; Qingbo Bamboo Cutter |
| Arcane | Type 42: Solemn Phalanx | Eternal Xiranite Light Armor, Wraps, Auxiliary Arm ×2 (the owner's) |
| Liino | Bedazzling Night Debut | LYNX Gauntlets T1, LYNX Slab ×2; Eternal Xiranite Light Armor |
| Perlica (P5) | Stanza of Memorials | Pulser Labs Disruptor Suit, Gloves, Calibrator; LYNX Slab (2026-11-16, gear played by the rules; was Probe + Hot Work Power Cartridge) |

**Team order** matters only for combo icons that come up on the same
frame: no kit of this team (nor its gear or weapons) reads team slots
(only Si's does), but since round 55 one press of the shared combo key
fires the oldest icon up, and icons that come up together fire in team
slot order unless the game's combo priority setting (the scenario's
`comboPriority`) orders them (in-game test 126, engine assumption
`combo-queue` `queue`). tests/team-order.test.ts checks that every order
gives the same hits once the combo priority is kept; none of the 24
priorities beat team order in round 57 (not measured since).

**Controlled operator: Typhoeus.** The payoff table's basic-chain
ceilings: Typhoeus 537,961 (her aerial basic attacks while hovering,
which only the controlled operator gets: the hovering combo slot is made
only for her controlled), Perlica 48,512, Liino 40,297, Arcane 34,720.
Her Final Strikes also open Perlica's combo (the controlled operator's
Final Strike).

## Gear: what to farm next

The builds above come from loadouts seen in the logs and from EndfieldHub's guides
([Typhoeus](https://endfieldhub.org/blog/typhoeus-build-guide-weapons-gear-teams-endfield),
[her teams](https://endfieldhub.org/blog/typhoeus-best-teams-who-to-pair-endfield),
[Liino, Arcane and Perlica](https://endfieldhub.org/blog/liino-zhuang-arcane-perlica-team)),
compared in November 2026. In round 144 `efsim gear-loop` varied every operator's gear over the
whole game's again, for the casual player, and searched the list again on what it found: the
list stays the same. One operator's gear changed at a time, each player with their own list, 256
seeds from 31001:

| Change | Casual player | At 0.3 s |
|---|---|---|
| **Typhoeus:** a second Deep Rampart Comms and Rift Trekker HVY Gauntlets, for the Qingbo Bamboo Cutter and the Deep Rampart Gauntlets | **+2.3% ± 0.0<!--casual.gear-typhoeus/casual casual-->** | **+2.5% ± 0.0<!--fast.gear-typhoeus/fast tight-->** |
| Arcane: an Eternal Xiranite Bracing Slab for one of the two Auxiliary Arms | +0.8% ± 0.3<!--casual.gear-arcane/casual casual--> | +1.2% ± 0.2<!--fast.gear-arcane/fast tight--> |
| **these two together** | **+3.2% ± 0.3<!--casual.gear-new/casual casual-->** | **+3.7% ± 0.2<!--fast.gear-new/fast tight-->** |
| Perlica: Qingbo Gloves, Qingbo Cask ×2 and Redeemer Armor, all four pieces | +3.3% ± 0.3<!--casual.gear-perlica/casual casual--> | −2.3% ± 0.2<!--fast.gear-perlica/fast tight--> |

- **The first two are the same three pieces as [beside Kay](typhoeus-arcane-liino-kay.md#gear-what-to-farm-next)**,
  so farmed once they serve both teams. Typhoeus's two belong together: the second Comms without
  the Gauntlets loses 2%.
- **Perlica's Qingbo set is for the casual player only.** Her combo comes back sooner with it, and
  with it Typhoeus's battle skill. Who reacts fast is better off with the gear she has.
- **Liino keeps hers**; nothing found was better.

What can be seen: Typhoeus's change leaves every press where it was and shows to a hundredth of
a percent; the others move the fight and show from about half a percent on.

**Arcane in INT mode.** On the logs' Hot Work gear (Exo-Rig, Hands PPE, Insulation Slab, LYNX
Slab) Arcane's Intellect passes their Will and the kit works the other way round. With this
team's casual list, their battle skill at 150 SP instead of 200, that deals 63,787<!--arcane-int casual--> DPS to a
casual player, +4.2% ± 0.2<!--arcane-int/casual casual--> on the WILL team; for the fast player it is −6.0% ± 0.1<!--arcane-int/fast tight--> against the
WILL team's fast list. Arcane's combo then has to wait until 12 s after their ultimate, or it ends
the second part's Amp, and the game shows no sign for that: a count in the head. A search from
that list (round 144) found nothing better. It is four pieces, no use to the player who gets fast,
and 2 to 5% worse beside Kay, so not what to farm first
([the INT list](../../examples/variants/typhoeus-arcane-int.rules.json), on
[its scenario](../../examples/variants/typhoeus-arcane-int.scenario.json)).

## What to play

Typhoeus is the operator you control. At every moment play the first of
these that applies and can start; when none does, Typhoeus's basic attacks. One
ultimate at a time: while an operator's ultimate is shown, no other one can be
pressed.

### Which of the lists?

The two lists have the same order; the fast one asks for three things more. DPS
over 300 s, both starts, 512 seeds from 400001 on which nothing was chosen:

| Player | casual list | [-stronger](#two-things-more-typhoeus-in-the-air-and-on-the-ground) | list for fast reactions |
|---|---|---|---|
| casual | 61,218<!--casual casual--> | **62,013<!--stronger casual-->** | 59,263<!--fast casual--> |
| as in the logs | 64,230<!--casual logs--> | **65,126<!--stronger logs-->** | 63,310<!--fast logs--> |
| everything in 0.3 s | 71,037<!--casual tight--> | 73,186<!--stronger tight--> | **78,118<!--fast tight-->** |
| complexity | 46<!--casual complexity--> | 53<!--stronger complexity--> | 53<!--fast complexity--> |

None of them makes Corrosion. With these builds no list or fixed rotation with it has beaten them; the best found for a casual player is
level with the casual list. With datafield.cc's builds it pays, and can be kept up
([explained](../explained-rotations.md#is-the-corrosion-worth-it), 2026-12-31).

When in doubt take the casual one.

### For a casual player

[The list](../../examples/variants/typhoeus-arcane-liino-perlica-casual.rules.json)
(plain since round 123), close to
[the Kay team's](typhoeus-arcane-liino-kay.md). Two units:

- **Perlica's combo, then Typhoeus's battle skill**, one movement. This is
  the heart of the list and the only time Typhoeus's battle skill is pressed.
- **Typhoeus's combo, then Arcane's battle skill.**

At every moment the first of these that applies and can start; else
Typhoeus's basic attacks:

1. A combo lights up: press it, Typhoeus's and Perlica's with **the battle
   skill right after**. In the air Typhoeus's can't be pressed: then it comes as soon as she is
   back on the ground.
2. Liino's ultimate is ready: press it. Perlica's and Arcane's (both parts) the
   same.
3. Typhoeus's ultimate is ready: press it when she has **no Hunting Arrows
   left**.
4. SP reaches 200: Arcane's battle skill.
5. Liino's battle skill whenever the button shows it (never End Stance) and
   there is SP for it.

Never pressed: Perlica's battle skill. No opener: with full bars the
ultimates go off one after another in the first seconds.

*What each part is worth* (one rule changed at a time, both starts, 256 seeds from
31001):

| Change | Casual player |
|---|---|
| Perlica's combo without Typhoeus's battle skill | −54.5% ± 0.2<!--casual.perlica-combo-alone/casual casual--> |
| no Arcane battle skill at 200 SP | −22.7% ± 0.4<!--casual.no-arcane-200/casual casual--> |
| Arcane's battle skill at 100 SP / at 250 SP | −5.5% ± 0.3<!--casual.arcane-100/casual casual--> / −1.8% ± 0.3<!--casual.arcane-250/casual casual--> |
| no battle skill of Liino's | −16.7% ± 0.3<!--casual.no-liino-battle/casual casual--> |
| Typhoeus's combo without Arcane's battle skill | −1.5% ± 0.3<!--casual.typhoeus-combo-alone/casual casual--> |
| Typhoeus's ultimate with arrows left | −3.0% ± 0.3<!--casual.typhoeus-ult-with-arrows/casual casual--> |
| Liino's ultimate waits for a 70% Stagger bar, as beside Kay | −1.7% ± 0.3<!--casual.liino-ult-70/casual casual--> |
| ultimates before combos | −0.2% ± 0.1<!--casual.ults-first/casual casual--> |

#### Two things more: Typhoeus in the air and on the ground

The list above is the plain version, to play first.
[The stronger one](../../examples/variants/typhoeus-arcane-liino-perlica-casual-stronger.rules.json)
is **+1.3% ± 0.2<!--stronger/casual casual-->** ahead for a casual player, +1.4% ± 0.2<!--stronger/casual logs--> as in the logs and
+3.0% ± 0.1<!--stronger/casual tight--> at 0.3 s. It has you watch where Typhoeus is:

- Perlica's ultimate only while Typhoeus hovers (+0.9%<!--casual.hover/casual casual--> by itself);
- Typhoeus's only when she stands on the ground (−0.4%<!--casual.ground/casual casual-->);
- and it opens with Perlica's battle skill (−0.6%<!--casual.opener/casual casual-->).

For a casual player the first is nearly all of it: whoever wants one thing more takes only that one.

### With fast reactions

[The list](../../examples/typhoeus-arcane-liino-perlica.rules.json) (round 144) is the
casual list with three things more, none of them to be read on the enemy:

- **Typhoeus's ultimate in Liino's song**: Liino's ultimate goes as soon as it's ready, her
  song lasts about 15 s, and in it Typhoeus shoots what arrows she has. Once she has none left
  and stands on the ground, some 13 s after Liino's, hers.
- **Typhoeus's combo only without Hunting Arrows.** If her icon is the next one and she still has
  arrows, shoot them first.
- **Arcane's battle skill at 250 SP** instead of 200, and only when nothing else is left to press.

As a list, the first that applies:

1. A combo lights up: press it, Typhoeus's and Perlica's with **the battle skill right after**
   (Arcane's behind Typhoeus's, Typhoeus's behind Perlica's). The key fires the oldest icon
   first, so there is nothing to choose; only Typhoeus's waits for her last arrow.
2. Perlica's, Liino's or Arcane's ultimate (both parts) is ready: press it.
3. Typhoeus's ultimate is ready, Liino sings, and Typhoeus stands on the ground without arrows:
   press it.
4. Liino's battle skill whenever her button shows it (never End Stance).
5. SP reaches 250: Arcane's battle skill.

No opener, and Perlica's battle skill is never pressed. **New against the list before** (round
126's): Electrification on the enemy no longer matters, nor whether Typhoeus hovers when Perlica's
ultimate is ready.

| You notice everything in | 0.1 s | 0.2 s | 0.3 s | 0.45 s | 0.6 s |
|---|---|---|---|---|---|
| this list | 79,561<!--fast 0.1--> | 78,016<!--fast 0.2--> | 78,118<!--fast tight--> | 76,253<!--fast 0.45--> | 75,251<!--fast 0.6--> |
| the casual list | 72,349<!--casual 0.1--> | 71,993<!--casual 0.2--> | 71,037<!--casual tight--> | 69,628<!--casual 0.45--> | 68,840<!--casual 0.6--> |

*What each part is worth* (at 0.3 s, 128 seeds from 31001):

| Change | At 0.3 s |
|---|---|
| Perlica's combo without Typhoeus's battle skill | −66.2% ± 0.2<!--fast.perlica-combo-alone/fast tight--> |
| Typhoeus's ultimate with arrows left | −6.7% ± 0.3<!--fast.typhoeus-with-arrows/fast tight--> |
| … also in the air | −4.7% ± 0.3<!--fast.typhoeus-in-air/fast tight--> |
| … also outside the song | −1.4% ± 0.2<!--fast.typhoeus-no-song/fast tight--> |
| Arcane's battle skill at 200 / at 300 SP | −5.1% ± 0.3<!--fast.arcane-200/fast tight--> / −2.9% ± 0.3<!--fast.arcane-300/fast tight--> |
| Liino's ultimate waits for Electrification, as in the list before | −2.0% ± 0.3<!--fast.liino-elec/fast tight--> |
| Typhoeus's combo as soon as it's lit | −0.9% ± 0.2<!--fast.typhoeus-combo-lit/fast tight--> |

## Numbers

DPS over 300 s, both starts, 512 seeds from 400001. **The list for fast reactions**: 76,397<!--fast-old tight-->
before round 144, now **78,118<!--fast tight-->**, **+2.3% ± 0.1<!--fast/fast-old tight-->**, with 53<!--fast complexity--> points of complexity
instead of 57<!--fast-old complexity-->. A slower player gets nothing from it: −2.3% ± 0.2<!--fast/fast-old casual--> for the casual one, −2.0% ± 0.2<!--fast/fast-old logs-->
as in the logs, who have lists of their own above.

**The casual lists stay.** Two searches from nothing (round 144) ended 5 to 6% short of the plain
one, two from the list itself found nothing better, or half a percent for three points of
complexity more. In round 151, after the rules that a combo can't be pressed on some frames of its
operator's own skills and that Typhoeus's battle skill can't be pressed in the air, three more
found nothing. Three from the fast list found one with 1.1% more for three points of complexity: not
worth the extra sign.

By start, the casual list plays 62,845<!--casual casual full--> from
full energy and 59,590<!--casual casual zero--> from zero, the fast one 82,047<!--fast tight full--> and 74,189<!--fast tight zero-->.

*How the fast one was found* (round 144). Three searches from the list before each found one
thing, Perlica's ultimate at once, +1.9%; two from nothing ended 2% short of the list before. Two
changes that each lose by themselves gain together, Typhoeus's ultimate by the song and Liino's
without waiting; put in by hand they gave two more searches their start, and one of them this list.

The 60 s timelines in the scenario files (5,758,686<!--typhoeus-arcane-liino-perlica 60s--> full, 4,164,037<!--typhoeus-arcane-liino-perlica-zero 60s--> from
zero) are the best of 48 runs of each of today's lists, not searched
(`efsim repair`).

## Who contributes what

`efsim rules --contribution --by-kind`, both starts, each player's own list, 32 seeds
from 500001 ("credited": the damage an operator is responsible for, its buffs on the
others' hits included):

| Operator | casual: own hits | credited | fast: own hits | credited |
|---|---|---|---|---|
| Typhoeus | 79.4%<!--casual casual Typhoeus own--> | 41.5%<!--casual casual Typhoeus credited--> | 81.0%<!--fast tight Typhoeus own--> | 39.6%<!--fast tight Typhoeus credited--> |
| Liino | 4.0%<!--casual casual Liino own--> | 20.4%<!--casual casual Liino credited--> | 3.3%<!--fast tight Liino own--> | 22.6%<!--fast tight Liino credited--> |
| Arcane | 7.9%<!--casual casual Arcane own--> | 21.9%<!--casual casual Arcane credited--> | 7.5%<!--fast tight Arcane own--> | 22.3%<!--fast tight Arcane credited--> |
| Perlica | 8.6%<!--casual casual Perlica own--> | 16.2%<!--casual casual Perlica credited--> | 8.2%<!--fast tight Perlica own--> | 15.5%<!--fast tight Perlica credited--> |

SP: 12.9<!--casual casual SP--> a second (casual), 13.1<!--fast tight SP--> (fast).

## Who fits the other slots? (2026-12-27)

**Perlica's own place is Kay's**, for either player, by 15% and more
([everyone in it](typhoeus-arcane-liino-kay.md#who-fits-the-slots-2026-12-27)). Beside Perlica nobody is clearly better
than Liino and Arcane but Kay, who for a casual player is a little ahead of Liino. Kay does more still in Perlica's place.

**Who fits Liino's slot? Liino or Gilberta: it can't be told.** DPS over 300 s, both starts, 512 seeds from
400001, against this page's casual list and, at 0.3 s, the fast one (a gap under 5% and under 10% says
nothing):

| In the slot | Casual | As in the logs | At 0.3 s |
|---|---|---|---|
| **Liino** | **61,218<!--casual casual-->** | **64,230<!--casual logs-->** | **78,118<!--fast tight-->** |
| **Gilberta** | 60,071<!--gilberta casual--> (−1.9% ± 0.2<!--gilberta/casual casual-->) | 62,997<!--gilberta logs--> (−1.9% ± 0.2<!--gilberta/casual logs-->) | 76,691<!--gilberta-fast tight--> (−1.8% ± 0.1<!--gilberta-fast/fast tight-->) |

**[Gilberta's list for a casual player](../../examples/variants/typhoeus-arcane-gilberta-perlica.rules.json) is the one above
without Liino's presses.** The two units stay: Perlica's combo with Typhoeus's battle skill, Typhoeus's combo with
Arcane's battle skill. It begins with Perlica's battle skill, once. Gilberta's combo goes as it lights up, her ultimate
and Perlica's while Typhoeus is in the air, Arcane's battle skill at 200 SP. Gilberta's battle skill is never pressed.
[With fast reactions](../../examples/variants/typhoeus-arcane-gilberta-perlica-precise.rules.json) Typhoeus's combo waits until
her arrows are gone and her ultimate until she stands on the ground; Arcane's ultimate goes while fewer than
three stacks of an Arts infliction are on the enemy, and Arcane's battle skill at 250 SP.

**Why she comes near:** her ultimate's field makes the enemy take more Arts damage, and her weapon (Delivery
Guaranteed) raises the Arts damage the team deals. Those two are over two thirds of what she is worth here. Her weapon
and gear are the owner's own. Beside Kay she is 13% behind Liino. The numbers count no healing.

The others, from the same sweeps as on the Kay team's page (64 seeds; only those who came nearest there), against
the best list found for the one who stands there:

| | Liino's slot: casual | 0.3 s | Arcane's slot: casual | 0.3 s |
|---|---|---|---|---|
| Kay | +5.0% | **−2.1%** | **−1.9%** | **−2.5%** |
| Gilberta | **−4.0%** | **−3.0%** | −5.7% | **−5.8%** |
| Ardelia | −9.0% | −15.8% | −12.1% | −20.4% |
| Si | −8.6% | −13.2% | −16.6% | −24.1% |
| Rossi | −12.9% | −14.1% | −19.7% | −23.1% |
| Akekuri | −10.0% | −13.6% | −25.2% | −29.6% |
| Purrchena | – | – | −18.6% | −23.1% |
| Endministrator | −19.0% | −26.1% | −29.4% | −33.1% |
| Xaihi | −20.4% | −22.5% | −29.6% | −35.4% |
| Laevatain | −21.7% | −28.1% | −27.5% | −35.5% |
| Wulfgard | −20.6% | −27.1% | −30.5% | −39.4% |
| nobody | −28.8% | −32.3% | −36.5% | −43.2% |

Bold: can't be told from the one who stands there. For this team's own lists the sweeps found one 1.1% better at
0.3 s (Arcane's ultimate only while fewer than three stacks of an Arts infliction are on the enemy), too little for one
more thing to watch, so the lists stay.

## Who to control

**Typhoeus.** Only the controlled operator gets the shots in the air. The casual
player with the casual list, both starts, 128 seeds from 400001: Arcane −26.7% ± 0.4<!--casual.arcane-controlled/casual casual-->, Liino
−78.0% ± 0.3<!--casual.liino-controlled/casual casual-->, Perlica −19.8% ± 0.4<!--casual.perlica-controlled/casual casual-->.

(Perlica was at −73% until round 129, which put her attack chain right.) The list
isn't made for Liino controlled: Typhoeus then has arrows left and never gets to the
ultimate. Asked again in round 158 with a list searched for each, starting from nothing (`efsim rules --guided --settle`): the
others end 32 to 41% behind a list found in the same way for Typhoeus, and 44 to 53% at 0.3 s. Who stands in slot 1 changes nothing (casual:
Arcane +0.1% ± 0.1<!--casual.arcane-slot1/casual casual-->, Liino 0.0% ± 0.0<!--casual.liino-slot1/casual casual-->, Perlica 0.0% ± 0.1<!--casual.perlica-slot1/casual casual-->).
The lists of round 118 for each of them are in [examples/variants/controlled](../../examples/variants/controlled/), for the
comparison, not to play: they fail the example checks (Typhoeus's combo ends
the hovering of her own ultimate).

## Payoffs and chains (2026-11-15)

`efsim payoffs` on the full-energy scenario with the chosen gear (16
steps, 15 chains). The ceilings say where the damage is: **Typhoeus's
basic chain while hovering**, 19,658 bare → 534,057 under the best bundle
(the hover from her battle skill or ultimate +417,865, Liino's Cosmovoice
Amp +179,087, Liino's weapon ATK +150,414, Electrification, her weapon's
Arts Intensity, Arcane's buffs and Perlica's Stanza ATK); then Perlica's
ultimate (31,150 → 193,897), Liino's ultimate (94,663 → 177,521),
Typhoeus's ultimate (14,454 → 92,774) and Perlica's battle skill
(10,869 → 67,658).

Chains, by damage per second of their span (merged: with setups and
fillers):

| Chain | Damage | Span | Merged |
|---|---|---|---|
| Perlica battle skill → Arcane battle skill → Arcane ultimate → Arcane combo | 194,887 | 2.4 s | 758,559 (Liino's ultimate +123,597 as a setup; Typhoeus's basic chain as filler +277,803) |
| Arcane battle skill → Arcane combo → Perlica battle skill | 104,692 | 1.7 s | 641,232 |
| Arcane battle skill → Arcane ultimate → Arcane combo → Perlica battle skill | 157,195 | 2.6 s | 775,991 |
| Arcane battle skill → Arcane ultimate → Arcane combo | 56,729 | 2.4 s | 882,555 (Perlica's battle skill as a setup +135,919, Perlica's ultimate as filler +241,797) |

The chains are the Nature side (Perlica's Electric battle skill, then
Arcane's Nature infliction, her combo's Nature Burst opening her own
window); Typhoeus's big payoff isn't a chain but a state (her hover), and
the Electrification window is Liino's ultimate or Perlica's combo (opened
by Typhoeus's Final Strike). The payoff table sees no Typhoeus combo from
the start: it needs 8 Signs (Nature Bursts) first.

## Kit checks behind these numbers (2026-11-15)

Before any search, as for Ink Melt: every log of these operators (fixtures/,
pending/, multi-target aside), `efsim zmdlogs check` and `efsim zmdlogs
timing`. Coverage of the four together was thin (one hold-out and one
multi-target log had all four), so five ZMDLogs logs with three or four of
them were imported (screened from 15 exports of Perlica's profile; one,
890b, drawn into the hold-out set); 9090 has the whole team.

- **Typhoeus's Barrage Array (fixed in the log check):** the kit buff had
  no `gameBuff`, so the check counted the logged debuff on top of the
  kit's: her bursts under it read ×1.07 over the log, and the buff timing
  report's top pattern ("starts early / ends late", 14 + 7 hits in five
  logs) was that double count. Mechanism: the data's aura
  (combo_persistentdamage's AuraAction creates exactly
  buff_chr_0034_typhoea_combo_enemy_debuff). The engine's own landings
  under it were right all along (1d91 11 of 15 bursts exact, bdf2 4 of 5,
  fc63 14 of 30, 00ae 7 of 13), so the team's numbers don't move; the
  check's do (below).
- **Whole-team log 9090:** hit by hit, Typhoeus 457 of 457 match, Perlica
  130 of 130, Arcane 371 of 372, Liino 171 of 172; the simulation of the
  logged casts is −2.3% in all (Typhoeus −2.7%, Arcane −4.5%, Liino −15%,
  Perlica −13%; the replay has 145 hits under Stagger where the log has
  208, and Perlica's talent and finisher need Stagger).
- **Perlica:** every hit kind is now in logs; her misfits come in runs of
  ×1.3–1.5 (or their inverse) where the replay's Stagger windows differ
  from the log's; fc63's ×0.934 on every hit is a build offset the export
  doesn't explain. No kit change.
- **Liino and Arcane (WILL):** no new lead in these logs; Arcane's WILL
  kit was checked for the owner's team (2026-11-12 to 11-15).
- **Hints without a mechanism** (docs/open-problems.md "Typhoeus, Arcane,
  Liino, Perlica"): Typhoeus's hover outlasting her logged shots (9090,
  1cd1: in-game test 42 decides), Liino −15% and Perlica −13% in 9090's
  totals, Perlica's fc63 offset.

Log check for these operators (development logs; hold-outs measured only;
mean |damage error| is each operator's total in the simulation of the
logged casts, d9e5 left out):

| Operator | Before (old logs) | After the fix (old logs) | New logs, first check → after | Hold-out before → after |
|---|---|---|---|---|
| Typhoeus | plain 39.5%, mismatch 20.1%, 9.7% | 42.3%, 19.1%, 10.1% | 63.9%, 8.0%, 3.6% → 65.9%, 8.0%, 4.0% | 70.6%, 3.5%, 3.9% → 75.5%, 1.4%, 3.1% |
| Liino | 30.8%, 26.7%, 18.0% | unchanged | 40.8%, 7.0%, 12.2% | 46.5%, 9.0%, 4.9% (+890b: 45.8%, 5.7%, 4.4%) |
| Perlica | 62.4%, 18.3%, 26.3% | unchanged | 46.8%, 35.9%, 6.9% | 62.1%, 10.3%, 5.9% (+890b: 65.2%, 12.5%, 5.8%) |
| Arcane | 58.3%, 19.0%, 15.1% | 58.3%, 19.0%, 15.2% | 59.2%, 6.7%, 3.8% → 59.4%, 6.7%, 3.9% | 67.9%, 4.2%, 4.2% → 68.0%, 4.0%, 4.3% |

Typhoeus's mean error rises a little: the double count had inflated her
simulated totals (bdf2 +5.0 → +0.2%, 92b4 +2.7 → +0.1%) and hidden
shortfalls (1cd1 −9.1 → −13.8%, af7b −4.1 → −8.0%, dbae −2.0 → −5.7%).
