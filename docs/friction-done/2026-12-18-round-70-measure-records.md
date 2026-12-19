# Friction report: round 70, agent C (measure, kept records, the tie probe)

Round 70's agent C restarted from f8b1f3b after its first try was lost. It did seven measure and probe points:
measure's per-variant and per-part unaided comparison, the job-kind registry, variantReach, smoke before a
timeline measure, the unaided-only ticket, the kept-records `quiet` flag, and tie-order.ts. Most costly first.

## 1. A two-log worker identity check waited 20 min in the lock for 90 s of work

- **What happened:** to prove the job-kind registry (point 2) moved the worker without changing an answer, I ran
  `node scripts/identity.ts --base f8b1f3b --worker --logs 0eef,40d9`. It queued as a short job behind
  premerges and snapshots for about 20 min, then ran in about 90 s. A measure of the same two logs
  (`measure --logs 0eef,40d9`) ran at once outside the lock (smallMeasure).
- **Cause:** identity has no small-run exemption: its `--logs` of one to three logs takes the lock like a
  run over every log. measure's SMALL_MEASURE_LOGS rule exists, but identity has no counterpart.
- **Suggestion:** identity `--worker --logs` with at most SMALL_MEASURE_LOGS logs (and `--logs` without
  `--worker`, which replays the same few logs) runs outside the lock and says so, as measure's
  `smallMeasure` line does.
- **Files:** scripts/identity.ts, scripts/measure.ts (SMALL_MEASURE_LOGS, shared)
- **Weight:** 1
- **Why it helps:** a worker or registry change's first proof is a two-log run that should take minutes, not
  half an hour. Every friction round that touches the measure worker runs it.

## 2. A container restart killed premerge after its 25 min queue wait

- **What happened:** the first final premerge had waited about 25 min in the queue and was running the test
  suite when the container restarted. It ended `EFSIM-DONE premerge killed`. The rerun queued again (7 min) and
  ran all 358 test files (about 20 min). The interrupted run's passed files were not reused, because premerge
  reuses only a suite that passed whole.
- **Cause:** premerge's reuse key is a suite's pass at a clean tree. Before the restart its default suite had
  finished about 140 of 358 files, and each of those was a pass at the same tree.
- **Suggestion:** premerge records each test file's pass as it goes (the progress reporter already prints one
  line per file). A rerun at the same clean tree within a few hours runs only the files with no recorded pass,
  and its table says "n files reused from the killed run". The per-file keys from `test-inputs.ts --changed`
  exist already.
- **Files:** scripts/premerge.ts, scripts/vitest-progress.ts, scripts/test-inputs.ts
- **Weight:** 2
- **Why it helps:** restarts are common (CLAUDE.md warns of them), and a final premerge is the costliest locked
  job an agent runs. Without this, each restart costs a full queue wait and a full suite.

## 3. measure's queue-time decisions can only be tried by queueing a real measure

- **What happened:** two points (the smoke-first refusal and the unaided-only ticket's estimate) change what
  measure does before it queues. I could unit-test `smokeFirstFiles` and `measureTicket` alone. Exercising the
  whole queue path would have needed a timeline change in the tree, or a lock wait whose estimate I could only
  read off its stderr. `zmdlogs which` names no command that prints what a measure would do without queueing.
- **Cause:** the queue block in measure.ts's main (pin refs, snapshot, smoke-first, kept work, ticket, cost
  lines, narrower lines) runs only on the way into runLockedAsync.
- **Suggestion:** `npm run measure -- … --dry-queue` runs every queue-time step and prints its lines (the
  snapshot, smoke-first's decision, keptMeasure or the ticket's kind, label and estimate, the cost and
  narrower lines), then exits with no ticket. A test then runs the whole queue path on a throwaway lock file
  (EFSIM_TEST_LOCK_FILE).
- **Files:** scripts/measure.ts, tests/measure.test.ts
- **Weight:** 1
- **Why it helps:** a change to the queue's rules (round 68's ticket kinds, this round's smoke-first and
  unaided estimate) becomes testable end to end, and an agent can read a measure's minutes before spending them.

## 4. measure.ts is 4,200 lines; the queue-time functions are scattered through it

- **What happened:** for points 4 and 5 I needed measureTicket (about line 1390), measureLabel (1834),
  cachePlan and keptMeasure (1852 to 1924), cacheCoverageLine, and the queue block itself (4030 to 4200).
  Each edit needed a grep, then a read of a few hundred lines around it. holdout-blindness lists every export
  of the file by hand, so each new helper also cost a test round to find its missing line.
- **Cause:** one module holds the run (main, pool, splits, variants), the printers, and the queue-time
  planning.
- **Suggestion:** move the queue-time planning to scripts/measure-queue.ts with split-module.ts:
  smallMeasure, keptMeasure, keptWork, cachePlan, cacheCoverageLine, queuedCostLines, measureTicket,
  measureLabel, smokeFirstFiles, narrowerLines, and the queue block as one function. holdout-blindness lists
  that file's exports too (`--reexport` keeps importers working until the move is merged). Behaviour is
  preserved; `identity --base` is its proof.
- **Files:** scripts/measure.ts, scripts/measure-queue.ts (new), tests/holdout-blindness.test.ts,
  tests/measure.test.ts
- **Weight:** 2
- **Why it helps:** the queue rules change every few rounds, and an agent changing them would read one
  ~600-line file instead of grepping a 4,200-line one.

