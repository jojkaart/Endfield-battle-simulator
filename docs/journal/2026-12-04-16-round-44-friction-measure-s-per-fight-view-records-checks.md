## 2026-12-04: Round 44 friction: measure's per-fight view records, checks before the commit, the paperwork

**Goal.** Friction round 44 (base 7d8aeff, two agents, no network): five reports, 18 points. Agent A ("tools and
paperwork"): measure's per-fight records for the per-operator views (the round-43-bias report point 2, the
round-43-resources report point 3, the round-43-time-gates report point 3), WORKER_BLOB and lint:changed (the
round-42-tools report points 1 and 2, the round-43-time-gates report point 4), the progress reporter (the
round-42-tools report point 3), the friction process (its point 4), and the paperwork for both agents. Agent B
("structure"): energy in the replay and `efsim kit`, the lock a press met, the JUMPDROP path, the totals parts' crit
and twin, `cli-ab --placement --joins`, identity's per-target parts (its report:
docs/friction/2026-12-04-round-44-structure.md). Nothing was to move a verdict.

**Done (A).**
- **Per-fight records from measure's answers** (ffd3564). scripts/measured-records.ts: the worker keeps each
  development log's resources record, gate rows and bias rows in its entry answer (MeasureAnswer.records, a
  describing extra, computed after the traced run from the check it made anyway: milliseconds). `zmdlogs resources`,
  `zmdlogs gates` and the bias probe read them from the answer cache for this code, fixture and readings, and replay
  only the logs it lacks (`--fresh`: every log). A view whose logs are all kept takes no lock (Subcommand.replays in
  zmdlogs.ts). Never a hold-out's: the worker skips holdout/ keys and split ids (recordsWanted), and keptRecords
  refuses one.
- **Checks before the commit** (41b6659). `node scripts/answer-cache.ts --worker-blob [--write]`. lint:changed runs
  holdout-blindness, landing-value-readers (a new `adding` form: the diff's added lines match `.exact`) and the
  WORKER_BLOB check.
- **The progress reporter** (087ea65). A FAIL line is now followed by the failed tests and their first error lines,
  and the run ends with `EFSIM-DONE vitest pass|fail <passed>/<files>`. premerge, snapshots, smoke and verify-at
  set EFSIM_PROGRESS_DONE=0 so their own done line stays last.
- **The friction process** (ec02edc). The backlog writer takes about two points fewer, and each point is committed
  before the next.
- **Paperwork.** The outcomes, the reports moved to docs/friction-done/ with docs/friction-done/2026-12-04-round-44.md,
  and docs/friction/2026-12-04-backlog-after-round-44.md. One point is carried (landHit's phases, which B didn't
  attempt). One accuracy entry is new: operatorBias reading TotalPart.twin, which would move the several-targets
  fights' `bias operator` keys.

**Decisions.**
- **The answer cache, not a measure tree.** The cache is keyed by code, fixture and readings, so a view can't read
  another code's records and needs no "is this tree's code the working tree's" check.
- **How the CLI reads the cache.** The cache's key lives in scripts/, so the CLI reads it through a run-time import
  of the script, as viewlock.ts already does for testlock.ts. Moving the key into a package is
  docs/friction/2026-12-04-round-44-tools.md point 1.
- **Records computed outside traceReadings,** so a record's reads don't widen MeasureAnswer.read: a variant's reach
  stays the entry's.
- **Combo windows not kept.** The gates' windows need a replay traced per operator, and snapshotEntry takes no
  trace. They come from the replayed logs only (the round-44-tools report point 2).

**Checks.** `identity.ts --base 7d8aeff` before the merge: "a move" (0 of 100 development logs, 0 of 29 hold-outs,
a count). The 46 related test files pass. On 40d9, tests/measured-records.test.ts checks each record against its
view's own computation. After a two-log measure, resources and bias read the kept records and print the same as
`--fresh` (1.2 s against 3.5 s). The merge of main (agent B) conflicted in measure-format.ts, resolved with B's
JOB_FORMATS and `--worker-blob --write`, and in the bias probe, which keeps recordsOf. For B's three-argument
operatorBias, recordsOf passes the old fourth argument too, so older commits read the same. The final snapshots:update
and premerge are in the hand-back.

**Problems.** scripts/edit.ts can't resolve a conflict: its block separator is git's `=======`, so the
conflict-marker blocks were applied wrongly. A scratch script repaired the two files. Resolve conflicts with Edit,
or a script.
