## 2026-12-23: Round 99: Typhoeus's icon comes up at her combo cooldown's end with 8 Signs

**Goal:** decide from the logs when Typhoeus's combo icon comes up. Round 97
made every trigger inside a cooldown a lost one, and 20 of her 70 logged
combo presses had no icon after it.

**The answer:** she presses after all 22 cooldown ends at 8 Signs, 17 of
them with no new Sign. So her icon comes up when the cooldown ends if she
holds 8 Signs then, for the ordinary 6 s. 3 presses are left without one:
one follows an away stretch, two sit on the edge by a frame or two. The
table, both clocks and both halves of the logs, is in
[assumptions.md](../design/assumptions.md) combo-window-cooldown; the probes
are scripts/probes/timing/typhoeus-icon.ts and typhoeus-icon-report.ts.

**Against it, the owner's** tests 124 and 127. They said on 2026-12-23 that
the timing was never tested and that what they saw is "only a one sided
result". The conflict is written at both tests, not explained. Nor is it
known why only she has this: her files name nothing that listens to
combo_trigger_combo, and nothing adds a Sign over time.

**The mechanism** (its plan, as the reviewer and the lead asked for it):

1. A cooldown's end becomes an event, `comboCooldownEnded`, carrying its
   operator. Only an operator whose own kit listens gets one.
2. resources.ts `readySettings`, which every change of a ready frame goes
   through, marks the operator's combo as cooling
   (TimelineState.comboCooling).
3. advance.ts reads the end from the live ready frames, so a cut, a rate or
   a reset moves it, and runs it last in its frame (step `cooldownEnd`).
4. Raising it takes the mark off: one event per cooldown, one for the two
   forms of her combo, none for a combo ready since the fight's start.
5. Her trigger cooldown_end opens the ordinary window if she holds 8 Signs.

**Measured** (f93e0dc6 against 84dd44a4): no log's verdicts moved. Combo
presses that find the window shut: development 57 → 45, hold-outs 15 → 12;
her own 17 → 4, three of them placed late and one after an away stretch.
Against it: presses past an older icon 140 → 145, five clear cases of her
icon passed over (assumptions.md lists them). The unaided simulation's mean
−27.4 → −26.3% (Typhoeus −31.2 → −25.2%); 8bca alone is worse, not looked
into (open-problems, the unaided simulation). The example lists as they are:
the Kay team +4.31% ± 0.56, the Perlica team −1.55% ± 0.77 (its list was
searched under the old rule; round 98 searches both). Every list passes its
300 s checks.

**Found by the second review:** a press made before the log
(replayrun.ts `withCastBeforeLog`) moves the ready frames back by itself and
lost the mark. It carries it now.

**In the lean core too**, without a state field: the end is something to come
in its schedule, moved whenever the cooldown is (lean-core.md, Set B). The mark
isn't needed: a pending end says that a cooldown ran. Refused for an operator
who also has a buff on that cooldown's speed (no kit has both). Checked: 100
random teams with her and 3,937 made-up fights are equal (`random --made-up
--paths` makes such triggers now), and her two teams over 32 seeds, both starts
and three players: the Kay team in all 192 fights, the Perlica team in 177 of
192. Of the 15, a Corrosion applied inside a stop explains 14, the reset of
Arcane's combo one (`tight`, seed 1011); both were known (lean-core.md "Changes
on their way"), and with the engine's Corrosion rule changed on a copy the 14
are equal. Four builds differ, by the first of the two.

**Dropped, the first form** (4473ee38, found wrong in the code review): the
four triggers opened the window at the Sign, its end set to the ready frame
plus 6 s. Every stop before the cooldown's end lengthened the icon (7–11 s
in fc63 and 1d91), a cooldown moved later left the end where it was, and
its guard against Signs the combo takes away missed the case it was written
for (c77c 112.53 s). A window that starts later must be opened later.

**Also found:** cast events sharing one ms are in the export's own order,
never the presses' ([data.md](../design/data.md) "Cast events of one ms").
Round 57's "27 of 28 pairs put the older press first" is 13 of 14 on the
pairs that can tell.
