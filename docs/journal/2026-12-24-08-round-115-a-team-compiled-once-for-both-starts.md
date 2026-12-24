## 2026-12-24: Round 115: a team compiled once for both starts

**Goal:** the energy a fight starts with is an argument of a play on the lean core, so that a team is compiled and handed
over once for full bars and empty ones.

**Plan** (written by the brief, no plan review; the code review is asked for):

- The compiled fight says nothing of the start; each play brings the energy by operator. Owners: compile.ts `energyAtStart` turns a scenario's start into numbers, border.rs takes
  them with the order, ruleruns.ts keeps a fight by its scenario without the start.
- It replaces `energyAtStart` in the model. A second scenario that differs in more is another fight, by
  the key alone: no rule for it. All 16 `-zero` companions under examples/ are the same fight as their scenario.
- Not taken: the energy as an option of a play, which would start from empty bars wherever a caller forgot it; it is
  asked for by type instead. A "fight from this start" object between the fight and its plays: a second thing to hold
  with one use.

**Done.** The core has one state field fewer (128) and as many lines as before (5178). The lead's reading found that a
start with more numbers than operators was taken in silence, and one with fewer stopped the fight only at the first gain
or cost of who had none: the count is checked now where the fight is made (resources.rs `Energy::new`).

**Proof**, against f4ed7407:

- `lean.ts same`: example teams, other builds, random lists and made-up kits, 545 fights the same, none different.
- One compiled fight for four starts (empty, full, some, the scenario's own) against one compiled for each: 59 scenarios,
  the example's and two random lists, with and without the casual player, each with record, `diagnose` and `contribution`,
  the cut ultimates and 120 fights' rollouts: 2488 answers the same, none different.
- `rules`, `--contribution`, `--by-kind`, `--json`, `--controlled-variant`, `diagnose` and `simulate` on two teams: the
  same text but for the commit and the seconds. A gear step on both and a guided search on one, the same: same runs, same
  gear, same list.

**What it is worth.** Before: compiling and handing over were 9 and 10% of a gear step, 3% of a rules report, 0.6% of a
guided search's main thread. A new team from both starts now takes ×0.83, but the commands seldom ask for one: a gear step
plays the second start only to decide on a finalist, 4 or 5 fights fewer of 350, which can't be measured in its time
([table](../design/lean-core.md)). It stays because the code is simpler, not because it is faster.

**Dead end:** one running core for all fights, round 109's idea, whose reason against it was the reload at each change of
start. Without that reason it still saves less than the 3% asked for: a gear step ×0.97 (0.95 to 1.00) and ×0.99, undecided, a
guided search undecided. Its diff is kept in docs/tried/.

**For the next round on speed:** three quarters of a gear step is playing. What the shares of a "gear candidate" promise is
to be checked with how often a command does that: a quarter of a candidate was a tenth of the step.
