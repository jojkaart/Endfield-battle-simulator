# For the lead: batch-6-mimino

The "Operator kits" paragraph on logged cast events: a ChangeSkillAction's
swap back that the log records as a cast event with no press (Mimino's
Defender set off by her combo logs a `chr_0039_mimino_normal_skill`
event) is the swapping trigger's `loggedCastEvent`, read by the "no
press" predicate the cast fates and the replay's casts share (batch 6:
her bias +4.04% → −0.33% with it and the zones' linger).

```
@@@ CLAUDE.md
<<<<<<<
exact-id readers left; round 47: c77c's hitless battle skill was never
a press). `checkLog(data, fx, { logReplay })` (or `replay`) takes the
=======
exact-id readers left; round 47: c77c's hitless battle skill was never
a press). A skill swap back the log records as a cast event of the
swapped-in skill, with no press, is KitTrigger.loggedCastEvent on the
trigger that swaps (entityevents.ts entityEvent; batch 6: Mimino's
Defender set off by her combo). `checkLog(data, fx, { logReplay })` (or `replay`) takes the
>>>>>>>
```

The log refresh's first step: a new operator the site has no profile
list for yet (`candidates --with <op> --fetch` answered 404 for Mimino,
two days after her release) is found by candidates over the version
alone, then the exports' screens.

```
@@@ CLAUDE.md
<<<<<<<
"Choosing logs"'s sequence: `efsim zmdlogs candidates --fetch --version <v>
--budget <n> --since <date>`, `zmdlogs screen --export <id…> --fetch`,
=======
"Choosing logs"'s sequence: `efsim zmdlogs candidates --fetch --version <v>
--budget <n> --since <date>` (a new operator's, `--with <op>`; a 404
there, no profile list yet: the version alone, her rosters read from the
export screens, batch 6), `zmdlogs screen --export <id…> --fetch`,
>>>>>>>
```
