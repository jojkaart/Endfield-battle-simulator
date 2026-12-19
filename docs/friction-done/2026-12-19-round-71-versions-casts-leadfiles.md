# Round 71 agent E: versions, log refresh, cast fates, lead-files, break phase (2026-12-19)

Task: friction round 71, agent E: seven points on game data versions, the
log refresh for a new operator, the log's cast-event fates, lead-files'
brief lines and SHARED CLI modules, and the Hard 11 break phase in a
simulation (ended by the simulation's own Stagger break). Branch
`worktree-agent-a51089b697024237a`, base d7384bdd.

## 1. A simulation's enemy action can't be timed by the log's clock

- **What happened:** the break phase's start is the log's (the boss AI's
  choice, no rule in the data), so `unaidedScenario` hands it to the
  engine as an enemy action `breakPhase` at the log's frame. An enemy
  action's `at` runs on the enemy clock, which the team's stops hold, so
  the phase opened 0.7–1.9 s after the log's start (8bca 12.71 → 13.40 s,
  c627 12.40 → 13.10 s, c6d8 15.75 → 17.60 s). The revival action has the
  same lag. I found it only by printing the state's `breakPhase` from a
  scratch script (scratch/breaks.ts: `unaidedRun` with `atPress`), and
  left it as it is, noted in open-problems.
- **Cause:** EnemyActionSpec has one clock. CLAUDE.md says an event the
  log times is a replay step and an enemy action is for a simulation, but
  the unaided simulation of a log needs a log-timed event in a
  simulation. Clock holds (TimelineScenario.clockHolds) solved the same
  question for pauses, but nothing does it for an enemy action.
- **Suggestion:** an EnemyActionSpec field `clock: "world"` (default
  `enemy`): advance.ts schedules it at that world frame, earliestStart
  unaffected. unaided.ts sets it for every action whose time comes from
  the fixture (revival, enrage, breakPhase). Before deciding, measure the
  three Hard 11 fights and the revival logs with `zmdlogs unaided
  --against-patch` (each moves by up to 2 s of a ×0.1 or ×1 phase).
- **Files:** packages/engine/src/timeline/state.ts,
  packages/engine/src/timeline/advance.ts, packages/logs/src/unaided.ts,
  tests/damage-factors.test.ts
- **Weight:** 2
- **Why it helps:** a stage fight's simulation then starts the log's
  scripted phases where the log does, and the unaided error on those
  fights stops mixing a timing artefact into the kit's error.

## 2. lint:changed fails on test timeouts under load

- **What happened:** four runs of `npm run lint:changed` this round ended
  `EFSIM-DONE lint-changed fail`. Each FAIL was a timeout of a named test
  (views-replay, views, query, energy-view, unaided) while other
  worktrees' suites ran (load 6–8). Each time I had to read the log to
  tell a timeout from a failure and re-run the files alone with
  `--testTimeout=300000`. They all passed. About 15 minutes over the round.
- **Cause:** lint:changed runs the named test files at the default
  timeout and counts a timeout as a failure. The progress reporter and
  premerge already tell timeouts apart (TIMEOUT, a re-run alone); this
  step doesn't.
- **Suggestion:** lint:changed's named-tests step takes the progress
  reporter's TIMEOUT classification: a file whose only failures are
  timeouts is re-run once alone at `--testTimeout=300000` (as smoke does),
  and the done line counts it as passed when that re-run passes, printing
  the re-run's line.
- **Files:** scripts/lint-changed.ts
- **Why it helps:** a red done line then means a real failure; agents stop
  reading logs to find out.

## 3. Nothing says whether snapshots:update is needed before premerge

- **What happened:** the brief said "`npm run snapshots:update` if
  anything it covers moved". My branch reached the pending logs' check
  (castassembly.ts, entityevents.ts, stage.ts), so I ran it. It waited
  47 minutes in the lock's queue, ran for about 10, and changed nothing
  ("No log's verdicts moved", no file changed). Premerge then printed the
  same accuracy comparison. `test-inputs.ts --log-reach` says a change
  reaches the check, but not whether the snapshots will move.
- **Cause:** whether a snapshot moves is known only after a replay. The
  premerge logs suite compares the snapshots anyway, and the answer
  cache could answer for the pending logs if a measure of this code
  were kept.
- **Suggestion:** `premerge --preflight` says one of three things:
  "snapshots: a kept measure of this code matches them, no update needed";
  "snapshots: no kept measure, premerge's logs suite will tell"; or
  "snapshots: stale (kept measure differs)". It reads the answer cache's
  entries at HEAD's code against tests/snapshots (development logs only;
  a hold-out only as a count). A brief then says "run snapshots:update
  when preflight says stale".
- **Files:** scripts/premerge.ts, scripts/answer-cache.ts
- **Why it helps:** it saves one lock ticket (here about an hour) per
  agent whose change reaches the check but moves nothing.

## 4. The fixture-data rule surfaced only in the full test run

- **What happened:** I changed entityevents.ts `entityEvent` to call a new
  `entityEventKind(data, fx, …)`. tests/fixture-data.test.ts failed:
  every packages/logs function taking the data and a fixture must start
  with `data = fixtureData(data, fx)`. `vitest related` doesn't run it
  (CLAUDE.md says so: it reads source text). I knew the rule but missed it
  in a function I only refactored. One extra test round.
- **Cause:** it is a source-scan rule that `vitest related` can't see.
  `lint:changed` does run source-scan tests by folder, but only in its
  later named-tests step, after the typecheck.
- **Suggestion:** an ESLint rule (or a lint:changed first step, seconds)
  that flags a packages/logs exported function with parameters typed
  `GameData` and a fixture whose first statement isn't `fixtureData`.
  fixture-data.test.ts already has the parser, so it could be the same
  code.
- **Files:** scripts/lint-changed.ts, tests/fixture-data.test.ts (its
  check moved into a shared module under scripts/)
- **Why it helps:** the failure shows up at edit time with the line to
  fix, rather than in a long run.

## What worked well

- `node scripts/edit.ts` with its `--dry-run`, and the for-the-lead flow
  (premerge's preflight checks that the blocks still apply).
- `node scripts/lead-files.ts --record state:<field>` named every file a
  new TimelineState field passes through; statekey.ts's test told me the
  STATE_KEY rule was missing at once.
- `zmdlogs unaided <fixtures> --kept-from <base> --json` gave the "before"
  numbers without a replay.
- `npm run smoke -- --examples` (seconds) for "no example total moved".

## Outcome (round 72)

- 1 (A simulation's enemy action can't be timed by the log's clock): done (66a48b9d): agent D: a log-timed enemy action: the unaided run's revival and break phase at the log's frames. Hard 11's remaining gap is the simulation's missing Stagger break (docs/open-problems.md "The unaided simulation of the logs" item 1).
- 2 (lint:changed fails on test timeouts under load): done (4c8ef040, a5feee54): agent A: lint:changed re-runs a timeout-only test file alone, a pass there a pass (one theme with the round-71-guard-registries point 1).
- 3 (Nothing says whether snapshots:update is needed before premerge): done (bdba62e8): agent B: `premerge --preflight` says whether snapshots:update is due.
- 4 (The fixture-data rule surfaced only in the full test run): done (43aebe3d): agent A: lint:changed runs the fixture-data scan first, in milliseconds.
