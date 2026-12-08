# The unaided simulation of the logs (2026-12-08)

Task: round 65, agent A: build a measure that plays every development
log's presses as a simulation (the engine's gates, resources and buffs,
each press no earlier than its logged frame), rank the simulation's own
error by cause and fix what the logs prove. Branch
`worktree-agent-acd6e9674aee09d83`; it became `efsim zmdlogs unaided`.

## 1. A locked view's run keeps the code it loaded at queue time, and has no --repoint

- **What happened:** `npm run -s efsim -- zmdlogs unaided --all --json`
  takes the test lock itself (viewlock.ts, `single`), so it ran in the
  background and waited 45–70 min in the queue each time. Three times a
  fix found during the wait (the attack input's step, the check's window
  opener, rolled crits) meant TaskStop and queueing again at the back,
  because the process had already imported the tree's TypeScript before
  it reached the lock. The final run started about three hours after the
  first queueing; one run of the view itself takes about 15 min.
- **Cause:** the CLI imports every package at start, and viewlock.ts
  takes the lock inside the view's `run`, after the import. measure has
  `--repoint` (point the waiting ticket at the tree now, its place kept)
  and `--live`; a zmdlogs view has neither, and with-lock's "reads the
  tree when its turn comes" doesn't apply because the view takes its own
  ticket (wrapping it in with-lock queues twice, or needs
  `EFSIM_NO_TEST_LOCK=1` inside, which nothing documents).
- **Suggestion:** give a locked zmdlogs view the same choice as measure:
  either a `--live` mode in which packages/cli's zmdlogs dispatch takes
  the view's lock first and then imports the view module dynamically (so
  the code is the tree's when its turn comes), or a `--repoint`-like
  file the waiting process polls, re-spawning itself on the tree when its
  turn comes. At least: `node scripts/with-lock.ts --name <job> npm run
  -s efsim -- zmdlogs <view> --all` should work as one ticket (the inner
  view seeing it already holds the lock), and CLAUDE.md's "Long runs"
  should say so.
- **Files:** packages/cli/src/commands/zmdlogs.ts, packages/cli/src/viewlock.ts, scripts/with-lock.ts, scripts/testlock.ts
- **Why it helps:** a view's development is edit, run on every log, look,
  edit; each restart cost this round an hour of queue. Risk: a live
  import must refuse a tree that doesn't typecheck rather than fail
  midway.

## 2. Expected crits silently switch off every crit-triggered effect

