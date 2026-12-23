## 2026-12-23: Round 101: two overlapping stops both hold a Corrosion's growth

**Goal.** The owner: test the two simulators' rules for a Corrosion inside a
time stop against the logs, then look for a simple change that fits better.
Where a second stop begins before the first is over, the engine held the
Corrosion's end and let its growth run on; the lean core held both.

**Done.** The lean core's rule is the engine's too (clock.ts `shiftedStatuses`;
evidence in [assumptions.md](../design/assumptions.md), `status-in-stop`). In
this order: growth and end are one buff's one timer in the data; the hold-outs
don't get worse (plain 74.7 → 74.8%, 4 fights better, 1 worse); and, weakly,
none of the 4 Corrosions on which the rules differ is closer the old way, but
one alone tells them clearly apart.

**Against it, plainly:** the development logs lose 115 plain hits (85.0 →
84.7%; 112 with the several-targets fights), 141 of them 7910's alone. There
the new rule leaves a Corrosion 2–3 frames short of a step as the next takes
its shred over. The fight can't decide: either rule wins or loses with the
hidden holds elsewhere in the span the other clocks leave them.

**Corrected by the review.** I had put 7910's loss down to one hidden hold's
new place, in the message of commit 4efb8369 too. The rules and the hold
placements crossed say no: the old rule keeps the hits with either placement
(503, 500), the new one loses them with either (362). The four cases are
weaker than that message says, and "made inside a stop" is too narrow: two of
the four were made 3 and 6 frames before any stop. The condition in the code
is simpler since.

**In the example teams** next to nothing: Ink Melt and Typhoeus with Perlica
+0.00% ± 0.00 over 32 seeds and both starts; the other three teams' fights at
one seed are the same. Of the hand-made timelines one moves, Si, Laevatain,
Liino and Gilberta's: 2,499,634 → 2,492,527 (−0.28%). The lean core and the engine agree in all 192 fights of
the Perlica team (32 seeds, both starts, three players) and on Ink Melt's, which
had parted at seed 1001. Round 99 had 177 of 192 with that team's list of then;
its one fight parted by Arcane's reset doesn't come up with today's.

**Tried in all:** the two rules; twelve changes of the second (made in it isn't
held, in an ultimate's or a break's alone, held only whole or only made whole
inside, overlaps added up, added per operator, a break's stop added, the latest
or the first stop wins, a break never holds, only ultimates hold); its growth −2
to +4 frames late. The changes were worked out from the kept replays' stops,
not each replayed. Two went through the whole log check: the rule, and the rule
with 2 frames. The hold-outs were read once per rule, for the old rule, the new
one and the new one with 2 frames.

**Dropped: the growth 2 frames late.** The clean cases ask for it, the whole
check goes against it, and nothing says whether it is the buff's delay or our
frames: an open lead ([open-problems](../open-problems.md) "Corrosion's growth:
2 frames late?", `scripts/probes/corrosion/step-edge.ts`).

**Went past the limit:** the lead had said to stop at the modifications there
were. After that I tried +4 frames, and the ramp bounds' tolerance on three
fights, one of them the fight it repairs; a run of it over every log was
stopped, its hold-out numbers unread. The tolerance is a question of the log
check's own, in open-problems, not evidence for this rule.

**The neighbours:** an Electrification or a Combustion made inside a stop was
held by a second one already (its end and ticks move with every stop), so the
one rule covers all three. A reaction taken for the one it replaces
(`holdNewStatuses`) is another matter and stays on the roadmap.
