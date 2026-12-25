<!-- scripts/team-pages.ts wrote each number with a comment behind it, from estella-si-akekuri-arcane.forms; code at 2f258d13; seeds 512 from 400001, 160 from 31001, 128 from 400001, 32 from 500001; made of lists=45543eea9c builds=7daa1c39ae player=b4c416fd1a kits=d72aa81cdd core=f288fa54ac -->
# Estella, Si, Akekuri, Arcane (the owner's team, 2026-11-14)

**In short** (round 126, 2026-12-25): one new rule list for everybody,
[below](#what-to-play), found with one ultimate at a time and plainer than the one
before (complexity 44<!--list complexity-->, before 52<!--list-old complexity-->). It deals 43,571<!--list casual--> DPS over 300 s to
a casual player and 52,169<!--list tight--> to one who reacts to everything in 0.3 s.

Files:
[estella-si-akekuri-arcane.scenario.json](../../examples/estella-si-akekuri-arcane.scenario.json)
(full ultimate energy at the start),
[-zero](../../examples/estella-si-akekuri-arcane-zero.scenario.json) and
[the rule list](../../examples/estella-si-akekuri-arcane.rules.json).
The builds are the owner's of 2026-11-14: Estella P5, JET 9/9/5; Si P0,
Jade Vessel 9/9/4; Akekuri P5, Thermite Cutter 9/9/5; Arcane P0, Solemn
Phalanx 9/9/4; the owner's gear pieces, base versions, weapons at 90
assumed. Artifice is assumed full except Arcane's accessories' Intellect
lines: the owner tunes her to the most Intellect just below Will
(2026-11-15), which with these pieces is Intellect 472.44 against Will
473.50, WILL mode (open-problems "Arcane's Array Arcana on a knife edge").
Akekuri is in slot 1 (the owner, 2026-11-15): Si's battle skill inflicts
Heat (the slot-1 operator's element) and Akekuri gets Si's combo cooldown
cut. Estella is the controlled operator. The order of the team was measured
in round 57 (none of the 24 combo priorities beat it) and not since.

## What to play

Start with **Si's battle skill**. Then at every moment play the first of
these that applies and can start; when none does, Estella's basic attacks. One
ultimate at a time: while an operator's ultimate is shown, no other one can be
pressed.

1. **The enemy is Staggered: Si's ultimate, then Estella's.** They wait for the
   Stagger; only one ready, then that one.
2. Akekuri's ultimate when it's ready.
3. The combos as they light up: Si's, Estella's, Arcane's, Akekuri's. **Right after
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

**New against the list before:** Si's ultimate waits for the Stagger like
Estella's, Arcane's comes last, Si's battle skill waits for 150 SP instead of 115.

*What each part is worth* (one thing changed at a time, both starts, 160 seeds from
31001, paired against the list):

| Change | Casual player | At 0.3 s |
|---|---|---|
| Arcane's combo without Estella's battle skill | −50.1% ± 0.3<!--arcane-combo-alone/list casual--> | −53.7% ± 0.1<!--arcane-combo-alone/list tight--> |
| no battle skill of Akekuri's | −27.0% ± 0.4<!--no-akekuri-battle/list casual--> | −29.6% ± 0.1<!--no-akekuri-battle/list tight--> |
| Akekuri's battle skill at 150 SP / at 250 SP | +1.0% ± 0.5<!--akekuri-battle-150/list casual--> / −3.9% ± 0.4<!--akekuri-battle-250/list casual--> | −4.1% ± 0.2<!--akekuri-battle-150/list tight--> / −3.1% ± 0.2<!--akekuri-battle-250/list tight--> |
| Si's battle skill at 100 SP / at 200 SP | −0.4% ± 0.4<!--si-battle-100/list casual--> / −2.5% ± 0.4<!--si-battle-200/list casual--> | +0.1% ± 0.2<!--si-battle-100/list tight--> / −8.3% ± 0.3<!--si-battle-200/list tight--> |
| Si's ultimate as soon as it's ready | +0.7% ± 0.4<!--si-ult-ready/list casual--> | −5.9% ± 0.2<!--si-ult-ready/list tight--> |
| Estella's ultimate before Si's | −0.3% ± 0.4<!--estella-first/list casual--> | −1.7% ± 0.2<!--estella-first/list tight--> |
| both already at a Stagger bar of 90% | +0.5% ± 0.3<!--bar-90/list casual--> | −2.4% ± 0.2<!--bar-90/list tight--> |
| Akekuri's ultimate only on a Staggered enemy | −3.5% ± 0.4<!--akekuri-ult-staggered/list casual--> | −4.8% ± 0.3<!--akekuri-ult-staggered/list tight--> |
| Arcane's ultimate only on a Staggered enemy | −1.5% ± 0.4<!--arcane-ult-staggered/list casual--> | −6.4% ± 0.2<!--arcane-ult-staggered/list tight--> |

### If you react fast

[A second list](../../examples/variants/estella-si-akekuri-arcane-precise.rules.json)
is worth +2.1% ± 0.1<!--fast/list tight--> more to a player who reacts in 0.3 s and less than the first
to a casual one (−3.2% ± 0.3<!--fast/list casual-->). Its signs are harder to watch (complexity 71<!--fast complexity-->),
so the list above stays the one to learn first. What differs:

- Open with **Akekuri's ultimate** instead of Si's battle skill; from then on it
  goes off when ready, as above.
- Si's ultimate waits for 200 SP, not for the Stagger. While it is ready and SP is
  between 150 and 200, Si's battle skill leaves the SP alone; otherwise it goes at
  115 SP.
- Estella's ultimate alone waits for the Stagger.
- Arcane's ultimate right after the combos, before the battle skills.
- Akekuri's battle skill at 200 SP only once Si's combo is off cooldown or
  the Stagger bar is at 70% or more; her combo last of all, not during her
  ultimate.

## Numbers

DPS over 300 s, 512 seeds from 400001 on which nothing was chosen. "The list
before": the one there was until round 126, made while ultimates could overlap:

| Player | List | the list before | **the new list** | the new one against it |
|---|---|---|---|---|
| casual | for everybody | 43,391<!--list-old casual--> | **43,571<!--list casual-->** | +0.4% ± 0.2<!--list/list-old casual--> |
| as in the logs | for everybody | 45,928<!--list-old logs--> | **46,294<!--list logs-->** | +0.8% ± 0.2<!--list/list-old logs--> |
| everything in 0.3 s | for everybody | 49,648<!--list-old tight--> | **52,169<!--list tight-->** | **+5.1% ± 0.1<!--list/list-old tight-->** |
| everything in 0.3 s | for fast reactions | 51,141<!--fast-old tight--> | **53,258<!--fast tight-->** | +4.1% ± 0.1<!--fast/fast-old tight--> |

By start, the list for everybody: casual 43,960<!--list casual full--> from full energy and
43,181<!--list casual zero--> from zero, at 0.3 s 53,362<!--list tight full--> and 50,976<!--list tight zero-->.

| You notice everything in | 0.1 s | 0.2 s | 0.3 s | 0.45 s | 0.6 s |
|---|---|---|---|---|---|
| for everybody | 51,924<!--list 0.1--> | 51,830<!--list 0.2--> | 52,169<!--list tight--> | 51,447<!--list 0.45--> | 50,639<!--list 0.6--> |
| for fast reactions | 53,769<!--fast 0.1--> | 53,504<!--fast 0.2--> | 53,258<!--fast tight--> | 52,406<!--fast 0.45--> | 51,815<!--fast 0.6--> |

*How they were found.* Four searches (round 126) from the two lists of before, for
the casual player and for fast ones, and some 30 forms by hand.

The 60 s timelines in the scenario files (3,529,716<!--estella-si-akekuri-arcane 60s--> full, 3,031,491<!--estella-si-akekuri-arcane-zero 60s--> from
zero) are written down from runs of earlier lists, not searched (the full one
again in round 124, whose ultimates no longer overlap, and in round 128).

## Who contributes what

`efsim rules --contribution --by-kind` of the list for everybody, both starts, 32
seeds from 500001 ("credited": the damage an operator is responsible for, its buffs
on the others' hits included):

| Operator | casual: own hits | credited | at 0.3 s: own hits | credited |
|---|---|---|---|---|
| Si | 41.1%<!--list casual Si own--> | 36.0%<!--list casual Si credited--> | 43.0%<!--list tight Si own--> | 36.8%<!--list tight Si credited--> |
| Estella | 42.3%<!--list casual Estella own--> | 26.4%<!--list casual Estella credited--> | 41.2%<!--list tight Estella own--> | 25.0%<!--list tight Estella credited--> |
| Akekuri | 9.4%<!--list casual Akekuri own--> | 19.0%<!--list casual Akekuri credited--> | 8.5%<!--list tight Akekuri own--> | 19.2%<!--list tight Akekuri credited--> |
| Arcane | 7.2%<!--list casual Arcane own--> | 18.6%<!--list casual Arcane credited--> | 7.3%<!--list tight Arcane own--> | 19.0%<!--list tight Arcane credited--> |

**Arcane is worth more to this team than the credited share says**: it loses about 27% without
Arcane, its list searched again (round 131), because the others use up the inflictions
Arcane puts on the enemy, and that damage counts as theirs. For Estella it is the other
way round, about 13%: the SP Estella spends would go to the others.

SP: 14.0<!--list casual SP--> a second (casual), 14.4<!--list tight SP--> (at 0.3 s).

## Gear (2026-11-16, played by the rules; the examples keep the owner's gear)

*Both gear sections are of November 2026, before the rules of rounds 91 to
97, with the list of that time; not measured since. Read the gains as
hints, not as today's numbers.*

`efsim diagnose` and `efsim gear --rules` (docs/design/rules.md "Diagnosis,
marginal values, gear on rules"): the rule list above played over 300 s
on common seeds, so the rules adapt to each loadout (no repaired
rotation). Arcane kept (her Intellect is tuned just below her Will).

**What's inefficient now (the owner's gear, 8 seeds):**

- Estella's ultimate waits 5.5 s of the 300 (3.2 s behind other presses) and
  10% of her energy is lost at a full bar; her Ultimate Gain Efficiency
  isn't worth a gear line (+0.3% ± 0.8 a line, against +5.2% for Arts
  Intensity and +4.9% for Physical DMG). She is the operator the owner's
  example describes: the line is better spent on damage.
- Akekuri's and Arcane's ultimates are the bottleneck the other way: one
  Ultimate Gain Efficiency line is worth +2.9% ± 0.9 on Akekuri (more
  than any damage line on her) and +1.3% ± 0.6 on Arcane (as much as her
  best damage line). Si's efficiency is worth nothing either way (−0.3%
  ± 0.9).
- Arcane wastes 36% of her energy at a full bar (her cluster strikes
  overfill it), but her ultimate still counts: it's what keeps her
  Susceptibility on Si and Estella. More Intellect on her loses 7%
  (it flips her to INT mode).
- Team SP: almost never at the cap (0.6 s) with the current list. The
  same list without rule 10 (spare SP to Akekuri) sits at the cap 165 s
  of 300 and loses 2,358 SP: −19% (46,311). That was the cost of letting
  Artful Intent run without somewhere to put the SP.

**What to change** (each against the gear current then, paired on common
seeds; the whole set checked on fresh seeds):

| Change | Why | Gain |
|---|---|---|
| Estella: Type 50 Yinglung Light Armor → Heavy Armor, Æthertech Light Gloves → Grizzled Edge Gauntlets (Radar ×2 kept) | trades Battle / Combo / Ultimate DMG lines for Arts Intensity +45 and Physical DMG: what she's worth most per line | +3.7% ± 0.1 |
| Si: Rift Trekker Gloves + Beacon → Type 50 Yinglung Gloves + LYNX Slab (the logs' most common, 15 logs) | her Ultimate Gain Efficiency gloves aren't needed when the rules adapt (they were for the owner's 60 s timeline) | +3.6% ± 0.8 |
| Akekuri: Frontiers Blight RES Gloves → Frontiers Fiber Gloves T1 | Battle Skill DMG for Ultimate Gain Efficiency: her ultimate is a bottleneck | +1.7% ± 0.8 (24 fresh seeds) |
| All three | | **+8.0% ± 0.9** (24 fresh seeds: 56,243 → 60,755) |

Estella's Arts Intensity is 0 with the owner's gear; the +45 line scales
her Shatter, Solidification and Lift hits (23% of her damage in the 60 s
example), and those effects are checked against the logs (2026-11-16,
combat-mechanics §3.7: × (1 + AI/100), her own AI as the operator who
triggers them, exact up to AI 287).

Estella's change is damage-only, so its gain hardly moves between seeds;
Si's and Akekuri's change when ultimates come, so they need more seeds
(Akekuri's: +1.7% ± 1.4 at 16 seeds in the ascent, left out there as
within the noise; +1.7% ± 0.8 on 24 more). The earlier timeline-based
`efsim gear` found only Estella's logs loadout (+0.7%); played by the
rules it is −2.5% against the Grizzled Edge loadout (and +1.1% over the
owner's). The ascent's run: 1,154 runs, 20 min on 3 workers. With all
three changes the rule list stays: a 60-list rule search found nothing
better (its best 61,293 against the list's 61,480, 10 seeds).

## Gear recommendation (2026-11-15; the examples keep the owner's gear)

`efsim gear` (docs/design/gear.md "Gear from the logs") on both examples,
Arcane kept (`--keep`: her build is tuned to Intellect 472.44 just below
Will 473.50), Akekuri, Si and Estella varied: the loadouts seen at least
twice in the log fixtures and guide-site loadouts (EndfieldHub, looked up
by hand, facts only): the operator pages for
[Si](https://endfieldhub.org/characters/si) (and the [Si build
guide](https://endfieldhub.org/blog/best-si-build-arknights-endfield)),
[Akekuri](https://endfieldhub.org/characters/akekuri) and
[Estella](https://endfieldhub.org/characters/estella), and the
per-operator variants of [Best Gear Sets by
Operator](https://endfieldhub.org/database/gear-sets). None of them names
a build for this team (the Si teams post lists a Si, Estella team without
gear); Si's page says to take Type 50 Yinglung when a teammate holds
Eternal Xiranite (here Arcane). Each loadout is scored by replaying the
owner's rotation with only that operator's gear swapped, coordinate
ascent until nothing changes.

**Artifice:** the candidates are scored at full artifice; the owner's
Akekuri, Si and Estella pieces are in the examples at full artifice too
(their real artifice isn't recorded), so the tables compare gear choice
only. What artifice adds on top isn't measured here.

**The result: only Estella's gear would change, by 0.6–0.7%.** The
logs' Type 50 Yinglung Heavy Armor, Gloves T1, Radar + LYNX Slab on
Estella replays the owner's rotation at **4,019,037** (+0.7%) with full
energy and **3,283,829** (+0.6%) from zero. Every guide-site loadout
loses to the owner's, for all three. Tables (the last pass, with
Estella's new loadout; against the chosen one; "later / dropped": steps
of the owner's rotation that loadout couldn't play were started later or
dropped, a lower bound):

Akekuri (no log has her with two of the same loadout):

| Loadout | Source | Full energy | From zero |
|---|---|---|---|
| **Frontiers Protection Suit, Blight RES Gloves, Extra O2 Tube; Redeemer Seal** | the owner's | 4,019,037 | 3,283,829 |
| Frontiers Armor T3, Extra O2 Tube ×2; Eternal Xiranite Gloves | EndfieldHub Akekuri (short or multi-wave fights) | −0.4% | −8.1% (3 dropped) |
| Frontiers Protection Suit, Extra O2 Tube ×2; Eternal Xiranite Gloves | EndfieldHub Akekuri (middle option) | −0.7% | −8.3% (3 dropped) |
| Frontiers Protection Suit, Extra O2 Tube; Eternal Xiranite Gloves; Redeemer Seal | EndfieldHub Akekuri (main; no 3-piece set) | −7.9% | −6.1% |
| Frontiers Armor T1, Fiber Gloves T1, Comm; Type 50 Yinglung Radar T1 | EndfieldHub gear sets (V1) | −8.4% (2 later, 1 dropped) | −11.0% (3 dropped) |
| Type 50 Yinglung Heavy Armor T1, Gloves, Radar T1; Frontiers Comm | EndfieldHub gear sets (V2) | −12.9% (2 later, 2 dropped) | −13.5% (3 dropped) |
| Eternal Xiranite Overalls, Hands, Bracing Slab T1; Æthertech Stabilizer | EndfieldHub gear sets (V4) | −15.2% (2 later, 1 dropped) | −15.4% |

Si:

| Loadout | Source | Logs (0/1/2/3 teammates) | Full energy | From zero |
|---|---|---|---|---|
| **Type 50 Yinglung Soft Armor, Beacon ×2; Rift Trekker Gloves** | the owner's; logs | 4 (0/4/0/0) | 4,019,037 | 3,283,829 |
| Type 50 Yinglung Soft Armor, Gloves, Beacon; Redeemer Seal | logs | 11 (4/7/0/0) | −0.6% | −0.7% |
| Type 50 Yinglung Soft Armor, Gloves, Beacon; LYNX Slab (the logs' most common) | logs | 15 (2/11/2/0) | −5.9% (2 later, 5 dropped) | −16.2% (3 later, 2 dropped) |
| Type 50 Yinglung Soft Armor, Gloves, Beacon ×2 | logs | 3 (0/3/0/0) | −8.1% (2 later, 5 dropped) | −18.2% (3 later, 2 dropped) |
| Type 50 Yinglung Soft Armor, Beacon ×2; Eternal Xiranite Channeling Gloves (the same lines as Yinglung's Gloves) | EndfieldHub Si page and build guide | | −8.1% (2 later, 5 dropped) | −18.2% (3 later, 2 dropped) |
| AIC Fieldwork Plate, Hands, Ember; Eternal Xiranite Power Core | EndfieldHub Si page (Laevatain team) | | −12.0% | −15.4% |
| Eternal Xiranite MOD Armor, Channeling Gloves, Rangefinder ×2 | EndfieldHub Si page (no teammate on Eternal Xiranite) | | −13.9% (2 later, 5 dropped) | −25.0% (3 later, 2 dropped) |

Estella:

| Loadout | Source | Logs | Full energy | From zero |
|---|---|---|---|---|
| **Type 50 Yinglung Heavy Armor, Gloves T1, Radar; LYNX Slab** | logs | 2 (0/0/2/0) | 4,019,037 | 3,283,829 |
| Type 50 Yinglung Light Armor, Radar ×2; Æthertech Light Gloves | the owner's | | −0.7% | −0.6% |
| Swordmancer Fiber Armor, TAC Gloves, Micro Filter; Hot Work Power Cartridge | EndfieldHub gear sets (V2) | | −2.7% | −2.1% |
| Type 50 Yinglung Light Armor, Radar ×2; Swordmancer TAC Gauntlets | EndfieldHub Estella page (any team) | | −4.4% | −4.1% |
| Eternal Xiranite Armor, Wraps, Auxiliary Arm; Hot Work Power Cartridge | EndfieldHub gear sets (V1) | | −12.9% | −15.2% |
| Tide Fall Light Armor T1, Deepsink Gloves, Turbid Cutting Torch T1; Hot Work Power Cartridge | EndfieldHub gear sets (V3) | | −15.8% | −15.9% |
| Type 50 Yinglung Light Armor; Eternal Xiranite Gloves T1, Auxiliary Arm ×2 | EndfieldHub Estella page (Solidification teams) | | −17.7% | −16.6% |

**Searches with other gear** (`--no-macros --skeletons`, guided beams
12 / 24 / 48, as the owner's examples were found; the owner's gear run
again as the control and found the examples' rotations exactly):

| Loadouts | Full energy | From zero |
|---|---|---|
| The owner's | 3,353,446 / **3,990,122** / 3,990,122 | 2,416,632 / 2,692,055 / **3,263,818** |
| Estella on the logs' loadout | 3,332,619 / 3,336,389 / 3,394,287 | 2,701,839 / 2,701,839 / 2,979,077 |
| … and Si on the site's (Channeling Gloves, Beacon ×2) | 3,473,999 / 3,495,605 / 3,591,971 | 2,570,776 / 2,570,776 / 2,629,722 |
| … and Si on the logs' most common (Gloves, Beacon, LYNX Slab) | 3,599,060 / 3,599,060 / 3,686,748 | 2,505,458 / 2,875,337 / 2,875,337 |

Every rotation found replayed with every loadout set (full energy /
from zero; "–": Si's second ultimate lacks energy without the Rift
Trekker Gloves' Ultimate Gain):

| Rotation found with → | the owner's | Estella's | … + Si site's | … + Si logs' |
|---|---|---|---|---|
| the owner's gear | 3,990,122 / 3,263,818 | 3,360,158 / 2,943,962 | 3,488,715 / 2,541,142 | 3,463,218 / 2,707,945 |
| Estella on the logs' loadout | **4,019,037 / 3,283,829** | 3,394,287 / 2,979,077 | 3,507,300 / 2,573,251 | 3,506,418 / 2,739,264 |
| … + Si on the site's | – / – | – / – | 3,591,971 / 2,629,722 | 3,590,961 / 2,818,909 |
| … + Si on the logs' most common | – / – | – / – | 3,683,829 / 2,683,173 | 3,686,748 / 2,875,337 |

- **Estella:** the logs' loadout beats the owner's on every rotation
  (+0.5% to +1.3%): a real if small gain, though no search with it found
  the owner's rotation (−15% / −9% by the same search: the search is
  chaotic for this team, a small change in a build sends it elsewhere).
  The proof is the owner's rotation itself played with it.
- **Si:** on the owner's rotation her Rift Trekker Gloves win: their
  Ultimate Gain brings her second ultimate (49.2 s) on time, which the
  best rotation needs. On the rotations found with other gear, where her
  ultimates come later anyway, the logs' LYNX Slab loadout is 4.3–5.1%
  better than the owner's gloves and the site's pick 2.2–2.9% better;
  but no rotation found for them reaches the owner's (best 3,686,748 /
  2,875,337). Whether a rotation built for the LYNX Slab loadout can
  beat 3.99M is open (a wider search, or one seeded with the owner's
  rotation).
- **Akekuri:** the owner's Frontiers set wins; the site's Frontiers
  variants lose 0.4–0.7% with full energy and 8% from zero (three steps
  dropped: a lower bound).
- **The sites against the logs:** for Si the site's pick (Channeling
  Gloves for Yinglung's Gloves, the same stat lines) is below the logs'
  most common LYNX Slab variant on every rotation (−2.0% to −2.6%
  where both play); for Estella the logs' loadout beats every site pick
  (2.1–17.7%); Akekuri has no common log loadout.
