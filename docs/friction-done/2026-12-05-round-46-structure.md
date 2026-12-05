# Friction round 46, structure (2026-12-05)

Task: agent B of improvement round 46: landHit's phases, the stage / enginecheck cycle, a log-timed event's home,
the Si boss's level script, the import's promotion at a cap level, the bias's assumed matches, placement record
versions, `beside: true`, and the cooldowns' setter; branch of worktree agent-ad5b49ff6f1eea50c.

## 1. Nothing records what set a skill's ready frame

- **What happened:** to make `zmdlogs cooldowns` and the COOLDOWN lines name the step that last set a ready frame
  (the round-45-time-gates report point 3), I first read the `window:<operator>` trace (replayrecord.ts
  WindowTrace.ready), but its step words lump the advance since the last sample with the step itself ("at cast
  chr_0036_jsspsi_combo_skill" for a change made by a hold, a trigger on a landing before it, or the cast), and a
  change at "the log's calm hit" names no cause. cooldownsview.ts cooldownSetters had to re-derive it: TimelineState
  read a frame either side of every made cast and landing, the stretches between halved, another operator's stop
  start checked to tell a slow-down's few frames from a trigger (6a02: every teammate's combo moves the others'
  combo ready frames 0.1–0.3 s sooner), and still "a trigger's cooldown action, or its stop" for a cast. About an
  hour, and a heuristic (SET_SLACK, the 3-frame Stagger-end tolerance) where the engine knows the answer.
- **Cause:** TimelineState.readyAt is a bare map; the writers (resources.ts castCooldowns, actions.ts `cooldown`,
  rebaseCooldowns, clock.ts holds) leave no source, unlike SP and energy (TimelineState.spGained, energyGained).
- **Suggestion:** a record beside readyAt, `readySet: Record<skillId, { frame, source }>` (source: `cast <skill>`,
  `group <skill>`, `trigger <owner:id>`, `rebase <buff>`), written only by castCooldowns and the `cooldown` action
  (holds and rebases keep it), recorded like spGained (record only, never read by the timeline: planning's
  STATE_KEY rule leaves it out). cooldownSetters then reads it and keeps the halving only for the hold check.
- **Files:** packages/engine/src/timeline/state.ts, resources.ts, actions.ts, packages/engine/src/planning/search.ts
  (STATE_KEY), packages/logs/src/cooldownsview.ts, decisionsview.ts.
- **Why it helps:** a cooldown lead (Kay's early combos, Rossi's combo-3 trigger) reads its cause in one line, and
  the view stops guessing; cost: one more state field the search must ignore.

## 2. A COOLDOWN record's "set" isn't what the cast set

- **What happened:** after the setter worked, `zmdlogs decisions --all --kind COOLDOWN` still read "holds alone"
  for 6271's Kay (88.00 s, 103.40 s), Tangtang (91.80 s) and Arcane (94.87 s): their last cast "set 6.00 s" by
  EarlyCast.last.cooldownFrames, while the state right after it was ready 2.54 s later (a cut at the cast's own
  step), so the line's "readyAt −3.43 s from it since" was a difference to a cooldown the replay never ran. I added
  a fallback that reads the state after the last cast (decisionsview.ts, "its last cast's own step").
- **Cause:** replayrun.ts cooldownEarly fills `last.cooldownFrames` from skillCosts at the cast, not from the
  ready frame its step left.
