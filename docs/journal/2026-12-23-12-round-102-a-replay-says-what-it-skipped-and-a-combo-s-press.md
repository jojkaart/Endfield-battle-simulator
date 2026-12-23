## 2026-12-23: Round 102: a replay says what it skipped, and a combo's press uses its icon up

**Goal:** (1) a short summary, always printed, of what a log's replay or
simulation skipped or played though it wasn't possible (principle 7); (2)
why Typhoeus loses aerial shots when logged fights are played as
simulations.

**1. The account.** Every played log now accounts for all its presses and
hits: played as logged, late, not played, played as another attack, or
played against the simulator's rules, each with its reasons and its share
of the damage (packages/logs account.ts, accountfill.ts). It must add up to
the log's own counts, and a press or hit without a reason is "unexplained".
Over the 103 development logs both the check's and the unaided run's add
up, with nothing unexplained.

**2. Typhoeus's loss** is 22.3 M of 86.1 M over 22 fights. The table by
kind and cause is in [open-problems.md](../open-problems.md), "The unaided
simulation of the logs"; `scripts/probes/unaided/typhoeus-loss.ts` prints
it. What came of its causes:

- *A press tied with her hover's end* by 1–2 frames was dropped. The
  unaided run now makes a press up to 3 frames after its kit's last frame,
  and the account calls it late. One fight of 97 moved: a1aa −33.3 → −5.2%.
- *Icons that had run out:* the icon's 6 s are right. Of 1570 presses on a
  fresh icon there is no edge past its end, only our own placing's blur of
  up to 5 frames (`scripts/probes/timing/icon-life.ts`).
- *An already pressed icon holding the queue:* this led to the plan below.

**A plan, no code yet:** a press uses its icon up, and an operator's own
combo may light it again ([assumptions.md](../design/assumptions.md),
combo-window-press). A used window is pressed again in 5 of 185 cases. What
round 49 kept it open for were other triggers: Kay's own burst, which the
engine refused on an assumption nobody had checked, Wulfgard's own grenade
after his ultimate's reset, and cooldowns that end late in the replay.
Against it stood the hold-outs: 17 more presses find no icon there, where
the development logs' rate gives 4. One count, its criterion committed
first, asked whether used icons come back there: 2 of 75, the same rate. So
the plan stands, and the 17 are errors of the replay that the open window
hid. What it hid in the development logs is in open-problems "Time gates"
11 to 13. The rule is a round of its own, its plan reviewed first: both
engines change, and the example lists are searched again (the precise
Typhoeus and Kay list loses 8.8% as it is).

**Dead ends:** playing the log's hitless skill presses as casts (240 of 312
can't start; the owner is asked in test 141 whether a button pressed in her
hover does anything), and a tolerance of 5 frames for a run-out icon (two
fights moved). Both diffs are in docs/tried.
