# Combo windows against icons (2026-12-07)

Task: round 57 agent A. Class the development logs' 236 combo presses made with an older icon up by the replay's
windows, measure the mechanism class as a reading (combo-window-cooldown `shut`), and find the Sign source
Typhoeus's nine test-127 presses lack. Branch `worktree-agent-a4c139f20167d7ac5`, base 525a2a9.

## 1. A window question over every log means replaying every log behind the lock

- **What happened:** to check the 47 presses `shut` closes, I wrote a scan, scratch/incd.ts. For each window
  stretch whose openings came from inside the combo's cooldown, it records the last such opening, the cooldown's
  ready frame and the press against ready. It needs BuffReplay.windowHistory and lockOnSkill on the replay's
  states, so it replays every development log. Run under `node scripts/with-lock.ts --name incd --kind single`, it
  waited 69 minutes for the lock behind other worktrees' jobs and had not started when I stopped it at the end of my
  task. The docs quote an eight-log sample instead (12 presses: the trigger 0.03–2.0 s before ready, 6 pressed
  before ready). The same happened earlier in the round: my Typhoeus trace (scratch/typh2.ts) sat in the queue
  until I stopped its ticket and ran it unlocked on a subset of her logs. In all, about two hours of waiting, and a
  documented number that rests on a sample.
- **Cause:** the kept gates record (packages/logs gatesview.ts GateWindow, read through scripts/measured-records.ts
  in seconds after a measure) has each window's opening frame, source, trigger and stretch. It doesn't have the
  combo's cooldown state at the opening, so the record can't tell an opening inside the cooldown from one after
  it. windowhistory.ts WindowStretchRecord doesn't have it either. A question about windows against cooldowns
  therefore falls back to a full replay, which is lock-bound. `zmdlogs which` names `replay --windows` (one fixture)
  and `cooldowns` (cast pairs, not windows); neither answers it over `--all` from kept answers.
- **Suggestion:** add `ready?: number` to GateWindow: the operator's combo ready frame at the opening (lockOnSkill
  on the state at `from`, the combo skill with `comboWindow !== false`). Compute it where gatesview.ts builds the
  windows from windowHistory. Then add `zmdlogs gates --windows-in-cooldown` (or a column in the windows section):
  per operator, each opening with `from < ready`, how far before ready it came, and whether and when its stretch
  was pressed against ready. Bump the gates job's JOB_FORMATS entry so kept answers
  refresh.
