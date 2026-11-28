# Casts made before their cooldown (2026-11-28)

Task: the accuracy lead "Casts made before their cooldown" (26 COOLDOWN lines of `zmdlogs decisions --all`): group them
by cause, fix the double placements as one general placement rule, decide what the logs say about the short gaps.
Branch: the worktree agent-a1c18fee3ac2f8317, from main at d3efc26.

## 1. No view of an operator's same-skill pairs with their slack and context

- **What happened:** the question was "which casts of one skill come back early, and what do they have in common". No
  view answers it: `zmdlogs decisions --all` gives only the early ones (no baseline), `replay --windows` one operator
  in one log, `casts --event-lags` the press lag. I wrote three scratch scripts over `logBuffReplay` (si-slot.ts, the
  combo-slack probe twice: slack per pair, then with the stops between and whether the first was inside another's
  stop), each a 4–6 minute run under the lock; the decisive number (6 of the 7 short gaps had the first cast inside
  another operator's stop, against 27 of 107 at a slack of 0.5–2 s) came from the third.
- **Cause:** the COOLDOWN record (round 24) is per early cast; nothing lists the pairs that weren't early, which is the
  baseline every cooldown question needs.
- **Suggestion:** `zmdlogs cooldowns <fixture…|--all> [--operator op] [--kind combo]`: per operator and skill, each
  pair of consecutive casts with the gap, the cooldown the first set, how far readyAt moved since (holds, cuts, a
  group's cast), the slack, the first cast's context (inside another's stop or slow-down, its event before or after
  its start) and the stops between; a summary line per operator (n, smallest slacks) and per slack bucket. The probe
  scripts/probes/cooldowns/combo-slack.ts has the core.
- **Files:** packages/logs/src/windowsview.ts or a new cooldownsview.ts, packages/cli/src/commands/zmdlogs.ts (its
  usage), scripts/probes/cooldowns/combo-slack.ts (retired into it).
- **Why it helps:** a cooldown lead starts from the baseline in one command (seconds per log, cached) instead of three
  probes; the per-operator smallest slack tells "the tables are off" from "this case is special" at once.

## 2. `zmdlogs decisions --all` can't be narrowed to one kind

- **What happened:** `zmdlogs decisions --all --only COOLDOWN` was refused ("no option --only"); the full run took over
  2 minutes (65 logs, about 3 s each) and printed 3,100 lines, of which I needed 26 (grep).
- **Cause:** decisionsview.ts prints every kind; the kinds are a fixed list in its header line.
- **Suggestion:** `--kinds COOLDOWN,INSIDE` (comma list of the line kinds) filtering the lines before they are built,
  and a per-log cache of the decisions (the replay is the cost; the snapshots' keys are per log already).
- **Files:** packages/logs/src/decisionsview.ts, packages/cli/src/commands/zmdlogs.ts.
- **Why it helps:** the lead's first step of every round-24-style lead (COOLDOWN, LOST, INSIDE) is this listing.

## 3. A measure against the same base re-runs the base

- **What happened:** `npm run measure` (measured against the merge base d3efc26), then `measure --base d3efc26 --hits`
  for the next change: the second ran the same 78 logs of d3efc26's code again (about 3–4 minutes under the lock with
  another agent's jobs), then a third `--base HEAD`. Each measure waited 4–6 minutes for the lock.
- **Cause:** `--plain-from` reuses a plain tree only for variants; a base run of a commit isn't kept by commit.
- **Suggestion:** keep each base run under scratch/measure/base-<commit>-<readings hash>/ and reuse it when the same
  commit, readings and logs are asked for again (a line saying so); `--fresh-base` to force.
- **Files:** scripts/measure.ts.
- **Why it helps:** a lead measuring two or three changes on one base saves a base run each; less lock time for the
  other agents.

## 4. A skill's cooldown for a build needs a TimelineContext

- **What happened:** the placement rule needed "the combo's cooldown at the build's level with the panel's combo
  scalar"; the only function is timeline/context.ts skillCosts, which takes a TimelineContext. I wrote cooldownMs in
  logcasts.ts (skillLevel, skillParam and attribute 47 again), the same arithmetic as skillCosts.
- **Cause:** the cost and cooldown formula lives inside the timeline's context code, not in the stats core.
- **Suggestion:** a core function `skillCooldownSeconds(data, build, panel, skillId)` (stats.ts, beside skillParam)
  that skillCosts and logcasts.ts cooldownMs both call.
- **Files:** packages/engine/src/stats.ts, packages/engine/src/timeline/context.ts, packages/logs/src/logcasts.ts.
- **Why it helps:** one formula; the next reader of cooldowns outside the timeline (a view, a probe) doesn't copy it.
  It doesn't close the deeper gap: the placement runs before the replay and so knows no kit cut (Si's Patronage,
  Arcane's P5), which is what sank the series variant of the rule (docs/tried/2026-11-28-cooling-series.diff, 9a80
  −12 plain); a placement rule on cooldowns could read the first replay pass's readyAt, as passStops reads its stops.

## What worked well

- `zmdlogs casts <fixture>` with STOP and EVENT lines made each double placement readable in a minute (the basic
  attack inside Arclight's combo, Typhoeus's ticks past the slots, Purrchena's entity events at their hits' ms).
- placeWith's stage comments said where a join rule goes and why it must not read a later stage.
- `node scripts/cli-ab.ts <ref> -- zmdlogs replay <fixture>` showed at once what the entity-event rule cost (the
  trigger landings the phantom casts had matched by time).
- `efsim gamedata who` / `tree` answered every "who sets this cooldown" question from the data (the orphans included).

## Outcome (round 25)

- 1 (No view of an operator's same-skill pairs with their slack and context): done. `zmdlogs cooldowns <fixture…|--all> [--operator] [--cast-kind] [--within s]` (packages/logs/src/cooldownsview.ts): each pair with the gap, the cooldown set, the ready frame's move, the slack, [inside] and the stops between; per operator the smallest slacks, per bucket the counts.
- 2 (`zmdlogs decisions --all` can't be narrowed to one kind): done. `--kind <K,…>` (the existing --kind option, a comma list of decision kinds; the table stays whole) and `--counts`.
- 3 (A measure against the same base re-runs the base): done, wider: scripts/answer-cache.ts keeps every measure and identity answer by code, job, fixture and readings, shared by every worktree; a base measured before costs nothing, and a measure whose answers are all kept runs outside the lock (keptMeasure). `--fresh` measures again.
- 4 (A skill's cooldown for a build needs a TimelineContext): carried (2026-11-28-backlog-after-round-25.md point 8)
