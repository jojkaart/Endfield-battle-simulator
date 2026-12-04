# Round 43: cast lengths and time gates (2026-12-04)

Task: build a per-operator measure of the kits' time gates (cast lock, chain steps, cooldowns, combo windows) over
the development logs, rank the gaps by what they change in a simulated rotation, and fix the ones the data explains
(branch worktree-agent-af65d943237c348d3, base 7a4a1cb).

## 1. The lock a press met is no one function: the view rebuilt it from states and a shim context

- **What happened:** `zmdlogs gates` needs, per logged press, the frame the operator's previous cast let that skill
  start. timing.ts has `startGateWords(ctx, state, operator, skill, frame)`, but it reads one state: the previous
  cast's action as it stands at that frame, so a jump the cast takes later (Laevatain's battle skill, 37 → 215) or
  a hold that shifts it moves the answer. gatesview.ts lockOf re-reads the gate at `stateAt(min(gate, press) − 1)`
  up to six rounds while the action's frame or skip count changed; the first version stopped too early (f879's
  attack 4 read 2.50 s early), and a jump taken only after the press is still not foreseen. It also had to build a
  shim TimelineContext (`{ data, kits, scenario: { options: { assume } } }`) because BuffReplay exposes no context,
  and to know which fields startGateWords happens to read. About two hours, most of it on lockOf.
- **Cause:** the engine decides a start forward (earliestStart walks the current state); nothing answers "as of the
  cast's planned path, when does its lock on skill X end", which the planned jumps in `scheduled` already hold.
- **Suggestion:** a timing.ts export `lockOnSkill(ctx, state, operator, skillId)` that reads the current action's
  planned jumps and ends from `state.scheduled` (castJumps' PendingJump list) to give the lock's frame on the path
  the cast will take, and a BuffReplay method `gateAt(operator, skillId, frame)` that calls it with the replay's own
  context (no shim). gatesview.ts lockOf then shrinks to one call.
- **Files:** packages/engine/src/timeline/timing.ts, packages/logs/src/buffreplay.ts, packages/logs/src/gatesview.ts.
- **Why it helps:** any view that asks "was this press early" (gates, INSIDE lines, COOLDOWN) reads one rule; a
  context field startGateWords starts reading can't silently break the shim.

## 2. A JUMPDROP line doesn't say whether the jump was ever reachable

- **What happened:** the gates flagged Wulfgard's battle skill (c779, 4e36, 8915) as locked to 2.40 s after "a cast
  whose jump the replay dropped". The JUMPDROP line named the plain path's 117 → 247 jump and the extra shot in the
  part it skips; that the cast had already planned the Combusted path's 31 → 118 jump, past which 117 is never
  reached, took reading the SkillData tree (`gamedata tree … | grep JumpToAction`) and the kit's `jumps`. The fix
  (drivers.ts replayCast: jumps in frame order, one inside an earlier kept jump's skipped part left out) was small;
  finding it was not.
- **Cause:** the decisions record a dropped jump alone, not the cast's planned path (its other jumps, taken or not).
- **Suggestion:** a JUMPDROP / BOTHPATHS line names the cast's other planned jumps ("path: 31 → 118 taken") from
  the same `opts.dropped` call (drivers.ts passes the planned jumps; decisionsview.ts prints them).
- **Files:** packages/engine/src/timeline/drivers.ts, packages/logs/src/decisionsview.ts.
- **Why it helps:** a dropped jump inside another path reads as such at once; the next spurious class would show
  in `zmdlogs decisions --kind JUMPDROP` without a SkillData dig.

## 3. A per-operator view over every log replays everything again, though measure just did

- **What happened:** the full ranking (`node scratch/gates.ts`, every development log through gateRows) ran 25
  minutes under the lock (single kind), right after a measure that had replayed the same logs at nearly the same
  code and kept only the per-group counts (the `gates` describing extra). A code change meanwhile meant choosing
  between stale rows and another 25 minutes.
- **Cause:** a describing extra writes counts into the measure's entries; the rows it computed are thrown away, so
  a view over them can't read a measure's tree.
- **Suggestion:** let a describing extra keep its rows in the measure tree (scratch/measure/<time>/extras/<name>/
  <log>.json, development logs only), and give such views `--from-measure <dir>` (gates first: `zmdlogs gates --all
  --from-measure scratch/measure/<time>`), refusing a tree whose code isn't the working tree's.
- **Files:** scripts/measure-worker.ts, scripts/measure.ts, packages/cli/src/commands/zmdlogs/gates.ts.
- **Why it helps:** the per-operator table of a just-measured change costs seconds instead of a second replay of
  every log; the hold-outs stay counts (the rows written only for development logs).

## 4. A measure-worker.ts change fails premerge on a hash nothing earlier checks

- **What happened:** adding the `gates` describing extra to scripts/measure-worker.ts passed `npm run
  lint:changed`, the touched test files (measure, holdout-blindness, decisions, gates-view) and smoke, then failed
  premerge 36 minutes in on tests/answer-cache.test.ts ("set WORKER_BLOB to …" in scripts/measure-format.ts): a
  one-line fix, and a second premerge queued behind other agents' runs.
- **Cause:** lint:changed runs extra tests for registries, BuffReplay and kit files, not for measure-worker.ts;
  `test-inputs.ts --related` lists answer-cache among 280 files, so it doesn't stand out.
- **Suggestion:** lint:changed runs tests/answer-cache.test.ts when scripts/measure-worker.ts changed (as it runs
  the registries' tests when a registry changed), so the WORKER_BLOB line comes back in seconds.
- **Files:** scripts/lint-changed.ts, tests/answer-cache.test.ts.
- **Why it helps:** a describing extra is the round-by-round pattern; its one mandatory paperwork step is caught
  before the premerge queue instead of after.

## What worked well

- `efsim kit <op>` prints each combo's slow-down and its hold in world frames: the 11.8-frame match for Laevatain
  took one command.
- Measure's describing extras (whiffLines as the template) made the "Time gates" line, its hold-out aggregate and
  its test an hour's work; tests/holdout-blindness.test.ts named the printer to register.
- `node scripts/tried.ts new <slug> --commits <base>..<ref> -- <files>` kept the dropped rule from a WIP commit
  without touching the tree.

## Outcome (round 44)

- 1 (The lock a press met is no one function: the view rebuilt it from states and a shim context): done (f258eef,
  2d68e27): agent B: timing.ts plannedAction / lockOnSkill and BuffReplay.gateAt; gatesview.ts lockOf goes through
  gateAt, no shim context. A side effect: some gates lines and measure's describing "gates" counts moved (4e36
  Ardelia −1.80 → −0.80 s).
- 2 (A JUMPDROP line doesn't say whether the jump was ever reachable): done (305d5b3, 2d68e27): agent B: JumpDrop.path,
  printed on JUMPDROP and BOTHPATHS lines.
- 3 (A per-operator view over every log replays everything again, though measure just did): done (ffd3564): measure's
  worker keeps each development log's gate rows (MeasureAnswer.records); `zmdlogs gates` reads them from the answer
  cache, not a measure tree (so no "code isn't the working tree's" check is needed: the cache is keyed by code), and
  replays only the rest (`--fresh`: all). The combo windows need a traced replay, so they come from the replayed
  logs only, a closing line says so (docs/friction/2026-12-04-round-44-tools.md point 2).
- 4 (A measure-worker.ts change fails premerge on a hash nothing earlier checks): done (41b6659): lint:changed runs
  tests/answer-cache.test.ts's WORKER_BLOB check when scripts/measure-worker.ts or measure-format.ts changed.
