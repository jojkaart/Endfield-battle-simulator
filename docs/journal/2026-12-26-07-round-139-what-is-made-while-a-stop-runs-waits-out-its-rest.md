## 2026-12-26: Round 139: what is made while a stop runs waits out its rest

**Goal.** One rule, in both engines, for what is made or falls due while time
is stopped or slowed: known model error 10
([open-problems](../open-problems.md)) and the roadmap's "What is made while a
stop runs".

**What the logs say.** `scripts/probes/timing/made-in-stop.ts` measured each
case on the development logs. What an operator does runs free: a cast pressed
inside a teammate's slow-down (7 of 11 within 2 frames of it, none waiting) and
a trigger's own hit (11 of 16; Si's four bursts to the frame). For an
infliction, Vulnerable, a Link and a combo's icon they can't tell: no end is
listed, and of 134 presses out of such icons none came between the two ends.
The data gives those timers the clock of the reactions, which do wait.

**What was built.** A timer on the world's clock made while a stop runs (an
infliction, Vulnerable, a Breach, a control, an icon, the old engine's Link)
waits out the stop's rest, by the function each engine had for buffs
([timeline.md](../design/timeline.md) "What is made inside a stop"). The guess
that found the new reactions afterwards (`holdNewStatuses`) and its reading
`status-in-stop` went. Both engines ended shorter: 13 lines fewer in the
engine, one in the core.

**What was not, and why.** The whole mapping (what falls due inside a
slow-down comes by what the stop has held until then) stood in the plan. As a
prototype in the core it moved the five example teams by −0.3 to +0.3% under
the fast player, within two standard errors, and in 79 logged landings both
answers miss by the same 4.8 frames. The lead decided it isn't worth its code;
the diff is [kept](../tried/2026-12-26-due-by-what-was-held.diff). Nor was a
Stagger whose break comes inside a slow-down, −0.19 to +0.07%, which the logs
don't settle.

**What it moved.** The log check: nothing. The rule lists on 96 seeds from
both starts: under the fast player 5 of 960 fights, no mean; under `logs` 74 and
under `casual` 133, the largest means +0.52 ± 0.26% (Si's team, `logs`) and
+0.42 ± 0.18% (Estella's, `casual`). The team pages, filled again: every
list's number −0.1 to +0.35%, no row turned. The unaided simulation −21.2 →
−21.4%, nearly all of it one 15 s fight, d9e5, and there the view's own flaw:
it drops a combo that waits behind an icon which outlasts the fight ("The
unaided simulation of the logs" in open-problems).

**A claim corrected on the way.** "Every seed of every team the same" was true
of the fast player on 32 seeds only. The prototype did act: 3 to 20 timers a
fight ended later, but he renews, uses or presses nearly every one before its
old end. A slower player presses icons in the frames they gain. So a rule on
an icon's length is measured under all three players.
