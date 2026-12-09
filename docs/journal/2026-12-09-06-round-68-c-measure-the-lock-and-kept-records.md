## 2026-12-09: Round 68 C: measure, the lock and kept records

Goal: agent C of friction round 68 (base 72f4768), ten points on measure, the test lock and
measure's kept records. A tooling round: no scoreboard number moves.

Done:

- A measure job kind `unaided` (scripts/measure-jobs/unaided.ts, JOB_FORMATS `unaided: 1`):
  `npm run measure -- --unaided` runs `zmdlogs unaided`'s defaults on every development log at
  the code and the base, kept in the answer cache, and prints each side's mean error;
  `zmdlogs unaided --kept-from <ref>` reads them with nothing replayed (the check's bias from
  that commit's records too), and without it reads this code's kept runs and replays the rest.
  At 72f4768: 94 fights, mean −24.2%, mean |·| 26.0% (the round-67 number), in 206 s of
  workers; the view then takes seconds. identity.ts `--worker` runs the kind.
- measure with `--with-*` jobs queues as a long job whose estimate adds the jobs' recorded runs
  (measureTicket); the exclusive wait's status line was already round 66's (1e29c1b).
- measure.ts main's selection is `selectKeys` (readers passed in; main and cachePlan) and its
  variant routing `routeVariants`: holdout-blindness and measure.test call them instead of
  matching main's source text.
- testlock.ts's queue model moved to scripts/lockqueue.ts (split-module `--reexport`: no importer
  changed; testlock re-exports the names until the lead drops it after the merge). Its jobLabel's
  local `main` had to be renamed first: split-module read it as the module's `main`.
- `node scripts/answer-cache.ts --count --at <ref>`: a commit's kept plain entries and unaided
  runs; measure's cache line says when the base isn't measured whole yet.
- Kept record kinds are declared once (measuredrecords.ts RECORD_VIEW_MODULES); keptLine's
  `rest` ("replayed" or "left out"); a record's unit and size budget (frames, exact values,
  RECORD_BYTES_BUDGET 100 kB median) and `node scripts/measured-records.ts --sizes` (at 72f4768
  the medians run from 1.7 kB, resources, to 77 kB, damageSides).
- The lock's docs: EFSIM_TEST_LOCK_FILE and that a locked command loads only after its wait.
- bench ends with a `to quote:` line; rules.md says speed sections quote it.
- A locked zmdlogs view's rerun ends with `EFSIM-DONE zmdlogs-<view> pass|fail` for runstate wait.

Problems: the container restarted mid-round and killed the base measure; run again, it read
the plain entries from the answer cache and only the unaided runs cost time. The bash guard
judges by main's copy, so `zmdlogs unaided --all --kept-from` is refused in the foreground
until this branch merges (the worktree's copy says ok).
