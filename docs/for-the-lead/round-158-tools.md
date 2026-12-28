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

The roster's rules since round 158 (a weapon is owned and nobody else's; whom the owner doesn't play), beside the sentence on `confirmed`,
and the search's first question, beside `--guided` walks.

```
@@@ CLAUDE.md
<<<<<<<
weapons and gear the owner named: any other is ours, never "the owner's"; a changed build
=======
weapons and gear the owner named: any other is ours, never "the owner's"; every weapon there is one
the owner has (examples/owned-weapons.json) and nobody else's of the roster, and `notPlayed` names whom the owner doesn't
play, whom `slot` leaves out; round 158; a changed build
>>>>>>>
<<<<<<<
search without it), and without a rules file it begins with the team's best
simple lists;
=======
search without it), and without a rules file it begins with the team's best
simple lists; a new team is asked first who to control and who stands in slot 1, `--guided --settle` (docs/design/rules.md
"Who is controlled, and who is in slot 1"; round 158);
>>>>>>>
```
