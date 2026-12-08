# For the lead: round-66-a

"Long runs": the waiting rule (round 66, the round-64-lint-premerge report point 3, the round-64-measure-identity
report point 7, the round-64-paperwork report point 6: a Monitor ends at 30 min, a locked job's queue is longer).

```
@@@ CLAUDE.md
<<<<<<<
  progress to a new file per run, then wait with Monitor on
  `until grep -q '^EFSIM-DONE <job> ' scratch/x.log; do sleep 15; done`
  with the job's own name (snapshots, premerge, measure, verify-at, bench end with
=======
  progress to a new file per run; its own completion notice wakes you
  (a locked job's queue outlives Monitor's 30 min); a run whose notice
  you won't get (started before a summary, inside another job): `node
  scripts/runstate.ts wait scratch/x.log <job>` in background mode, 2 h
  limit, its end the wake-up (exit 75: its limit, start it again;
  docs/design/tests.md "The waiting rule"); Monitor on
  `until grep -q '^EFSIM-DONE <job> ' scratch/x.log; do sleep 15; done`
  only for a wait sure to end within 30 min,
  with the job's own name (snapshots, premerge, measure, verify-at, bench end with
>>>>>>>
```

"Long runs": a locked zmdlogs view reads the tree when its turn comes (round 66, the round-65-unaided report point
1: three requeues of an hour each, on the belief that it kept its queue-time code).

```
@@@ CLAUDE.md
<<<<<<<
  lock itself (viewlock.ts): the same background mode; a cached view
=======
  lock itself (viewlock.ts): the same background mode, the view a new
  process when its turn comes, so a fix made meanwhile reaches it with
  no requeue (with-lock around it: one ticket); a cached view
>>>>>>>
```

"Long runs", the rule driver's proof: the quick check per step (round 66, the round-65-speed report point 5: each
speed agent wrote its own playRules sum).

```
@@@ CLAUDE.md
<<<<<<<
  behaviour-preserving change to the rule driver or the timeline: `node
  scripts/with-lock.ts --kind single --at worktree node
=======
  behaviour-preserving change to the rule driver or the timeline: per
  step `node scripts/probes/planning/rule-runs.ts --team <name> --seeds 4
  --quiet` outside the lock (seconds a team, the digests against the
  base's), and at the end `node
  scripts/with-lock.ts --kind single --at worktree node
>>>>>>>
```
