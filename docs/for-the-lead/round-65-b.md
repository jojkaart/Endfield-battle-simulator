# For the lead: round-65-b

The lead's paragraph on a speed brief's file list: a CPU profile shows GC (about 11% of a run in round 65) as one
line; round 65's allocation profile named its feeders (landing.ts addHits' copy of TimelineState.hits 16%,
runTriggers, situationAt), which the CPU profile's self times didn't, and the line-ticks reader found runTriggers'
triggerState spread. Both are scripts/probes/planning/allocations.ts now.

```
@@@ CLAUDE.md
<<<<<<<
then `node scripts/lead-files.ts --profile <dir> --split …`; round 57:
the profile led into landing.ts, events.ts, buffs.ts and actions.ts,
none of them the brief's; it cites docs/design/rules.md "Hot-path
=======
then `node scripts/lead-files.ts --profile <dir> --split …`; round 57:
the profile led into landing.ts, events.ts, buffs.ts and actions.ts,
none of them the brief's; GC's feeders by allocating function, and a
function's self time by line: scripts/probes/planning/allocations.ts,
round 65; it cites docs/design/rules.md "Hot-path
>>>>>>>
```
