## 2026-12-23: Contribution on the lean core, and what passes on ultimate energy

Round 107, stage 3's step 4 ([plan](../design/lean-core-stage3.md#step-4-what-contribution-reads)).

**Goal.** `rules --contribution` played the whole report on the old engine. It should come from the core's fights without
making a fight that doesn't ask slower, with the same numbers. Then two changes the owner had decided.

**What was done.**

- A landing's raises name a status or the Stagger as well as a buff, and the record has what the enemy suffered and by whom.
  packages/lean contribution.ts works the report out from that; who made each stack is counted there, not in the core.
- The old engine's report is deleted, with the five things it kept for it alone. A team or list the core can't play gets the
  rest of the report, and a line saying what is lacking.
- *A recorded burst isn't SP-funded* (Si's Artful Intent): the hits it replays have been through the SP share already. The
  SP-funded damage of her teams is a quarter to a half less. It moves credit where a teammate gives SP: from Akekuri to Si,
  1.5 points on their team's page and 1.7 on Estella's.
- *The energy share* (rules.md): an ultimate's damage goes in part to the teammate whose buff raised the energy it was paid
  with. Today that is Gilberta's Messenger's Song alone, 5.7% of Rossi's ultimates from empty gauges.
- The compiler's list of what each folded number was made of (folded.ts) is gone: no kit folds anything into a teammate's.

**Decisions.** Credit is passed on one step only (the owner): the SP share and the energy share both read the per-landing
split, neither reads the other. Battle skills' energy stays the receiver's, for any operator's would have given the same. The
energy share takes for granted that an efficiency buff lasts all fight, and a test over every kit fails when one doesn't.

**Proof.** 104 fights saved from the old engine before it went, 11,103 numbers: all equal but 11 credits, by at most 0.07% of
a fight's damage. There the old report was wrong, by asking for the makers of a status by frame and not by order. After main's
new combo rule 52 fresh fights on both engines, one seed: the same DPS, and no difference but these credits (at most 0.04%)
and the burst's. A rule run takes as long as before steps 3 and 4 (×1.000, 0.973 to 1.027).

**The review** found no wrong number. It asked for the report in a player's words, for a stricter test of what the energy
share takes for granted, and for a test each of two rules nothing held (the order of bursts, two multiplying buffs).

**Found on the way.**

- "The same fight on the old engine" can't be had with `--dodge`: it gives the enemy attacks. `keepInputs` is the one option
  the core refuses that changes nothing.
- Faults put in one by one showed four lines of the port that did nothing, now gone, and tests that were missing: whose a
  forced reaction is, a buff that reaches its owner alone, another operator's energy.
- Arcane's Cluster Strike gives energy with and without her efficiency in one trigger, so an energy gain has to say which.
- **A small lead for speed, not followed here:** damage.rs `outranked` asks, for each buff of a stack group that would raise a
  landing, whether another of its group counts instead, and walks over all active buffs each time. It is about 5.5% of a rule
  run's instructions: 23.0 of some 417 million over five fights (lean-instructions.ts, the Akekuri team), in a trial build
  where the compiler had not inlined it. In the build we use it is inside `zones`, which is 41.4 million with all it does.

**Next.** Step 5: what the core still refuses.
