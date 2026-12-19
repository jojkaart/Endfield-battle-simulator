# For the lead: round-71-guard-registries

Friction round 71, agent B (the bash guard, test-inputs, lint-changed, the
registries, merge, the worktree setup).

The "may touch with a note" rule in the lead's brief paragraph: which of
two dependent commits goes first, and the guard's new refusal (the
round-70-tests-reach report point 1).

```
@@@ CLAUDE.md
<<<<<<<
an edit there is one function, committed alone, its message naming the
other agent); where
=======
an edit there is one function, committed alone, its message naming the
other agent; of two commits that depend on each other, the one valid
alone first, an importer repointed to where a name already lives, the
removal after: the guard refuses a commit dropping an export a changed
file it leaves out imports at HEAD, bash-guard.ts droppedExportRefusal,
round 71); where
>>>>>>>
```

The commit recipe in "Worktrees and sub-agents": a new message file per
commit, which the Write tool takes without a Read (the
round-70-measure-records report point 7: each commit cost a Read, a Write
and the commit; the guard's refusal now names the next free file,
bash-guard.ts freshMessageFile).

```
@@@ CLAUDE.md
<<<<<<<
  needs a file; tests/done-line.test.ts checks). Commit messages: write `scratch/msg.txt`
  with the Write tool, then `git commit -F scratch/msg.txt -- <paths>`
=======
  needs a file; tests/done-line.test.ts checks). Commit messages: write a
  new `scratch/msg-<n>.txt` per commit with the Write tool (a new file
  needs no Read first), then `git commit -F scratch/msg-<n>.txt -- <paths>`
>>>>>>>
```

The guard's hook in "Worktrees and sub-agents": a zmdlogs view is now
judged by the worktree's own CLI (the round-70-unaided-views report point
3: a branch's new records-only option was refused as locking by main's
view; bash-guard.ts viewRoot).

```
@@@ CLAUDE.md
<<<<<<<
  names on stderr the copy that judged, tries the edited one): a refused command comes back with the reason and the safe form;
=======
  names on stderr the copy that judged, tries the edited one; a zmdlogs
  view's options and lock rule are the CLI's of the checkout the command
  runs in, bash-guard.ts viewRoot, round 71): a refused command comes back with the reason and the safe form;
>>>>>>>
```

The lead's round start (the round-70-tests-reach report point 4: an
agent's `identity --base <base> --full` hashed all 131 logs at the base,
about 5 min of workers, since the round-start measure keeps entry and
unaided answers, not identity's). Not `measure --with-identity <base>`
as the report suggested: at `--at <base>` its identity compares the base
with itself, and a tree no data input moved hashes nothing ("same");
`--full` hashes every log, both sides one code, so the answer cache
keeps each log's identity answer once. Not measured: about one identity
side of workers, the report's estimate.

```
@@@ CLAUDE.md
<<<<<<<
The lead: at a round's start, run `npm run measure -- --at <base>
--unaided` once (background mode), so every agent's first measure reads
the base from the answer cache (round 34: 383 s of lock per agent
=======
The lead: at a round's start, run `npm run measure -- --at <base>
--unaided` once (background mode), and from a clean checkout at the base
`node scripts/identity.ts --base <base> --full` (background mode: every
log's identity answer at the base kept, so an agent's identity against
the base hashes its tree's side alone; round 71), so every agent's first measure reads
the base from the answer cache (round 34: 383 s of lock per agent
>>>>>>>
```
