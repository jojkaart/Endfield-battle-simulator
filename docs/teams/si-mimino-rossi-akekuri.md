# Si, Mimino, Rossi, Akekuri (the owner's team, 2026-12-21)

The team the owner plays now (game 1.7), Akekuri in the
Endministrator's place ([the old team's page](si-mimino-rossi-endmin.md)
has the sweep that found her, round 80). Rhodagn Lv90, 300 s, with full
ultimate energy at the start and from zero. Files:
[si-mimino-rossi-akekuri.scenario.json](../../examples/si-mimino-rossi-akekuri.scenario.json),
its [-zero](../../examples/si-mimino-rossi-akekuri-zero.scenario.json)
companion (no timeline rotation: the rule list plays the team),
and two rule lists:
[-casual](../../examples/variants/si-mimino-rossi-akekuri-casual.rules.json)
for a person,
[si-mimino-rossi-akekuri.rules.json](../../examples/si-mimino-rossi-akekuri.rules.json)
for the precise player (the example the tests play).

**In short** (round 106, 2026-12-23, the rules since that round: pressing a
combo uses its icon up): [play the casual list](#what-to-play), unchanged,
with 10 rules to remember. It is worth 58,297 DPS to a simulated casual
player. A player who reacts to everything in 0.3 s gets 74,683 from the
precise list, 2.0% more than from the one here before.

**New gear is worth about 8% more** to a casual player with Gilberta and
about 7% with Mimino: [five pieces, the same for both
teams](#what-to-farm).

**Control Si.** [Akekuri is close behind for a casual player beside
Mimino, clearly behind everywhere else](#who-to-control).

**Gilberta in Mimino's place** would be worth
[17% more casually and 31% more played precisely](#is-mimino-the-best-for-her-slot).

> [The sweep of 26 operators](#the-sweep-of-26-operators-round-86) is of
> round 86: its lists were made for other rules.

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

**Team order: any of Si, Akekuri or Rossi first is the same** (measured
before round 91, not repeated). Slot 1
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
ideas carry the team:

- **Rossi's ultimate comes right after the second half of Rossi's combo.**
  That second part uses up the Cryo on the enemy and gives Rossi Crit Rate
  and Crit DMG for a while; the ultimate should be cast inside it. The
  sign to look for: the enemy has no Cryo on it. If Rossi's ultimate is
  ready and Cryo is still up, play the combo first.
- **Mimino's battle skill belongs right after Si's combo**, as one
  movement.
- **SP is Rossi's and Si's.** Mimino's battle skill has one moment and
  Akekuri's none; the rest goes to the other two.

### With Mimino

Open with **Si's ultimate** (with no energy at the start, basic attacks
and battle skills until something lights up). Then:

1. Si's ultimate when it's ready.
2. Rossi's ultimate when it's ready and the enemy has no Cryo on it.
3. Akekuri's ultimate when it's ready and either the enemy's Stagger bar
   is below about 70% or Rossi's combo is lit.
4. Mimino's ultimate when it's ready.
5. The combos as they light up: Mimino's, Rossi's (both parts), Si's.
   Akekuri's too, but not during her own ultimate.
6. **Right after Si's combo: Mimino's battle skill**, if her button shows
   MOVE 1 (Zone Marking). That is the only time she presses it.
7. Si's battle skill whenever her button offers it (not Initial Stroke).
8. Rossi's battle skill at 100 SP.

Never pressed: Akekuri's battle skill, Mimino's MOVE 2, Si's Initial and
Final Stroke. 10 rules, no timer, no gauge to watch.

**Why Akekuri's battle skill isn't pressed.** The list had it at 250 SP,
about twice a fight. Its own damage is 0.5% of the team's, and the SP it
took goes to Rossi's battle skill instead, which then deals 4% more; a
little more SP is lost at the cap (0.4 a second instead of 0.2). With or
without it is the same within the noise, so it is one rule less.

**If you react fast** (the precise list), change three things:

- Si's ultimate waits until the enemy has no Heat on it.
- Watch Rossi's ultimate gauge. Below three quarters, Si's battle skill
  isn't pressed at all and the SP goes to Rossi's, as soon as it can be
  cast. From three quarters on, Si's battle skill comes first, and Rossi's
  waits until Si's button shows Initial Stroke.
- Akekuri's battle skill at 250 SP, not during her own ultimate.

Done slowly these lose 3% (56,467 against 58,297), and the casual list
costs a fast player 10%: the lists aren't interchangeable.

### With Gilberta

Open with **Si's ultimate**. Then:

1. Si's ultimate when it's ready.
2. Rossi's ultimate when it's ready and the enemy has no Cryo on it.
3. Akekuri's ultimate when it's ready.
4. **Gilberta's ultimate only once Rossi's is ready too**: her field makes
   the enemy take more Arts damage, and Rossi's ultimate is what it is
   for.
5. Gilberta's combo, then Rossi's (both parts), then Si's, whenever they
   light up. Akekuri's too, but not during her own ultimate.
6. Si's battle skill whenever her button offers it (not Initial Stroke).
7. Akekuri's battle skill only at 250 SP, not during her own ultimate.
8. Rossi's battle skill at 100 SP.

Never pressed: Gilberta's battle skill, Si's Initial and Final Stroke. 11
rules, no timer
([the list](../../examples/variants/si-gilberta-rossi-akekuri.rules.json)).

A player with fast reactions changes six things
([-precise](../../examples/variants/si-gilberta-rossi-akekuri-precise.rules.json)):

- **Akekuri's and Rossi's ultimates both ready: Akekuri's first, before
  everything else.** Rossi's then follows.
- Rossi's ultimate goes whenever it's ready, Cryo or not.
- The first part of Rossi's combo (Moment of Blazing Shadow: sequence 1)
  comes before Akekuri's and Gilberta's ultimates.
- Rossi's battle skill waits for 150 SP while Si's button offers hers, and
  goes as soon as it can be cast once Si has pressed.
- Si's battle skill waits for Rossi's ultimate gauge to be half full or
  Si's combo lit.
- Si's ultimate waits for Rossi's gauge at three quarters or 100 SP, and
  not while the enemy burns.
- Akekuri's ultimate waits for a Stagger bar below 70% or Rossi's combo
  lit; her battle skill is never pressed.

## What to farm

Round 104 (2026-12-23). Five pieces, for both teams and for casual and
precise play:

| Who | Off | On |
|---|---|---|
| Rossi | Type 50 Yinglung Radar T1 | **LYNX Slab** (MI Security stays complete) |
| Si | all four (the Type 50 Yinglung set goes) | **AIC Fieldwork Plate, Hands, Machete + LYNX Slab** (the AIC Fieldwork set) |

So two LYNX Slabs. Mimino, Gilberta and Akekuri keep what they wear. With
every piece fully artificed, against today's gear and today's list (512
seeds from 120001, the mean of a full and an empty start):

| Team | Player | Today | New gear, today's list | New gear, ultimates together |
|---|---|---|---|---|
| Gilberta | casual | 69,234 | +5.5% ± 0.3 | **74,748 (+8.0% ± 0.4)** |
| Gilberta | between the two (`logs`) | 74,115 | +5.2% ± 0.3 | **80,235 (+8.3% ± 0.3)** |
| Gilberta | precise | 100,202 | **105,165 (+5.0% ± 0.1)** | −11.1% ± 0.2 |
| Mimino | casual | 58,896 | +6.0% ± 0.3 | **62,920 (+6.8% ± 0.3)** |
| Mimino | precise | 75,979 | +3.7% ± 0.2 | **80,567 (+6.0% ± 0.2)** |

**It holds under round 106's combo-icon rule** (pressing a combo
uses up its icon, docs/design/assumptions.md `combo-window-press`). Played
as `used`, the whole set gains +6.3% ± 1.0 (Gilberta casual), +6.1% ± 0.3
(Gilberta precise, today's list), +8.1% ± 0.9 (Mimino casual) and
+8.6% ± 0.6 (Mimino precise), 64 seeds each. The ultimates together still
beat today's list in the new gear: +1.2% ± 0.5 (Gilberta casual, 256
seeds), +3.1% ± 0.9 and +3.4% ± 0.6 (Mimino). Every step of the order
below gains or is level there too. The other numbers of this section were
played before that rule and are to be measured again.

### In which order (casual)

| # | Do this | With Gilberta, in all | With Mimino, in all |
|---|---|---|---|
| 1 | Rossi: LYNX Slab for the Radar T1, once artificed | +2.7% | +4.1% |
| 2 | Si: AIC Fieldwork Machete **and** LYNX Slab for the two Beacons, together | +2.7% | +4.1% |
| 3 | Si: AIC Fieldwork Plate for the Soft Armor. **Change the rotation here** | +6.4% ± 0.5 | +4.9% ± 0.4 |
| 4 | Si: AIC Fieldwork Hands for the Rift Trekker Gloves (completes the set) | +9.2% ± 0.5 | +7.2% ± 0.4 |

(256 seeds from 130001; the table above has twice as many, so its totals
are the ones to quote.)

- **Rossi's slab is the best single piece**, and step 2 gains nothing by
  itself. The Machete alone loses 2.5%, so keep it in the bag until the
  second slab is there. Putting Si's four on in one go is just as good.
- **Artifice Rossi's slab before swapping.** With Mimino it beats the full
  Radar even bare (+1.6% casual, +1.2% precise) and gains about 0.9% a
  level. With Gilberta it is level bare for a casual player (+0.2%), and
  for a precise one it loses 1.4% bare and 0.5% at level 1, and is ahead
  from level 2 (+0.5%). Start with its last line, main attribute %: that
  one carries nearly all of the gain.
- **Played precisely with Mimino, only change Si's gear with all four
  pieces there.** On the way the team drops from +3.9% to +0.7%, and the
  end is +6.0%.

### Ultimates together (the new rotation)

Everything else stays as in [the lists above](#what-to-play).

- **With Gilberta** (casual): hold Gilberta's, Si's and Rossi's ultimates
  until all three are ready and the enemy has no Cryo on it. Then press
  Gilberta's, Si's, Rossi's in a row. Akekuri's goes when it's ready
  ([the list](../../examples/variants/si-gilberta-rossi-akekuri-new-gear.rules.json)).
- **With Mimino**: Si's ultimate waits for Rossi's, no Cryo on the enemy,
  then Si's and Rossi's in a row. Mimino's and Akekuri's as before
  ([casual](../../examples/variants/si-mimino-rossi-akekuri-new-gear-casual.rules.json),
  [precise](../../examples/variants/si-mimino-rossi-akekuri-new-gear-precise.rules.json)).
  The precise list also uses Mimino's battle skill whenever Si's combo
  isn't lit: a later search found it, and in the new gear it is 4.2% ± 0.2
  ahead of the list the numbers above are from.
- **The gear to farm stays**: `efsim gear-loop`, from today's gear, ends on
  gear only 1.2% ± 0.6 (Gilberta casual) and 0.6% ± 0.1 (Mimino precise)
  ahead of it with the same list.
- **Not in today's gear**: there waiting is level or worse (Gilberta casual
  −0.5% ± 0.4, `logs` −1.5% ± 0.3; Mimino casual −0.4% ± 0.3, precise
  −8.9% ± 0.2).
- **Not with Gilberta played precisely**: her precise list already gets
  88% of Rossi's ultimate damage under Si's Amp, so waiting only costs
  casts (Rossi's ultimate 1.90 → 1.51 a minute). The precise list stays.

### Why these

- **The owner's idea holds here.** Si's ultimate raises the damage of
  Rossi's, but her bar is the slow one: with Gilberta, casually, 46 s
  against Rossi's 34 s. In today's gear, waiting puts all of Rossi's
  ultimate damage under Si's Amp instead of 41%, but Rossi's comes 1.08
  times a minute instead of 1.43, and that eats the gain. The new gear
  fills Si's bar in 40 s, so waiting costs less (1.19 a minute) and pays:
  +2.4% on top of the gear's own +5.5%. Si's Ultimate Gain Efficiency goes
  from 28% to 46% for it (gear and set). The rest of the gain is damage:
  the AIC Fieldwork set's 20% DMG and the lines.
- **The slab** wins by its main attribute %: without that line it would be
  6 to 10% behind the Radar. With it every seed's fight has the same
  presses at the same frames; the hits just deal more.
- **Another set fits Gilberta played casually slightly better**: Si in AIC
  Fieldwork Gloves, 2 Embers and Redeemer Armor, +8.6% ± 0.4
  ([scenario](../../examples/variants/si-gilberta-rossi-akekuri-embers.scenario.json)).
  Played precisely it loses 3.4%. With Mimino it stays behind the one
  above, by 2% casually and by 4 to 5% precisely (256 seeds from 110001).
  So it isn't worth farming.
- **Little or nothing**, tried beside other gear on Si: Gilberta's Eternal
  Xiranite Light Armor and Hot Work Gauntlets T1 (each alone within the
  noise, both together about +0.6%), Mimino's Eternal Xiranite Heavy Slab
  and Type 50 Yinglung Radar (both together about +0.5%).
- **How it was found.** Each change alone, whole-team combinations and the
  half-finished states, from the game's T4 pieces, all fully artificed
  (scripts/probes/gear). Si's set was picked out of six on 256 seeds from
  110001, as the one near the best in all four cases; the first table's
  seeds took part in no choice.

The scenarios:
[Gilberta](../../examples/variants/si-gilberta-rossi-akekuri-new-gear.scenario.json),
[Mimino](../../examples/variants/si-mimino-rossi-akekuri-new-gear.scenario.json).

## Numbers

Sustained DPS over 300 s, 128 seeds from 40001, ± against the precise list
here before (round 98's), on the same seeds and the same rules:

| Player | List | Both starts | Full energy | From zero |
|---|---|---|---|---|
| **casual** | **casual** | **58,297** | 59,962 | 56,632 |
| casual | the precise one before | 56,073 | 57,274 | 54,872 |
| casual | precise | 56,467 (+0.7% ± 0.7) | 57,446 (+0.3% ± 1.0) | 55,488 (+1.1% ± 1.0) |
| precise | the precise one before | 73,192 | 75,153 | 71,230 |
| **precise** | **precise** | **74,683** (+2.0% ± 0.3) | 74,264 (−1.2% ± 0.5) | 75,103 (+5.4% ± 0.5) |
| precise | casual | 67,230 (−8.1% ± 0.5) | 69,630 (−7.4% ± 0.6) | 64,830 (−9.0% ± 0.6) |

The precise list gains in the fights that start with empty bars and loses a
little in those that start with full ones: Si's ultimate held for the Heat
to be gone delays the first one.

**What the rule cost.** Until round 106 a pressed combo's icon stayed up and
could be pressed again. On the same seeds that had made the casual list
58,777 and the precise one before 76,052: 0.8% and 3.9% too much.

The precise player reacts to everything in about 0.3 s; the casual player
(docs/design/rules.md "The player model") notices a combo icon in about
1.2 s and an ultimate in about 2.6 s.

**How they were found.** The casual list is round 98's: the best of nine
hand variants without its rule for Akekuri's battle skill, the plainest of
those that were level; round 106's search under the casual player kept
nothing. The precise one is round 98's searched again under the new rule,
then made plainer by hand. The table's seeds decided nothing but one
correction: that search had also let Akekuri's combo go during her own
ultimate, which the example checks refuse, and the condition went back in
(−0.04%). Both lists pass the example checks.

## Who to control

**Si.** The same list played with Si and with Akekuri controlled (round
106), 48 seeds from 40001, both starts; ± paired:

| Team | Player | List | Si | Akekuri | Akekuri against Si |
|---|---|---|---|---|---|
| with Mimino | casual | the casual list | 57,877 | 57,246 | **−1.1% ± 1.1** (full −2.0% ± 1.4, zero −0.2% ± 1.6) |
| with Gilberta | casual | hers | 68,255 | 65,555 | **−4.0% ± 1.0** (−2.7% ± 1.5 / −5.2% ± 1.5) |
| with Mimino | precise | the precise list | 74,749 | 71,961 | **−3.7% ± 0.4** (−1.3% ± 0.7 / −6.1% ± 0.4) |
| with Gilberta | precise | hers | 97,726 | 90,226 | **−7.7% ± 0.4** (−7.3% ± 0.5 / −8.0% ± 0.5) |

- **With Mimino and a casual player it's level or nearly so**: 1% behind,
  within the noise, after 2.2% ± 1.1 in round 98. Whoever feels better to
  play costs next to nothing there.
- **How hard was it tried?** In round 98 Akekuri had two guided searches of
  her own for the casual player, one with each fourth operator; neither
  kept an edit. **Played precisely she had none**, only forms made for Si,
  so those gaps may be a little too wide.
- **Rossi controlled** was further behind in round 98: −2.7% ± 0.9 casual
  and −8.5% ± 0.6 precise with Mimino, −11.5% ± 1.0 and −25.3% ± 0.5 with
  Gilberta (not played again since).
- **Why Si.** The controlled operator's whole basic chain lands: beside
  Mimino, casually, control is worth about 6,000 DPS on Si's basic attacks
  and 4,000 on Akekuri's (8 seeds, full energy). The presses are the same.

## Who contributes what

`efsim rules --contribution --by-kind`, 8 seeds, full energy: the casual
list under `--player casual` (seeds from 18001, 60,815 DPS) and the precise
list (seeds from 11001, 74,285 DPS). "Credited" is the damage an operator is
responsible for, its buffs on the others' hits included:

| Operator | casual: own hits | credited | precise: own hits | credited | Mostly (casual) |
|---|---|---|---|---|---|
| Rossi | 59.4% | 39.7% | 63.0% | 41.7% | battle skill 24.4% and ultimate 20.6% of the team's damage |
| Si | 32.9% | 33.9% | 29.9% | 30.3% | own hits; Jade Vessel's debuff 5.4%, the ultimate's Amp 3.8% |
| Akekuri | 3.7% | 16.1% | 3.4% | 16.8% | team ATK 5.8%, her set's team DMG 4.3%, SP 4.0% |
| Mimino | 3.9% | 10.3% | 3.7% | 11.2% | three quarters of it on her teammates' hits |

SP: 14.83 a second (casual), 15.15 (precise). Artful Intent's burst is
Si's alone since round 107: Akekuri's SP has no part in it. Until then the
same casual fights gave Si 32.4% and Akekuri 17.6%.

## Is Mimino the best for her slot?

**No: Gilberta is, by about 17% for a casual player.** Five candidates
for the slot (round 106, today's rules), Si, Rossi and Akekuri
unchanged, each with lists of its own for each player; the owner's builds.
Sustained DPS over 300 s, the mean of a full and an empty start, 128 seeds
from 40001, paired against Mimino's:

| In the slot | casual | full / from zero | precise | full / from zero | Lists |
|---|---|---|---|---|---|
| **Gilberta** (P2) | **68,460 (+17.4% ± 0.7)** | +15.8% ± 0.9 / +19.2% ± 1.2 | **97,752 (+30.9% ± 0.3)** | +33.5% ± 0.4 / +28.3% ± 0.4 | [casual](../../examples/variants/si-gilberta-rossi-akekuri.rules.json), [precise](../../examples/variants/si-gilberta-rossi-akekuri-precise.rules.json) |
| Pogranichnik (P0) | 63,033 (+8.1% ± 0.7) | +6.6% ± 1.1 / +9.8% ± 1.0 | 84,542 (+13.2% ± 0.3) | +16.5% ± 0.5 / +9.9% ± 0.5 | [casual](../../examples/variants/si-pogranichnik-rossi-akekuri.rules.json), [precise](../../examples/variants/si-pogranichnik-rossi-akekuri-precise.rules.json) |
| Perlica (P5) | 61,628 (+5.7% ± 0.7) | +4.9% ± 0.9 / +6.6% ± 0.9 | 81,668 (+9.4% ± 0.3) | +13.3% ± 0.5 / +5.4% ± 0.4 | [casual](../../examples/variants/si-perlica-rossi-akekuri.rules.json), [precise](../../examples/variants/si-perlica-rossi-akekuri-precise.rules.json) |
| Arcane (P0) | 59,188 (+1.5% ± 0.6) | +0.7% ± 0.8 / +2.4% ± 0.9 | 72,652 (−2.7% ± 0.3) | −0.6% ± 0.5 / −4.8% ± 0.4 | [casual](../../examples/variants/si-arcane-rossi-akekuri.rules.json), [precise](../../examples/variants/si-arcane-rossi-akekuri-precise.rules.json) |
| **Mimino** (P0) | 58,297 | 59,962 / 56,632 | 74,683 | 74,264 / 75,103 | [casual](../../examples/variants/si-mimino-rossi-akekuri-casual.rules.json), [precise](../../examples/si-mimino-rossi-akekuri.rules.json) |

- **Why Gilberta.** Her ultimate's field makes the enemy take more Arts
  damage, her talent gives Rossi and Si ultimate energy, and she costs no
  SP. Rossi's ultimate deals 34,142 DPS beside her (precise, 8 seeds, full
  energy), about twice what it does beside Mimino. Holding the field for
  Rossi's ultimate is the edit that helped both players.
- **Gilberta has been first with every list tried**, in rounds 86, 98 and
  106. How far first depends on the lists, and a longer search could move
  any of them.
- **Pogranichnik** is ahead of Perlica for both players, a little casually
  and clearly played precisely. His build has Thermite Cutter without
  dupes.
- **Arcane** is no better than Mimino: level for a casual player, a little
  behind precisely.
- **What round 106's searches gained**, same seeds and rules: the precise
  lists of Gilberta 2.5%, Perlica 2.8% and Mimino 2.0%; Pogranichnik's,
  Arcane's and all the casual ones stay as they were.
- **Arcane's two lists aren't quite clean**: in 1 of 6 checked runs her
  combo ends her own second ultimate's Amp (the three runs every example
  list must pass are clean). A precise list 2.4% ± 0.3 better does it more
  often and isn't kept; the game shows no sign to wait for.

**Method** (round 98; round 106 searched each of these lists once more from
where it stood). The same for each candidate: one guided search with rollouts
in every round (6 rounds, 32 confirm seeds, 48 more to verify) under each
player (Mimino a second one from her final list under each, which kept
nothing). The precise edits the first searches kept were tried on every
candidate (9 lists, 16 seeds from 6001), and Perlica's, Pogranichnik's and
Arcane's precise search started from the best of those. The casual edits
and the shape of Mimino's plain casual list were tried on every candidate
(8 lists on 24 seeds from 6001, 3 or 4 on 32 from 7001). Last, each casual
list was tried without Akekuri's battle skill (48 seeds from 16001):
Pogranichnik +1.7% ± 0.9, Mimino +0.3% ± 1.0 and Perlica +0.1% ± 1.0 go
without it, Gilberta (−1.6% ± 1.1) and Arcane (−2.3% ± 0.9) keep it. The
table's seeds took part in none of it.

## The sweep of 26 operators (round 86)

*Of 2026-12-21, before the rules of rounds 91 to 97; only the five of the
section above were played again.*

Every operator the owner has, 26 of them, in Mimino's slot with Si, Rossi
and Akekuri unchanged, one search each, against the list of that round.
**For the top five the section above replaces these margins**; for the
others it is still the best there is, and Mimino's own list has gained
since, so those behind Mimino here are further behind now unless their
lists gain as much.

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
88's engine and both players as they were then; the section above has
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
