## 2026-12-24: Round 113: the guided search without the old engine, planned

**Goal.** Plan how the guided search's analysis (`guideRules`), the last thing in a search that needs the old engine, moves to
the lean core, and try the riskiest part of the plan. No finished code; the plan is to be reviewed first.

**The plan** ([rules.md](../design/rules.md#what-a-guided-search-tries-round-113), as built; the plan's own text is at c245b12a): it doesn't move, it goes. The
rollouts, 3 to 6 s a round since round 111, run in every round, each time from other fights. A last rule that spends spare SP
is the one of its findings worth keeping, and it needs no look at the fight. The core gets no line, kind or field; some 640
lines of policyguide.ts and 110 of guided.ts go.

**What was measured.**

- *Where the CPU goes*, two rounds, casual player: the analysis is 41 of 63 s (Typhoeus, Arcane, Liino, Kay) and 78 of 105 s
  (Si, Gilberta, Rossi, Akekuri). Compiling and handing over is half a second.
- *What each kind of edit is worth*: one round's edits of every source on 33 lists, for both players, two draws: 132 rounds, 8,225
  edits. Without the analysis' six kinds a round's kept edit gains 0.11 ± 0.10% less, without the
  rollouts 3.94 ± 0.89% less. On the 92 rounds from finished lists: 0.02 ± 0.08 and 1.66 ± 0.29%.
- *The kept logs of rounds 98 to 111* say the same less sharply: of the kept edits 6 were the analysis' (four times a giver
  held, one chain, one spare SP), some 15 the rollouts', which until now ran only after a round that had kept nothing. None was
  split by the start.
- *Whole searches*, from 35 lists: the plan's final lists are 3.67 ± 0.93% better than today's on 96 fresh seeds, at 30% of the
  CPU (1,761 against 5,923 s). The worst is −1.37 ± 0.41%.

**Decisions.**

- The limits were written down before the searches' first table: at most 1% worse on average, no list worse by over 3%.
- The first form of the plan played the same three fights' rollouts each round. It was 2.58 ± 0.89% better on average but broke
  the second limit (−4.41 ± 0.70% on Si, Perlica, Rossi, Akekuri): after a round that kept nothing the next one asked the same
  again. With other fights each round it holds. This was changed after 18 searches; the 18 finished lists not among them
  give +1.91 ± 0.81%, worst −1.37%.
- The rollouts' cues at a moment stay in the core (tries.rs, 13 lines), though round 111 meant them to go now: the core
  answers what held, by the same code the player looks with.

**What the numbers don't say.** The bare and weakened lists' searches as they are ran at 72fefa0a, all others at f4ed7407, which
differs in the rollouts by the review of round 111. The census looked through 8 fights a start for the analysis, the search
32. Each list was searched once a side, so one row of the table is mostly chance; only the averages and the limit are read.

**Next.** The plan's review; then building it, by one agent. The owner should hear before that the search's table "Ideal
combos" goes with it: the search began with their idea.
