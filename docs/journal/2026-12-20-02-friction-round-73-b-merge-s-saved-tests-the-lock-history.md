## 2026-12-20: Friction round 73 B: merge's saved tests, the lock history, verify-at's types, the snapshots run test

Goal: friction round 73's agent B points, on fbc28f03: the backlog-after-round-72
point 1 and the round-72-lock-queue report points 1–3. A tooling round: no log,
unaided number or example total moves.

- **merge --tests' saved list** (the backlog point 1): it was
  scratch/runs/merge-tests.json, the merge-tests job's own run record, so the
  previous `--tests` run's record overwrote it and `--tests` crashed on the
  record's missing `head`. merge.ts SAVED_TESTS is now
  scratch/merge/saved-tests.json, and readSavedTests refuses a file without a
  `head` string and a `files` list, naming its fields. runstate.ts
  runRecordFile is the one path of a job's record (startRun, endRun, and
  at-commit.ts snapshotsInFlight, its one read elsewhere), and
  tests/runstate.test.ts holds every other script's code off scratch/runs/.
- **The lock history** (point 1): a history line (lockqueue.ts Past, written
  by pastOf) now keeps the ticket's estimate, `declared` (--expect) and
  `workers`. replayArrivals estimates a run as it was queued where the line
  keeps it, its ticket taking the recorded workers; `--what-if` moves only a
  run of declared threads or estimate under 10 min. Older lines keep the old
  guesses (the key's earlier runs; run time under 10 min), counted apart in
  the what-if's header. The history is append-only and its older lines stay
  readable: no format change.
- **verify-at's types** (point 2): a test that fails at the base is now
  typechecked there (typecheck-scratch.ts typeErrors on the copied test and
  helpers, the base's tsconfig), with or without `--with-helpers`; an option,
  member or export its types lack (verify-at.ts missingByTypes) makes the
  verdict "can't run there", exit 2. The report's own case,
  tests/teammate-invariants.test.ts at e2971f42~1 `--with-helpers`, now says
  "type check: atPress missing at the base" (it had read "fails, as it
  should", on its sanity check). Checked on "fails" only: a passing or
  unloadable run needs no typecheck.
- **The snapshots run under the lock** (point 3): tests/snapshot-file.test.ts
  spawns scripts/snapshots.ts with a record whose code is the tree's with one
  path more and an unknown flag: it refuses on that path, never reads the flag,
  and ends `EFSIM-DONE snapshots fail` in about a second. The report's worry,
  every tracked path printed, went away by naming only the extra path. The
  spawn's run record would have overwritten the worktree's own
  scratch/runs/snapshots.json (a real snapshots run's, which `--where` and
  at-commit read; a premerge's suites run this file meanwhile), so runstate.ts
  RUNS_DIR takes EFSIM_RUNS_DIR, which the test sets to a temporary folder.

For the lead: docs/for-the-lead/round-73-b-lock-merge.md (CLAUDE.md's
verify-at sentence). The backlog file's "Closed by" lines are left to the
paperwork (the round's rule: the reports in docs/friction/ aren't edited).
