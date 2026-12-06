# Round 49: missed hits out of the fight totals (2026-12-05)

Task: decide whether a replay-only hit the owner's whiff verdict calls a miss can hide a real error, and leave the
plausible misses out of the fight totals (replay assumption totals-whiffs, onesided.ts whiffsLeftOut); branch of the
round-49 missed-hits agent, base 742795d.

## 1. The whiff verdict exists only after the totals have counted, so leaving whiffs out takes a second pass

- **What happened:** the verdict (onesided.ts ownEffects) and the row contexts it needs (a twin, a cast tail, no cast)
  are computed by oneSidedLandings from the counted landings, after enginecheck.ts fightTotals' counting loop. A
  leave-out by verdict can't be decided inside the loop: a row is a twin only once every counted landing and log-only
  hit is known. fightTotals now calls itself a second time with the left-out set (an optional third parameter), its
  first pass's rows of those landings appended as `leftOut`. It works, but it doubles the function's cost in the 30
  fights with whiffs and the recursion is easy to miss when reading the function.
- **Cause:** fightTotals mixes three jobs in one loop: deciding which landings count (away, absent, shielded, kill,
  leave-outs), valuing them (matched readings, recorded bursts) and summing them; the one-sided classification reads
  the result of all three.
- **Suggestion:** split fightTotals into `countedLandings(c, primary, leaveOut)` (the decisions, returning the counted
  set and the uncounted reasons), the valuation and the sum; a per-hit leave-out then reruns only the first, cheap
  part. Keep the one-sided classification a function of the counted set, as now.
- **Files:** packages/logs/src/enginecheck.ts (fightTotals), packages/logs/src/onesided.ts.
- **Why it helps:** the next per-hit leave-out (a cast tail, a kill twin) is a rule in one place, not another recursion;
  a reader sees what decides counting without the valuation around it.

## 2. A per-hit leave-out had to pose as an empty span to reach measure's numbers

- **What happened:** measure's worker computes a fight's leave-outs (scripts/measure-jobs/entry.ts leftOutOf) only when
  enginecheck.ts totalsLeaveOuts returns an entry, and then calls engineReport again because the snapshot entry it
  holds carries no `totals.leftOut`. The whiff leave-out has no frames of its own, so totalsLeaveOuts returns
  `{ reason: "whiff", from: 0, to: -1, perHit: true }`, a span matching no frame, to open that gate without editing a
  worker module (not this agent's file, and an ANSWER_FORMAT question).
- **Cause:** measure reads the leave-outs through a second engineReport gated on the readings, instead of from the
  snapshot entry the worker already has.
- **Suggestion:** put `leftOut` (reason, landings, damage) into packages/logs snapshotentry.ts SnapshotEntry (from
  report.totals.leftOut, a describing field, not a snapshot key) and have leftOutOf read it, with the ANSWER_FORMAT
  bump tests/answer-cache.test.ts asks for; then TotalsLeaveOut.perHit can go.
- **Files:** packages/logs/src/snapshotentry.ts, scripts/measure-jobs/entry.ts, packages/logs/src/enginecheck.ts
  (TotalsLeaveOut).
- **Why it helps:** no second engineReport per fight in every measure once a leave-out is a default reading, and no
  span that means "no span".

## 3. "Same place in its cast across fights" took a scratch script per question

- **What happened:** the brief's test for a kit suspect (a skill whose hits whiff in many fights at the same place in
  its cast) needed each skill's logged hit count per cast across the development logs: scratch/shots.ts (Tangtang's
  battle skill: 59 casts logged 1 to 5 shots), scratch/events.ts (does the Endministrator's ultimate hit ever log?) and
  scratch/listed.ts (is Yvonne's ult_layers listed in any fight?). Three scripts, about 20 minutes, each a jq-like
  question no view answers.
- **Cause:** the views answer per fight (`hits`, `totals --whiffs`) or per operator over the replay (`groups --runs`),
  not "this logged event, per cast, over every development log" from the fixtures alone.
- **Suggestion:** `zmdlogs events <event regex> [--per-cast <gap ms>] [--all]` (the log only, no replay, no lock): per
  fight the matching hits' times grouped into casts and a histogram of hits per cast; `--listed <buff>`: per fight
  whether and how often the listing names a buff (the buffInListing export-gap question).
- **Files:** packages/cli/src/commands/zmdlogs/ (a new module), packages/logs/src/query.ts.
- **Why it helps:** a kit-suspect or export-gap question is one command over the logs in seconds; the next whiff
  review (a new log refresh) repeats these three questions.

## 4. Thirteen related test files at once timed out three tests under load

- **What happened:** `npx vitest run` of the 13 files `test-inputs --related` named first ran at load 8–9 beside other
  agents' measures and premerges; views.test.ts and several-targets.test.ts failed on 60 s timeouts. Alone they passed
  in a few minutes. Telling a timeout from a failure meant reading the FAIL lines.
- **Cause:** vitest-progress reports a timeout as a FAIL like any other; premerge re-runs timed-out files, a plain run
  doesn't.
- **Suggestion:** scripts/vitest-progress.ts marks a file whose only failures are timeouts `TIMEOUT` (not `FAIL`) and its
  EFSIM-DONE line counts them apart ("pass 11/13, 2 timed out: re-run alone"), printing the re-run command.
- **Files:** scripts/vitest-progress.ts.
- **Why it helps:** no time spent reading a load timeout as a regression of the change.

## What worked well

- `zmdlogs totals --all --json` carries each row's own effects and verdict: the 63 rows were one jq line.
- scripts/commit-hunks.ts `--function … --with-imports` committed enginecheck.ts one function at a time beside the
  statuses agent, typechecked.
- The ROLL decisions (`zmdlogs decisions --kind ROLL`) named Alesh's undecided Rare Fin draw at once.

## Outcome (round 50)

- 1 (The whiff verdict exists only after the totals have counted, so leaving whiffs out takes a second pass): done (d1c9494): fightTotals is split into totalsContext, countedLandings, sumLandings and totalsOf; the whiff leave-out is a per-landing decision in countedLandings.
- 2 (A per-hit leave-out had to pose as an empty span to reach measure's numbers): done (56568d6, 3b1accd): the snapshot entry carries the totals' leave-outs as a describing field (`leftOut`) and measure's worker reads it; no empty span.
- 3 ("Same place in its cast across fights" took a scratch script per question): done (65ae882, b7b375c): `zmdlogs events <regex>` gives a logged event's hits per cast over every development log (eventsview.ts).
- 4 (Thirteen related test files at once timed out three tests under load): done (c36ef3a): vitest-progress prints TIMEOUT for a file whose only failures are timeouts, and its done line counts them apart with the re-run-alone command.
