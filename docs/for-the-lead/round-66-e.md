# For the lead: round-66-e

"Journal and roadmap", the entry paragraph (the round-64-log-views report point 5): `npm run journal:new` passes
scripts/bash-guard.ts (`--check` says ok) and ran here; the refusal came from that session's own permission check,
which the repository can't change. A hand-written entry file is fine, and `new --print-path` names it without
writing.

```
@@@ CLAUDE.md
<<<<<<<
  `## YYYY-MM-DD: Title`); write it, then `npm run journal` rebuilds
=======
  `## YYYY-MM-DD: Title`; where a session's permission check refuses
  it, `node scripts/journal.ts new "Title" --print-path` prints that
  path and line, for the Write tool); write it, then `npm run journal` rebuilds
>>>>>>>
```

"Worktrees and sub-agents", the lead's paragraph (the round-64-log-views report point 2): lead-files' `--record`
takes `kept`, a record kind measure keeps for a view.

```
@@@ CLAUDE.md
<<<<<<<
`--record state[:<field>]|probe[:<field>]`: the files an engine record
passes through, for an engine-record point, a field's writers first (the
=======
`--record state[:<field>]|probe[:<field>]`: the files an engine record
passes through, for an engine-record point, `kept[:<kind>]` those of a
record kind measure keeps for a view, a field's writers first (the
>>>>>>>
```

"Friction reports", the last paragraph (the round-64-paperwork report points 1, 2 and 5): summary drafts the whole
summary, move-links names the links the reports' move breaks.

```
@@@ CLAUDE.md
<<<<<<<
<base>..HEAD --agents …` drafts the round summary's "What changed":
both drafts to edit.
=======
<base>..HEAD --agents … [--backlog <new backlog>]` drafts the whole
round summary (the reports read, every point to group into causes,
"What changed", a checks line per agent to fill from its hand-back's
final checks, what's left): both drafts to edit; `friction.ts
move-links <reports…>` names the links their move breaks (the roadmap's
friction line), fixed in the move's commit. Every agent's hand-back
ends with its final checks' line (docs/friction/README.md step 5).
>>>>>>>
```
