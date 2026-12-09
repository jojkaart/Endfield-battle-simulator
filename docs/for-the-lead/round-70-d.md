# For the lead: round-70-d

Round 70's agent D (tests' reach, runstate, the lock). Apply with `node
scripts/edit.ts docs/for-the-lead/round-70-d.md`, then `git rm` this file.

"Code layout", the identity paragraph: a run over every log keeps a proof
snapshots:update reads (the round-68-tests-reach report point 2).

```
@@@ CLAUDE.md
<<<<<<<
  data input changed either, round 64; `--full`: every log anyway;
=======
  data input changed either, round 64; `--full`: every log anyway; over
  every log under the default readings it hashes each log's snapshot
  entry too, and its "same" keeps a proof: snapshots:update at that tree
  copies the pending step's files of a kept run at the base's inputs
  (snapshots.ts provenPending; round 70);
>>>>>>>
```

"Tests:", the test builders: a script run in a throwaway repository (the
round-68-tests-reach report point 1).

```
@@@ CLAUDE.md
<<<<<<<
replayrecord-cases, several-targets-cases, arcane-window-cases). Shared test builders live in `tests/helpers/` (synthetic
kits and logs, buff history; a landing's kit-buff modifier by kitBuffKey's
=======
replayrecord-cases, several-targets-cases, arcane-window-cases). Shared test builders live in `tests/helpers/` (synthetic
kits and logs, buff history; a script a test runs in a throwaway repository,
its imports along: tests/helpers/script-copy.ts copyScriptClosure, round 70; a landing's kit-buff modifier by kitBuffKey's
>>>>>>>
```

"Worktrees and sub-agents", the waiting rule: a wait on a writer that has
ended (the round-69-team-chains report point 6) and identity's `same`
(the round-68-friction-tools report point 1).

```
@@@ CLAUDE.md
<<<<<<<
  75 (its line: the lock queue's estimate or the tests' count); Monitor on
=======
  75 (its line: the lock queue's estimate or the tests' count; exit 0
  on its job's success, identity's `same` too; STOPPED, exit 3, at once
  when no process has the file open: a job without a done line ended,
  round 70); Monitor on
>>>>>>>
```

"Worktrees and sub-agents", premerge: the journal check is a gate (the
round-68-unaided report point 2).

```
@@@ CLAUDE.md
<<<<<<<
runs every step (but skips the test suites when typecheck or lint
fails), re-runs files that only timed out, skips a suite another premerge
=======
runs every step (but skips the test suites when the journal check,
typecheck or lint fails, `--preflight` asking the journal first),
re-runs files that only timed out, skips a suite another premerge
>>>>>>>
```

"Worktrees and sub-agents", a restart: the queue keeps a restarted
ticket's place (the round-68-engine report point 1).

```
@@@ CLAUDE.md
<<<<<<<
  interrupted run's command line with a new output file, to start again
  in background mode.
=======
  interrupted run's command line with a new output file, to start again
  in background mode; a restart's queued ticket leaves its place, which
  the same job queued again from the worktree within 30 min of the boot
  takes (testlock.ts claimPlace; `with-lock --status` lists the places,
  round 70).
>>>>>>>
```
