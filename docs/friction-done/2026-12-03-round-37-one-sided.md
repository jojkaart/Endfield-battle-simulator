# Round 37: replay-only and log-only landings (2026-12-03)

Task: rank the replay-only "no cast" and log-only "no landing" landings by cause, fix what several logs show, measure
(base 7d6f560, branch worktree-agent-a12b62c0d2d70a811).

## 1. snapshots:update --from-measure refused after a commit that only added a test

- **What happened:** the measure of the pairing change (49d34ac, about 30 min with the lock's queue) passed; I then
  committed tests/landing-pairs.test.ts and a probe under scripts/probes/onesided/. `npm run snapshots:update --
  --from-measure scratch/measure/2026-12-03T11-31-40` stopped with "the measure's code (49d34acb1) isn't the tree's
  (tests/landing-pairs.test.ts)", so a full snapshots:update ran again (a second wait in the queue behind two other
  agents' snapshots, the pending logs replayed again).
- **Cause:** the content check in scripts/snapshots.ts exempts docs, `*.md`, docs/tried/ and scripts/probes/, but
  any file under tests/ counts as code, though no test file changes what the measure computed (the measure's answers
  are the replay's, from packages/ and fixtures/).
- **Suggestion:** exempt `tests/**/*.test.ts` (not tests/helpers/, which the snapshot tests import) from
  --from-measure's comparison, or compare only the paths the measure worker loads (packages/, fixtures/,
  scripts/measure*.ts, the data pins); name the exempt paths in its refusal line.
- **Files:** scripts/snapshots.ts
- **Why it helps:** the usual order (measure, then commit the test that pins the case, then snapshots) costs a second
  full run, 10–20 minutes of lock per agent; the risk is a test file the snapshot step itself reads (none today:
  the snapshot tests read tests/helpers/ and the fixtures).

## 2. A one-sided row says "stop" but not where the stop lies against it and its twin

- **What happened:** to see why twin-like pairs stay one-sided I had the rows of `zmdlogs totals --all --json`
  (flags `stop`, the twin's `t`) but needed each logged hit's place in the replay's stop and its twin's place before
  it; I wrote scripts/probes/onesided/stop-twins.ts, which loads every fixture again and calls replayTimeStops per log
  (a few minutes) to find that 65 of 73 such logged hits come 0.1–0.9 s into a combo slow-down while their replay twin
  lands up to 1.3 s before it.
- **Cause:** onesided.ts classifies against the stops (the `stop` flag) but drops the stop it found; the JSON row
  keeps a flag, not the stop's start, length, kind and skill.
- **Suggestion:** give each `--json` row (and its `twin`) a `stop` object when flagged: `{ start, end, kind, skill,
  at }` with `at` the row's offset from the stop's start in seconds, and let `zmdlogs totals --kinds` split "twin
  like" by whether the logged side sits inside a combo slow-down.
- **Files:** packages/logs/src/onesided.ts, packages/logs/src/views.ts (the totals view's JSON row)
- **Why it helps:** the stop context is the first question for most twin-like and "no landing" rows (lasers,
  explosions, volleys, bleeds); one field saves a probe that replays every log again.

## What worked well

- measure's "Hidden holds placed again" line named c28e's worse verdict as the holds' (its Corrosion ramp read from
  the paired hits), and `node scripts/cli-ab.ts <ref> --hits-zones <fixture>` showed the moved Corrosion levels in one
  call.
- `zmdlogs followups --all --operator <op> --trigger <id>` gave each trigger landing against its event, enough to see
  the explosions' and lasers' lateness by neighbouring stop.
- The measure's answer cache made the base free.

## Outcome (round 35)

- 1 (snapshots:update --from-measure refused after a commit that only added a test): done (e41aaea): a test file
  under tests/ (not tests/helpers/) no longer counts as code for --from-measure's check (snapshots.ts measureMoved);
  the refusal names the exempt paths.
- 2 (A one-sided row says "stop" but not where the stop lies against it and its twin): done (a99a25c): agent B: a
  stop-flagged row carries `stop {start, end, owner, kind, skill?, at}` and its twin `stopAt`; the totals --json
  usage names them (agent A).
