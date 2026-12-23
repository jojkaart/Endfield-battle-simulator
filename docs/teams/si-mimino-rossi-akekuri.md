# Si, Mimino, Rossi, Akekuri (the owner's team, 2026-12-21)

> **The numbers on this page are too high** (2026-12-22). They predate round 91, which holds a melee operator's
> clock at its own hit-stops: this team's list plays −8.2% since (32 paired seeds, both starts), and
> round 97, since which a combo trigger during its cooldown is lost: −10.7% more, with a list made for the old
> rule. Round 98 searches the lists again and replaces them.
> Only [the comparison for Mimino's slot](#is-mimino-the-best-for-her-slot-round-88) is newer: it stands on
> round 91's engine and round 93's casual player.

The team the owner plays now (game 1.7), Akekuri in the
Endministrator's place ([the old team's page](si-mimino-rossi-endmin.md)
has the sweep that found her, round 80). Rhodagn Lv90, 300 s, with full
ultimate energy at the start and from zero. Files:
[si-mimino-rossi-akekuri.scenario.json](../../examples/si-mimino-rossi-akekuri.scenario.json),
its [-zero](../../examples/si-mimino-rossi-akekuri-zero.scenario.json)
companion (no timeline rotation: the rule list plays the team),
[si-mimino-rossi-akekuri.rules.json](../../examples/si-mimino-rossi-akekuri.rules.json).

**In short** (round 88): the list below plays the team 13.1% better than
the one here before (3.9% for a casual player), 19.5% above the
Endministrator's team (14.0% casual). **Played by a person, Gilberta is
the best fourth, by about 18%** (round 93). Played precisely she,
Perlica and Pogranichnik are all 11 to 16% above Mimino, their order open
until the lists are searched again.
[The comparison](#is-mimino-the-best-for-her-slot-round-88) and
[how to play each](#what-to-play).

## Builds

Level 90, promotion 4, weapons at level 90, all gear fully upgraded.

| Slot | Operator | Potential | Skills | Weapon | Gear |
|---|---|---|---|---|---|
| 1 | Si | P0 | 12/12/12/12 | Jade Vessel 9/9/4 | Type 50 Yinglung Soft Armor, Beacon ×2, Rift Trekker Gloves |
| 2 | Mimino | P0 | 9/12/12/12 | Star of Tomorrow 9/9/4 | Eternal Xiranite Light Armor, HVY Gauntlets, Bracing Slab, Pulser Labs Armor Slab |
| 3 | Rossi | P0 | 12/12/12/12 | Lupine Scarlet 9/9/5 | MI Security Armor T1, Gloves T1, Scope T1, Type 50 Yinglung Radar T1 |
| 4 | Akekuri | P5 | 12/12/12/12 | Thermite Cutter 9/9/5 | Frontiers Protection Suit, Fiber Gloves T1, Extra O2 Tube T1, Redeemer Seal |

All four wear what the owner reported (2026-12-20, Akekuri's pieces
confirmed on 2026-12-22).

**Team order: any of Si, Akekuri or Rossi first is the same.** Slot 1
matters: Si's ultimate cuts its operator's combo cooldown, and with
Akekuri (Heat) there Si's battle skill inflicts Heat instead of Cryo.
Each order got its own search (32 seeds from 4001, the list as it was,
against Si first): Akekuri first −0.43% ± 1.09, Rossi first −0.73% ±
1.04, Mimino first −1.73% ± 0.98 (−0.84% ± 0.79 on 48 seeds from 2001
with the list a later search found for it). So Si stays first. The game's combo priority
setting (24 orders, 12 seeds): none beats the team order.

## What to play

At every moment, play the first of these that applies and can start; when
none does, Si's basic attacks (Si is the operator you control). Three
ideas carry both teams:

- **Rossi's ultimate comes right after the second half of Rossi's combo.**
  That second part uses up the Cryo on the enemy and gives Rossi Crit Rate
  and Crit DMG for a while; the ultimate should be cast inside it. The
  sign to look for: the enemy has no Cryo on it. If Rossi's ultimate is
  ready and Cryo is still up, play the combo first.
- **Akekuri's ultimate goes out early**, not saved for Rossi's: it is
  mostly SP and team ATK.
- **SP is Rossi's.** Everybody else's battle skill has a condition;
  Rossi's gets whatever is left.

### With Mimino

Open with **Si's ultimate** (with no energy at the start, basic attacks
and battle skills until something lights up). Then:

1. Si's ultimate when it's ready.
2. Rossi's ultimate when it's ready and the enemy has no Cryo on it.
3. Akekuri's ultimate when it's ready and either the enemy's Stagger bar
   is below about 70% or Rossi's combo is lit.
4. Mimino's ultimate when it's ready.
5. Mimino's combo, then Rossi's (both parts), then Si's, whenever they
   light up. Akekuri's too, but not during her own ultimate.
6. Mimino's battle skill at 100 SP, only while her button shows MOVE 1
   (Zone Marking) and the Stagger bar is below about 85%.
7. Si's battle skill when her button shows it (not Initial Stroke) and
   either Rossi's ultimate gauge is at least half full or Si's combo is
   lit.
8. Akekuri's battle skill only when SP is about to overflow (250 or
   more), and not during her own ultimate.
