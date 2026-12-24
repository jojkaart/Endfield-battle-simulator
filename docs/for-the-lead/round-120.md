# For the lead: round-120

"Journal and roadmap", the README bullet: its accuracy tables by operator and
by stage are generated now, and their words are the round's that moves a
number or finds a cause.

```
@@@ CLAUDE.md
<<<<<<<
  round that moves the scoreboard, a new capability, a game version) update
  its Status and the Accuracy table (from docs/accuracy.md's groups).
=======
  round that moves the scoreboard, a new capability, a game version) update
  its Status and the Accuracy table (from docs/accuracy.md's groups). Its
  tables by operator and by stage are written by `npm run accuracy` and
  snapshots:update (scripts/readme-accuracy.ts), never by hand; where the
  error comes from is docs/accuracy-causes.json's words, for a player who
  never saw the code: a round that finds or fixes a cause changes its entry
  (with the link that backs it and the new `at`), and one whose run says
  "read these explanations again" does (round 120).
>>>>>>>
```
