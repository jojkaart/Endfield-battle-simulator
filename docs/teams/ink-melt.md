# Ink Melt (Laevatain, Si, Wulfgard, Ardelia)

**Numbers from before round 124's rule on chained ultimates; being searched
again.**

**In short** (round 106, 2026-12-23, the rules since that round: pressing a
combo uses its icon up): 59,686 DPS over 300 s to a player who reacts to
everything in 0.3 s, with [the list below](#what-to-play), 1.6% more than
the list here before and a rule less. There is no list for the casual
player: this one plays 50,118 (both numbers over the whole fight, 128 seeds
from 70001, round 123; the tables below leave out the 6 s from empty bars in
which Laevatain's opener waits for SP).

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
2026-12-25 the example had him at P0 and 9/9/4; the numbers below that say
nothing else are of that build). Level 90, skills 12, weapons at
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

Laevatain is the operator you control. Start with **Ardelia's battle
skill, Si's battle skill, Laevatain's battle skill**. Then at every moment
play the first of these that applies and can start; when none does,
Laevatain's basic attacks.

1. **Si's and Laevatain's ultimates both ready: Si's, then Laevatain's.**
2. Laevatain's ultimate when it's ready and the enemy has Corrosion.
3. Wulfgard's ultimate when it's ready.
4. Si's ultimate alone when the enemy burns.
5. **While the enemy is Staggered: Si's battle skill** whenever her button
   offers it (Artful Intent, not a stroke).
6. While Artful Intent isn't up: Ardelia's battle skill if the enemy has
   Corrosion.
7. Laevatain's combo when it lights up.
8. Si's combo when it lights up.
9. Wulfgard's combo when it lights up, with Ardelia's battle skill before
   it.
10. Ardelia's combo when it lights up, with Si's battle skill before it
   (whatever stroke her button shows).
11. Laevatain's battle skill from 150 SP: whenever the enemy has a Heat
    infliction (she takes it in); without Heat only outside Twilight, and
    not while Si's button shows Final Stroke.

Ardelia's ultimate isn't cast. 12 rules, complexity 86: more than the
other teams' lists ask.

## Numbers

Sustained DPS over 300 s, 128 seeds from 40001 on which no list was
chosen, ± against the list here before (round 98's), on the same seeds and
the same rules:

| Player | List | Both starts | Full energy | From zero |
|---|---|---|---|---|
| precise (0.3 s) | the one before | 59,779 | 62,766 | 56,793 |
| **precise** | **the list** | **60,729** (+1.6% ± 0.3) | 64,076 (+2.1% ± 0.3) | 57,381 (+1.0% ± 0.5) |
| casual | the one before | 49,180 | 50,822 | 47,538 |
| casual | the list | 48,140 (−2.1% ± 0.5) | 49,724 (−2.2% ± 0.8) | 46,557 (−2.1% ± 0.8) |

What changed: rule 5 is new and is the gain. Si's battle skill before
Laevatain's combo and Si's ultimate waiting for Twilight are gone, worth
nothing any more. So is Wulfgard's combo as soon as Artful Intent is over:
it looked worth nothing on the seeds the list was chosen on and is worth
0.7% ± 0.2 to the precise player on these. The casual player lost nothing
by the list there (+0.2% ± 0.7). That a used icon goes out costs this team
nothing (precise 59,691 before the rule, casual 48,754).

The 60 s timelines in the scenario files (4,463,544 full, 2,155,148 from
zero) are written down from runs of the lists, not searched.

## Who contributes what

`efsim rules --contribution --by-kind` of the list, 8 seeds from 1001,
full energy, 62,256 DPS ("credited": the damage an operator is responsible
for, its buffs on the others' hits included):

| Operator | Own hits | Credited | Mostly |
|---|---|---|---|
| Laevatain | 59.3% | 42.6% | basic attacks 35.3% and battle skill 13.7% of the team's damage |
| Si | 25.0% | 29.8% | the combo 11.0%, the ultimate's Amp |
| Ardelia | 7.5% | 22.5% | 70% of it on her teammates' hits |
| Wulfgard | 8.2% | 5.1% | |

SP: 12.6 a second, none of it from skills.

## Is Wulfgard replaceable? (2026-12-25)

**Yes, though he is worth about twice what the table above credits him
with.** The owner asked whether 5.1% means he is easily replaced or the
report misses something crucial. Both:

**Without him** (the other three alone, their list searched again) the
team deals 10.3% ± 0.5 less, 6.4% ± 0.6 under the casual player. From full
ultimate bars it is 13.6%, of which his own hits are 7.3 points. The rest is
what his presses set up for the others: his combo's Heat Infliction and his ultimate's Combustion.
The enemy has a Heat infliction 43% of the time without him and 56% with
him, Combustion 21% and 35%; Laevatain and Si deal less. The report shares
a hit among those whose buffs, debuffs and statuses are in it, and doesn't
credit what makes another's press possible (docs/design/rules.md "The
contribution report", "Not credited").

**With another operator in his slot**, each with one guided search from
this list (precise player), then 64 seeds from 60001, the mean of both
starts against Wulfgard's own list searched the same way (61,769):

| In the slot | DPS | Against Wulfgard |
|---|---|---|
| **Liino** (P0) | **71,527** | **+15.8% ± 0.6** |
| Akekuri (P5) | 67,424 | +9.2% ± 0.6 |
| Gilberta (P2) | 67,053 | +8.6% ± 0.7 |
| Perlica (P5) | 63,235 | +2.4% ± 0.5 |
| Wulfgard (P0) | 61,769 | |
| Antal (P5) | 59,745 | −3.3% ± 0.6 |
| Wulfgard (P5) | 59,138 | −4.3% ± 0.5 (a list that doesn't fit him yet) |
| Arcane (P0) | 58,470 | −5.3% ± 0.6 |
| nobody | 55,422 | −10.3% ± 0.5 |

On 64 other seeds (from 70001) Liino is +15.4% ± 0.6, Akekuri +8.6% ±
0.5 and Gilberta +8.2% ± 0.6; the same lists under the casual player +18.3%
± 0.8, +9.8% ± 0.9 (her example checks fail in 2 of 6 fights there) and
+8.2% ± 0.7.

**Why Liino, who boosts Nature and Electric.** That part does little here:
1.2% of the damage, none of it Laevatain's or Si's. Her ATK buffs have no
element: 7.1% from her weapon, Bedazzling Night Debut (each heal raises the
healed operator's ATK, stacked and nearly always up; checked by damage on
the logs, [open problems](../open-problems.md), "Liino: her one-sided
landings and her Medicant layers"), 3.7% from her two stances. **With
another weapon most of the lead goes**: with JET the same list deals 9.3%
less, with Valiant 12.8% (32 seeds). No development log has Laevatain and
Liino in one team, so nothing real confirms this pairing yet. Liino's list and builds:
[ink-melt-liino.rules.json](../../examples/variants/ink-melt-liino.rules.json),
[its scenario](../../examples/variants/ink-melt-liino.scenario.json).

What this can't say: one search each, so the order of those within a few
percent can change (a P5 Wulfgard can't truly be worse than a P0 one: his
ultimate resets his combo, which the list doesn't handle); the stand-ins
wear the gear of the teams they came from, not gear chosen for this one;
Xaihi and Pogranichnik were only played on Wulfgard's list (17 to 18%
behind it), the other operators not at all.

### Akekuri against Liino, searched further (2026-12-25)

The owner expected Akekuri to fit better, as her battle skill applies Heat
Infliction and Laevatain feeds on it. The list above never pressed that
skill, so both were searched again: Akekuri from five starts that press it
(27 more places of the press played unsearched), Liino from four. 64 seeds
from 110001, against Wulfgard's 62,829:

| In the slot | Precise | Casual |
|---|---|---|
| Liino, the plainer list | 73,205 (+16.5% ± 0.5) | +17.3% ± 0.8 |
| Liino, the longer list | 73,436 (+16.9% ± 0.6) | +21.1% ± 0.7 |
| Akekuri | 71,156 (+13.3% ± 0.5) | +16.3% ± 0.9 (example checks fail in 1 of 6 fights) |

- **They are 3% apart, and Liino's lead is her weapon**: with JET her list
  deals 9.4% less, below Akekuri's.
- **Akekuri's Heat Infliction adds nothing here.** The best list pressed her
  battle skill about twice a fight; without that rule it deals the same
  (+0.5% ± 0.4, 64 seeds from 120001), so the kept list leaves it out. In
  the 27 other places the press never gained; it lost 8 to 50% where it was
  pressed often.
- **Laevatain's Heat stacks do matter, and she fills them herself.** Four
  Melting Flame give Scorching Heart (×1.2 on her hits against this enemy)
  and arm the empowered battle skill. Scorching Heart is up about 80% of
  the fight with Akekuri, Liino or Wulfgard, 72% with nobody; it is on 84%
  of her damage, so worth about 8% of the team's, and the empowered hit is
  another 9%. Her own battle skill and her combo give a stack each, whoever
  stands in the slot. A press of Akekuri's costs the same 100 SP as one of
  hers for the same one stack, and deals about 20,000 against about 50,000
  (150,000 in Twilight), the empowered hit not counted.
- What Akekuri does give: team ATK (her weapon, her ultimate), Frontiers'
  damage bonus and SP.

Lists: [ink-melt-akekuri.rules.json](../../examples/variants/ink-melt-akekuri.rules.json)
([scenario](../../examples/variants/ink-melt-akekuri.scenario.json)); Liino's
above is the plainer one of this table.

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
