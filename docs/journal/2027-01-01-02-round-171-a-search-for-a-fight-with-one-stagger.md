## 2027-01-01: Round 171: a search for a fight with one Stagger

**Goal** (the owner): "Build short-fight search": rotation and gear together, for a short fight as datafield.cc plays it, whose strongest moment falls
into the one Stagger.

**Done**
- `--to-stagger` on `rules` (`--guided` too), `diagnose`, `gear --rules` and `gear-loop`: a fight that ends with its first Stagger
  ([what it is, what it finds](../design/rules.md#a-fight-with-one-stagger)). In the core one flag of the compiled fight; the DPS up to there is the whole goal, nothing says what to hold.
- On seven teams a quick search by it finds +11.6 ± 2.5% over one by DPS in 65 s and +18.6 ± 5.2% over one in 300 s, judged up to the Stagger's end;
  gear and list together add 3 to 15%. In a 300 s fight such a list loses 13%.
- With Gilberta's team her ultimate ends up 2 s before the Stagger and the other three in its first 6.5 s: 37% of the time, 87% of the damage.
- The lists and the gear found: scripts/probes/planning/found-round-171/. Ordinary fights play as before (`lean.ts same`).

**Decisions**
- The fight begins with the usual SP, 20 less and 20 more in turn. The first version, judged on 200 SP alone, found lists that lost up to 29% a
  few SP away; in turn they deal 7.8 ± 2.1% more on starts no search played.
- The goal is a play option, not a field of a scenario: a scenario says who fights, not when one stops looking.
- No new ceiling trick for the eight lines of the core: what they buy is named in docs/design/lean-core.md.

**Review.** The plan (a fresh agent, before the code): the flag moved from the scenario to the play options; a try's damage is told with its frame and judged
by DPS, for a branch whose Stagger comes sooner; the example checks play the lists' own fight; held ultimates only if measured to help (they didn't).
The code (another agent): no wrong number; mended were the reference line (the rules' first 60 s, longer than the fight), the length of the example
checks, the gear loop's texts and `gear` without `--rules`, which now refuses the option. The start in turn came after that review: four faults planted in
it, two of them unnoticed until the test used a list that waits for SP, all four noticed now.

**Dead ends**
- More starts of a search with ultimates held until the bar is 50, 75 or 100% full: −1.1 ± 0.8%.
- The first comparison began its fights with 224 SP, datafield.cc's, where the commands use 200: all of it played again.

**Open**: other windows than the Stagger, weapons tuned along, datafield.cc's builds under its conditions (roadmap-details).
