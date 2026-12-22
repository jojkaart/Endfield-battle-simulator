## 2026-12-22: Round 88: Gilberta or Mimino beside Si, Rossi and Akekuri, and round 85's lists promoted

**Goal.** Round 86 ranked Gilberta 26% over Mimino in the owner's team;
round 85's rollouts then improved Mimino's list by 9% alone. Rank the slot
again with one search for all, under the precise and the casual player,
and promote the lists that search found.

**Done.**
- Five candidates (Mimino, Gilberta, Perlica, Pogranichnik, Arcane), each
  the same starting shapes screened on 8 and 24 seeds, a guided search with
  rollouts from the best one (default budget) for the precise player and
  from the best one or two for the casual one, then every edit any search
  kept tried on all five teams, twice. Final lists on 48 seeds from
  11001, after merging main with round 89 (Rossi's ring and hit-stop).
- examples/si-mimino-rossi-akekuri.rules.json is one list for both
  players: +13.1% ± 0.7 precise, +3.9% ± 0.9 casual over the old one.
  Gilberta's team has a casual list (no timer, no gauge) and a -precise one.
- Estella's and the Endministrator's -rollouts lists measured under the
  casual player for the first time and promoted: +5.0% ± 0.2 and +8.7% ±
  0.6 precise, both 0 casual. Estella's -casual variant has no timer.
- docs/teams/si-mimino-rossi-akekuri.md rewritten: both rotations in plain
  words, the new table; round 86's sweep kept for the other operators.

**Result.** Against Mimino's best list, precise / casual: Gilberta +14.6%
± 0.6 / +14.2% ± 1.1, Perlica +12.2% ± 0.5 / +9.0% ± 0.9, Pogranichnik
+11.1% ± 0.5 / +8.8% ± 1.0 (Thermite Cutter without dupes; +18.0% / +14.8%
with the five round 86 had assumed), Arcane −0.3% ± 0.6 / +2.5% ± 0.7.

**The player model's hole.** It draws a reaction delay per rule. A press
named by two rules is noticed twice, so every rule said twice is worth +14
to +18% to the casual player with the play unchanged (0 to the precise
one). The casual guided searches had found it: Gilberta's kept three edits
"worth" 8.7%, most of it gone with each press named once. Found
because a redundant last rule (Rossi's battle skill at 200 SP behind the
same press at 100) gained on every team. The lists here name each press
once; the fix is the lead's call (docs/design/rules.md "What a second rule
for one press buys (round 88)").

**Dead ends.**
- Rossi's battle skill first on a Vulnerable enemy: −7 to −17% precise.
- Rollout proposals for Akekuri's combo lacked the "not in the ultimate"
  guard and failed the checks; with it by hand, nothing gained.
- Seven more operators on the found shapes (8 seeds): none near the top.

**Cut.** Everybody's second precise start and Arcane's second casual one;
the casual searches of the two Typhoeus teams (they were queued behind
other work, and a casual search's gain isn't trustworthy until the hole
is closed).

**Merged with round 90.** The lean core plays the example team, whose new
list reads three cues it refuses (an infliction, the Stagger bar, a partly
full gauge): scripts/lean.ts and its tests keep the old list, now a fixed
one (tests/helpers/rules/akekuri-plain.rules.json), until it has them.

**Problems.** The searches took 15 to 33 min each behind the shared lock; a
background task's 2 h limit counts the queue, which ended two chains. `efsim
rules`' "Robustness" line plays one seed without rolled crits, so on a
team with crit triggers its 0 s and 0.6 s figures sit 30% below the 0.3 s
one beside them.
