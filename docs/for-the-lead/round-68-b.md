# For the lead: round-68-b

Round 68 agent B (the engine: readings by value, a scenario's clock holds,
test helpers, the data cache).

"Code layout", the engine's open readings: a timer reading's free values
(the round-67-teammates report point 1).

```
@@@ CLAUDE.md
<<<<<<<
  a registry entry's metadata: `engineAssumption(id)`, never a reading.
=======
  a registry entry's metadata: `engineAssumption(id)`, never a reading;
  a timer reading takes `numeric: {unit, min, max, what}` (any
  `<n><unit>` in the range is a reading, `--assume teammate-pause=5.2s`,
  assumptions.ts isReading; its reader passes engineReading's reading to
  readingFrames; round 68), never a registry patch per grid point.
>>>>>>>
```

"Correctness", the whole-game pause line: a simulation's clock holds
timed from outside the fight (the round-67-world-hold report point 2).

```
@@@ CLAUDE.md
<<<<<<<
simulation's error they explain; round 67: about 1 point).
=======
simulation's error they explain; round 67: about 1 point). A
simulation's clock holds timed from outside the fight (a log's pauses
or hidden holds, a stage's scripted stop) are TimelineScenario.clockHolds
(advance.ts advanceHeld applies them, so earliestStart sees them; round
68), never a stepping loop of its own.
>>>>>>>
```

"Tests", the shared test builders: a state's fork and a kit test's hits
without the teammate model (the round-66-engine report point 5, the
round-67-teammates report point 5).

```
@@@ CLAUDE.md
<<<<<<<
`toEqual` on a `comboWindow` entry; a rules list of a fixed shape:
=======
`toEqual` on a `comboWindow` entry; a state's fork: tests/helpers/state.ts
cloneState, never a bare `structuredClone` (a HitLog loses its
prototype), its landings through `landedHits` / `hitCount`, never
`st.hits`; a rules list of a fixed shape:
>>>>>>>
<<<<<<<
can't start, and the readings it plays under, an engine rule's refusal,
not the kit's; it reads an example only relative to the cast it checks,
=======
can't start, and the readings it plays under, an engine rule's refusal,
not the kit's; `{ teammates: "off" }` where it reads the hits after a
cast, so none comes from the teammate model (round 68); it reads an
example only relative to the cast it checks,
>>>>>>>
```
