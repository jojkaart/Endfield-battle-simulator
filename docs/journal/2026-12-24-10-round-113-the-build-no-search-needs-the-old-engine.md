## 2026-12-24: Round 113, the build: no search needs the old engine

**Goal.** Build the plan of the entry before last with its review's changes: the guided search's analysis on the old engine
goes, the rollouts run in every round. Not more code than the plan said.

**What was done** ([rules.md](../design/rules.md#what-a-guided-search-tries-round-113) has the tables).

- policyguide.ts (935 lines) became ruleedits.ts (about 250): the edits read from the list and the kits, and how an edit
  is judged. guided.ts plays on the core alone, in one thread. Gone with the analysis: `--rollouts`, `--edits`, gear-loop's
  `--candidates`, `--workers` on `gear`, `gear-loop` and `rules --guided`, the old driver's `frame` hook, rule-runs' and measure's
  `--guide`, three probes of the plan (at c245b12a). Code, scripts and tests are some 1,200 lines shorter.
- Against the search before, from 35 lists: **+4.27 ± 1.07%** on fresh seeds, worst −2.01 ± 0.35%, CPU 5,923 → 2,087 s. The
  limits fixed for the plan (−1% on average, −3% on one list) hold.
- *Two ultimates pressed together* in place of their own rules (the review's finding): repeats. On the 35 final lists
  +0.28 ± 0.15%, with other seeds throughout +0.32 ± 0.15%; the Gilberta team's rule for three ultimates, split into
  three, is found again (+4.96 ± 0.71%, without it +1.12). Kept, for the round after one that kept nothing.
- *Twelve rounds* instead of six: +0.59 ± 0.26% on average, all of it from the 6 of 35 searches that six had cut short
  (+3.5 ± 0.8% there). Kept: it is one number, and the other searches end as before.
- *Spare SP at 150 beside 200*: −0.40 ± 0.28% in whole searches. Dropped.
- One `gear-loop`, two rounds, Gilberta team, casual: 147 → 169 s of CPU, its end +6.8 → +10.6% over the start.

**Decisions.**

- The gain is the rollouts', not the deletion's: with the analysis left in beside the rest twelve searches end +0.11 ± 0.22%
  better, at twice the CPU. The doc says so now.
- Pairs in every round gained nothing (+0.01 ± 0.29%) and broke the limit on one list (−3.3%): they take places among the four
  edits confirmed.
- The tables "Ideal combos" and "Achievement" are gone; whether something replaces them is asked of the owner.

**Problems.** The first build wasn't the plan's search on one list: a random edit that was one of the round's own used to be
drawn again, and wasn't any more. Playing the plan's lists again and comparing the final lists rule by rule found it; the tests
hadn't.

**After the merge of round 116**, which took the report's fallback out, nothing used the pool of old-engine workers
(rulespool.ts, rulesworker.ts, `rules --workers`): deleted.
