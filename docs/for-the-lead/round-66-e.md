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
