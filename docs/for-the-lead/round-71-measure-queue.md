# For the lead: round-71-measure-queue

This branch's proposed CLAUDE.md edits (docs/for-the-lead/README.md): apply with `node scripts/edit.ts docs/for-the-lead/round-71-measure-queue.md` on merge, then `git rm` this file.

CLAUDE.md line 1550: "measure.ts coveringPeers" (coveringPeers is declared in scripts/measure-queue.ts now).

```
@@@ CLAUDE.md
<<<<<<<
  (measure.ts coveringPeers, at most PEER_WAIT_MAX_MS; `--no-wait-peer`
=======
  (measure-queue.ts coveringPeers, at most PEER_WAIT_MAX_MS; `--no-wait-peer`
>>>>>>>
```

CLAUDE.md line 1575: "measure.ts measureTicket" (measureTicket is declared in scripts/measure-queue.ts now).

```
@@@ CLAUDE.md
<<<<<<<
  estimate, measure.ts measureTicket); the queue's model is
=======
  estimate, measure-queue.ts measureTicket); the queue's model is
>>>>>>>
```

CLAUDE.md line 578: snapshots:update's watch (the round-70-unaided-views report point 1): a plain run now leaves out only the test files outside the suites it runs (snapshots.ts runReads), where it had counted every test file.

```
@@@ CLAUDE.md
<<<<<<<
change; a test file under tests/, not tests/helpers/, doesn't count; it
=======
change; a test file under tests/, not tests/helpers/, outside the suites
it runs doesn't count (snapshots.ts runReads); it
>>>>>>>
```

CLAUDE.md line 1406: premerge and snapshots:update stop for main by default in a linked worktree (the round-70-unaided-views report point 2, premerge.ts stopsForMain).

```
@@@ CLAUDE.md
<<<<<<<
lacks, and with `--stop-if-main-moved` stop there or give up the lock's
wait when main moves meanwhile (`partial`: merge main, run it again). A game-data
=======
lacks, and in a worktree (`--stop-if-main-moved` elsewhere; premerge.ts
stopsForMain, `--no-stop-if-main-moved` keeps going) stop there or give up
the lock's wait when main moves meanwhile (`partial`: merge main, run it
again). A game-data
>>>>>>>
```

CLAUDE.md line 706: measure's `--dry-queue` (the round-70-measure-records report point 3).

```
@@@ CLAUDE.md
<<<<<<<
options, checked before it queues; with no reference named and stale
=======
options, checked before it queues (`--dry-queue`: its queue-time
decisions, at once or queued, kept answers, the ticket's lane and
minutes, said and nothing queued; round 71); with no reference named and stale
>>>>>>>
```

CLAUDE.md line 1399: a killed premerge's passed files (the round-70-measure-records report point 2).

```
@@@ CLAUDE.md
<<<<<<<
partial` (exit 75): the passed steps are reused, so run it again rather
than raising the limit. Before the final snapshots:update and premerge
=======
partial` (exit 75): the passed steps are reused, so run it again rather
than raising the limit (a run a restart killed: the files its suites
passed are the next run's at the same tree, premerge.ts takePartial,
round 71). Before the final snapshots:update and premerge
>>>>>>>
```
