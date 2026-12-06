## 2026-12-06: Round 56 agent B: engine records and views

Goal: friction round 56, agent B's eight points (base ab276f8): engine records, the readings' reach and the log
views. No number was to move.

Done, a commit each:

- EngineAssumption.simulationOnly: combo-queue is marked. tests/assumption-readers.test.ts fails when a log's whole
  check reads such a reading. The test uses e82d, 0.8 s; the brief's c77c took 85 s.
- The search's key rules (STATE_KEY, SCHEDULED_KEY, BUFF_KEY) moved from planning/search.ts to timeline/statekey.ts,
  beside their records. `lead-files --record scheduled` names them for a Pending* or ActiveBuff field.
- `gates --openers`: a refusal names the sibling trigger that took the same event at the same frame. This uses a new
  engine record, TimelineState.triggerFirings (WatchedFiring), recorded only for watched triggers.
- docs/design/timeline.md has a table of which landing phases read only the first target. tests/target-statuses.test.ts
  pins it with a synthetic two-target run. Those phases go to the backlog's accuracy list; fixing them would move
  verdicts, so they were left.
- TAILCUT says when a cut whiffs (BuffReplay.tailCuts `whiff`, decision detail `whiff`).
- `stack --at-cast` prints `{path: …}` when the cast's consumer of the stack sits on a part its jumps skip.
- BuffReplay.kitWindows takes a KitBuffKey and throws on an id without its owner.
- BuffTrace.cause (replayrecord.ts StepCause): gatingview.ts stepKind switches on it instead of a regex on the
  printed words.

Checks: smoke passed and team-ab printed "the same" after the record points. Identity at the end: 0 of 100
development logs differ, hold-outs 0 of 29, compiled data the same. snapshots:update: "No log's verdicts moved".

Problems:

- split-module.ts refuses a target in another directory, so the statekey.ts move was done by hand.
- CLAUDE.md cites "planning/search.ts STATE_KEY", so doc-links fails on this branch. The lead fixes that line at merge.

Both are in docs/friction/2026-12-06-round-56-engine-records.md.