9. Rossi's battle skill at 100 SP.

Never pressed: Mimino's MOVE 2, Si's Initial and Final Stroke. 12 rules,
no timer; one gauge to glance at (Rossi's, rule 7). If you'd rather not
watch it, press Si's battle skill whenever the button offers it: −1.2% ±
1.0 played casually, a tie (measured before rules 3 and 8 took their last
form). The simulated casual player and the precise
one have the same best list here.

### With Gilberta

Open with **Si's ultimate**. Then:

1. Si's ultimate when it's ready.
2. Rossi's ultimate when it's ready and the enemy has no Cryo on it.
3. Akekuri's ultimate when it's ready.
4. Gilberta's ultimate when it's ready.
5. Gilberta's combo, then Rossi's (both parts), then Si's, whenever they
   light up. Akekuri's too, but not during her own ultimate.
6. Si's battle skill whenever her button shows it (not Initial Stroke).
7. Akekuri's battle skill at 200 SP, not during her own ultimate: it only
   catches SP you were too slow to spend.
8. Rossi's battle skill at 100 SP.

Never pressed: Gilberta's battle skill, Si's Initial and Final Stroke. 11
rules, no timer and no gauge to watch
([the list](../../examples/variants/si-gilberta-rossi-akekuri.rules.json)).
A precise player changes three things
([-precise](../../examples/variants/si-gilberta-rossi-akekuri-precise.rules.json)):
Akekuri's battle skill is never pressed, her ultimate waits for a Stagger
bar below 70% or Rossi's combo lit, and Si's battle skill for Rossi's
gauge to be half full or Si's combo lit. That is 1.5% more than the
simpler list for them (90,819 against 89,464) and 6% less for the casual
player (66,381 against 70,408; 32 seeds from 1001, round 93).

**How they were found.** Round 85's search, which plays other decisions
from the list's own fight and learns from them (docs/design/rules.md
"Rollouts from the list's own fight"), found rules 2, 6 and 7 of Mimino's
list. Round 88 ran the same search for each of five candidates for
Mimino's slot and then tried every edit any of them kept on all the
others; Mimino's list took two, Akekuri's ultimate (rule 3) from
Perlica's search and Akekuri's battle skill (rule 8) from
Pogranichnik's. The example checks pass for all the lists here.

## Numbers

Sustained DPS, the mean of both starts, 48 seeds from 10001:

| | precise player | casual player |
|---|---|---|
| **This team** | **89,338 ± 303** (90,887 full / 87,789 zero) | **65,405 ± 511** |
| Its list until round 88 | 78,982 ± 500 | 62,971 ± 559 |
| With the Endministrator (the owner's gear, that team's list of round 88) | 74,760 ± 227 | 57,353 ± 466 |

The precise player reacts to every cue in about 0.3 s; the casual player
(docs/design/rules.md "The player model") notices a combo icon in about
1.2 s and an ultimate in about 2.6 s, and presses a third of Rossi's
second combos too early for its ring. The new list gains that player less,
probably because Rossi's window after the combo is short for slow hands.
On the engine since round 91 and with the casual player since round 93,
this team's list plays 81,712 and 60,793 (32 seeds from 1001).

## Who contributes what

`efsim rules --contribution --by-kind` of the list above, 32 seeds from
1001, full energy, 90,753 DPS ("credited": the damage an operator is
responsible for, its buffs on the others' hits included):

| Operator | Own hits | Credited | Mostly |
|---|---|---|---|
| Rossi | 60.8% | 38.7% ± 0.3 | battle skill 24.0% and ultimate 23.2% of the team's damage; the second combo's crit buff alone 8.8% |
| Si | 33.2% | 32.9% ± 0.2 | own hits; the ultimate's Amp 5.8%, Jade Vessel's debuff 4.9% |
| Akekuri | 2.9% | 18.2% ± 0.1 | SP 6.7%, Thermite Cutter's team ATK 5.7%, the Frontiers set 4.0% |
| Mimino | 3.1% | 10.2% ± 0.1 | Eternal Xiranite 3.9%, Star of Tomorrow 2.7%, the ultimate's Physical Susceptibility 1.4%, the DEF-Zone 0.8% |

SP: 15.83 a second. Mimino's battle skill costs 100 SP and returns 50; it
is pressed about 11 times a fight.

## Is Mimino the best for her slot? (round 88)

**No: Gilberta is, by about 18% for a casual player.** Five candidates
for the slot, Si, Rossi and Akekuri unchanged, each with round 88's best
list for the player, both starts, paired against Mimino's (round 93:
the engine since round 91, the casual player since round 93, `tight` for
the precise one, the owner's own Gilberta; a combo trigger during the
cooldown still opens the window, which is to change):

