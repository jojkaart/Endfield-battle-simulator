# For the lead: round-110-a

"Long runs", a fix found while a job waits: `measure --repoint` is gone,
every stopped ticket keeps its place.

```
@@@ CLAUDE.md
<<<<<<<
  a fix found while a measure waits: `npm run measure -- --repoint`
  points the waiting ticket at the tree now, its place kept; a measure
=======
  a fix found while a locked job waits: stop it and queue the same job
  again within 30 min, its place is kept (testlock.ts claimPlace; a measure
  with other options is another job); a measure
>>>>>>>
```

The same bullet, what needs the lock and what `--each` does at the limit.

```
@@@ CLAUDE.md
<<<<<<<
  replays at once; round 64). Minutes of CPU (seed
  tables, `gear --rules`): `node scripts/with-lock.ts --name <job>
=======
  replays at once; round 64). `efsim rules` without `--guided`, and
  `diagnose`, take seconds to a minute of one thread: no lock, unless it
  plays on the old engine (`--contribution`). Minutes of
  CPU (`rules --guided`, `gear-loop`): `node scripts/with-lock.ts --name <job>
>>>>>>>
<<<<<<<
  each its own ticket and log, the next queued when the one before has its
  turn (lock-each.ts, round 84); `--history [hours]`: what the queue's waits were spent
=======
  each its own ticket and log, the next queued when the one before has its
  turn; it ends `partial` before the 2 h limit, and `--from <n>` runs what is
  left (lock-each.ts); `--history [hours]`: what the queue's waits were spent
>>>>>>>
<<<<<<<
  that one is past 3× its estimate), one job per wrap, never a batch script, never inside
=======
  that one is past its estimate), one job per wrap, never a batch script, never inside
>>>>>>>
<<<<<<<
  `--kind short` jobs run beside long ones), an estimated wait and a
  heartbeat on stderr, `--status` shows it (and what a measure queued
=======
  `--kind short` jobs run beside long ones), an estimated wait on stderr
  and at the end the code it ran, its seconds and CPU seconds, `--status` shows it (and what a measure queued
>>>>>>>
```

The restart bullet: the place is any stopped ticket's now.

```
@@@ CLAUDE.md
<<<<<<<
  in background mode; a restart's queued ticket leaves its place, which
  the same job queued again from the worktree within 30 min of the boot
  takes (testlock.ts claimPlace; `with-lock --status` lists the places,
  round 70).
=======
  in background mode, their queue places kept as any stopped ticket's
  (`with-lock --status` lists them).
>>>>>>>
```
