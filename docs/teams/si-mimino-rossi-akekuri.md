# Si, Mimino, Rossi, Akekuri (the owner's team, 2026-12-21)

The team the owner plays now (game 1.7), Akekuri in the
Endministrator's place ([the old team's page](si-mimino-rossi-endmin.md)
has the sweep that found her, round 80). Rhodagn Lv90, 300 s, with full
ultimate energy at the start and from zero. Files:
[si-mimino-rossi-akekuri.scenario.json](../../examples/si-mimino-rossi-akekuri.scenario.json),
its [-zero](../../examples/si-mimino-rossi-akekuri-zero.scenario.json)
companion (no timeline rotation: the rule list plays the team),
[si-mimino-rossi-akekuri.rules.json](../../examples/si-mimino-rossi-akekuri.rules.json).

**In short** (round 86): the list below plays the team 11.5% above the
Endministrator's team (10.3% for a casual player). **Mimino isn't the best
for her slot: Gilberta is**, by about 26% played precisely and 11%
played casually, and Arcane is ahead too (8% either way):
[the sweep](#is-mimino-the-best-for-her-slot-round-86).

## Builds

Level 90, promotion 4, weapons at level 90, all gear fully upgraded.

| Slot | Operator | Potential | Skills | Weapon | Gear |
|---|---|---|---|---|---|
| 1 | Si | P0 | 12/12/12/12 | Jade Vessel 9/9/4 | Type 50 Yinglung Soft Armor, Beacon ×2, Rift Trekker Gloves |
| 2 | Mimino | P0 | 9/12/12/12 | Star of Tomorrow 9/9/4 | Eternal Xiranite Light Armor, HVY Gauntlets, Bracing Slab, Pulser Labs Armor Slab |
| 3 | Rossi | P0 | 12/12/12/12 | Lupine Scarlet 9/9/5 | MI Security Armor T1, Gloves T1, Scope T1, Type 50 Yinglung Radar T1 |
| 4 | Akekuri | P5 | 12/12/12/12 | Thermite Cutter 9/9/5 | Frontiers Protection Suit, Fiber Gloves T1, Extra O2 Tube T1, Redeemer Seal |

The first three wear what the owner reported on 2026-12-20. For Akekuri
the owner confirmed the Frontiers set and its full upgrades, **not the
exact pieces**: these are the owner's likely set (datafield.cc's
recommendation). It matters little: against the placeholder used before
(Frontiers Blight RES Gloves and the plain O2 Tube) it is worth −0.46% ±
0.86, noise.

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
none does, Si's basic attacks (Si is the operator you control). Open with
**Si's battle skill**.

1. Si's ultimate when it's ready.
2. Akekuri's ultimate when both hers and Rossi's are ready.
3. Rossi's ultimate when it's ready.
4. Mimino's ultimate when it's ready.
5. Mimino's combo when it lights up.
6. Rossi's combo when it lights up (both parts).
7. Si's combo when it lights up.
8. Akekuri's combo when it lights up, but not during her own ultimate.
9. Mimino's battle skill at 100 SP, only while her button shows MOVE 1
   (Zone Marking).
10. Si's battle skill whenever her button shows it (not Initial Stroke).
11. Rossi's battle skill at 100 SP.

Never pressed: Akekuri's battle skill, Mimino's MOVE 2, Si's Initial and
Final Stroke. 11 rules, no timer to keep in the head; complexity 51.

**How it was found.** The round-80 list came from one short search. Five
longer ones (8 rounds of 36 aimed and 8 random edits, both starts; each
operator in slot 1, and for Rossi first a second starting list) kept
nothing: it was already the best list the search can reach from there.
Two simplifications by hand: Akekuri's battle skill at 200 SP dropped (it
fired about once in two fights; +0.39% ± 0.52 without it), and her ultimate's
rule moved above Rossi's (the same play, clearer to read). The example checks pass.

## Numbers

Sustained DPS, the mean of both starts:

| | 32 seeds from 1001 | 48 seeds from 2001 | casual player, 48 from 2001 |
|---|---|---|---|
| This team | 78,789 ± 506 (79,886 full / 77,691 zero) | 78,608 ± 379 | 61,266 ± 476 |
| With the Endministrator (the owner's gear, her list) | 70,277 ± 540 | 70,475 ± 435 | 55,521 ± 411 |

The 0.3 s player reacts to every cue in about 0.3 s; the casual player
(docs/design/rules.md "The player model") notices a combo icon in about
1.2 s and an ultimate in about 2.6 s.

## Who contributes what

`efsim rules --contribution --by-kind`, 32 seeds from 1001, full energy,
79,886 DPS ("credited": the damage an operator is responsible for, its
buffs on the others' hits included):

| Operator | Own hits | Credited | Mostly |
|---|---|---|---|
| Rossi | 57.5% | 37.0% ± 0.4 | battle skill 22.9% and ultimate 21.7% of the team's damage |
| Si | 35.2% | 34.9% ± 0.4 | her hits; Jade Vessel's debuff 5.4%, her ultimate's Amp 5.1% |
| Akekuri | 3.5% | 17.0% ± 0.2 | Thermite Cutter's team ATK 5.6%, SP 5.3%, the Frontiers set 3.9% |
| Mimino | 3.8% | 11.1% ± 0.1 | Eternal Xiranite 4.1%, Star of Tomorrow 2.9%, her ultimate's Physical Susceptibility 1.4%, her DEF-Zone 0.9% |

SP: 15.47 a second, 2.44 of it from Akekuri. Mimino's battle skill
costs 100 SP and returns 50.

## Is Mimino the best for her slot? (round 86)

**No, firmly.** Every operator the owner has, 26 of them, in her slot
with Si, Rossi and Akekuri unchanged, one search each: Gilberta plays the
team far better than Mimino, for both players and in Mimino's own gear too;
Arcane plays it better for both players as well. Perlica, Pogranichnik and Liino
clearly beat Mimino only when played precisely.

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

**Playing with Gilberta** (Si, Gilberta, Rossi, Akekuri). The plain list,
[si-gilberta-rossi-akekuri.rules.json](../../examples/variants/si-gilberta-rossi-akekuri.rules.json),
is the one above with Gilberta's ultimate when ready and her combo when
lit in Mimino's place, and no battle skill: +18.32% ± 0.77 for the 0.3 s player, +10.88% ±
0.96 for the casual one, the best casual list found. The precise player's
([-precise](../../examples/variants/si-gilberta-rossi-akekuri-precise.rules.json))
adds: Gilberta's ultimate only once Rossi's gauge is half full, Akekuri's
ultimate whenever ready, no Rossi battle skill in the 9 s after her
ultimate: +25.91% ± 0.73, but only +7.77% ± 1.24 played casually (a timer in the head).

**Her gear matters, and Mimino's fits her.** Her build here is P2 (the
owner's) with placeholder gear: three Eternal Xiranite pieces and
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

- **Placeholder gear** for every candidate but the Endministrator. A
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
