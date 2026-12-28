# For the lead: round-158-tools

This branch's proposed CLAUDE.md edits (docs/for-the-lead/README.md): apply with `node scripts/edit.ts docs/for-the-lead/round-158-tools.md` on merge, then `git rm` this file.

CLAUDE.md line 637: "rules.ts `exampleTeams" (exampleTeams is declared in packages/cli/src/exampleteams.ts now).

```
@@@ CLAUDE.md
<<<<<<<
kits changed says so; rules.ts `exampleTeams`, which
=======
kits changed says so; exampleteams.ts `exampleTeams`, which
>>>>>>>
```
