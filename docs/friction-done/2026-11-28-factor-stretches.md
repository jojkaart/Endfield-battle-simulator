# Factor stretches and element masks (2026-11-28)

Task: the round-24 backlog's accuracy leads "Fight-wide factor stretches no fixture holds" and "A log-only buff
applied to elements its game buff doesn't reach" (branch worktree-agent-ab5998b26e2494d38, base c29f857).

## 1. Every locked job waited 40+ minutes in the test lock's queue

- **What happened:** the first measure (four logs' worth of change, a 3-minute run) waited 42 min for the lock; the
  variant measure 43 min; snapshots:update and team-ab queued behind them again. Of about three hours, two were
  waits. Three Monitor watches expired (30 min each) before the first measure even started, and each re-arm is a
  turn.
- **Cause:** the lock is one queue for every worktree; three agents' premerges, full test runs and measures share
  it, and a measure counts as a `short` job only beside long ones, not beside other short ones.
- **Suggestion:** let a measure that names `--logs` of more than three logs, or a `--base` measure, run outside the
  lock when the machine's load is under its worker count (scripts/testlock.ts: an admission rule by load, not only
  by kind), or give each worktree's first short job a slot of its own; and have `measure` print, when queued behind
  more than 20 min, the `--logs` form for the logs the change can move (the logs whose fixtures name a changed
  game buff, for a data change), which runs at once.
- **Files:** scripts/testlock.ts, scripts/measure.ts.
- **Why it helps:** a data change like this one moves a handful of logs; the queue cost forty times the run. Risk:
  more parallel CPU at once, so the rule should be by load.

## 2. No view says which counterfactual explains a stretch

- **What happened:** `zmdlogs offsets --all` names a stretch (fc63 89.92–98.20 s ×0.951) but not its cause. I dumped
  `zmdlogs hits --json` and wrote a tally (scripts/probes/factors/cf-tally.ts) of which counterfactual reading puts
  each off hit on its logged value; under `--assume window-reaction=applied` it named Arcane's WILL burst buff for 108
  of 119 hits at once. That answer took one run of the tally, after an hour of reading zones by hand.
- **Cause:** the hit records carry `counterfactuals`, but no view groups them over a window or a stretch.
- **Suggestion:** `zmdlogs offsets --all` (or `differences --window <from>-<to>`) prints, under each stretch, the
  counterfactuals that fit most of its off hits (the probe's tally, top three), and `zmdlogs which` finds it under
  "what explains a stretch".
- **Files:** packages/logs/src/buildoffsets.ts (factorStretchLines), packages/logs/src/reports.ts,
  scripts/probes/factors/cf-tally.ts (delete when the view has it).
- **Why it helps:** a stretch would arrive with its likely cause; the next agent starts at the kit buff, not at the
  zones.

## 3. The backlog's lead counts were stale by a round

- **What happened:** the brief listed 14 stretches in 8 logs (at 6859f9d); at c29f857 there were six in four logs
  (7b54's, 9c6e's and 3f78's had gone with the several-targets round). The brief said to re-run first, which saved
  the time, but a stage-factor search for 7b54 would otherwise have started from a case that no longer exists.
- **Cause:** backlog accuracy entries quote a view's output once; nothing re-checks them when a round moves them.
- **Suggestion:** `node scripts/lead-status.ts` could, for an entry naming a view (`zmdlogs offsets --all`), re-run
  it and print the current rows beside the quoted ones (or the backlog quotes a command whose output the lead
  re-runs at brief time).
- **Files:** scripts/lead-status.ts.
- **Why it helps:** briefs start from today's cases. Cost: lead-status gets slower for such entries (a minute).

## What worked well

- The brief's exact pointers (maskReaches, RawBuffFile.damageMask, stageElements, the CompareFloat key) made the
  element-mask change an hour's work.
- `zmdlogs hits --json`'s counterfactuals per hit, and `measure --variant` for an open reading beside the change.
- `node scripts/edit.ts` for multi-block edits; the bash guard's refusal message names the safe form.

## Outcome (round 25)

- 1 (Every locked job waited 40+ minutes in the test lock's queue): done but the narrower form at queue time (carried: 2026-11-28-backlog-after-round-25.md point 11). The answer cache (a base or a re-measure free; a fully kept measure outside the lock), kit variants on their own logs, the lock's history with waits (with-lock --history), estimates by job shape (premerge's two steps, measure's shapes). An admission by load was not built: the machine has 4 cores and a full measure uses 3.
- 2 (No view says which counterfactual explains a stretch): done. `zmdlogs offsets --all` prints under each factor stretch the three counterfactuals that fit most of its off hits; `zmdlogs counterfactuals <fixture> --from s --to s` the whole tally (buildoffsets.ts counterfactualTally); scripts/probes/factors/cf-tally.ts retired.
- 3 (The backlog's lead counts were stale by a round): carried (2026-11-28-backlog-after-round-25.md point 9)
