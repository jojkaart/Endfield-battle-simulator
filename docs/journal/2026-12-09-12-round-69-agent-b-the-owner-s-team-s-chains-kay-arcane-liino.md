## 2026-12-09: Round 69 agent B: the owner's team's chains (Kay, Arcane, Liino)

**Goal:** in the unaided simulation of the logs (docs/open-problems.md "The unaided simulation of the logs, round
65" points 3 and 4), why Arcane's ultimates drop, whether Kay's Naives lack touch salvage, and Liino's held and
dropped combos; fix what is a model error. Base d099c54.

**Done:**
- **Arcane's dropped Gloompurge Arcana** (ultimate 2, which needs the second Cluster Strike's buff), nine drops read
  one by one: five follow a finisher-made Cluster Strike the simulation never got (no Stagger in time: its own lost
  hits), one a buff that ran out where the check's teammates' slow-downs (combos the simulation dropped) and hidden
  holds kept it, one a lock hold of Laevatain's (agent A's area), one a replay-only strike, one drift. No kit error.
  One unaided gap: a press its kit made unavailable at its logged frame was dropped at once, where a short ultimate
  waits for its energy and a combo for its window. Now it waits for the state up to the operator's next press
  (unaided.ts judgeFrom, gate `other`, "unavailable to frame n"; tests/unaided-available.test.ts). Unaided over the 94
  one-target fights −23.8% → −23.5% (mean |·| 25.6% both), Arcane −6.6% → −6.1% (her ultimate kind −55.1% → −50.0%),
  Kay and Liino unchanged.
- **Kay's Naives:** of her 28 three-Naive bashes, the simulation had fewer Naives at 8: 6 her salvaging combos held
  or dropped by the queue, 1 a shut window, 1 touches. Touch salvage is 14 of 116 throws (a flat hazard, median
  10.6 s after the throw): not built as a reading (one bash in 28).
- **Liino's combos:** what stays is the queue's order and the opener chains, no kit trigger. One new finding: icons
  lit on one frame by a forced reaction and an infliction were pressed reaction first 19 of 19 times (18 Kay's bash:
  Liino before Kay and Arcane; scripts/probes/timing/tie-kinds.ts). The rule fits Liino's presses better but the
  team's unaided totals worse (10 fights −19.9% → −21.4%): kept as
  docs/tried/2026-12-09-forced-reaction-icon-first.diff, held back for in-game test 134 (the game's order or the
  owner's priority setting).
- The scoreboard doesn't move (the unaided run isn't the check): measure "No log's verdicts moved".

**Decisions:** the queue is the team's main gate (8 team fights: `queue` −20.8%, `free` −8.5%), but every queue
variant tried (reversed slot tie, a refresh keeping its place, ties free, the forced-reaction tie) made the totals
worse: the order is test 126's, and what's left is the simulation's lost hits and per-hit values (Liino's battle skill
+45%, Arcane's basic attacks in 8915 +96% a hit: agent D's area).

**Dead ends:** touch salvage as a reading (too rare to move the Naives); a kit change for Arcane's energy (each short
or dropped ultimate follows the simulation's state).
