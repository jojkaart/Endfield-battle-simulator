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
