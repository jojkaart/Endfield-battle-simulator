# For the lead: round-134

"Operator kits", the energy paragraph: the field `detached` is gone from
the kits and the engine; `launch` says it, for a hit, a delayed cast
trigger and a part of the team's energy alike.

```
@@@ CLAUDE.md
<<<<<<<
short ultimates). A kit's explicit `teamEnergy` part keeps the compiled
part's `detached` (a grant in a spawned entity's file outlives a cut of
the cast after the spawn; round 51: Arcane's, Laevatain's, Si's battle
skills; fc63's three first ultimates); kitMatch compares a part's
`detached` too (round 52), and a kit that keeps a detached part on the
cast says why in its skill's dataOverride.teamEnergy (Xaihi, Camille).
=======
short ultimates). What outlives its cast says from which skill frame on
by `launch`, its one mark (KitHit.launch, KitTrigger.launch, a
`teamEnergy` part's; round 134): a projectile's, an ability entity's or a
buff's frame of leaving, from the data for a hit (kitMatch.ts hitFacts;
the load fails where neither says it), written for a delayed cast
trigger. A cut, a jump and a hit-stop go by it (schedule.ts `castBound`),
so a kit never keeps a hit past a cut that comes before its launch. A
hit from another file that is its cast's own all the same is `"launch":
null` with its reason (Ardelia's Mr. Dolly), a grant kept on the cast its
skill's dataOverride.teamEnergy (Xaihi, Camille).
>>>>>>>
```

"Code layout", the paragraph on the timeline (after the basic chain step's):
where a skill is, is asked in one place.

```
@@@ CLAUDE.md
<<<<<<<
round 69). A predicate decided
=======
round 69). Which frame a running skill is on is asked of
timing.ts `skillFrameAt` / `comesTo` (the core's `Fight::skill_frame`),
never `frame - start`: a stop moves the start at once by all it takes
(round 134). A predicate decided
>>>>>>>
```
