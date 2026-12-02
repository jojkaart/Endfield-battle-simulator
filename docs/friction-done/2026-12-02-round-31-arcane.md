# Round 31, Arcane: test 33's readings, 2495, her one-sided landings (2026-12-02)

Task: accuracy round 31's Arcane lead (test 33's "first opener" as a reading, 2495's statuses at 45–53 s, her
one-sided landings ranked), branch worktree-agent-aae00a861948b5f86 on main 63aa0c0.

## 1. `--against-starts` hides a refresh the game skipped

- **What happened:** checking Solemn Phalanx's INT buff (`zmdlogs replay 00ae --trace-trigger
  chr_0032_lizhiyan:wpn_funnel_0016.int_infliction --against-starts buff_wpn_funnel_0016_wisd_natureup`) printed
  "1 both, 9 replay only" in 00ae and "3 both" in 8915, which first read as "the game fires it once per fight".
  Only `--kit-buff … --against-lanes` (the log's last listing, ENDS DIFFER) and a scratch script listing each run's
  first and last listing showed what happened: in 8915 the replay's refreshes are real (the log keeps a refreshed
  run's since), in 00ae none of them is. Two wrong turns, about 20 minutes, including a theory built on
  maxTriggerCnt that 8915 then contradicted.
- **Cause:** `--against-starts` compares firings with the log's distinct since values only; a firing that should
  refresh a running buff has no since of its own, so "replay only" mixes refreshes the game made with ones it didn't.
- **Suggestion:** in the STARTS table, mark each replay-only firing that falls inside a logged run as "refresh:
  the run listed to <last listing> (kept)" or "refresh the log ends before: listed to <t>, unlisted from <t>" (the
  lanes' ends `--against-lanes` already computes), so one command answers "does the game refresh it?".
- **Files:** packages/logs/src/replayrecord.ts (the starts table), packages/cli/src/commands/zmdlogs.ts (its words).
- **Why it helps:** a trigger that fires but doesn't refresh (a once-per-instance listener) is a recurring shape;
  the table would show it at once instead of after two views and a probe.

## 2. A reading's measure waits behind every worktree's runs

- **What happened:** three measures (`--variant` runs) queued 15–40 minutes each behind other agents' measures,
  splits and vitest runs, so a decision ("is `first` the default?") took about an hour of wall time for ~10 minutes
  of work; a first look at the decisive logs (`zmdlogs hits e30b 9a80 fc63 c627 489c --against window-reaction=…`)
  was what actually guided the work.
- **Cause:** a full-log variant measure is a side-lane job like any other; the queue gives no way to say "only the
  logs this reading can move".
- **Suggestion:** `measure --variant <id>=<r> --moved-only`: replay first, cheaply, only whether each log's replay
  decisions change (the readers of the assumption actually ran a different branch: a per-log flag the replay can set
  when `engineReading(...)` returned a non-default value that changed a result), and run the full check only on
  those logs, taking the rest from the plain tree.
- **Files:** scripts/measure.ts, packages/engine/src/assumptions.ts (a "read and differed" record), packages/logs
  replay entry point.
- **Why it helps:** most readings touch a handful of logs (window-reaction moved 3–5 of 106); the run would be
  minutes and fit outside the lock like a `--logs` measure.

## 3. Same-ms order of a press and a reaction isn't visible in the windows view

- **What happened:** e30b's first touch decided between two readings, and the answer hung on whether her combo press
  came before a Corrosion at the same ms (11.248 / 11.25 s). `replay --windows Arcane` shows the replay's placed cast
  (11.39 s) and the window refresh (11.23 s), and the EVENT line the logged event, but nothing puts the logged
  press, the opener and the cast on one line, so it took three views to see the 0.14 s.
- **Cause:** the windows trace is per replay step; the log's cast event and its ms neighbours are in another view.
- **Suggestion:** in `--windows`, on each "pressed" line, add the logged cast event's time and the logged hits at
  that ms that opened or refreshed the window ("logged press 11.25 s, same ms as the Corrosion 11.248 s; placed 0.14 s
  later").
- **Files:** packages/logs/src/replayrecord.ts (the windows trace), packages/logs/src/castassembly.ts (the logged
  event per placed cast).
- **Why it helps:** test 33's open case is exactly that tie; any combo-window element question (Antal's repeat too)
  needs it.

## What worked well

- `zmdlogs hits <fixtures…> --against <id>=<r>` for a reading on the decisive logs in a minute; `zmdlogs bursts`
  with its world-time-before column found 2495's burst holding at once.
- `measure --variant a --variant b` with both readings against one plain tree.

## Outcome (round 30)

- 1 (`--against-starts` hides a refresh the game skipped): done (ae47aeb): each replay-only firing inside a logged run
  says "refresh fits" (the run lists as long as the refresh would last), "refresh not kept" (a later hit of the run's
  holders shows it unlisted) or "refresh?", with the buff's duration resolved for the build; the STARTS line counts
  them. Rerun at the base first: 00ae "1 both, 9 replay only", 8915 "3 both"; now 00ae "2 it doesn't", 8915 "2 the
  run's listing fits".
- 2 (A reading's measure waits behind every worktree's runs): done (0f34d46): the worker records the assumptions each
  log's run reads (MeasureAnswer.read), and a `--variant` of readings alone is measured on the logs whose plain run
  read one of them, the rest the plain tree's (readingReachLine; a test runs 6339 under an unread reading and gets
  the same entry). The plain tree itself still covers every log (kept answers after the first run): a reading read in
  every log with a combo window, as window-reaction is, still replays them all.
- 3 (Same-ms order of a press and a reaction isn't visible in the windows view): done (ae47aeb): each `--windows` press
  line names the logged press nearest the placed cast, how far the cast was placed from it, the window's last
  opening against it and the logged hits within 50 ms, "same ms" where they tie (e30b 11.40 s: "logged press 11.25 s,
  the cast placed +0.14 s from it; the window's last opening at 11.23 s (cryst infliction), −0.01 s").
