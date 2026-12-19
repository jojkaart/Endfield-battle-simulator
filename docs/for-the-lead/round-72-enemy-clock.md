# For the lead: round-72-enemy-clock

Round 72, agent D. The "Operator kits" paragraph on log-timed events: a
simulation of a log times an enemy action by the log (the
round-71-versions-casts-leadfiles report point 1).

```
@@@ CLAUDE.md
<<<<<<<
simulation (round 45: the Si boss's revival refill, EnemyData.revival,
as an enemy action fired 10 s late in 3f78).
=======
simulation (round 45: the Si boss's revival refill, EnemyData.revival,
as an enemy action fired 10 s late in 3f78); a simulation of a log (the
unaided run's revival and break phase) gives it EnemyActionSpec
`logTimed`, pinned at the log's frame, which no stop holds (round 72:
Hard 11's phase had opened 0.7–1.9 s late).
>>>>>>>
```

The "Journal and roadmap" paragraph on docs/open-problems.md: the known
model errors' section and its pins (the round-71-unaided-views report
point 3).

```
@@@ CLAUDE.md
<<<<<<<
  its journal entry; its open points move to the round's "Still possible".
=======
  its journal entry; its open points move to the round's "Still possible".
  A model error whose cause and fix are known, found by a round that may
  not move what the fix moves, is an entry of its "Known model errors"
  section; a test pinning it cites the entry's bold words in a comment
  (cite-example: known model error "<name>"), which check-links.ts
  knownErrorCitations checks (round 72).
>>>>>>>
```

The diagnosis views' list, beside `zmdlogs gates` order lines: the
earliest start view (the round-71-player-model report point 3).

```
@@@ CLAUDE.md
<<<<<<<
`zmdlogs gates` order lines (per operator and All operators: presses
=======
`zmdlogs gates <fixture…|--all> --earliest [--list n]` (per logged
press the earliest frame engine startsNow allowed and the gate before
it, per cue class and operator: the player model's calibration,
gatesview.ts earliestRows; a replay per log, round 72),
`zmdlogs gates` order lines (per operator and All operators: presses
>>>>>>>
```
