## 2026-12-24: Round 108, the build: the gear step that plays less ends behind, and is dropped

Goal: step 2 of round 108's plan, a gear step that screens every loadout on
few seeds and races the best eight on both starts; and the team page's gear
numbers again under round 106's combo rule.

Result ([gear.md](../design/gear.md#a-gear-search-that-plays-less-round-108)):

- **Dropped.** Against round 104's step from the same gear and list: the same
  gear on three teams, Gilberta casual −0.76% ± 0.43, Estella casual −2.19% ±
  0.76, for 1.1 to 1.5 times the CPU. The plan's limits were twice the error on
  a team and 0.3 points on the mean. The diff is kept
  ([tried](../tried/2026-12-24-gear-screen-every-proposal.diff)).
- **Kept: a team compiled once.** Asking the core whether it can play a
  loadout compiles the team, and the step asked long before it played. The
  same fights and gear on five teams, 40% fewer compiles, 11% less CPU.
- A gear loop starts from no waiting list that fails the example checks more
  often than the given one.
- **The page**: the five pieces and their order stay. New gear is worth about
  7% to a casual player with either teammate (8 and 7% before), +3.3% to
  Gilberta played precisely (+5.0%), +10.2% to Mimino played precisely (+6.0%),
  for whom the new rotation now pays from Si's armour on.

How it went wrong: the constants were picked by replaying the choice on kept
fights, some ten ways on the same data, where the new step looked level and a
fifth cheaper. Those fights held 1 to 26 swaps a team, where the step had up
to about 180, and no compile made twice. The gear step's own count came first, but the target
for its cost was not written down before the change, as the round's brief had
asked; the counts of the whole step on five teams then showed there was no
saving. A first version, on 2 seeds, had already ended 1.16% ± 0.43 behind on
Gilberta: the best eight were one build in eight armours.

Also tried: the race on both starts in round 104's step (level), another
condition for the rule after three givers' ultimates (level), Akekuri's and
Rossi's ultimates in one rule for Gilberta precise (0.00%).
