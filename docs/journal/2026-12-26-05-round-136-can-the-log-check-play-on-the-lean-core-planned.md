## 2026-12-26: Round 136: can the log check play on the lean core, planned

**Goal.** Find out, on paper and with throwaway prototypes, whether the log check can move to the lean core through a
driver outside it, so that the old engine and the second copy of every rule go.

**What was done.** The plan is [docs/design/lean-core-stage5.md](../design/lean-core-stage5.md): what the check needs, with
its weight; which views and probes are used; the design; the proof; the road; the alternative.

- Each thing the replay forces was switched off on the old engine and measured. Hidden holds weigh most (plain 85.0 →
  74.7%), then the landings' logged frames and the logged Stagger; the absent enemy and tails move the damage, not the hits.
- A copy of the core with six inputs (+183 lines) played the old placement's casts of 98 of the 103 development logs. On
  the 59 where nothing is left out 73.8% of the hits lie within ±1 of the log: 89.0% on the old check, 57.7% with presses
  alone. Rule lists play as fast as before.

**Decisions.** Both checks side by side first (one round), then the causes of the gap (one or two), then a decision with
numbers written down beforehand. Several targets, Si beside Tangtang and Tower 24 stay out: 15 fights. Stage factors are
put on outside the core, since damage changes nothing in it.

**Problems.** Most of the 15 points are own buffs with another amount or missing for a while, and why isn't known; order
inside a frame is the first suspect. Pickups and the enemy's HP explain some 940 of 5,398 hits. The other thing the plan
found: deleting the old engine takes more than the log check. 137 test files, `simulate` and the timeline search play on it.
The prototype is kept as [a diff](../tried/2026-12-26-log-check-on-the-lean-core.diff), to have its numbers again.
