## 2026-12-24: Round 113, the build: no search needs the old engine

**Goal.** Build the plan of the entry before last with its review's changes: the guided search's analysis on the old engine
goes, the rollouts run in every round. Not more code than the plan said.

**What was done** ([rules.md](../design/rules.md#what-a-guided-search-tries-round-113) has the tables).

- policyguide.ts (935 lines) became ruleedits.ts (about 210): the edits read from the list and the kits, and how an edit
  is judged. guided.ts plays on the core alone, in one thread. Gone with the analysis: `--rollouts`, `--edits`, gear-loop's
  `--candidates`, `--workers` on `gear`, `gear-loop` and `rules --guided`, the old driver's `frame` hook, rule-runs' and measure's
  `--guide`, three probes of the plan (at c245b12a). Code, scripts and tests are some 1,200 lines shorter.
- Against the search before, from 35 lists: **+4.05 ± 1.04%** on fresh seeds, worst −2.01 ± 0.35%, CPU 5,923 → 1,941 s. The
  limits fixed for the plan (−1% on average, −3% on one list) hold. Reading other fights each round and the twelve rounds
  were chosen on these same lists.
- *Two ultimates pressed together* in place of their own rules (the plan review's finding): built, then dropped. As an edit of
  the 35 final lists it repeats (+0.28 ± 0.15%, with other seeds throughout +0.32 ± 0.15%), and the Gilberta team's rule for
  three ultimates, split into three, is found again (+4.96 ± 0.71%, without it +1.12). But the four whole searches that
  kept one end +1.89 ± 1.62% apart from the same searches without it (+4.7, +3.8, +1.6, −2.6%), all 35 +0.22 ± 0.19%, for
  8% more CPU. The code review had fixed the limit: over 2 standard errors, or it goes
  ([diff](../tried/2026-12-24-guided-ultimate-pairs.diff)).
- *Twelve rounds* instead of six: +0.38 ± 0.21% on average, all of it from the 4 of 35 searches that six had cut short
  (+3.3 ± 1.0% there). Kept: it is one number, and the other searches end as before.
- *Spare SP at 150 beside 200*: −0.40 ± 0.28% in whole searches. Dropped.
- One `gear-loop`, two rounds, Gilberta team, casual: 147 → 81 s of CPU, its end the same +6.8% over the start.

**Decisions.**

- The gain is the rollouts', not the deletion's: with the analysis left in beside the rest twelve searches end +0.11 ± 0.22%
  better, at twice the CPU. The doc says so now.
- What a search keeps is tested on fights nobody plays: the test says what each edit is worth by seed (tests/rule-searches.test.ts
  "what the guided search keeps"). The review had broken the search in 17 ways, and no test noticed nine.
- The tables "Ideal combos" and "Achievement" are gone; whether something replaces them is asked of the owner.

**Problems.** The first build wasn't the plan's search on one list: a random edit that was one of the round's own used to be
drawn again, and wasn't any more. Playing the plan's lists again and comparing the final lists rule by rule found it; the tests
hadn't.

**After the merge of round 116**, which took the report's fallback out, nothing used the pool of old-engine workers
(rulespool.ts, rulesworker.ts, `rules --workers`): deleted.