## 5. The kept combo windows can't tell an `ahead` opening from an ordinary one

- **What happened:** tie-order.ts reads measure's kept GateWindow records so it can run over `--kept-from`
  without a replay. The replay's window history excludes the openings the log replay made for a press:
  `forced` (recognizable by GateWindow.source) and `ahead` (replayrun.ts openerAhead), which copies the event
  and source and so looks like any other opening. As a result, the kept count by slot is 97 of 308; the
  replay's in round 67 was 96 of 307. The probe says so, and `--fresh` gives the exact count.
- **Cause:** gateRows keeps an opening's source and event, but not its WindowEvent kind.
- **Suggestion:** GateWindow gains `kind?: "ahead" | "forced"`, set only for those two kinds. This is a
  describing field: the job format's extra, said by tests/answer-cache.test.ts. tie-order.ts and
  `gates --windows-in-cooldown` then leave out an `ahead` opening the way the replay's history does.
- **Files:** packages/logs/src/gatesview.ts, scripts/probes/timing/tie-order.ts, tests/tie-order.test.ts
- **Weight:** 1
- **Why it helps:** the kept form becomes exact, so tie and window questions never need `--fresh` (a
  locked replay of every log) to remove one class.

## 6. No kept per-log time for the unaided run

- **What happened:** to price an unaided-only measure (point 5) I needed each log's unaided run time.
  tests/slow/pending-costs.json holds the checks' costs and must not be opened by hand, so I summed them
  through `costOf` in a scratch script (208 s over 100 development logs). I then guessed a factor of 2 for
  the unaided run against the check. `zmdlogs list --costs` gives the check's replay seconds only.
- **Cause:** the unaided job's answer keeps no seconds, unlike the entry job's, which `list --costs` reads.
- **Suggestion:** the unaided job's answer records its seconds (a describing field). `zmdlogs list --costs
  --unaided` prints them, and measureTicket's unaided estimate reads their sum in place of
  UNAIDED_COST_FACTOR.
- **Files:** scripts/measure-jobs/unaided.ts, packages/logs/src/measuredrecords.ts,
  packages/cli/src/commands/zmdlogs/list.ts, scripts/measure.ts
- **Weight:** 1
- **Why it helps:** the unaided-only ticket's estimate then comes from measured times rather than a
  constant, and the quick-short-job head start goes to runs that really are quick.

## 7. Each commit message cost two extra tool calls

- **What happened:** the guard refuses `git commit -F scratch/msg.txt` while the file still holds the previous
  commit's message. The Write tool then refuses to overwrite a file not read since it last changed. So each
  commit took a Read, a Write, then the commit; the first time, also a refused commit. That was eleven
  commits this round.
- **Cause:** both checks are right alone (no stale message, no blind overwrite), but together they turn a
  routine commit into three steps.
- **Suggestion:** the guard also accepts `-F scratch/msg-<anything>.txt` for a file that is new or not the
  last commit's message, and CLAUDE.md's commit line says to write a fresh `scratch/msg-<n>.txt` per commit.
  The Write tool never needs a read for a new file. I didn't try this form with `bash-guard.ts --check-file`
  this round; the guard's message already suggests `scratch/msg-2.txt`, so it may work as is, and then only the
  CLAUDE.md wording changes.
- **Files:** scripts/bash-guard.ts, CLAUDE.md (the lead's)
- **Why it helps:** it saves one or two calls per commit, and agents commit after every point.

## What worked well

- `node scripts/runstate.ts wait … --limit 9.5` made the long locked waits a sub-agent faces workable, and
  `runstate --where` after the restart said in one call which run had died and what had finished.
- `identity --worker` answered the registry refactor's question directly ("every job kind answers the
  same"). The answer cache made the end-to-end `measure --unaided` and `--split commits --unaided` runs take
  seconds.
- scripts/edit.ts batches made the multi-block measure.ts edits safe, all or nothing.
- The kept gate windows were already rich enough (the event, the stretch, the press) that the merged
  tie-order probe needed no replay for four of its five keys.

## Outcome (round 71)

- 1 (A two-log worker identity check waited 20 min in the lock for 90 s of work): done (1625706d): agent A: identity.ts `--logs` of a few logs runs outside the lock.
- 2 (A container restart killed premerge after its 25 min queue wait): done (a6a295d8): agent A: a killed premerge's passed test files are the next run's.
- 3 (measure's queue-time decisions can only be tried by queueing a real measure): done (31111c74): agent A: `measure --dry-queue` runs the queue-time steps without a ticket.
- 4 (measure.ts is 4,200 lines; the queue-time functions are scattered through it): done (ba387ccd, 83a1026a, 54e9be26, 1834c932): agent A: the queue block as queueMeasure(argv), split out into scripts/measure-queue.ts; holdout-blindness reads measure-queue.ts too, and lead-files' test names it as the lock ticket's maker.
- 5 (The kept combo windows can't tell an `ahead` opening from an ordinary one): done (a3f7f9a7): agent C: the kept combo windows keep an opening's kind (ahead, forced).
- 6 (No kept per-log time for the unaided run): done (edb36734, c36ca514): agent C: `zmdlogs list --costs --unaided` prints each log's kept unaided run seconds, and measure's keptWork estimates an unaided run from them.
- 7 (Each commit message cost two extra tool calls): done (d5c81cd0): agent B: the bash guard's stale message file refusal names a fresh file first.
