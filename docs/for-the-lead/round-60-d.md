# For the lead: round-60-d

Friction round 60's agent D (records, small tools and the paperwork).

"Friction reports", the commit-message sentence: `outcomes` now drafts each done point's text from its commits'
subjects and agents, and `summary` drafts the round summary's "What changed" (the round-58-splitting-and-smoke
report point 1).

```
@@@ CLAUDE.md
<<<<<<<
<base>..HEAD` fills the outcomes' "done (<hashes>)" from them.
=======
<base>..HEAD` fills the outcomes' "done (<hashes>): <subjects>" from
them, each after the agent whose merge brought it (`--agents
<branch>=<letter>,…`), and `friction.ts summary <reports…> --commits
<base>..HEAD --agents …` drafts the round summary's "What changed":
both drafts to edit.
>>>>>>>
```

"Code layout", the design docs line: an example citation in a tool's own comment (the round-58-splitting-and-smoke
report point 3).

```
@@@ CLAUDE.md
<<<<<<<
  `docs/design/<topic>.md`. `node scripts/check-links.ts` (a test runs it)
  checks that relative doc links resolve.
=======
  `docs/design/<topic>.md`. `node scripts/check-links.ts` (a test runs it)
  checks that relative doc links resolve (a "<file>.ts <identifier>"
  right after "e.g." or on a line holding `cite-example:` is an example,
  not a citation it checks).
>>>>>>>
```

"Worktrees and sub-agents", game-data questions: `who` takes a number (the round-59-combo-windows report point 6).

```
@@@ CLAUDE.md
<<<<<<<
  lines two versions' trees differ by), `who <id>`, `find <type>`; whether the source has a file at
=======
  lines two versions' trees differ by), `who <id>` (a tag's number too,
  `who -- -438154626`: its applyTags and tagQuery places), `find <type>`; whether the source has a file at
>>>>>>>
```

"Correctness", the gates view's window stretches: a window's opener event (the round-59-combo-windows report point 4).

```
@@@ CLAUDE.md
<<<<<<<
trigger; each opening's trigger is TimelineState.comboWindow `by`;
=======
trigger; each opening's trigger is TimelineState.comboWindow `by`, and
the battle event behind it `event` (WindowOpener: type, kind, what,
operator, forced; on its WindowEvent too; windowhistory.ts openerWords;
STATE_KEY leaves it out);
>>>>>>>
```
