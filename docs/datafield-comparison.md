# Datafield's rotations on our engine (round 164)

[datafield.cc](https://datafield.cc) lists teams with builds, a rotation written by hand by people who play the game, and a
damage total from its authors' spreadsheets. The owner's question (2026-12-29): do those teams come out in the same order
here? A difference is a lead for something we have wrong, never a proof: its totals are computed too. Its list isn't
in this repository ([data-sources.md](data-sources.md)); the numbers here are ours, as ratios to the site's.

`scripts/probes/datafield/`: `play.ts` plays a rotation step by step, `all.ts` all of them, `report.ts` compares,
`habits.ts` counts what the rotations have in common ([rules.md](design/rules.md) "What hand-built rotations share").

## The answer

255 rotations of 28 teams have kits here (Argent Flow has none). Played as the site assumes (224 SP at the start, no
energy, Rhodagn without resistances, the Stagger at its Finisher step, the others attacking on their own, an ultimate
given the energy it lacks), each team's best rotation:

| Rotations | Teams | Ours ÷ the site's DPS, median (10–90%) | Order agrees (1: the same) |
|---|---|---|---|
| at least 95% of the steps play | 14 | 0.97 (0.81–1.05) | 0.91 |
| all | 28 | 0.87 (0.66–1.03) | 0.74 |

So where a rotation can be played, the two mostly agree. Of the 1,330 steps 70 didn't play, 46 of them combos: 23 still
cooling, half of those by under 3 s, and 23 not lit. A rotation puts most of its damage into the one Stagger at its end, so a
combo missing there costs far more than one step's share (Typhoeus's gives back four shots).

## What each difference turned out to be

- **The others' own attacks.** Without them the supporters came out at 25 to 75% of the site's, with them most are near
  100% (Xaihi 35 → 102%, Tangtang 69 → 92% in one team), and the order's agreement where at least 95% of the steps play
  rose from 0.75 (136 rotations) to 0.91 (47, the part played before the run was cut short). The site counts them.
- **Our conversion, four times.** It changed the controlled operator before a Final Strike had hit, so it wasn't the
  controlled operator's any more and Last Rite's Mirages never came (her best team 0.59 → 0.86); it left out Purrchena's
  headbutt, which has the Nature Infliction (Yvonne's team with her and Gilberta 0.50 → 0.95); it had Arcane in the wrong
  one of her two modes where the site's note doesn't name it (`play.ts` now takes the one more steps play in); and the
  first rotation, converted by hand, ran for twice its length.
- **Ultimate energy.** Several of its ultimates come before their energy does: Yvonne's at 175 of 220. Our gains are the
  ones the logs bear out: 6 of 222 later ultimates of the logged fights are short of energy in the replay. Its Ultimate Gain
  figures are ours to the third decimal in 219 of 250 builds; nearly all the others are 0.07 apart, the size of
  Gilberta's team bonus.
- **Purrchena's combo** answers an enemy's hit, and the played fight has none.

## Leads it leaves

These come out low though nearly all of their steps play. Hit by hit their kits fit the logs
([accuracy.md](accuracy.md), By operator), but where a simulation plays a log's presses itself, Last Rite and Rossi are the
two furthest under the log as well ([open-problems.md](open-problems.md): −11 and −10%).

| Operator | Ours ÷ the site's, by team | What is known | Logs with them |
|---|---|---|---|
| Last Rite | 0.65, 0.70, 0.76 | her combo not lit once in each, and two of the three break it off by a swap and a dodge ("Combo Cancel"), which nobody can here ([open-problems.md](open-problems.md) "What it is worth in all"). Her hits themselves aren't it: against five logs they lack what the enemy carried at that moment (a boss's own weakness, Corrosion, Cryo Susceptibility), nothing of her kit | 10 |
| Rossi | 0.58, 0.73 | 42 of 46 and 37 of 40 steps play; the cause not looked for. Against the logs most of it was crit luck on her ultimate | 16 |
| Yvonne | 0.52, 0.60, 0.71, 0.91 | full where Gilberta is with her, low with Si, Kay or Perlica | 2 |
| Kay | 0.65, 0.71 | two combos of hers not lit in one team | 14 |
| Typhoeus | 0.42, 0.46, 0.62; 0.76 to 1.09 in the eight others | the three are with Xaihi, without Gilberta or Fluorite: her last combo isn't lit, or still cooling, and its shots go with it | 25 |

Yvonne rests on the fewest logs and carries 71% of her teams' damage: the first to look at when more logs of her come.
