# For the lead: round-70-f

Round 70's agent F (friction.ts, check-links, lead-files, the docs).

The in-game tests' paragraph: a clash is fixed inside the merge too
(`--side`), premerge's preflight names one before it, and the queue table
has no rank column (the round-68-friction-tools report point 2, the
round-69-team-chains report point 4).

```
@@@ CLAUDE.md
<<<<<<<
lead's brief gives each its next number ("B: 132"); a clash found at a
merge: `node scripts/check-links.ts --renumber-test <old> <new>` on the
branch (its heading, links and mentions in the lines it added; round
68). Logs first: never ask the owner for
=======
lead's brief gives each its next number ("B: 132"); a clash (`node
scripts/premerge.ts --preflight` names one: check-links.ts
testNumberClashes): `node scripts/check-links.ts --renumber-test <old>
<new>` on the branch (its heading, links and mentions in the lines it
added; round 68), or inside the conflicted merge with `--side
ours|theirs` (the lines whose text that side added; round 70). The
queue table's rows have no rank number: the order is the rank, and a
new test is one added row at its place (round 70). Logs first: never ask the owner for
>>>>>>>
```

The lead-files paragraph: `--record type:<Name>` for a sub-record's field
(the round-69-cast-locks report point 4).

```
@@@ CLAUDE.md
<<<<<<<
record kind measure keeps for a view, `ticket[:<field>]` the test
lock's Ticket (the jobs whose runLockedAsync / holdLock calls make it),
=======
record kind measure keeps for a view, `ticket[:<field>]` the test
lock's Ticket (the jobs whose runLockedAsync / holdLock calls make it),
`type:<Name>` a sub-record other records hold (ChainStep: its
declaration, its holders, every file naming it, where a field-by-field
copy names its type; with its holder's `state:<field>`, round 70),
>>>>>>>
```

The friction paragraph: `carry --title`, `outcomes --apply`, and a
docs-only commit left out beside a code commit (the round-68-paperwork
report points 1 to 3).

```
@@@ CLAUDE.md
<<<<<<<
backlog: `node scripts/friction.ts carry <backlog> <n,…|none> --lists
[--park <n,…>] [--unpark <words>]` (`--unpark`: a parked point a new report
hits, its full text on stderr). A round's commit messages name the
=======
backlog: `node scripts/friction.ts carry <backlog> <n,…|none> --title
"<its title>" --lists [--park <n,…>] [--unpark <words>]` into the new
backlog's file (`--unpark`: a parked point a new report hits, its full
text on stderr; `--title`: its title and a Task placeholder line, which
`summary --backlog` replaces with its draft; round 70). A round's commit messages name the
>>>>>>>
<<<<<<<
final checks, what's left): both drafts to edit; `friction.ts
=======
final checks, what's left): both drafts to edit (a commit of docs alone,
a branch's journal commit, is left out of a point a code commit names;
round 70), then `friction.ts outcomes --apply <the edited printout>`
appends each section to its report, all or nothing (round 70); `friction.ts
>>>>>>>
```
