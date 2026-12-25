## 2026-12-25: Fast lists again after round 129: Liino's, and a plain one beside Gilberta

**Goal:** the two fast lists that round 129's rules had weakened: Liino's in Ink
Melt (−4.1% at 0.3 s) and Gilberta's (nothing at 0.3 s, −4% at 0.45 s).

**Liino in Ink Melt** (0327fa2d): two walks (`neighbour-walk.ts --reactions
0.2,0.3,0.4,0.5`), from the old fast list and from the casual one. The first
one's list is taken: on 96 seeds from 700001, both starts, against the old one
+6.1% at 0.2 s, +5.8% at 0.3, +1.8% at 0.4 and +1.5% at 0.5, complexity 59 → 61.
The other's is stronger from full energy and weaker from none, −2.8% at 0.3 s
over both. For a casual player it deals 2.1% ± 0.7 more than the casual list, at
complexity 66 against 56: under the price of a version to play (0.4% a point),
so not kept.

**Beside Gilberta:** three walks. From the fast list itself: none of 1,370
neighbours kept. From the casual list: 2.3% behind the fast one over the four
reactions. From `-stronger`: 3.6% behind, but **nine rules at complexity 40**
against 64. By the price of a version to play that one wins at every reaction
tried, so it is `-precise` now and the list before it `-precise-stronger`, as the
other lists are named. By hand on it (`efsim rules --forms`): Akekuri's combo
not while her ultimate lasts (complexity 43; without it one check in six failed
at 0.3 s); saving SP for Rossi's battle skill costs 14%. It is worse than the
casual list for a casual player (−4.7%) and as in the logs (−4.8%). With Mimino
in Gilberta's place the same rules deal 34% less than her own list, so they
aren't a rule for the slot.

**The fast list's Combustion condition went** (rule 3; `--guided --rounds 0`
named it): the same DPS at 0.2 to 0.6 s, complexity 64 → 61. The ladder's next
rung, the finish over Rossi's combo, is even at 0.3 s but costs 1.0 to 1.2% at 0.4
and 0.5 s: kept.

**Learned:** a ladder judged at 0.3 s alone passes over what a condition is for at
other reactions; and a walk from the plainest list there is found what none from
the strong ones did.

**Next:** nothing here; the pages stand on today's rules.
