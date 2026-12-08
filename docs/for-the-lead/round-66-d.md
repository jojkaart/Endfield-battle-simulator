# For the lead: round-66-d

Round 66, agent D (the engine: the hits list, crit mode, attack input,
the data cache, profiling).

Correctness, the simulation's own total: TimelineState.hits is a HitLog
now (the round-65-speed-friction report point 3), read through accessor
functions; and a simulation's crit mode is the core's (the
round-65-unaided-friction report point 2, whose suggested line this is).

```
@@@ CLAUDE.md
<<<<<<<
state, frame)`, never a `.exact` sum of its own.
=======
state, frame)`, never a `.exact` sum of its own; a state's landings
(`TimelineState.hits`, a persistent append-only HitLog) are read through
hitlog.ts `landedHits(st)`, `hitCount`, `hitAt` or `hitsExact`, never
copied (tests/hit-log-readers.test.ts lists a log's direct uses; round
66). A simulation's crit mode is engine `simulationCritMode(data,
scenario)`: expected crits build no crit-triggered layer (MI Security's
ATK, Wolven Blood), so a scenario meaning the fight's expected value
plays rolled crits where the team has a crit trigger
(TimelineContext.mutedCritTriggers names the muted ones; round 66).
>>>>>>>
```

Correctness, the rule driver's presses: one rule for what the
basic-attack input casts (the round-65-unaided-friction report point 3).

```
@@@ CLAUDE.md
<<<<<<<
earliestStart, the frame stepping keeping `apply`).
=======
earliestStart, the frame stepping keeping `apply`). The step the
basic-attack input casts is buttons.ts `attackInputSkill` (the
search's filler and the unaided check; the log replay's chain steps are
its `chainSteps`), never a nextBasics loop of its own (round 66).
>>>>>>>
```

The lead's paragraph, a speed brief: the allocation and line profiles
are profile.ts options now (the round-65-speed-friction report point 2).

```
@@@ CLAUDE.md
<<<<<<<
function's self time by line: scripts/probes/planning/allocations.ts,
round 65;
=======
function's self time by line: `node scripts/profile.ts --alloc` and
`--lines <function>` (round 66; a rule run alone in-process:
scripts/probes/planning/allocations.ts);
>>>>>>>
```