- **Files:** packages/logs/src/gatesview.ts, packages/logs/src/windowhistory.ts, scripts/measure-jobs/entry.ts (its
  gates job's format), packages/cli/src/commands/zmdlogs/gates.ts, tests/gates-view.test.ts.
- **Why it helps:** combo-window-cooldown moves the teams a lot (`shut`: −2 to −12% sustained DPS), and test 128 will reopen it. Its evidence becomes a seconds-long `gates --all` after any
  measure, at any reading (`--assume` reads the variant's kept answers), instead of an hour in the queue. The cost
  is one field per window and a job-format bump.

## 2. World frames between two replay frames: no helper, and the obvious way is wrong

- **What happened:** class (d) needed "were the two presses inside one slow-down?", that is, the world frames
  between two replay frames. I read `replay.stateAt(lastFrame).slowdowns` and summed min(scale) per frame. The
  counts came out too large, because a later state has dropped the slow-downs that ended earlier. I found this only
  when the class sizes looked wrong, and fixed it by reading `stateAt(b + 1).slowdowns` (the comment on
  combo-order.ts `worldFrames`). It cost a re-run of the full classification. packages/logs logcasts.ts `worldMs`
  and replayclock.ts `heldWorldMs` exist, but they work on the placement's TimeStop list in ms, not on the replay's
  frames. Nothing in the scratch template or BuffReplay points from a replay frame pair to world frames.
- **Cause:** TimelineState.slowdowns is a working list that drops finished entries, and no exported function turns
  two replay frames into world frames.
- **Suggestion:** export `worldFramesBetween(replay: BuffReplay, a: number, b: number): number` from packages/logs
  replayclock.ts. Read the slow-downs from the state at `b + 1` (or keep a history the way windowHistory does), and
  note on TimelineState.slowdowns that ended entries are dropped. Name it in scripts/scratch-template.ts's list of
  helpers. combo-order.ts's local `worldFrames` then calls it.
- **Files:** packages/logs/src/replayclock.ts, packages/engine/src/timeline/state.ts (the slowdowns doc comment
  only), scripts/scratch-template.ts, scripts/probes/timing/combo-order.ts, a test in tests/ naming the helper.
- **Why it helps:** order-inside-a-slow-down is the largest class of the out-of-order presses (90 of 235), so later
  rounds will ask this again. One tested function removes a silent wrong count.

## 3. A combo skill with no window silently breaks "when is the combo ready?"

- **What happened:** classify.ts took an operator's combo readiness as the minimum of lockOnSkill over her combo
  skills. Camille's Hunter Pursuit has no window and no cooldown (KitSkill.comboWindow === false), so her ready
  frame read 0 everywhere. Her rows landed in the wrong class, and the count was off by one (236 → 235) until I
  traced it. combo-order.ts had the same filter, `kind === "combo"`. It cost a re-run over her logs and a merge of
  two output files.
- **Cause:** "the operator's combo" is computed ad hoc in each probe as `skills.filter(kind === "combo")`.
  KitSkill.comboWindow is the only marker of the exception, and nothing reminds a reader of it.
- **Suggestion:** a helper in @efsim/engine core, `windowCombos(kit)` (combo skills with `comboWindow !== false`),
  used by combo-order.ts, gatesview.ts and every other reader of "the combo's cooldown". Add a test that runs it on
  Camille's kit.
- **Files:** packages/engine/src/core.ts (or the kit model module it re-exports), scripts/probes/timing/combo-order.ts,
  packages/logs/src/gatesview.ts, tests/kit-view.test.ts or a new small test.
- **Why it helps:** the next probe of combo readiness gets the exception for free instead of finding it by its
  wrong count.

## 4. A docs-only branch waited about 30 minutes for a 58-second premerge

- **What happened:** my final premerge reused 277 of 321 test files and every logs-suite file. It ran 44 files in
  58 s and finished in 106 s in all. Before that, it waited 29 minutes in the lock queue behind other worktrees'
  bench jobs.
- **Cause:** premerge's suites take a `premerge` ticket in the long queue whatever their estimate. with-lock already
  lets `--kind short` jobs run beside one other short job, but premerge doesn't use that when its estimate is a
  minute.
- **Suggestion:** when premerge's reuse leaves an estimate under about two minutes (it prints the estimate before
  the wait), queue its ticket as `short` (testlock.ts holdLock's kind). The rule that a short job runs beside one
  other short job keeps the machine's load bounded.
- **Files:** scripts/premerge.ts, scripts/testlock.ts, tests/premerge.test.ts.
- **Why it helps:** the end of most docs or probe rounds, and every re-run after a partial premerge, stops costing
  half an hour of an agent's time. The risk is a wrong estimate; premerge's own estimate history bounds it.

## 5. The assumptions doc's section form is only learned from a failing test

- **What happened:** I added a "- **Round 57, …:**" bullet under `## combo-window-cooldown`.
  tests/engine-assumptions.test.ts failed: "a line after its readings that isn't one (one item per reading,
  "- `<reading>`: …")". I moved the paragraph into the `shut` item. The error message is clear, so this cost a
  minute, but every agent adding evidence meets it the same way.
- **Cause:** the format is stated once at the top of docs/design/assumptions.md, far from the sections agents edit.
- **Suggestion:** have `efsim assumptions --readers` (or the test's message) print the line to add a round's
  evidence under: "add it as continuation lines of the reading it supports".
- **Files:** packages/cli/src/commands/assumptions.ts (assumptionNotes' error text).
- **Why it helps:** small: one failed test run fewer per round that adds evidence.

## What worked well

- `zmdlogs gates --all` and `--assume` read kept answers after a measure: the shut variant's order line
  (231 → 167) took seconds.
- `npm run measure -- --variant combo-window-cooldown=shut` gave the whole scoreboard, the shut-press counts and
  the hold-outs' aggregates in one queued run.
- `team-ab --variant` gave the reading's team cost on one tree with no code change. This was the deciding number
  for test 128's priority.
- GateRow.icons and BuffReplay.windowHistory made the classes cheap to compute once a replay was in hand.

## Outcome (round 58)

- 1 (A window question over every log means replaying every log behind the lock): done (38b780b, 805b8ef, 8f5a710): `zmdlogs gates --windows-in-cooldown` from the kept gate windows; open-problems "Time gates" item 9 answered with it (agent B).
- 2 (World frames between two replay frames: no helper, and the obvious way is wrong): done (fff9960, 805b8ef): replayclock.ts worldFramesBetween (agent B).
- 3 (A combo skill with no window silently breaks "when is the combo ready?"): done (5994c81): engine windowCombos(kit), read by gatesview and the timing probes (agent B).
- 4 (A docs-only branch waited about 30 minutes for a 58-second premerge): done (99d8f76): premerge queues a hold expected in two minutes or less as a short job (agent A).
- 5 (The assumptions doc's section form is only learned from a failing test): done (ad2970b): `efsim assumptions` ends with where a round's evidence goes (agent B).
