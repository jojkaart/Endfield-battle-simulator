## 2026-12-21: Round 81 B: compiled kits measured, not built

**Goal.** Speed round 81, the lead's suspicion 3: the kits are interpreted
(each trigger, condition and value walks the kit's data every time it runs), so
a compile step where kits load could cut the work per hit. Measure first; stop
under about 10%.

**Done.** scripts/probes/speed/kit-walk.ts: a loader hook wraps the
interpreter's functions (expr.ts test, evaluate; decide, skillValue,
evalContext; eventMatches, causeMatches, triggersOn; the kit facts derived
again per call: allActions, valueKeys, kitSkill, timingOf, hasComboTrigger)
and counts their calls per landing, or makes every outermost call k more
times and reads the CPU it adds. About 60 calls a landing, mostly leaves and
lookups; 2.51 M outermost calls cost 0.25 s of the 4-seed Si rules run (about
9.5 s: at most 2.6%, 5.1 µs a landing) and 1.12 M cost 0.22 s of `zmdlogs
totals c77c` (17 s: 1.3%), the leaf reads a compiled kit still does
included. The profile agrees. The rule cues were compiled in round 78 and
earliestStart's conditions are 0.02 s. Numbers: docs/design/timeline.md
"Compiled kits (round 81)".

**Decision.** No compile step: its whole bound is under the round's 3% bar
for a change on its target, so the bit-exactness question never came up. The
re-derived kit facts (hasComboTrigger's scan with an evalContext per trigger,
33.7 k calls in the run; kitSkill's `find`, 9.5 a landing; earliestStart's and
startsBy's `ends` scan) are the cheapest leftovers, inside that bound.
