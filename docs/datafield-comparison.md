# Datafield's rotations on our engine (rounds 164 and 165)

[datafield.cc](https://datafield.cc) lists teams with builds, a rotation written by hand by people who play the game, and a
damage total from its authors' spreadsheets. The owner's question (2026-12-29): do those teams come out in the same order
here? A difference is a lead for something we have wrong, never a proof: its totals are computed too. Its list isn't
in this repository ([data-sources.md](data-sources.md)); the numbers here are ours, as ratios to the site's.

`scripts/probes/datafield/`: `play.ts` plays a rotation step by step, `all.ts` all of them, `report.ts` compares,
`habits.ts` counts what the rotations have in common ([rules.md](design/rules.md) "What hand-built rotations share").

What the steps of such a rotation are for, one team worked through: [explained-rotations.md](explained-rotations.md).

## The answer

255 rotations of 28 teams have kits here (Argent Flow has none). Played as the site assumes (224 SP at the start, no
energy, Rhodagn without resistances, the Stagger at its Finisher step, the others attacking on their own, an ultimate
given the energy it lacks, nobody reacting late), each team's best rotation, 28 teams:

| Played | Steps of 1,330 | Combos that stay dark | Ours ÷ the site's DPS, median (10–90%) | Order agrees (1: the same) |
|---|---|---|---|---|
| round 164: every step as soon as it can | 1,260 | 46 | 0.87 (0.67–1.03) | 0.75 |
| round 165: with what the site takes for granted (below) | 1,266 | 40 | 0.86 (0.71–1.05) | 0.84 |
| ... and steps held back for the next combo | 1,282 | 29 | 0.93 (0.75–1.08) | 0.92 |

So the two mostly agree: 14 of the 28 teams are within 10%, 6 are more than 20% under. The third row waits only where the team deals more
here for it, so a little of its gain is ours to begin with. **Not played even then: 48 steps (3.6%)**, 29 of them combos (17
still cooling, 12 not lit). A rotation puts most of its damage into the one Stagger at its end, so a combo missing there costs
far more than one step's share (Typhoeus's gives back four shots).

## What each difference turned out to be

- **A combo that stays dark was mostly lit too early** (the owner's idea, 2026-12-29). The site's lists have an order and a
  total length, no times, so the timing is ours. Played as early as possible, the trigger of 26 of the 40 dark combos came while
  the combo still cooled down, 17 times in the cooldown's last 3 s, and a trigger then is lost. Holding one or a few earlier steps back
  (1.7 to 7.2 s, a median of 3.3) helped in 21 teams. Typhoeus with Arcane, Xaihi and Liino: her second volley 4.4 s
  later, 44 → 48 of 49 steps, 0.63 → 0.95. That is for one planned minute with one Stagger. In our rule lists, over 300 s,
  the same wait was tried in round 98 and gained nothing in 22 tries on six lists
  ([rules.md](design/rules.md), "What the list's own fights speak for").
- **Which element lands last.** Nature on Cryo is Corrosion, which lowers resistances; Cryo on Nature is
  Solidification. Where the list has Xaihi's combo and then Arcane's battle skill, we started both at once and Arcane's landed first. With each
  element waiting for the one listed before it that team went 0.45 → 0.63 before any holding back.
- **Kay's weapons are picked up.** Her combo throws one of three weapons, and with none in hand it doesn't light. The site has the
  controlled operator walk over each; here a simulation never does, since in 14 logged fights 14 of 116 were touched
  ([open-problems.md](open-problems.md), "Kay's Naives"). With every one picked up Typhoeus's team with her deals a third more
  (0.52 → 0.69 of the site's).
- **Purrchena is attacked.** Her combo answers a hit on the controlled operator, and her shield gives back 20 SP for a
  blocked one. Both now happen where the site lists the combo and the headbutt. Her two Typhoeus teams stay at 0.78 and 0.82: SP
  comes in too slowly here, so Typhoeus's last volley starts late (3 s after the Finisher in the one looked at) and half of it falls behind the Stagger.
- **The others' own attacks.** Without them the supporters came out at 25 to 75% of the site's, with them most are near
  100% (Xaihi 35 → 102%, Tangtang 69 → 92% in one team), and the order's agreement where at least 95% of the steps play
  rose from 0.75 (136 rotations) to 0.91 (47, the part played before the run was cut short). The site counts them.
- **Our conversion, four times.** It changed the controlled operator before a Final Strike had hit, so it wasn't the
  controlled operator's any more and Last Rite's Mirages never came (her best team 0.59 → 0.86); it left out Purrchena's
  headbutt, which has the Nature Infliction (Yvonne's team with her and Gilberta 0.50 → 0.95); it had Arcane in the wrong
  one of her two modes where the site's note doesn't name it (`play.ts` now takes the one the team deals more in); and the
  first rotation, converted by hand, ran for twice its length.
- **Ultimate energy.** Several of its ultimates come before their energy does: Yvonne's at 175 of 220. Our gains are the
  ones the logs bear out: 6 of 222 later ultimates of the logged fights are short of energy in the replay. Its Ultimate Gain
  figures are ours to the third decimal in 219 of 250 builds; nearly all the others are 0.07 apart, the size of
  Gilberta's team bonus.
- **Arts Bursts** are the site's Burst column, and ours come within about 5% of it in the Typhoeus teams whose steps all play.

## Leads it leaves

These come out low even so (each of the 28 teams' best rotation, steps held back). Hit by hit their kits fit the logs
([accuracy.md](accuracy.md), By operator), but where a simulation plays a log's presses itself, Last Rite and Rossi are the
two furthest under the log as well ([open-problems.md](open-problems.md): −11 and −10%).

| Operator | Ours ÷ the site's, by team | What is known | Logs with them |
|---|---|---|---|
| Last Rite | 0.68, 0.69, 0.76 | her combo not lit once in each, and two of the three break it off by a swap and a dodge ("Combo Cancel"), which nobody can here ([open-problems.md](open-problems.md) "What it is worth in all"). Her hits themselves aren't it: against five logs they lack what the enemy carried at that moment (a boss's own weakness, Corrosion, Cryo Susceptibility), nothing of her kit | 10 |
| Rossi | 0.65, 0.79 | with Camille in both, whose combo is once not lit (it needs a Heat Infliction consumed); in one team Rossi's own is 7 s from ready where the site presses it, and both its parts go. Against the logs most of it was crit luck on her ultimate | 16 |
| Yvonne | 0.49, 0.65, 0.75, 0.94 | full where Gilberta is with her, low with Perlica, Si or Kay. In the site's list with Si her second combo comes 18 s before ours is ready. With Si or Kay its Reaction column has about 0.6 million, ours 0.05 to 0.09 | 2 |
| Kay | 0.68, 0.92 | the lower one is Yvonne's team | 14 |
| Typhoeus | 0.71, 0.81, 0.83; 0.98 to 1.12 in the eight others | two of the three are Purrchena's teams, the third Kay's: SP comes too slowly for the last volley, whose last shots fall behind the Stagger or don't play at all | 25 |

Yvonne rests on the fewest logs and carries 71% of her teams' damage: the first to look at when more logs of her come.
