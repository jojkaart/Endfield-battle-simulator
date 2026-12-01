# Kay's pickups and her weapons in the rule runs (2026-12-01)

Task: `kay-pickups` back to `none` (the owner), a pickup detour's cost from Kay's three logs, a pickup as a choice
with a cost (designed, not built), and the owner's follow-ups on her weapons and battle skill in the rule runs; branch
worktree-agent-a504509bacbcff8cd.

## 1. A rule run's per-frame state took a hand-written replay loop

- **What happened:** to count Kay's weapons before each of her battle skills, the time her combo was off cooldown
  with no weapon, and the team's battle skills per operator in the example rule runs, I wrote
  scripts/probes/kay/kay-weapons.ts: `playRules`, then `createContext` / `init` / `apply` over `run.rotation`,
  sampling `advance` every 6 frames between presses. `simulate` returns a `TimelineResult` without the final state
  (no `stacks`, `spGained`, `triggerState`), so the first version (`simulate(...).state`) didn't typecheck, and
  scripts/probes/kay/pickup-value.ts needed the same loop for `spGained`. `PolicyOptions.observer` exists but its
  view is the rules' diagnosis's.
- **Cause:** no exported "replay a rotation and give me the states" helper; each probe re-implements the loop.
- **Suggestion:** an engine export `replayStates(data, scenario, { every?: frames })` returning the final state and,
  optionally, states at the presses / on a grid; or `simulate(…, { keepState: true })` adding `state` to the result.
- **Files:** packages/engine/src/timeline/drivers.ts (simulate), packages/engine/src/core.ts exports.
- **Why it helps:** questions about a stack, a cooldown or SP in a simulated fight become a few lines; no subtle
  differences between hand loops (apply on the advanced state or the pressed one).

## 2. A rule list from a script needs two functions from two packages

- **What happened:** `readRuleList` (CLI, packages/cli/src/rules.ts, not exported from `@efsim/cli`) returns names
  as written; `playRules` threw "Liino has no battle skill" until I found `resolveRuleList` (engine). The probe imports
  `../../../packages/cli/src/rules.ts` by path.
- **Cause:** the CLI's file reader isn't exported, and its result isn't the engine's input.
- **Suggestion:** export a `readRules(file, data, team)` from `@efsim/cli` that validates and resolves; mention it in
  scripts/scratch-template.ts's header next to `loggedSkillInstances`.
- **Files:** packages/cli/src/rules.ts, packages/cli/src/index.ts, scripts/scratch-template.ts.
- **Why it helps:** a rules probe starts in one line, without a path import into another package.

## 3. My own independent scripts queued one behind another on the test lock

- **What happened:** two 32-seed pickup-value runs, a 60 s `efsim search`, two `rules --compare`, then
  snapshots:update: all mine, all queued on one lock, the last waiting over half an hour while single-threaded probes
  ran one at a time.
- **Cause:** with-lock serialises every job; a single-threaded probe holds the whole lock.
- **Suggestion:** a `--kind short`-like lane for single-threaded jobs (`--threads 1`), several running beside each
  other up to the core count, as measure already runs beside long jobs.
- **Files:** scripts/with-lock.ts, scripts/testlock.ts.
- **Why it helps:** independent analyses finish in the time of the longest, not the sum.

## 4. `zmdlogs replay --sp` threw on a Kay log

- **What happened:** `zmdlogs replay fixtures/pending/zmdlogs-af7ca2c6337c.json --sp` failed with "can't go back
  from frame 0 to -30": spLines sampled a pre-fight press's cast frame (−30) after the state at 0. Fixed on the
  branch (frames sampled from 0; tests/sp-view.test.ts). The earlier Kay work had read the view on the other two logs.
- **Cause:** views sample `replay.stateAt` at landing and cast frames without clamping; a negative frame is legal for
  a pre-fight press.
- **Suggestion:** clamp inside `BuffReplay.stateAt` (a frame before 0 is the state at 0), so no view needs to.
- **Files:** packages/logs/src/buffreplay.ts (stateAt).
- **Why it helps:** every view that samples by cast frames works on logs with pre-fight presses.

## 5. A delayed trigger's own `if` is judged at its event, which a kit author can't see

- **What happened:** a rule list pressing Kay's battle skill with one weapon left gained 3.6%; tracing it showed
  every such cast salvaging three naives. Kay's salvage_1–3 have `delay` 3 / 9 / 15 and a trigger-level `if`
  (weapons below 3), which actions.ts runTriggers judges at the cast, while the delayed actions run later on the state
  then ("delayed actions read the state when they run"). The kit's note reads as if each window checks for a weapon.
  Other kits have the same shape (Purrchena's combo listeners and giftboxes, Seraph's crystal heal); I didn't check
  whether those mean event time.
- **Cause:** schemas/kit.schema.json and docs/design don't say when a trigger's `if` is judged relative to `delay`,
  and nothing flags a delayed trigger whose `if` reads a stack or buff its own earlier actions (or the delay) change.
- **Suggestion:** say it in the schema's `if` and `delay` descriptions; a kit-census line (or a kit test) listing
  delayed triggers with a state-reading trigger-level `if`, each confirmed ("at the event") or moved onto its actions.
- **Files:** schemas/kit.schema.json, packages/cli/src/census.ts (or tests/kit-*.test.ts), docs/design/timeline.md.
- **Why it helps:** the next kit author picks the timing on purpose; the existing cases get checked once.

## What worked well

- `zmdlogs control` and `loggedSkillInstances` / `controlSpans` / `replayTimeStops` / `worldMs` made the
  basic-attack gap probe short; `zmdlogs replay --sp --assume kay-pickups=all` gave each waffle's moment.
- `rules --compare` with fresh seeds and the objective across starts answered "hold the battle skill?" in one command.
- team-ab's identity check skipped the unchanged teams.

## Outcome (round 26)

- 1 (A rule run's per-frame state took a hand-written replay loop): done: engine replayStates(data, scenario, { every }) (drivers.ts): the final state, each press's before and after, a grid of states; simulate unchanged (tests/probe-api.test.ts)
- 2 (A rule list from a script needs two functions from two packages): done: `readRules(file, data, team)` (and readRuleList) exported from @efsim/cli; scripts/scratch-template.ts names it
- 3 (My own independent scripts queued one behind another on the test lock): done: `with-lock --kind single`: single-threaded jobs hold the main lane's flock shared, up to SINGLE_SLOTS (the cores but one) at once in queue order; a premerge, a suite or a long job waits for them as for one long job; a short job joins one of them (tests/testlock.test.ts)
- 4 (`zmdlogs replay --sp` threw on a Kay log): done: replayrun.ts runStateAt (BuffReplay.stateAt) gives the first step's state for a frame before it, so no view clamps
- 5 (A delayed trigger's own `if` is judged at its event, which a kit author can't see): closed earlier by the Purrchena round (schemas/kit.schema.json `if`, docs/design/data.md "A delayed trigger's conditions", tests/kit-delayed-conditions.test.ts)
