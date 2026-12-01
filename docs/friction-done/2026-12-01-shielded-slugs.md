# Hard 33's shielded slugs (2026-12-01)

Task: the several-targets row's largest cause, hits on Hard 33's number-shielded slugs: what a shielded hit does, the
shielded stretch in the replay, 6339's skipped Si presses (lead "Slugs", branch worktree-agent-a71a58e30be9942ce).

## 1. No view shows which target a replay landing is on, so a rule's landingTargets entries had to be debugged blind

- **What happened:** the first measure of shielded-targets `casts` moved Camille's and Si's opening casts but not
  7b54's 36.84 s Laevatain combo, whose entry replayTargets printed. Three scratch scripts (scratch/shielded.ts,
  shielded1.ts, shielded2.ts: logBuffReplay, engineCheck, replayTargets by hand) found why: the combo's kit hit `if`
  failed on the shielded target, so the second replay had no landing to re-enter, the third put it back on the target
  hit last (an oscillation the TARGET_REPLAYS loop hides: the final replay is whichever pass came last). About 40
  minutes.
- **Cause:** `zmdlogs hits --targets` shows the targets of logged hits' landings only; `zmdlogs replay` prints LAND
  lines (replay-only ones too) without LandedHit.target, and nothing prints a replay's
  TimelineScenario.landingTargets entries or which pass a landing came from.
- **Suggestion:** `zmdlogs replay <fixture> --targets`: each LAND line with `[target n]` (and `shielded` for
  targets.ts SHIELDED_TARGET), the replay pass count, and per pass the landingTargets entries that matched no landing
  of the next pass (an entry whose landing vanished).
- **Files:** packages/logs/src/views.ts (the replay view), packages/logs/src/logcheck.ts (keep each pass's
  ReplayTargets on LogBuffReplay), packages/cli/src/commands/zmdlogs.ts.
- **Why it helps:** any rule feeding the second replay (statuses per target, twins, shields) is debugged from one view
  instead of hand-built scripts; cost: one optional field per LAND line.

## 2. purgedByLog ends every enemy-side kit buff, with no way to keep one

- **What happened:** to keep Si's Artful Intent through a purge at a kill, I first dropped the kill's purges (worse:
  the dead slug's statuses kept), then wrapped purgedByLog in targets.ts carriedPastKills, which compares the buff
  arrays before and after and gives back the end of a listed buff (buffreplay.ts's `held` step).
- **Cause:** holdinputs.ts purgedByLog takes only the purge frames; the rule "which buffs a purge spares" lives
  nowhere, and holdinputs.ts was no agent's file this round.
- **Suggestion:** purgedByLog(st, frame, purges, spare?: (buff, purgeFrame) => boolean), and carriedPastKills reduced
  to that predicate; or a KitBuff field (`carriedPastDeath`, with the data's evidence) the engine's death and the
  purge both read, once a second such buff appears (BuffData abilityEvent 1 with SaveBuffLifeTime).
- **Files:** packages/logs/src/holdinputs.ts, packages/logs/src/targets.ts, packages/logs/src/buffreplay.ts.
- **Why it helps:** removes the before/after diffing (which relies on purgedByLog mapping buffs one to one).

## 3. A totals change that removes an offset reads as "worse", and the measure can't say which landings offset which

- **What happened:** shielded-targets `casts` uncounted 7b54's shielded replay-only landings (right by the mechanism),
  and 7b54's total went +2.7 → −5.9% because those landings had offset its gated 47–48 s twins (log-only). Finding that
  took `zmdlogs totals --json` per side and hand sums; the default stayed `none` by the rules.
- **Cause:** measure prints per-log totals and the one-sided kinds, not the pairs of opposite-signed groups within a
  fight whose cancellation a change undid.
- **Suggestion:** in measure's summary, for a log whose |total error| rose while its one-sided gross fell, print
  "offset undone: <replay-only kind, points> no longer offsets <log-only kind, points>" from the two runs' onesided
  records (already computed for the kinds table).
- **Files:** scripts/measure.ts (summary), packages/logs/src/onesided.ts (kindShares per fight).
- **Why it helps:** separates a rule that is wrong from a rule that exposes another error; cost: one line per such log.

## What worked well

- `zmdlogs hits <fixture> --layers <owner:buff>` showed Yinglung's Edge's implied layers per combo in one call (3 at
  15.13 s, 1 at 31.89 s): the cause of 7b54's twins in a minute.
- `gamedata tree` on the shield and Si's inkhurteffect gave the mechanisms directly; `measure --variant` with
  registered readings measured three ideas against one base in one run.

## Outcome (round 27)

- 1 (No view shows which target a replay landing is on, so a rule's landingTargets entries had to be debugged blind):
  done (e784669): `zmdlogs replay <fixture> --targets`: each LAND line's target (`[T<n>]`, `[shielded]`, `+` the
  others it reached), then the passes and per pass its landing-target entries no landing took, by the timeline's own
  matching rule (views.ts unmatchedTargetEntries, targetPassLines; LogBuffReplay.targetPasses keeps each pass's
  replay); tests/replay-targets-view.test.ts.
- 2 (purgedByLog ends every enemy-side kit buff, with no way to keep one): done (e784669) but the KitBuff field, which
  waits for a second such buff as the report says: purgedByLog(st, frame, purges, spare?) and targets.ts
  carriedPastKill, the spare rule, in place of carriedPastKills' before/after diff; a move (`node scripts/identity.ts
  --base e1ffdf5`: the replay records the same); tests/shielded-slugs.test.ts.
- 3 (A totals change that removes an offset reads as "worse", and the measure can't say which landings offset which):
  done (e784669): measure's summary prints, against a base, per development fight whose |total error| rose while its
  one-sided gross fell, "offset undone: replay-only <kind> no longer offsets log-only <kind>" (measure.ts
  offsetLines; hold-outs never: a kind split of a hold-out's change); tests/measure.test.ts and the blindness test.
