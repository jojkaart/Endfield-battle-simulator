## 2026-12-23: The diagnosis comes from the lean core

Round 107, stage 3's step 3 ([plan](../design/lean-core-stage3.md)).

**Goal.** `efsim diagnose` played its tables on the old engine, with an observer that looked at the state on every frame, and
its DPS on the core. Both should come from the core's fights, and the observer go.

**What was done.**

- The core keeps, for a fight that asks, what there was to see between two presses (looks.rs), each gain of SP and energy
  with what a full bar lost, and on each landing what raised it. packages/lean diagnosis.ts works every table out from that.
  `diagnoseRules` is deleted, with `diagnose --workers`: one play a seed gives the DPS, its spread and the tables.
- The comparison of the two engines also compares which buffs raised each landing, on every made-up fight, random fight and
  example team.
- tests/lean-diagnosis.test.ts holds each table on fights small enough to count by hand. 37 faults put in one by one are all
  noticed, eight of them only by tests written for them then.

**Decisions.** The plan was a list of when each buff, status and icon began and ended. A look instead is one function that
asks what the rules ask, where beginnings and ends would have to be told from everywhere, by each later rule too; the plan's
section 3 has the reason and what a look can't see. The core grew by 162 lines, and its ceiling with it.

**Found on the way.**

- A tick with the ATK of an earlier moment lost the credit of that ATK's buffs at first: the ATK now brings along what
  raised it. A reaction that takes its DMG bonus from the moment before does the same.
- The old tables were wrong in two places: behind whose icon a combo waited where two had come up on one frame, and battle
  skills a minute, which counted those a trigger casts (Liino 3.2 a minute, 1.0 of them pressed). All else is equal in 104
  fights, 23,574 numbers, but for the rows of Lift, Knock Down and Crush, which are over at once in the core.
- `diagnose`'s "while Staggered" counts the hit that breaks the bar, which doesn't have the ×1.3 yet (1.3–5.6% of that
  damage on four teams). The old tables did too. Step 4 mends it, when a landing says what the Stagger did for it.
- The old engine lists an ATK buff on a hit whose strength isn't of the ATK, where it does nothing. The comparison leaves
  those out by that name.

**The code review** found two gaps in the tests, both closed (a rule waiting for a combo's icon behind an older one; a raise's
zone and amount, which nothing had held), and had each press say which step of a rule it was for, so that no second list says
when a rule was followed. `profile.ts --alloc` still added `--workers` to `diagnose`: fixed.

**Next.** Step 4: contribution, from what raised each landing. The compiler's list of what a folded number was made of
(`folded.ts`) goes then: no kit folds anything into a teammate's numbers.
