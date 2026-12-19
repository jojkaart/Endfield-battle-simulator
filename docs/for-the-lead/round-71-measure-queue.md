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
