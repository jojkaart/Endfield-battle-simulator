# Round 51: the combo queue (2026-12-06)

Task: check the owner's shared-combo-key order (icons in the order they became available) against every development
log's presses, model it behind an engine assumption, and measure its cost per team (branch of worktree
agent-af51f94ee812f949a, base fe7c1b7).

## 1. team-ab can't compare two readings, and its identity step fails when an example stops playing

- **What happened:** the brief asked `node scripts/team-ab.ts --base fe7c1b7` for "how much the order costs each
  team". With the reading's default `free` the change is a no-op at the default, so team-ab reports "unchanged" for
  both teams and says nothing about the order. I switched the default to `queue` in a scratch commit to make team-ab
  see it: its identity step then failed outright, because the typhoeus example's `simulate` throws ("Typhoeus
  combo_skillfloating isn't available at frame 256") once the queue holds her combo past her hover. I stopped it and
  wrote scratch/order-ab.ts: `efsim rules` per team, energy and reading, 32 seeds from 1001, `--assume
  combo-queue=<r>`, under with-lock, and assembled the table by hand. About 40 minutes, two lock waits included.
- **Cause:** team-ab compares two trees, never two readings on one tree; and its identity step treats an example
  that stops playing as a failure of the run rather than a row ("example no longer plays under B").
- **Suggestion:** `node scripts/team-ab.ts --variant <id>=<r>` (repeatable; `--base` optional, default the tree
  itself): the same 32 seeds per team under each reading against the plain tree, one table with a "vs plain"
  column, as measure's `--variant`. In the identity step, an example whose simulate throws on one side is a row
  ("stops playing: <the error's first line>"), and the seed runs still go ahead for its team.
- **Files:** scripts/team-ab.ts, docs/design/tests.md (team-ab's lines).
- **Why it helps:** every open simulation reading (this round's, combo-window-cooldown, a kit's) gets its team cost
  with one command, which the brief already assumed existed; today each reading round writes the same scratch loop.

## 2. A view reading a replay's combo windows has to rebuild the timeline context

- **What happened:** to name the other icons up at each logged press in `zmdlogs gates` and `replay --windows`, I
  needed the engine's iconQueue at the press frame, which takes the timeline's kits and its own-window skills
  (TimelineContext's `kits` and `ownWindows`). BuffReplay exposes `stateAt` but not the context it ran with, so
  gatesview.ts grew `queueContextOf(data, team)`, which rebuilds both from the data (allActions over each kit to
  find own-window openCombo skills): a copy of what createContext does, which can drift from it.
- **Cause:** BuffReplay keeps the run's TimelineContext private; views that ask the engine a question about a
  replayed state (timing.ts windowOpen, iconQueue, a gate) can only reconstruct it.
- **Suggestion:** BuffReplay exposes `context(): Pick<TimelineContext, "kits" | "ownWindows" | "scenario">` (the
  run's own, read-only), and gatesview.ts queueContextOf goes. A test pins that a view's context equals the run's.
- **Files:** packages/logs/src/buffreplay.ts (BuffReplay), packages/logs/src/gatesview.ts, windowsview.ts.
- **Why it helps:** any view asking "what would the engine say at this frame" uses the run's own facts, never a
  second derivation; it is also what a reading-dependent view needs (the run's scenario carries its readings).

## 3. A press's windows from the trace needed hand-built matching

- **What happened:** for the per-press order analysis (scripts/probes/timing/combo-order.ts) I first walked
  windowTraces (`window:<op>` lines) and matched each press step to the windows open then by hand: which opening is
  the stretch's first, which a refresh, whether a press ran in this window already. The first version miscounted
  refreshes as new stretches; I switched to `stateAt(frame - 1)` for the snapshot and kept the trace only for the
  stretch's history. About 30 minutes before the counts were stable.
- **Cause:** windowTraces gives events (open, refresh, press, shut) as text-like steps, and the comboWindow entry
  keeps only the latest `from`; no record names a window's stretch (first opening, refreshes, presses) as one item.
- **Suggestion:** windowsview.ts exports `windowStretches(replay, operator)` (gatesview.ts has a print-side one):
  each stretch as `{ first, refreshes[], presses[], shut }` frames, from the trace, and the probe and the views read
  it. `zmdlogs replay --windows <op> --json` could print them.
- **Files:** packages/logs/src/windowsview.ts, packages/logs/src/gatesview.ts (windowStretches), scripts/probes/timing/combo-order.ts.
- **Why it helps:** questions about a window's history (does a refresh move its icon, a second press without a new
  trigger) become a filter over records instead of a trace parser per probe.

## 4. smoke's whole-suite warning comes after 35 minutes in the queue

- **What happened:** `npm run smoke` waited in the lock behind other worktrees' suites (it passed in 2144 s, about
  2 minutes of it testing), then printed that a timeline/ or assumptions.ts change reaches all 303 test files and the
  full suite should run before premerge, which premerge does anyway.
- **Cause:** smoke takes the lock as a long job, and its advice for an assumptions.ts change is the full suite.
- **Suggestion:** smoke prints its "reaches the whole suite" line at queue time (it knows the changed files then),
  so an agent can skip straight to premerge when the change is a new reading whose default is the old behaviour.
- **Files:** scripts/smoke.ts.
- **Why it helps:** saves a half-hour wait when smoke can't narrow anything.

## What worked well

- measure's "No log's verdicts moved" and the per-group lines answered "does the replay move" in one run, and the
  answer cache made the base free.
- `zmdlogs gates` and `replay --windows` were the right places for the order lines: GateRow and WindowPress took a
  describing field with no answer-format bump.
- engineReading and the assumption registry made the three readings a few lines each, the docs test catching the
  missing evidence section at once.

## Outcome (round 52)

- 1 (team-ab can't compare two readings, and its identity step fails when an example stops playing): done (486ee10, d63eb81): `team-ab --variant <id>=<r>[,…]` (repeatable, instead of `--base`) runs every team plain and under each reading on one tree; an example that stops playing is an identity row ("stops playing under …: <error>") and a "-" cell, the run going on. A run under combo-queue=queue passed with Typhoeus's two examples as such rows.
- 2 (A view reading a replay's combo windows has to rebuild the timeline context): done (8867f32): BuffReplay.context() gives the run's own kits and windows; gatesview.ts and windowsview.ts take it before queueContextOf.
- 3 (A press's windows from the trace needed hand-built matching): done (8867f32): the window history's stretches carry their presses (windowhistory.ts), which windowsview.ts and scripts/probes/timing/combo-order.ts read.
- 4 (smoke's whole-suite warning comes after 35 minutes in the queue): done (89420b0): smoke works out what the change reaches before it queues and prints "smoke (at queue time): …", with the advice to run premerge instead when a timeline/ or assumptions.ts change reaches the whole suite.
