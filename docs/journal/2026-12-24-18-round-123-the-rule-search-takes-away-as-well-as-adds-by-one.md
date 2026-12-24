## 2026-12-24: Round 123: the rule search takes away as well as adds, by one price

**Goal.** Round 118's new lists had to be finished by hand: the guided search
stopped early, nothing made a list plainer, and the DPS left out the seconds
before the opener's end, so searches kept adding openers that wait for energy.
The owner wants lists a person can play, and not by brute force.

**Done** (docs/design/rules.md "What a point is worth, and the ladder"):

- *Complexity* counts what a button shows, whether the rule says it or not.
- *One price*: an edit is worth its gain in DPS and 0.2% for each point of
  complexity it saves, or less that for each it adds. Every keep goes by it:
  edits, pairs, guards, the confirmation before `--out`, the gear loop. A guard
  an input list can't do without isn't held against the search.
- *Edits that take away* in every round (`plainerEdits`: a rule, a condition, a
  press, the opener), and two ultimates together.
- *The ladder* at a search's end: up to four plainer lists, each told on fresh
  seeds.
- *One DPS*: the whole fight's, everywhere. The team pages' headline numbers
  are measured again (scripts/probes/planning/page-numbers.ts), on round 124's
  Stagger too.
- *Deleted*: the search's random edits, the count of an opener's damage.

**The first A/B**, 20 whole searches at round 124's code (bac1e955) against
this round's, the final lists on 96 fresh seeds from 40001 of both starts. The
limits were set before: mean DPS no worse than −0.5%, complexity at least 5
points lower, CPU at most twice, no list worse than −3% beyond 2 se.
**Failed**: three lists are worse than −3%, and the mean, −0.70 ± 0.69,
neither passes nor fails −0.5 clearly. "Price": 0.2% for each point the
list is plainer by.

| List, player | Before | Now | Difference | Price | Complexity: input, before, now | CPU s |
|---|---|---|---|---|---|---|
| Estella, casual | 0 | 0 | 0 | 0 | 52, 52, 52 | 18, 22 |
| Ink Melt, casual | 0 | −1.97 ± 0.67 | −1.97 ± 0.67 | 4.8 | 86, 86, 62 | 15, 32 |
| Si, Mimino weak, casual | 51.73 ± 0.62 | 63.65 ± 0.80 | +7.85 ± 0.57 | 9.4 | 72, 100, 53 | 92, 75 |
| Typhoeus, Perlica weak, casual | 22.46 ± 0.78 | 22.78 ± 0.78 | +0.26 ± 0.60 | 7.6 | 92, 103, 65 | 56, 117 |
| Ink Melt bare, casual | 110.63 ± 1.09 | 115.02 ± 1.13 | +2.08 ± 0.51 | 5.2 | 31, 67, 41 | 108, 40 |
| Si, Arcane, casual | −0.75 ± 0.33 | 0 | +0.76 ± 0.33 | 3.0 | 52, 65, 50 | 36, 32 |
| Si, Gilberta, casual | 0.17 ± 0.42 | 0 | −0.17 ± 0.42 | 3.0 | 49, 64, 49 | 38, 30 |
| Si, Mimino, the Endministrator, casual | 2.76 ± 0.55 | −0.19 ± 0.65 | −2.87 ± 0.63 | 6.4 | 64, 86, 54 | 84, 45 |
| Si, Perlica, casual | 0 | 0 | 0 | 0 | 52, 52, 52 | 30, 23 |
| Typhoeus, Kay, casual | 0.66 ± 0.34 | 0 | −0.66 ± 0.34 | 1.6 | 57, 65, 57 | 43, 28 |
| Si, Mimino, precise | 4.33 ± 0.23 | 4.27 ± 0.25 | −0.06 ± 0.19 | 1.0 | 57, 60, 55 | 31, 53 |
| Typhoeus, Kay, precise | 0.46 ± 0.26 | 0 | −0.46 ± 0.26 | 2.4 | 66, 78, 66 | 52, 17 |
| Typhoeus, Perlica, precise | 0 | 0 | 0 | 0 | 75, 75, 75 | 16, 18 |
| **Estella weak, precise** | 46.39 ± 0.31 | 36.90 ± 0.34 | **−6.48 ± 0.29** | 8.2 | 128, 137, 96 | 80, 111 |
| Typhoeus, Kay weak, precise | 7.80 ± 0.29 | 4.65 ± 0.31 | −2.93 ± 0.35 | 5.4 | 85, 106, 79 | 119, 64 |
| **Si, Mimino bare, precise** | 64.73 ± 0.63 | 54.76 ± 0.73 | **−6.05 ± 0.47** | 4.4 | 32, 113, 91 | 115, 90 |
| Typhoeus, Perlica bare, precise | 154.77 ± 1.15 | 159.62 ± 1.03 | +1.90 ± 0.23 | 4.0 | 39, 70, 50 | 67, 68 |
| Estella's precise list, precise | 4.73 ± 0.27 | 5.20 ± 0.22 | +0.45 ± 0.21 | 6.4 | 64, 102, 70 | 55, 34 |
| **Si, Pogranichnik, precise** | 3.96 ± 0.42 | 0 | **−3.81 ± 0.40** | 1.8 | 83, 92, 83 | 36, 32 |
| Typhoeus, Perlica, Arcane INT, precise | 3.75 ± 0.42 | 1.89 ± 0.35 | −1.79 ± 0.33 | 4.0 | 91, 107, 87 | 58, 91 |
| **Mean** | | | **−0.70 ± 0.69** | 3.9 | 66, 84, 64 | 1,148, 1,021 |

With the random edits still in: −1.31 ± 0.51. Without them 17 of 20 lists are
the same and three better, so they went.

**Why, looked at once** (Pogranichnik's): a round has twice the edits since
those that take away are among them, 70 for 34, but still four places on the
32 seeds. On the 6 before, ± 2%, plainer edits took all four. The two edits the
search before joined for +3.9% were there with the same screened gain and were
not played on.

**The second A/B, set before it runs.** One change: eight places instead of
four (`extend`), a number, no mechanism. Judged once: the same limits, 20
searches from lists none of which is in the first table, the final lists on 96
seeds from 60001 (the search's own seeds are fixed; other lists make them
other fights).

- casual: Si, Mimino; Si, Pogranichnik; Typhoeus, Perlica; Si, Mimino, Arcane;
  Ink Melt weak; Estella bare; Typhoeus, Kay bare; and the lists before round 118
  (`6d7d4784`) of Si with Arcane, Perlica and Pogranichnik;
- precise: Si with Gilberta, Perlica and Arcane; Si, Mimino in the advised
  gear, today's and the one before round 118; Si, Mimino, Perlica; Si, Mimino,
  Arcane; Ink Melt weak; Estella bare; Typhoeus, Kay bare.

If it passes, eight it is. If not, no other number is tried on this question.
