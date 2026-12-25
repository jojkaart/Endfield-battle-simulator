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

**The combo rules weren't an order** (the owner, the same day: "you can't choose the
combo order"). The engine and the core play it so (`combo-queue`: a combo cue holds
only for the oldest icon), and another order of the three combo rules plays the same
fights to the digit; but the page wrote them as rules 1, 2, 3 and 9. Asked again with
that in mind (96 seeds from 31001): all four combos first and without the guard is even
at 0.3 s (−0.2% ± 0.2), +0.5% ± 0.2 at 0.45 s and +0.7% ± 0.3 at 0.6 s, likely because a combo
that waits holds up the queue. So the list is six habits, complexity 40; the pages now
say what a combo line's place means. The check that no press cuts its operator's own
ultimate passes at 0.3 s and fails for a casual player, for whom the list isn't.

**All four ultimates in one window?** (the owner's idea, the same day.) By hand on the
six habits and on the casual list, the other rules left as they are, nothing searched
again; 32 seeds from 31001, both starts. Waiting for all four, the best of six orders:
−10.3% ± 0.6 at 0.3 s (Gilberta, Si, Akekuri, Rossi), −3.5% ± 1.3 casual (Si, Gilberta,
Akekuri, Rossi). Each ultimate of Rossi's then deals about 17% more, but there are 7 in
300 s instead of 10 (hers is ready every 30 s, Si's every 46 s, Akekuri's every 43 s), and
her battle skills deal 23% less; why those do wasn't followed up. Si's, Gilberta's and
Rossi's together only when all three happen to be ready (48 seeds): even at 0.3 s, −1.5%
± 0.7 casual. Not tried: more Ultimate Gain Efficiency on Si and Akekuri, so that the four
come ready together.

**Learned:** a ladder judged at 0.3 s alone passes over what a condition is for at
other reactions; and a walk from the plainest list there is found what none from
the strong ones did.

**Next:** `complexity` counts each "press it when lit" as a rule of its own, though
they are one key and one habit: a list with all four pays for it in every search.