- **Suggestion:** EarlyCast.last gains `readyAfter` (TimelineState.readyAt right after the cast's step), and the
  COOLDOWN line computes its "moved" from it; skillCosts' value stays as `cooldownFrames` for the kit's table.
- **Files:** packages/logs/src/replayrun.ts (cooldownEarly, EarlyCast), packages/logs/src/decisionsview.ts.
- **Why it helps:** a COOLDOWN line's numbers add up; the fallback goes.

## 3. A worktree's added data glob is pruned by the main checkout's next fetch

- **What happened:** the level-script point adds `LevelScriptData: ["dung02_bdg007/*"]` to tables.json. A
  worktree's fetch-data never touches the main checkout's data/, so I added `fetch-data --union` (main's and the
  worktree's lists into main's data/ and pins). Hours later tests/level-script.test.ts failed ("not fetched"): the
  session-start hook after a context summary had run the main checkout's plain fetch-data, whose `sparse-checkout
  set` with main's tables.json dropped the four files. A second `--union` (local blobs, no network) put them back.
- **Cause:** the main checkout's data/ is shared by every worktree, but its sparse paths follow main's tables.json
  alone; any plain fetch there (a hook, another agent) undoes a worktree's union until the branch merges.
- **Suggestion:** fetch-data's plain run in the main checkout keeps the sparse paths of every live worktree's
  tables.json (`git worktree list`, each one's packages/data/tables.json read through tablesUnion), so a union
  survives until its worktree is removed; or it only ever adds paths and `--prune` removes.
- **Files:** scripts/fetch-data.ts, tests/fetch-data.test.ts.
- **Why it helps:** a data glob's tests stay green between its commit and its merge; a hook can't silently fail a
  premerge.

## 4. A foreground `zmdlogs decisions --all` sat two minutes in the lock's queue

- **What happened:** to check the new COOLDOWN wording I ran `zmdlogs decisions --all --kind COOLDOWN` in the
  foreground; it waited behind my own identity run in the test lock (viewlock.ts) and the Bash call timed out
  after 120 s, moved to the background on its own.
- **Cause:** CLAUDE.md says such a view takes the lock and runs in background mode, but nothing stops the
  foreground form; the bash guard checks shapes, not lock-takers.
- **Suggestion:** scripts/bash-guard.ts refuses a foreground `efsim zmdlogs <replaying view> … --all` (or more than
  ten fixtures) with the background form in its reason, as it refuses other shapes.
- **Files:** scripts/bash-guard.ts, tests/edit-guard.test.ts.
- **Why it helps:** saves a timed-out call and a stray background job.

## What worked well

- identity.ts with `--kit-readings changed`: the beside change's "only Si's kit differs, 0 of 100 replays, her
  reading the same in 48 logs" in one run; split-module.ts for the logtimes.ts move.
- fakeReplay's "not faked" error named the three members cooldownSetters reads.
- measure's `--variant-patch` with the bias lines: the leave-out's effect, verdicts unchanged, in one run.

## Outcome (round 48)

- 1 (Nothing records what set a skill's ready frame): done (ef1f565): agent B; TimelineState.readySets (frame,
  operator, skill, from, to, source) written at each writer (castCooldowns, a trigger's `cooldown` action,
  rebaseCooldowns, the level script's reset), left out of planning's STATE_KEY; cooldownsview.ts cooldownSetters reads
  it instead of guessing (6a02's Si combo set by her ultimate_effects trigger).
- 2 (A COOLDOWN record's "set" isn't what the cast set): done (ef1f565): agent B; EarlyCast.last.readyAfter is the
  ready frame the last cast's step left, so a COOLDOWN line's numbers add up (6271's Kay), the fallback gone.
- 3 (A worktree's added data glob is pruned by the main checkout's next fetch): done (ddfa2c4): agent A;
  fetch-data.ts's plain run in the main checkout takes the union of its tables.json globs and every live worktree's
  (liveWorktreeTables, withWorktreeTables), saying which it keeps; `--prune` drops them; the node types stay the main
  checkout's own. data/README.md says it.
- 4 (A foreground `zmdlogs decisions --all` sat two minutes in the lock's queue): done (d1f3a73): agent A; the bash
  guard refuses a foreground zmdlogs view that takes the test lock (`--all` or more than ten fixtures on a REPLAYING
  view, viewlock.ts viewLockKind), with the background form; the hook reads tool_input.run_in_background.