- **What happened:** the brief said "expected crits", so the unaided
  scenario set `crit: "expected"`. Yvonne's per-hit damage in 5082 came
  out ×1.5 below the log's even on her first bomb, before anything had
  cascaded; comparing the landing's zones with the check's (a scratch
  script, `zmdlogs hits --json`) showed her five MI Security ATK layers
  missing. Only then did I find the comment in events.ts ("with expected
  crits no hit counts as one: crit effects need rolled crits") and
  planning/search.ts `searchCritMode`, which every search applies. The
  first ten-log aggregate (−64%) was partly this artifact.
- **Cause:** the rule lives in a planning function; createContext and
  the scenario type accept `expected` with crit triggers in the team
  without a word, so every new scenario builder outside planning/
  (a view, a probe, a test) can fall into it.
- **Suggestion:** move the decision into the core: a
  `simulationCritMode(data, scenario)` in the timeline façade (search.ts
  re-exporting it), and have createContext record a context note (or the
  CLI views print one line) when `crit: "expected"` meets a non-empty
  critTriggers list. A CLAUDE.md line under Correctness: "a simulation's
  crit mode is simulationCritMode's: expected crits build no
  crit-triggered layers".
- **Files:** packages/engine/src/planning/search.ts, packages/engine/src/timeline/context.ts, packages/engine/src/timeline.ts, CLAUDE.md
- **Why it helps:** a crit-triggered gear set (MI Security), Wolven Blood
  and similar layers are kit values a simulation must read; one wrong
  default makes every number of a new tool wrong in a way that looks
  like a kit error. Cost: none for searches (same answer).

## 3. No core function says which skill the attack input casts now

- **What happened:** the logged basic presses are the replay's placed
  skills (attack3, ult_attack3_2, floating_attack4); in the simulation
  the chain had moved on or a buff mapped the input (Yvonne's talent 1),
  and earliestStart refused the logged step ("the basic-attack input is
  attack5 while a buff maps it", "the chain isn't at it"). I rebuilt the
  button's answer from buttons.ts `nextBasics` plus an earliestStart per
  candidate, filtering spec 1 by hand; replayrun.ts replayedSkill has its
  own version of the same rule, and the rule driver a third
  (planning/search.ts nextBasicAttack).
- **Cause:** the skill buttons have `buttonShows` / `buttonSkill` in
  buttons.ts, but the attack input, the most pressed button, has only the
  candidate list.
- **Suggestion:** `attackInputSkill(ctx, state, operator, frame)` in
  timeline/buttons.ts: the step the basic-attack input casts at a frame
  (a mapped skill, the chain's open step, else a chain head; never a
  finisher unless asked), used by the unaided view, replayrun.ts
  replayedSkill's basic branch and nextBasicAttack.
- **Files:** packages/engine/src/timeline/buttons.ts, packages/engine/src/timeline.ts, packages/logs/src/unaided.ts, packages/logs/src/replayrun.ts, packages/engine/src/planning/search.ts
- **Weight:** 2
- **Why it helps:** one rule for "what does pressing attack do now",
  tested once; three call sites that can drift apart today.

## 4. A simulated landing beside the check's landing for the same hit takes a scratch script

- **What happened:** to see why a simulated hit was low I wrote
  scratch/hitsdiag.ts (the unaided landings and the logged hits of one
  operator in time order), scratch/zones.ts (one landing's zones and
  modifiers) and scratch/byskill.ts (damage by skill, both sides), and
  read the check's side from `zmdlogs hits <fx> --json | jq '.landing'`.
  Lining the two up (which modifier the simulation lacks) was by eye.
  `zmdlogs which` names `zmdlogs check --simulate` (each hit against its
  landing) and `hits`, neither of which gives the check's landing and an
  independent simulation's landing for the same logged hit side by side.
- **Cause:** the views compare the log with the check's replay; nothing
  compares two engine runs of one fight landing by landing.
- **Suggestion:** `zmdlogs unaided <fixture> --hits [--operator <op>]
  [--from s --to s]`: per logged hit the check's landing and the unaided
  run's nearest landing of the same skill and hit (frame, value, zones),
  then the modifiers only one side has (the same differences block as
  `hits --against`).
- **Files:** packages/logs/src/unaided.ts, packages/cli/src/commands/zmdlogs/unaided.ts, packages/logs/src/hitexport.ts
- **Weight:** 2
- **Why it helps:** the unaided error is a cascade of missing team buffs
  and statuses (docs/open-problems.md, round 65); naming the missing
  modifier per hit is the step every next diagnosis starts with.

## What worked well

- `measuredRecords("bias", …, { keptFrom })` and `keptElsewhere`: the
  log check's per-operator bias beside the new numbers with no replay.
- BuffReplay.windowHistory with windowhistory.ts `stretchAt` /
  `openerWords`: what opened the check's window for each held combo took
  ten lines.
- `zmdlogs resources --all --kept-from <ref>` answered "does the check
  lack energy too?" in seconds.
- The registry tests (fixture-data, landing-value-readers, doc-links)
  caught three rule breaks in the new module at lint:changed time, each
  with the fix in its message.

## Outcome (round 66)

- 1 (A locked view's run keeps the code it loaded at queue time, and has no --repoint): done as docs (9cea2da): agent A: the cause didn't reproduce, a locked view is a new process at its turn and reads the tree then; viewlock says so
- 2 (Expected crits silently switch off every crit-triggered effect): done (deb21c3): agent D: simulationCritMode in the core; an expected-crits fight names the crit triggers it mutes
- 3 (No core function says which skill the attack input casts now): done (b7488bc, 373190a, 0cdfa19): agent D: buttons.ts attackInputSkill, the step the basic-attack input casts now, read by replayrun.ts replayedSkill (by chainSteps) and unaided.ts's judge
- 4 (A simulated landing beside the check's landing for the same hit takes a scratch script): done (e02ffad): agent C: `zmdlogs unaided --hits` puts a hit's check landing beside the unaided run's