| In the slot | casual, 48 seeds from 11001 | casual before round 93 | precise, 32 seeds from 1001 | Lists |
|---|---|---|---|---|
| **Gilberta** (P2) | **+17.8% ± 1.3** (70,897) | +13.7% ± 1.0 (70,935) | +11.1% ± 0.8 (90,819) | [casual](../../examples/variants/si-gilberta-rossi-akekuri.rules.json), [precise](../../examples/variants/si-gilberta-rossi-akekuri-precise.rules.json) |
| Perlica (P5) | +10.5% ± 1.1 (66,472) | +9.2% ± 1.0 (68,140) | +14.8% ± 0.6 (93,844) | [casual](../../examples/variants/si-perlica-rossi-akekuri.rules.json), [precise](../../examples/variants/si-perlica-rossi-akekuri-precise.rules.json) |
| Pogranichnik (P0), Thermite Cutter without dupes | +7.1% ± 1.1 (64,425) | +9.2% ± 1.1 (68,152) | +15.9% ± 0.8 (94,697) | [casual](../../examples/variants/si-pogranichnik-rossi-akekuri.rules.json), [precise](../../examples/variants/si-pogranichnik-rossi-akekuri-precise.rules.json) |
| Arcane (P0) | +2.9% ± 1.1 (61,948) | +1.7% ± 1.1 (63,459) | −1.3% ± 0.7 (80,635) | [casual](../../examples/variants/si-arcane-rossi-akekuri.rules.json), [precise](../../examples/variants/si-arcane-rossi-akekuri-precise.rules.json) |
| **Mimino** | 0 (60,175) | 0 (62,393) | 0 (81,712) | [both](../../examples/si-mimino-rossi-akekuri.rules.json) |

- **Trust the casual column for a person's play.** The precise player of
  these numbers pressed some buttons for free: a rule that doesn't say its
  SP, or that waits for what the button shows, cost no reaction
  (docs/design/rules.md "The precise player's free presses"; gone in round
  98). Each search found its own such presses, so the precise column partly
  ranks how far each search got with them.
- **The casual ranking holds** with the player who notices things, not
  rules (round 93): Gilberta first, then Perlica and Pogranichnik, Arcane
  and Mimino last. Gilberta is 6.7% ± 0.9 over Perlica. Perlica and
  Pogranichnik are a tie: on 32 other seeds his precise list suits the
  casual player better than his casual one (67,207 against 65,488, and
  Perlica's 65,316).
- **The precise order is not settled.** On round 88's engine Gilberta was
  first (+14.6%, Perlica +12.2%, Pogranichnik +11.1%, Arcane −0.3%).
  Round 91's hit-stops alone, with the same lists, put her third (the
  precise player itself didn't change here). All lists are to be searched
  again on the coming engine.
- **Round 86's margins** (the sweep below) are older still: Mimino's list
  was then 12% below what round 88 made of it.
- **Pogranichnik depends on dupes** (round 88's numbers). With five of
  Thermite Cutter's, round 86's placeholder, he was first when played
  precisely (+18.0% ± 0.5) and level with Gilberta casually (+14.8%). With
  none, or on his own signature Never Rest (+8.6% ± 0.5 precise), he
  wasn't.
- **What the lists have in common**: all five play Rossi's ultimate only
  with no Cryo on the enemy. Perlica's precise list also waits for
  Electrification, and Pogranichnik presses his battle skill whenever the
  enemy hasn't Breach.
- Seven more got the two best list shapes on 8 seeds without a search of
  their own (the Endministrator, Da Pan, Chen Qianyu, Liino, Wulfgard,
  Xaihi, Antal): none came near these. The rest weren't played again;
  round 86's sweep below is where they stand.

**Method.** Builds as round 86. Each candidate got the same two list
shapes (the example's, round 85's), every way of timing its battle skill,
and round 85's casual list, on 8 and 24 seeds; the best start of each got
a guided search with rollouts at the default budget (6 rounds of 28
directed and 4 random edits, 6 screen and 32 confirm seeds) under the precise
player, and the best one or two under the casual one (Arcane's second
casual start and everybody's second precise start were cut for CPU time). Every edit any
search kept was then tried on every candidate's list, twice. The code is
round 89's, with Rossi's own hit-stop and the ring on the second combo.

**The casual lists say each press once.** Until round 93 the simulated
casual player drew a new delay for every rule, so a list naming one press
in two rules noticed it twice as well (docs/design/rules.md "What a second
rule for one press buys (round 88)"). The casual searches had kept such
edits (Gilberta's gained 6 points by them); none is in the lists here.

## The sweep of 26 operators (round 86)

Every operator the owner has, 26 of them, in Mimino's slot with Si, Rossi
and Akekuri unchanged, one search each, against the list of that round.
**For the top five the table above replaces these margins**; for the
others it is still the best there is, and Mimino's own list has since
gained 12%, so those behind Mimino here are further behind now unless
their lists gain as much.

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

Mimino, Xaihi, Wulfgard, Da Pan and the Endministrator are close to one
another (the 6th to 10th places are nearly a tie).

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
88's engine and both players as they were then; the table at the top has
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
