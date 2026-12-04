# Round 38 several targets: friction report

Agent: the round 38 "several targets" agent (base 778220a). Most costly first.

## 1. No view says what a replay-only hit's own effects are, nor whether the log shows them

**What happened.** The owner's per-hit whiff test (judge a replay-only hit only by the effects its kit attaches to
it: infliction, status, Stagger, SP, trigger) took a scratch script (scratch/whiff.ts) that walks the compiled kit for
each `totals --json` row (skill hits and trigger `hits` actions both), prints the hit's `poise`, `applies`, `gains`,
`buffs`, `energy`, `sp`, and then the logged Stagger bars within 1.5 s. Telling "absent" from "untestable" still took
hand work per row: SP and energy aren't logged; a poise hit is testable only on the bar of the target it hit
(bar before = bar + dealt, so 60 → 42 on two slugs at 7b54 48.06 s is an 18-poise hit unlogged); a buff on the
operator is testable through the listing's `since`.

**Cause.** `zmdlogs totals --json` names a replay-only landing's key and context, not its own effects; `stagger`
reads runs, not bar steps.

**Suggestion.** A `zmdlogs totals --side replay --own-effects` (or `landings --one-sided`) column: each replay-only
landing's own kit effects and, per effect, the log's verdict: `poise: bar step seen / not seen / no bar logged on a
target it could be on`, `buff <id>: listed since <ms> / not listed`, `infliction: listed / not`, `sp, energy:
unlogged`. Its three-way verdict (landed, whiff, undecided) as the owner defined it.

**Why it helps.** The whiff question comes back every round that meets a cast tail (round 36's hold-out kinds,
Liino's beats this round); a column makes the split a number, not an afternoon.

- **Files:** packages/logs/src/onesided.ts, packages/logs/src/enginecheck.ts (fightTotals' parts), packages/cli
zmdlogs totals.

## 2. The test lock's queue: 40+ minutes for two short measures

**What happened.** Two measures (one full, one `--several-targets`) queued at about 17:40 waited behind a "short" job
holding the lock for 48 minutes (expected ~8, flagged "overrunning") and four other measures; most of this agent's
second half was waiting.

**Cause.** A short job overrunning keeps its slot; side-lane jobs queue behind it.

**Suggestion.** `with-lock --status` already flags an overrun past 3×; let a measure whose answers are mostly cached
(a kit-only or several-targets change) say so at queue time and run outside the lock, as a `--logs` measure of at
most three logs does (this one touched six logs: the six several-targets fights).

**Why it helps.** A change gated on the fixture mark touches six logs; it should cost a minute, not an hour.

- **Files:** scripts/measure.ts, scripts/with-lock.ts.

## 3. Which target holds an enemy-side kit buff is nowhere

**What happened.** A rule reading "the dying target carries the Artful Intent" (docs/tried/2026-12-03-debuff-reader-death-target.diff)
had to guess the carrier from the last logged applying hit; the assignment puts 6339's 4.53 s hit on another slug
than the one killed at 10.35 s, because one area hit marks every slug it reaches.

**Cause.** ReplayTargets carries the logged hits' targets and the kills', not where each enemy-side kit buff instance
sits (TargetDeathOptions: "which target carries those is the log check's to read", but nothing reads it).

**Suggestion.** Per landing, the targets it reached (landingTargets has the logged ones; a shielded landing none), and
per enemy-side kit buff instance the targets of its applying landing, in ReplayTargets.

**Why it helps.** Si's Inksoul and her record (7b54's 3.7% burst) and any later death or record trigger on a debuff
need it.

- **Files:** packages/logs/src/targets.ts, packages/engine/src/timeline/drivers.ts (targetDies).

## What worked well

- `zmdlogs replay --trace-trigger / --trace-buff` and `zmdlogs stack` answered "why did this burst land" in one call
  each; `node scripts/cli-ab.ts HEAD -- zmdlogs replay <fx>` showed a rule's whole effect on a fight in seconds, enough
  to drop one without a measure.
- `node scripts/tried.ts new` plus a header made keeping a dropped diff a two-minute job.

## Outcome (round 36)

- 1 (No view says what a replay-only hit's own effects are, nor whether the log shows them): done (47a33f7, 1894283, b619d57, 47ebdb3, a40308a): a replay-only row's own kit effects and the owner's whiff verdict (onesided.ts OneSided.own), `zmdlogs totals --whiffs` (agent B).
- 2 (The test lock's queue: 40+ minutes for two short measures): done (986f637): a `--several-targets` measure reuses a kept measure (keptMeasure filters the several-targets logs); with 249bb75 premerge and snapshots:update reuse a test file's earlier pass by its inputs.
- 3 (Which target holds an enemy-side kit buff is nowhere): done (0ab8499, 1c06939, a40308a): targets.ts enemyBuffCarriers, `zmdlogs targets <fixture> --carriers` (agent B).
