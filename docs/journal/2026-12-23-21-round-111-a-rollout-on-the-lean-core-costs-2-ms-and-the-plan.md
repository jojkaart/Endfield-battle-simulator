## 2026-12-23: Round 111: a rollout on the lean core costs 2 ms, and the plan for them

**Goal.** Two thirds of a gear loop's CPU are the guided search's rollouts, on the old engine. A plan to play them on the
lean core, with its cost measured first ([the plan](../design/rules.md#rollouts-on-the-lean-core-round-111-planned)).

**What was done.** A prototype of 90 lines in the core (docs/tried/2026-12-23-rollouts-on-the-core.diff) and a probe that
plays the old engine's rollouts on both (scripts/probes/planning/rollout-cost.ts). On three teams, both starts, a rollout
costs 1.4 to 1.7 ms for 49 to 71, and all 2,566 gains are the same. A round of rollouts takes under 4 s, a gear loop of 346 s
about 120.

**Decisions.**

- The fight and the player are copied at the decision. Playing again from the start costs four times as much and saves nothing.
- A button is tried as a rule whose cue never holds, so the player needs no second way to press.
- As many rollouts as today. In 41 kept rounds 14 kept one of their edits, 12 of them from a button pressed. With 4 s left to
  save, fewer isn't worth asking.
- The analysis (`guideRules`) stays on the old engine this round: it needs what round 107's contribution step will tell.

**Found on the way.** The prototype first left out ten rollouts, one of them +6.2%: Rossi's second combo tried before its ring
is there. The player waits for the ring and presses on it, as with any rule, so such a try counts. And two draws of the same
method propose no edit in the same words. So whether the new rollouts are as good can only be told by whole searches, which
the plan makes the condition for going on.

**Next.** The plan's review, then the code.
