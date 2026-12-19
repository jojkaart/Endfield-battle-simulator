# The player model and the gear loop (2026-12-19)

Task: round 71 agent G, a feature for the owner: a casual-player model
for the rule driver (delays by cue class, calibrated from the logs), gear
candidates per slot from the whole game, and `efsim gear-loop` (gear and
rules in turn until they settle), run on the owner's two teams. Branch
`worktree-agent-a379a3424c673a410`.

## 1. A new play option had to be threaded through every search by hand

- **What happened:** the player profile is one field of the rule
  driver's options (engine PolicyOptions.player). To reach it from the
  commands it went into packages/cli/src/diagnose.ts (PlaySettings,
  DiagnoseOptions, playSettings, seedJobs' options), gearrules.ts
  (RuleGearOptions and its playSettings call), guided.ts (GuidedOptions
  and both of its playSettings calls: guidedSearch and compareGuided,
  whose literal I first missed, so a compared list would have played
  under `tight` while its search played `casual`), gearloop.ts and three
  command modules. guided.ts was another agent's file, so the change
  waited for that agent's merge and was kept meanwhile as a diff in
  scratch/ (reapplied with `git apply --3way` after the merge).
- **Cause:** every search builds its play settings from a hand-written
  spread of the same fields (`...(o.seconds !== undefined ? { seconds:
  o.seconds } : {}), ...(o.reaction …), ...(o.workers …)`), once per call
  site; nothing types "the options a rule run is played under" as one
  record, so a new one compiles fine where it is forgotten.
- **Suggestion:** a `PlayOptions` interface in diagnose.ts (seconds,
  reaction, workers, player, and the next such option) that
  DiagnoseOptions, RuleGearOptions and GuidedOptions extend, and a
  `playOptionsOf(o: PlayOptions): PlayOptions` picker that every
  playSettings call takes (`playSettings(data, scenario, playOptionsOf(o))`);
  a test that greps packages/cli/src for `playSettings(` calls whose third
  argument isn't `playOptionsOf(…)` (as tests/assumption-readers.test.ts
  does for readings).
- **Files:** packages/cli/src/diagnose.ts, packages/cli/src/guided.ts,
  packages/cli/src/gearrules.ts, packages/cli/src/gearloop.ts,
  tests/play-options.test.ts (new)
- **Why it helps:** the next driver option (a dodge model, a
  per-operator profile) is one field in one place, and a search that
  forgets it can't compile or pass; it also takes a shared file out of
  the next feature's coordination.

## 2. A short CPU job waits an hour behind premerges

- **What happened:** each gear job of this task ran 6–20 min on 3
  workers, but waited 33–63 min in the test lock's queue behind other
  worktrees' premerge suites (`with-lock --workers 3`: the 6-min
  `gear --rules` run waited 63 min, the two gear-loop runs 33 and 42
  min). The calibration probe (one thread, about 15 min) also waited about
  an hour. Only the smoke run (`--kind single --expect 4`) got the side
  lane at once.
- **Cause:** the side lane takes only one-thread jobs expected under
  10 min (with-lock `--kind single --expect`); a 3-worker job of a few
  minutes queues as a long job behind every premerge, whatever its
  length.
- **Suggestion:** let a multi-worker job with an `--expect` under 10 min
  run in the side lane when the machine's free cores cover its
  `--workers` beside the running long job (scripts/lockqueue.ts, the
  side-lane admission; testlock.ts), or say in `with-lock --status` how
  long a job of that size would wait as `--workers 1` instead, so an
  agent can choose. Not tried: it changes the queue's model, which the
  lock's owners should weigh.
- **Files:** scripts/lockqueue.ts, scripts/testlock.ts, scripts/with-lock.ts
- **Weight:** 2
- **Why it helps:** a feature agent's runs are mostly a few minutes of
  CPU; this task's elapsed time was about two thirds queue. Risk: more
  load beside a premerge slows its suites.

## 3. No view gives a logged press's earliest possible start by gate

- **What happened:** to calibrate the player's delays I needed, per
  logged press, how long after the engine would first have allowed it the
  player pressed, and what had held it (window, SP, energy, Stagger, a kit
  condition). `zmdlogs which` pointed at gates, cooldowns and
  unused-windows, which give slack per cast pair or per window stretch,
  not this; I wrote scripts/probes/player/reaction-delays.ts, walking back
  from each press with engine `startsNow` and naming the last gate with
  `needsWindow` / `spAt` / `unavailableBy`. About an hour of writing and
  one full run (about 15 min of replays) before the first numbers.
- **Cause:** the gate views answer "was this press late against its
  lock or window" one gate at a time; the question "how long was this
  press possible before it happened, and behind which gate" had no view.
- **Suggestion:** promote the probe's walk-back to a `zmdlogs gates
  --earliest` column (per logged press: the run of frames startsNow held
  before it and the gate before that run), reading measure's kept replay
  where it can, so the player model's calibration re-runs after a timing
  change without replaying every log.
- **Files:** packages/logs/src/gatesview.ts,
  packages/cli/src/commands/zmdlogs/gates.ts,
  scripts/probes/player/reaction-delays.ts
- **Why it helps:** the calibration's numbers move whenever the engine's
  timing rules move; a kept column keeps them current in seconds.

## What worked well

- Common random numbers through `policyDelay` made the new delay a drop-in:
  a quantile of the same draw kept every paired comparison paired.
- gearOnRules and guidedSearch composed into the loop with no change of
  their own beyond the profile; `beyondNoise` and `paired` gave the
  loop's tie rule for free.
- `node scripts/runstate.ts wait` in the foreground made the long queued
  runs easy to follow from a sub-agent.

## Outcome (round 72)

- 1 (A new play option had to be threaded through every search by hand): done (dedb608d): agent C: the searches' play options are one record (PlayOptions, playOptionsOf), so a new option is one field.
- 2 (A short CPU job waits an hour behind premerges): done (b438186d): agent B: with-lock runs a job of several threads expected under 10 min in the side lane. One theme with the round-71-rossi-combo-ultimate point 1.
- 3 (No view gives a logged press's earliest possible start by gate): done (5edcd767): agent D: `zmdlogs gates --earliest` gives each logged press's earliest possible start and the gate before it.
