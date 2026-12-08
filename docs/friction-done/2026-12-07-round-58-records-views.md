# Round 58 agent B: kept records, views and measure's jobs (2026-12-07)

Task: agent B of friction improvement round 58 (base 37962eb): the kept records a whole-log question can read without
a replay and the helpers those questions need (`gates --windows-in-cooldown`, worldFramesBetween, windowCombos,
GateRow.key, `assumptions --cheapest`, landedTotal / totalAt, the assumptions doc's error text), and the carried
totals-only measure. Branch `worktree-agent-a627a455740a31ebb`.

## 1. A view's kept answers are lost to any later edit of packages/, and the view doesn't say where they are

- **What happened:** I queued `npm run measure -- --base 37962eb` at the commit that added GateWindow.ready, so that
  `zmdlogs gates --all --windows-in-cooldown` could read every log's windows from kept answers. While it waited for
  the lock (about 15 min) I committed three more points, each touching packages/ (a doc comment in
  timeline/state.ts, replayclock.ts, gatesview.ts's row key). The answer cache keys on the code folders, so at HEAD
  the view found no kept answers and would have replayed all 100 development logs behind the lock; the measured
  commit's answers were only reachable as `--kept-from <that commit>`, which I knew from CLAUDE.md, not from the view.
- **Cause:** keptRecords looks only at this tree's code key (or an explicit `--kept-from`). measure records the
  commits it measured (testlock.ts measuredCommits), but no view consults them, and keptLine's "none kept" line
  says only "`npm run measure` at this code keeps them".
- **Suggestion:** when this tree's code has no kept records for a view's logs, keptLine (packages/logs
  measuredrecords.ts) names the newest measured commit on this branch whose records cover them ("kept at 38b780b
  (2 commits back): --kept-from 38b780b reads them, nothing replayed"), from measuredCommits; with `--all` the CLI's
  refusal to replay in the foreground already prints there, so the hint lands where it is needed.
- **Files:** packages/logs/src/measuredrecords.ts (keptLine), packages/cli/src/measured.ts, scripts/testlock.ts
  (measuredCommits, read only), tests/measured-records.test.ts.
- **Why it helps:** a view's question after a measure stays seconds even when the agent kept committing meanwhile,
  which every round does while a measure waits in the queue.

## 2. The totals-only measure is a round's work, and the seam it needs isn't where the backlog says

- **What happened:** the backlog-after-round-56 point 2 (a totals rule's variants computed from the plain tree's
  replay) was carried for the third time. Reading the worker for it: the entry job's expensive part is
  snapshotentry.ts composeCheck (replay, engineHits, checkLog); everything the totals-only variant needs to recompute
  is the rest of snapshotEntry (engineReport, totalsShares, the bias and share keys), which takes the check as
  values. The backlog names "an entry point in enginecheck.ts taking a replay and returning the totals", but
  engineReport is logcheck.ts and the keys are snapshotentry.ts.
- **Cause:** snapshotEntry does the check and the entry in one function, so a worker can't run one tree's check and
  another tree's entry without duplicating the entry's 30 lines in the worker (they change every few rounds).
- **Suggestion:** split snapshotentry.ts snapshotEntry into composeCheck plus `entryOfCheck(raw, fx, check)`
  (behaviour-preserving, identity-checked), then the worker's totals job calls the variant tree's entryOfCheck on the
  plain tree's check (its logs module imported from the variant tree's path, data loaded once). The safety check
  (the variant diff touches only functions entryOfCheck reaches and the replay doesn't) is a lead-files style
  function-level diff of enginecheck.ts and logcheck.ts.
- **Files:** packages/logs/src/snapshotentry.ts, scripts/measure-jobs/entry.ts, scripts/measure-worker.ts,
  scripts/measure.ts, packages/logs/src/answercache.ts (JOB_FORMATS), tests/answer-cache.test.ts, tests/measure.test.ts.
- **Why it helps:** the next agent starts from the right seam; the split alone also lets a test compute an entry from
  a memoised check.

## What worked well

- measure's kept records (GateRow, GateWindow) made the window question a field and a print-time function: the view
  over every log is seconds once the measure ran, and `--kept-from` reads a commit's records with no replay.
- scripts/edit.ts edits files made each multi-file point one call; test-inputs.ts `--related` named the two test files
  to run first.
- BuffReplay.appliedStops already held the slow-down history worldFramesBetween needed: no engine record was added.

## Outcome (round 60)

- 1 (A view's kept answers are lost to any later edit of packages/, and the view doesn't say where they are): done (fd699ba, d0786c0): agent A: kept records: name the commit that kept them, and what --all left out; agent C: smoke: the moved logs of the nearest ancestor whose code has kept answers
- 2 (The totals-only measure is a round's work, and the seam it needs isn't where the backlog says): done (825a5af, 8107d27) but the totals job, its safety check and measure's routing (carried: 2026-12-08-backlog-after-round-60.md point 2): agent A: snapshotentry: split the entry from the check (entryOfCheck); probe: a variant tree's entryOfCheck on this tree's check gives the variant's own entry
