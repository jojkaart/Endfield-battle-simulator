# Round 37: the several-target fights' log-only landings (2026-12-03)

Task: rank the six several-targets fights' log-only landings, find the mechanism and fix what has evidence across
several fights (branch worktree-agent-aa1815f281a615241, base main 7d6f560). Done: two twin rules in logcasts.ts
placeWith, killing twins in enginecheck.ts fightTotals, and the several-targets reading `targets` counting every twin.

## 1. The twin rules are one-line conditions inside placeWith, a shared hot file

- **What happened:** the placement's twin rules (used, byValue, killTwin, byTime, batch, later, usedNext,
  finalAgain) are local `const`s inside logcasts.ts placeWith, each one boolean expression on one line. The brief
  allowed placeWith as "one function, committed alone", so the two new rules (`delayedAgain` and byTime's series
  relaxation) had to stay inside it too. The helper that counts a cast's landings per slot (`perSlot`) went in as a
  closure, and `delayedAgain` became a single line of about 400 characters with eight conditions. Each line also
  needed a `split:<name>` comment so `measure --split hunks` could join a rule's hunks. Finding why a hit wasn't a twin
  meant reading these lines condition by condition beside `zmdlogs casts --choices`. `--choices` names the rule that
  took a twin, but not the failed conditions of the rules that didn't. That took about an hour for e2db's 32.73 s burst.
- **Cause:** the twin decision sits inside placeWith, which every placement and replay agent may touch. The rules
  share placeWith's locals (`cur`, `placed`, `opened`, `stops`, `next`), so nothing can move out of it without a
  context object.
- **Suggestion:** move the twin decision into its own module, `packages/logs/src/twins.ts`:
  - a `TwinContext` (the hit, the current cast and slot, the placed map, the opened casts, the stops, the next slot);
  - one exported predicate per rule;
  - a `twinRule(ctx)` that returns the rule, or, for `--choices`, each rule's failed conditions by name.
  placeWith calls `twinRule`. Put twins.ts in the placement family and give it to the several-targets agent as its
  own file.
- **Files:** packages/logs/src/logcasts.ts (placeWith), packages/logs/src/twins.ts (new), the `casts --choices` view,
  scripts/lead-files.ts (families).
- **Why it helps:** a twin rule becomes a function you can test and print, edited in a file one agent holds instead of
  a 400-character line in a shared function. `--choices` could then answer "why not a twin" directly. The cost is one
  move with an identity check (`node scripts/identity.ts --base HEAD`).

## 2. snapshots:update calls a fight worse without saying it was only an offset undone

- **What happened:** snapshots:update listed "worse: 7b54 (damage 2.3 → 8.6%)" and "worse: 9c6e (damage 4.8 →
  10.6%)". Both are offsets undone: the newly counted twins removed log-only damage that had been hiding a replay-only
  error (7b54's 25.77 s Inksoul burst, 9c6e's 77.70 s Power Shot burst). measure prints that as its "offset undone"
  line (scripts/measure.ts offsetLines). snapshots:update doesn't, so the journal and the lead have to cross-reference
  an earlier measure run to know that a worse fight isn't a regression.
- **Cause:** offsetLines lives in measure.ts and works from measure's shares. scripts/snapshots.ts compares the
  verdict snapshots, which carry the same `share` keys, but it never calls offsetLines.
- **Suggestion:** in scripts/snapshots.ts, after the "worse:" lines, run measure.ts offsetLines on the before and
  after snapshots' shares (development logs only, as measure does). Mark each worse log it names "(offset undone:
  replay-only … no longer offsets log-only …)".
- **Files:** scripts/snapshots.ts, scripts/measure.ts (offsetLines, or a shares-from-snapshot adapter),
  tests/holdout-blindness.test.ts (the printer list).
- **Why it helps:** the scoreboard change quoted in a journal entry or a merge message carries its own reading. It
  costs little, because the shares are already in the snapshots.

## What worked well

- `measure --split commits` and `--variant several-targets=…` answered "which part moved which fight" in one run each,
  against the answer cache's base.
- `zmdlogs totals --all --side log --several` ranked the instances directly. `zmdlogs targets` and `casts --choices`
  showed the assignment and the twin rules per hit.

## Outcome (round 35)

- 1 (The twin rules are one-line conditions inside placeWith, a shared hot file): done (73c93e5, 0e1227b): agent B:
  packages/logs/src/twins.ts, ten TwinRules of named conditions; `zmdlogs casts --choices` prints a hit's twin miss
  (the rules whose reach held, the conditions that failed); identity "a move".
- 2 (snapshots:update calls a fight worse without saying it was only an offset undone): done (e41aaea):
  snapshots:update prints measure's offsetLines on the snapshots' own shares (accuracy.ts snapshotShares, the
  development logs only); offsetLines words it without kinds too.
