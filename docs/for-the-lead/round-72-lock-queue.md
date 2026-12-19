# For the lead: round-72-lock-queue

Round 72's agent B (the test lock's queue, snapshots, premerge, runstate,
verify-at, the answer cache).

"Long runs", the with-lock paragraph: a job of several threads under
10 minutes now runs in the side lane too (the round-71-player-model report
point 2 and the round-71-rossi-combo-ultimate report point 1), and the
history's what-if.

```
@@@ CLAUDE.md
<<<<<<<
  beside a long job (round 62); `--workers <n>` for a job of n threads, n of those
  slots, so single jobs run beside it; a holder past its estimate shows
=======
  beside a long job (round 62); `--workers <n>` for a job of n threads, n of those
  slots, so single jobs run beside it, and one expected under 10 min goes in
  the side lane too (round 72: `with-lock --workers 3 --expect 3 npm run -s
  efsim -- rules …`; a plain job says so; `--history 72 --what-if` plays the
  history's arrivals under the lane rule, lockqueue.ts replayArrivals); a holder past its estimate shows
>>>>>>>
```

"Long runs" again, before the measure tests: verify-at takes the branch's
tests/ helpers along (the round-71-unaided-views report point 1).

```
@@@ CLAUDE.md
<<<<<<<
test that should fail before the change: `node scripts/verify-at.ts <base>
--test <file> -t <name>`. A build offset: `efsim zmdlogs offsets --all`
=======
test that should fail before the change: `node scripts/verify-at.ts <base>
--test <file> -t <name>` (`--with-helpers`: the tests/ helpers it imports
go along from the tree; what the base still lacks is named, round 72). A build offset: `efsim zmdlogs offsets --all`
>>>>>>>
```

"Worktrees and sub-agents", the preflight sentence: preflight now says
whether snapshots:update is due (the round-71-versions-casts-leadfiles
report point 3).

```
@@@ CLAUDE.md
<<<<<<<
docs/for-the-lead/ files still applying; snapshots:update asks the same
before it queues and stops, `--no-preflight` runs anyway); premerge and snapshots:update
=======
docs/for-the-lead/ files still applying; snapshots:update asks the same
before it queues and stops, `--no-preflight` runs anyway; its last line
says whether snapshots:update is due: a kept measure of HEAD's code that
matches the snapshots' log verdicts needs none, answer-cache.ts
snapshotsNeed, round 72); premerge and snapshots:update
>>>>>>>
```

"The lead", the files each parallel agent edits: a declaration another
branch moved (the round-71-unaided-views report point 5).

```
@@@ CLAUDE.md
<<<<<<<
--touching` lists what other worktrees' branches changed so far; `node
=======
--touching` lists what other worktrees' branches changed so far, and
`--touching <file>:<function>` the branches that moved, deleted or edited
that declaration, and main's move of it, round 72; `node
>>>>>>>
```
