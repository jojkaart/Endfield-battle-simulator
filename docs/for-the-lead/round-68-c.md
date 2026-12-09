# For the lead: round-68-c

Round 68's agent C (measure, the lock and kept records). Apply with
`node scripts/edit.ts docs/for-the-lead/round-68-c.md`, then `git rm` this file.
After the merge, testlock.ts's re-export of the names moved to scripts/lockqueue.ts
(split-module `--reexport`, so no other agent's importer changed) can be dropped:
`node scripts/split-module.ts` has no "drop the re-export" step, so point the
importers at lockqueue.ts by hand and delete the `export { … } from "./lockqueue.ts"` and `export type` lines (testlock.ts, its end).

The lead's round start (the round-67-teammates report point 3 and the round-66-engine
report point 4): the base's unaided runs kept too, and the count that says it's whole.

```
@@@ CLAUDE.md
<<<<<<<
The lead: at a round's start, run `npm run measure -- --at <base>` once
(background mode), so every agent's first measure reads the base from
the answer cache (round 34: 383 s of lock per agent otherwise), with a
=======
The lead: at a round's start, run `npm run measure -- --at <base>
--unaided` once (background mode), so every agent's first measure reads
the base from the answer cache (round 34: 383 s of lock per agent
otherwise; `--unaided` keeps the development logs' unaided runs, about
3.5 min of workers, for `zmdlogs unaided --all --kept-from <base>`;
`node scripts/answer-cache.ts --count --at <base>` counts what is kept), with a
>>>>>>>
```

The kept-records views' list gains unaided's runs and the record rules (the
round-66-log-views report point 2).

```
@@@ CLAUDE.md
<<<<<<<
MeasuredRecords.matched) and in `hits --layers` (its "kit k", MeasuredRecords.kitWindows;
round 64): that commit's kept records, nothing replayed, no
lock, after `npm run measure -- --at <ref>`; a view at a tree whose code kept
=======
MeasuredRecords.matched), in `hits --layers` (its "kit k", MeasuredRecords.kitWindows;
round 64) and in `unaided` (the runs `measure --unaided` kept, round 68): that commit's kept records, nothing replayed, no
lock, after `npm run measure -- --at <ref>` (a record kind is a
measuredrecords.ts RECORD_VIEW_MODULES line; its unit and size budget:
docs/design/tests.md, `node scripts/measured-records.ts --sizes`); a view at a tree whose code kept
>>>>>>>
```

The guard's kept-records exception names unaided too (its module's `replays`, this round).

```
@@@ CLAUDE.md
<<<<<<<
  reading measure's kept records, `resources|decisions|gates --all
  --kept-from <ref>`, goes by the logs it would still replay, as the CLI:
=======
  reading measure's kept records, `resources|decisions|gates|unaided --all
  --kept-from <ref>`, goes by the logs it would still replay, as the CLI:
>>>>>>>
```

The waiting rule: a locked zmdlogs view's own done line (the round-67-world-hold report
point 6).

```
@@@ CLAUDE.md
<<<<<<<
  `EFSIM-DONE <job> pass|fail|killed` on stdout, with-lock `EFSIM-DONE
  <--name> exit <n>` on stderr, so a redirected stdout keeps only the
=======
  `EFSIM-DONE <job> pass|fail|killed` on stdout, with-lock `EFSIM-DONE
  <--name> exit <n>` and a locked zmdlogs view `EFSIM-DONE zmdlogs-<view>
  pass|fail` on stderr, so a redirected stdout keeps only the
>>>>>>>
```

The lock's model and its private queue (the round-66-lock report points 2 and 4).

```
@@@ CLAUDE.md
<<<<<<<
  now waits, and how many tickets this worktree holds: one `--split
  commits` waits once; each measure ticket's commits).
=======
  now waits, and how many tickets this worktree holds: one `--split
  commits` waits once; each measure ticket's commits; a measure with
  `--with-*` jobs queues as a long job, their recorded runs in its
  estimate, measure.ts measureTicket); the queue's model is
  scripts/lockqueue.ts (testlock.ts the lock's jobs); a command under
  with-lock is spawned after its wait, so it loads the tree then;
  `EFSIM_TEST_LOCK_FILE=<file>` gives a test its own queue.
>>>>>>>
```

bench's quotable line (the round-66-engine report point 2).

```
@@@ CLAUDE.md
<<<<<<<
  commits' code in one exclusive ticket; `--keep-output <dir>`), never
  two runs at different times. Another
=======
  commits' code in one exclusive ticket; `--keep-output <dir>`; it ends
  with a `to quote:` line, the command a doc's speed claim quotes), never
  two runs at different times. Another
>>>>>>>
```
