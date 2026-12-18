# For the lead: round-70-c

Round 70's agent C (measure, kept records, the tie probe).

The timing-rules paragraph: measure now plays the examples itself before
it queues a timeline/ or assumptions.ts change (the round-69-cast-locks
report point 1; scripts/measure.ts smokeFirstFiles), and refuses a broken
one unless `--no-smoke-first`.

```
@@@ CLAUDE.md
<<<<<<<
change to the engine's timing rules (packages/engine/src/timeline/, kit
timing): `npm run smoke` (`npm run smoke -- --examples`: every example
=======
change to the engine's timing rules (packages/engine/src/timeline/, kit
timing): smoke --examples before the first measure of a timeline/ change
(measure runs it itself before it queues one and refuses a broken
example, `--no-smoke-first` queues anyway; round 70); `npm run smoke`
(`npm run smoke -- --examples`: every example
>>>>>>>
```

The answer cache's paragraph: a new job kind is one registry entry (the
round-68-measure-lock report point 1; scripts/measure-jobs/context.ts
JOB_KIND_SPECS).

```
@@@ CLAUDE.md
<<<<<<<
worktree's; a change to a worker module (scripts/measure-worker.ts, a
job kind's scripts/measure-jobs/<kind>.ts): tests/answer-cache.test.ts
=======
worktree's; a new job kind is a scripts/measure-jobs/context.ts
JOB_KIND_SPECS entry (its module, identity's checks, its view's job
builder; tests/answer-cache.test.ts names each piece it lacks, round
70); a change to a worker module (scripts/measure-worker.ts, a
job kind's scripts/measure-jobs/<kind>.ts): tests/answer-cache.test.ts
>>>>>>>
```

The lead's round start: `--unaided` now compares the sides by fight,
operator and gate, and runs per variant and per split part (the
round-69-census report point 1).

```
@@@ CLAUDE.md
<<<<<<<
otherwise; `--unaided` keeps the development logs' unaided runs, about
3.5 min of workers, for `zmdlogs unaided --all --kept-from <base>`;
=======
otherwise; `--unaided` keeps the development logs' unaided runs, about
3.5 min of workers, for `zmdlogs unaided --all --kept-from <base>`, and
a later `measure --unaided` compares each side, variant and `--split`
part by fight, operator and held combos (measuredrecords.ts
compareUnaided; an unaided-only run a short job, round 70);
>>>>>>>
```
