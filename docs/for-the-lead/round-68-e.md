# For the lead: round-68-e

Round 68 agent E's proposed CLAUDE.md edits (docs/for-the-lead/README.md): apply with `node scripts/edit.ts docs/for-the-lead/round-68-e.md` on merge, then `git rm` this file.

"Worktrees and sub-agents", the "Long runs" item: the sub-agent's form of the waiting rule (the round-66-lock report point 1: a sub-agent can't receive a background job's completion notice; `wait`'s exit-75 line now says how far the run has got).

```
@@@ CLAUDE.md
<<<<<<<
  limit, its end the wake-up (exit 75: its limit, start it again;
  docs/design/tests.md "The waiting rule"); Monitor on
=======
  limit, its end the wake-up (exit 75: its limit, start it again;
  docs/design/tests.md "The waiting rule"); a sub-agent, whose turn
  ends with its last reply, never gets a background notice: it starts
  the job in background mode, then calls `node scripts/runstate.ts
  wait <file> <job> --limit 9.5` in the foreground, again on each exit
  75 (its line: the lock queue's estimate or the tests' count); Monitor on
>>>>>>>
```

"The lead" paragraph, lead-files' `--record`: a record outside the engine (the round-66-lock report point 3: a Ticket field's brief named its readers, and it was written at measure.ts's runLockedAsync call).

```
@@@ CLAUDE.md
<<<<<<<
record kind measure keeps for a view, a field's writers first (the
brief pastes it, not the report's Files line); `--files-line "<line>"`: a
=======
record kind measure keeps for a view, `ticket[:<field>]` the test
lock's Ticket (the jobs whose runLockedAsync / holdLock calls make it),
a field's writers first (the brief pastes it, not the report's Files
line; another shared record's brief names its writers by a grep, round
68); `--files-line "<line>"`: a
>>>>>>>
```
