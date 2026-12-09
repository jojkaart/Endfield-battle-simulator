## 2026-12-09: Round 70 agent D: tests' reach, runstate, the lock

Goal: friction round 70, agent D's six points (11 weighted): the snapshots'
pending step after a move identity proved, a restart's lost queue place,
testlock.ts's re-exports, runstate's waits, a throwaway repository's copied
scripts, and premerge's journal step.

Done:

- **identity proves a move to snapshots:update** (the round-68-tests-reach
  report point 2). A run over every log under the default readings also
  hashes each log's snapshot entry (the entry job, part `entry`), so a
  change only to how an entry is made from the check differs too; after
  "same" it keeps a proof (snapshots.ts keepIdentityProof: the pending key
  at --base and at the tree, in the git directory's
  efsim-identity-proofs.jsonl) unless a file that writes the pending files
  differs (PENDING_WRITERS; tests/identity.test.ts classes every file of
  the pending step's closure outside packages/). snapshots:update with no
  kept run of its key copies the kept run of a proof's base key
  (provenPending). Checked end to end: `identity --base c22d499 --full`
  answered "same" and kept a proof naming the main checkout's kept run.
  Cost: the entry jobs double a side's replays where the answer cache
  hasn't them (the tree side came from the cache here).
- **A restart keeps a queued ticket's place** (the round-68-engine report
  point 1): an earlier boot's ticket leaves its place (`<queue>.pruned/`);
  the first new ticket of the same worktree, kind and label (a premerge by
  kind alone: its label names the suites it still runs) within 30 min of
  the boot takes its arrival. `with-lock --status` and `runstate --rerun`
  list the places.
- **testlock.ts re-exports nothing of lockqueue.ts** (the
  round-68-measure-lock report point 2): ten importers repointed (measure.ts
  as an import-only commit naming agent C).
- **runstate wait** (the round-68-friction-tools report point 1, the
  round-69-team-chains report point 6): doneExit takes each job's success
  word (DONE_SUCCESS: identity `same`, wait-ref `moved`), a test classes
  every done-line word the scripts write; a file no process has open
  (/proc fds) and quiet 5 s is STOPPED at once. lint:changed notes a test
  file another live worktree adds too (runstate.ts sameNewTests; the
  round-68-unaided report point 3; lint-changed.ts is E's, one call).
- **tests/helpers/script-copy.ts copyScriptClosure** (the
  round-68-tests-reach report point 1): merge.test.ts names journal.ts
  alone; tests/test-inputs.test.ts (E's file) refuses a hand copy.
- **premerge's journal check is a gate** (the round-68-unaided report
  point 2): a failed gate skips the suites and tools, the other gates
  still run; `--preflight` runs `journal.ts --check`.

Decisions: the proof hashes the entry job's answer rather than adding a
part to measure-jobs/identity.ts (C's file, and a JOB_FORMATS bump);
the closure test lives in tests/identity.test.ts because a "packages/"
literal in tests/snapshot-file.test.ts, which lists a folder, read as an
unregistered source scan. Not done: split-module's `--drop-reexport`
(the report's general half) and the main-moved line's "run npm run
journal" note (test-inputs.ts, E's).
