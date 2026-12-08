# Round 60 agent A: measure's kept records (2026-12-07)

Task: agent A of friction improvement round 60 (base b4e3b2b): what measure keeps and what the views read back
without a replay (decisions' kept lines, the presses with an older icon up, the kept-at commit hint, the `--all`
clause, the variant label, the time-gate counters' table) and the totals-only measure's seam. Branch
`worktree-agent-acebc95ca99fa15fc`.

## 1. Two module instances of @efsim/logs can't share a GameData, which the totals-only worker needs

- **What happened:** to see whether a totals-only variant can skip its replay, I wrote
  scripts/probes/totals/cross-tree-entry.ts: this tree's composeCheck, then an at-commit copy's (LEAVING_EDGE_MS ×4)
  entryOfCheck on that check. The first run threw in the copy's fixtureData: "zmdlogs-3aa6ab93bad4 is a game 1.6 log,
  but the data given is derived by hand from game 1.7's". The copy's fixtureData keeps its own registry of the
  GameData objects its @efsim/data made, so the plain tree's data reads as hand-derived. Passing the copy's own
  loadGameData() fixed it, and then the cross entry equalled the variant's own on 3aa6, 9c6e (moved), e82d and 40d9,
  in 0.01–1.0 s against 0.3–18 s for the variant's full entry.
- **Cause:** fixtureData's "derived by hand" check identifies the data by object identity in its own module instance.
  The worker loads one tree per thread, so this never came up; a totals job loads two trees in one thread.
- **Suggestion:** the totals job (the carried part of the backlog-after-round-58 point 2) loads the variant tree's
  @efsim/data beside its @efsim/logs and passes its own `loadGameData()` as `raw` to its entryOfCheck (the check's
  `data` stays the plain tree's, which the probe shows works). Document it at entryOfCheck. Then the job kind
  (JOB_KINDS `totals`, its JOB_FORMATS entry keyed by both trees' code), the safety check (the variant diff touches
  only functions entryOfCheck reaches and the replay doesn't: a lead-files style function diff of enginecheck.ts,
  logcheck.ts, bias.ts, onesided.ts) and measure.ts's routing of a `--set` / `--variant-patch` variant to it.
- **Files:** scripts/measure-worker.ts, scripts/measure-jobs/ (a totals job), scripts/measure.ts,
  packages/logs/src/answercache.ts (JOB_FORMATS), packages/logs/src/snapshotentry.ts (entryOfCheck's doc),
  tests/answer-cache.test.ts, tests/measure.test.ts.
- **Weight:** 6
- **Why it helps:** a totals rule's variant over every log becomes one replay per log for all its variants, about
  a tenth of the time; the probe already shows the result is the variant's own.

## 2. Two definitions of "an icon up": the engine's queue and combo-order.ts's

- **What happened:** to make measure count the presses with an older icon up from the kept gate rows, I compared
  GateRow.icons with combo-order.ts on 4bfc: 20 presses against 15. The 5 extra were older windows a press had
  already run in (combo-window-press `kept`): engine queueFrame counts such a window as an icon once its combo is
  ready, while combo-order.ts filters it out (`!pressedBefore`). I added the class `pressed` so the two counts
  reconcile (kept n − pressed = combo-order's), checked on 79cc, 4bfc and 1d91. Over every development log they
  still differ: the kept rows give 240, 37 `pressed`, 203 classed (73 slow-down, 73 cooldown, 57 other); the probe's
  `--fresh` gives 230 (80, 85, 65). Rossi's 9 "opened inside its cooldown" are the probe's alone: it reads an
  operator's ready frame as the least of all its combos', the engine's queueFrame by the window's own skills.
- **Cause:** combo-order.ts (round 51) and the engine's iconQueue (round 55) each define the queue; nothing says
  which is the game's for a window a press left open. open-problems "Time gates" item 9 quotes combo-order's 235.
- **Suggestion:** decide whether an older window a press already ran in is an icon the game shows (in-game test or
  the logs: a press with only such an older icon up, under `queue`, would have fired the older combo), write it in
  docs/design/assumptions.md under combo-window-press, and make combo-order.ts and the engine agree (or name the
  difference in the counters table); likewise the ready frame of an own-skill window (Rossi's combo 3).
- **Files:** docs/design/assumptions.md, docs/open-problems.md ("Time gates" item 9), docs/in-game-tests.md,
  packages/engine/src/timeline/timing.ts (queueFrame) or scripts/probes/timing/combo-order.ts.
- **Why it helps:** the order counters stop disagreeing by a class nobody chose.

## 3. measure's section printers take their labels as a growing list of optional positional parameters

- **What happened:** naming the variant in measure's headings ("→ variant 1 (…)" in place of "→ measured") meant
  adding `afterLabel` to eight printers (sharesLines, kindLines, biasLines, whiffLines, gatesLines, shutPressLines,
  leftOutLines, rerolledLines) and their eight calls, each after a different tail (`stage` in kindLines, `snaps` in
  biasLines, `names` in shutPressLines), and my first edits file overlapped two of its own patterns. Each call
  repeats `plain ? field(…#plain) : baseTree ? field(baseTree) : undefined, plain ? "the plain tree" : baseTree ? …`.
- **Cause:** measure.ts (3600 lines) passes a section's sides as positional arguments, one more per round.
- **Suggestion:** one `Sides<T>` record per section call (`{ after, before?, beforeLabel?, afterLabel, split }`),
  built once per variant in measure.ts's report loop (`sidesOf(field)`), which each printer takes; the tests build it
  with a helper.
- **Files:** scripts/measure.ts (the printers and their calls), tests/measure.test.ts,
  tests/holdout-blindness.test.ts.
- **Why it helps:** a new describing line or label is one field, not eight signatures.

## What worked well

- measure's records (MeasuredRecords) as a describing extra: a new record (`decisions`) needed no format bump,
  answer-cache.test.ts named the blob to set, and keptRecords already treated an answer without it as missing.
- test-inputs.ts `--related` named the two test files to run first for each change; holdout-blindness.test.ts
  caught both new measure exports.
- at-commit `--patch` made the cross-tree probe a two-command experiment.

## Outcome (round 62)

- 1 (Two module instances of @efsim/logs can't share a GameData, which the totals-only worker needs): done (71af6ce) but the queue-time estimates of a totals-routed variant (carried: 2026-12-08-backlog-after-round-62.md point 2): agent A: measure: a totals-only variant's entries from the plain tree's check (the totals job)
- 2 (Two definitions of "an icon up": the engine's queue and combo-order.ts's): done (5087fd9): agent D: combo-order: count icons by the engine's queue in --fresh too
- 3 (measure's section printers take their labels as a growing list of optional positional parameters): done (152d000): agent A: measure: each summary section's sides as one record (Sides); offsetLines keeps its positional arguments, since scripts/snapshots.ts calls it
