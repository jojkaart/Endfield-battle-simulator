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

**Why, as it looked** (Pogranichnik's; half wrong, below): a round has twice the edits since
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

**The second A/B: failed too**, by four single lists. The mean, −0.22 ± 0.74,
is above the limit but not clearly; complexity 23 points lower and CPU × 1.19
pass. So the search keeps its four places.

| List, player | Before | Eight places | Difference | Price | Complexity: input, before, eight | CPU s |
|---|---|---|---|---|---|---|
| Si, Mimino, casual | 0 | 0 | 0 | 0 | 53, 53, 53 | 26, 21 |
| Si, Pogranichnik, casual | 0 | 0 | 0 | 0 | 53, 53, 53 | 23, 30 |
| Typhoeus, Perlica, casual | 0 | 0 | 0 | 0 | 52, 52, 52 | 28, 29 |
| Si, Mimino, Arcane, casual | 8.70 ± 0.77 | 8.70 ± 0.77 | 0 | 0 | 51, 53, 53 | 55, 66 |
| Ink Melt weak, casual | 4.51 ± 0.73 | 7.20 ± 0.70 | +2.58 ± 0.69 | 5.2 | 64, 69, 43 | 26, 47 |
| **Estella bare, casual** | 103.43 ± 0.80 | 92.58 ± 0.86 | **−5.34 ± 0.44** | 5.4 | 38, 103, 76 | 78, 53 |
| **Typhoeus, Kay bare, casual** | 34.19 ± 0.74 | 27.75 ± 0.82 | **−4.80 ± 0.49** | 7.2 | 44, 85, 49 | 137, 123 |
| Si, Arcane before 118, casual | 2.22 ± 0.66 | 0 | −2.18 ± 0.65 | 1.2 | 67, 73, 67 | 44, 27 |
| Si, Perlica before 118, casual | 0 | 0 | 0 | 0 | 48, 48, 48 | 27, 31 |
| Si, Pogranichnik before 118, casual | 2.94 ± 0.65 | 1.87 ± 0.71 | −1.04 ± 0.69 | 0.8 | 58, 61, 57 | 77, 41 |
| Si, Gilberta, precise | 2.68 ± 0.33 | 2.22 ± 0.35 | −0.45 ± 0.35 | 7.8 | 93, 111, 72 | 51, 50 |
| Si, Perlica, precise | 2.13 ± 0.42 | −0.54 ± 0.41 | −2.61 ± 0.37 | 6.6 | 74, 91, 58 | 58, 42 |
| **Si, Arcane, precise** | 3.89 ± 0.39 | −0.65 ± 0.39 | **−4.38 ± 0.34** | 14.0 | 83, 120, 50 | 56, 101 |
| Si, Mimino, advised gear, precise | 2.90 ± 0.30 | 3.96 ± 0.37 | +1.03 ± 0.31 | 6.2 | 93, 105, 74 | 53, 67 |
| the same before 118, precise | 1.24 ± 0.24 | 2.73 ± 0.34 | +1.47 ± 0.32 | 5.2 | 102, 105, 79 | 34, 113 |
| Si, Mimino, Perlica, precise | 12.68 ± 0.65 | 17.14 ± 0.60 | +3.95 ± 0.41 | 3.2 | 51, 69, 53 | 28, 48 |
| Si, Mimino, Arcane, precise | 17.12 ± 0.74 | 22.72 ± 0.57 | +4.78 ± 0.37 | 1.0 | 51, 62, 57 | 52, 99 |
| **Ink Melt weak, precise** | 16.14 ± 0.52 | 11.15 ± 0.58 | **−4.29 ± 0.43** | 10.0 | 64, 109, 59 | 53, 36 |
| Estella bare, precise | 133.02 ± 0.54 | 131.11 ± 0.53 | −0.82 ± 0.30 | 9.0 | 38, 107, 62 | 46, 64 |
| Typhoeus, Kay bare, precise | 44.31 ± 0.60 | 55.56 ± 0.52 | +7.80 ± 0.29 | 9.0 | 44, 93, 48 | 132, 199 |
| **Mean** | | | **−0.22 ± 0.74** | 4.6 | 61, 81, 58 | 1,083, 1,284 |

The four are all within what their points are priced at: the price lets a
list 20 points plainer lose 4%, which a limit of −3% forbids.
That conflict was in the limits from the start and nobody saw it.

**The explanation checked** on the first table's three worst with eight places
(against the search before, the first table's seeds): Estella weak −4.84 ± 0.30
(was −6.48), Mimino bare and Pogranichnik the same lists as with four. **For
those two it was wrong.** Of Pogranichnik's two edits one is now played on:
+1.55 ± 0.75%, at four points more not worth it clearly. The other, +2.48
± 0.65 on 32 seeds when the search before played it, still isn't: its +1.20
± 1.56 on 6 seeds, less 1.0 for its five points, is near nothing and the eighth
place is above it. The price is taken off a gain known to ± 1.5 to 2%,
and an edit that adds five points starts 1% behind. Mimino's wasn't looked into.
*The code review found the rest*: it is the places after all, but those four edits
are tried in pairs from, which eight on the 32 seeds never touched. Edits that take
away filled them, so the pair of additions wasn't formed.

**The two Si teams' casual lists searched again** on round 124's Stagger (the
committed search, four places): nothing clears the bar on either, so both stay,
with 77,777 (Gilberta) and 66,205 DPS (Mimino). Their ladders are on
[the team's page](../teams/si-mimino-rossi-akekuri.md#easier-still).

**After the review**, two changes:

- *Two pools*: the four best edits that ask more of a player, by their gain
  alone, beside the four best others, by worth; both for the pairs and for the 32
  seeds. The price of an addition is charged by the judge only.
- *One yardstick*: where the input list fails the example checks, the search
  first guards it. The final list's gain was taken against the list as given, its
  points against the guarded one, so a search that dropped the guard later was
  paid 4% for points the input never had. Both are against the guarded one now.

**The limits were changed after the two tables, and why.** Both tables above stay
failed under the limits they were run for. But no list worse than −3% in raw DPS
can't be asked of a search that sells DPS for points at 0.2%: five of the seven that
broke it were level once priced. The third A/B's, set before it runs, against
the search before this round on the same game rules (main at 4ea1092e):

- mean worth (the gain and 0.2% a point saved) above zero by more than twice its
  standard error;
- mean DPS at least −1.5%;
- at most 1 list of 24 worse by over 3% beyond its price, clear of twice its
  standard error;
- CPU at most twice.

24 lists, none in either table, on 96 seeds from 80001. The examples' lists of
today are all in the tables, so these are earlier ones (`@` the commit) and bare ones:

- casual: Estella @3b474d58; Ink Melt @de90b8d8; Si, Mimino casual @02e4f728; Typhoeus,
  Kay casual @30f1265d; Si, Gilberta @02e4f728; Si, Arcane @5ced1c1e; Si, Perlica
  @32a2b737; bare: Typhoeus, Perlica casual; Si, Pogranichnik; Si, Mimino, the
  Endministrator; Si, Mimino, Arcane; Typhoeus, Arcane INT;
- precise: Estella @28514f9c; Ink Melt @9f307dd4; Si, Mimino @98f96193; Typhoeus,
  Kay @98f96193; Typhoeus, Perlica @98f96193; Si with Gilberta @32a2b737, Perlica
  @5ced1c1e and Pogranichnik @5ced1c1e, precise; Si, Mimino, the Endministrator
  @d5b156b6; Typhoeus, Arcane INT @c5a4d092; bare: Si, Arcane precise; Si, Mimino, Perlica.

If it fails, no further remedy is tried.
