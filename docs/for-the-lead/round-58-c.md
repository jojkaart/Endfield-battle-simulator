# For the lead: round 58 agent C

Friction round 58, agent C's CLAUDE.md lines (docs/for-the-lead/README.md):
check with `node scripts/edit.ts docs/for-the-lead/round-58-c.md --dry-run`,
apply without it, then `git rm` this file in the merge.

"Code layout": split-module.ts moves into another folder and through a
barrel (the round-56-engine-records report point 1).

```
@@@ CLAUDE.md
<<<<<<<
- A module split is a move: `node scripts/split-module.ts <file.ts> --to
  <new.ts>=<name>,… [--dry-run]` (`--copy <name>,…`: a helper the moved
=======
- A module split is a move: `node scripts/split-module.ts <file.ts> --to
  <new.ts>=<name>,… [--dry-run]` (<new.ts> another folder's too,
  `../timeline/statekey.ts`, `--via <barrel.ts>`: the original and its
  folder's importers read the moved names through the barrel, planning's
  ../core.ts; round 58) (`--copy <name>,…`: a helper the moved
>>>>>>>
```

"Tests:": a test file's split is a tool (the round-56-tests-lock report
point 1).

```
@@@ CLAUDE.md
<<<<<<<
not the kit's); after a split, `npm run prune-unused --
<files>` drops the imports and helpers each half no longer uses.
=======
not the kit's); a test file's split: `node scripts/split-tests.ts <src>
--to <dest> <title substring>… [--dry-run]` (the describes' statements
go along, relative paths are rewritten for the new folder, both halves
pruned, the test count kept; round 58); after a hand split, `npm run
prune-unused -- <files>` drops the imports and helpers each half no
longer uses.
>>>>>>>
```

"Tests:" (smoke): the logs a kept measure moved (the
backlog-after-round-56 point 3).

```
@@@ CLAUDE.md
<<<<<<<
owner's rules check, the examples; it prints the test files outside its
own that name what the change touched, `--named` runs them, and says
=======
owner's rules check, the examples; it prints the test files outside its
own that name what the change touched, and, from a kept measure of its
code against the merge base (the answer cache, nothing replayed), the
logs the change moved with the tests replaying them, `--named` runs
both, and says
>>>>>>>
```

"Worktrees and sub-agents", the lead's paragraph: a speed brief cites the
hot-path shapes (the round-57-speed report point 3).

```
@@@ CLAUDE.md
<<<<<<<
the profile led into landing.ts, events.ts, buffs.ts and actions.ts,
none of them the brief's); a brief
=======
the profile led into landing.ts, events.ts, buffs.ts and actions.ts,
none of them the brief's; it cites docs/design/rules.md "Hot-path
shapes" before a record's shape is proposed, round 58); a brief
>>>>>>>
```

"Friction reports": a branch's CLAUDE.md lines as a file (the
round-56-engine-records report point 2), and a point's weight (the
round-56-cli-paperwork report point 2).

```
@@@ CLAUDE.md
<<<<<<<
When a sub-agent finishes a task, resume it once more and ask for a friction
report: structural problems in the code design, repository, docs or tools
=======
A branch's CLAUDE.md lines (CLAUDE.md is the lead's) go in
docs/for-the-lead/<slug>.md as scripts/edit.ts blocks (its README):
`node scripts/check-links.ts` takes a stale CLAUDE.md citation such a
block replaces as proposed, not failing (`--propose <slug>` writes the
block), `npm run merge` names the file, and the lead applies it with
`node scripts/edit.ts` and `git rm`s it (round 58). A report point that
is a search, a new rule or anything measured carries a `**Weight:** n`
line, which `friction.ts size` counts (round 58).

When a sub-agent finishes a task, resume it once more and ask for a friction
report: structural problems in the code design, repository, docs or tools
>>>>>>>
```
