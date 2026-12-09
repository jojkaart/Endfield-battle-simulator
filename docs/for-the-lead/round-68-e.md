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

"Friction reports", the paperwork line: each branch still writes its own journal entry (the backlog-after-round-66 point 3: an agent read "no paperwork" as its own entry too).

```
@@@ CLAUDE.md
<<<<<<<
backlog, the outcomes, the summary, the journal) is a fresh agent's once
the round's branches have merged (docs/friction/README.md step 5; round
=======
backlog, the outcomes, the summary, the round's journal entry) is a
fresh agent's once the round's branches have merged, each branch still
writing its own journal entry (docs/friction/README.md step 5; round
>>>>>>>
```

The in-game tests paragraph: a test number per agent, and the renumbering at a clash (the round-67-teammates report point 4: two agents of round 67 took test 131).

```
@@@ CLAUDE.md
<<<<<<<
--fix`) and tell the owner
when a new test becomes ready. Logs first: never ask the owner for
=======
--fix`) and tell the owner
when a new test becomes ready. A round whose agents may add tests: the
lead's brief gives each its next number ("B: 132"); a clash found at a
merge: `node scripts/check-links.ts --renumber-test <old> <new>` on the
branch (its heading, links and mentions in the lines it added; round
68). Logs first: never ask the owner for
>>>>>>>
```

"Worktrees and sub-agents", the commit item: several points' edits in the same files, one commit each (the round-66-engine report point 1).

```
@@@ CLAUDE.md
<<<<<<<
  the index's lines and refuses a staged file that doesn't typecheck) (by pathspec; `git mv` / `git rm` stage on their own, but only the
=======
  the index's lines and refuses a staged file that doesn't typecheck;
  several points' edits in the same files, one point's edits files
  alone: `node scripts/commit-hunks.ts --edits <edits file>… -F
  scratch/msg.txt`, the index's text with their blocks applied; `node
  scripts/edit.ts <edits file> --reverse` takes them out of the tree,
  round 68) (by pathspec; `git mv` / `git rm` stage on their own, but only the
>>>>>>>
```

"The lead" paragraph, lead-status: several words ranked, each list capped (the round-67-world-hold report point 5).

```
@@@ CLAUDE.md
<<<<<<<
says whether docs/open-problems.md marks it fixed, open or both, and the
tests citing it, "a live lead" first; a theme
=======
says whether docs/open-problems.md marks it fixed, open or both, and the
tests citing it, "a live lead" first; with several leads the sections
and journal entries naming most of them first, each list capped,
`--all` whole, round 68; a theme
>>>>>>>
```
