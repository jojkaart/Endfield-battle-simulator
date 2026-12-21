## 2026-12-21: Round 81 C: work not done (the rule searches' staged screen)

**Goal.** The owner wants the simulator much faster; round 81 goes after
work the engine needn't do. Agent C's part, the lead's suspicion 4:
whole fights played more than once (the example checks' counterfactual
re-plays, and every search candidate played in full on every seed), on
`efsim rules --guided` and `gear-loop` with the Si team.

**Done.**
- A census first: scripts/probes/speed/search-census.ts runs the
  searches with every batch of runs reported (rulespool.ts
  `observeBatches`: kind, runs, checked runs, CPU over every thread) and
  each round's candidates per seed (GuidedOptions.census). The screen was
  57.5% of the Si example's guided search (28.6% of one that keeps an
  edit, 16% of gear-loop's CPU); after 3 of its 6 seeds 27 of 36, 25 of
  45 and 10 of 34 candidates were below zero by over two standard errors,
  none of which the full screen sent on. checkRuleRun costs 0.89 of a
  plain run but is played only for the kept list's checks (passed
  candidates 3.8%, the verify runs, the example checks). A candidate's
  run is the current list's up to a median 4.6% of the fight (mean 23.6%):
  a fork from the current list's run would save at most a quarter of a
  candidate's run, not built. docs/design/rules.md "The search's staged
  seeds (round 81)" has the tables.
- guided.ts screens every candidate on 3 seeds first (`--screen-first`)
  and plays only those not below the bar (DROP_Z 2) on the other three;
  a survivor's numbers are the one-stage screen's. gear-loop reuses a
  search on a gear and list it has searched (deterministic), and plays
  the start once when the loop changed nothing.
- guided-ab.ts takes `--rules <team>=<file>`: every example list is at its
  optimum, so a search change kept nothing on them.

**Proof and numbers.** guided-ab, the stage off against on (screen 6,
confirm 24, max 32 seeds): the five example lists and four lists one rule
worse, the same final list on all nine, runs 7,032 → 5,910. Bench (one
exclusive ticket, at 17c275af and the tree): `rules --guided` on the Si
example CPU 295.6 → 225.5 s (×0.76, wall 93.9 → 75.8 s), from the list
without Rossi's combo rule 719.3 → 623.8 s (×0.87); `gear-loop --rounds
2` 1,728.6 → 1,801.1 s (one run each: noise; about 3% of its runs saved).
No engine change: µs per landing, the plain `efsim rules` runs and the
log replay are the base's.

**Dropped.** The confirm seeds staged the same way after twice the screen
seeds: no candidate sent on was below the bar there (0 of 13),
docs/tried/2026-12-21-guided-confirm-first.diff.

**Left.** gear-loop's CPU is its gear ascent (46–54%: gearrules.ts, not
this round's file; its marginal values and loadouts, few of them below
the bar) and its final comparisons (the runner-ups are within twice
their standard error by construction). A fork of the current list's run
at a candidate's first differing press is the one bit-exact saving left
in the guided search (about a fifth of its CPU), at the price of the rule
driver's state kept at every decision.
