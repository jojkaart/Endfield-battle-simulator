# For the lead: round-71-e-versions-casts-leadfiles

Round 71, agent E. Four lines for CLAUDE.md.

"Code layout", game versions: an update that keeps the client's version
number (the batch-6-mimino report point 2) is a new kept version.

```
@@@ CLAUDE.md
<<<<<<<
  (the owner, 2026-11-30: few versions, the logs refreshed each patch):
  data/README.md "Game versions".
=======
  (the owner, 2026-11-30: few versions, the logs refreshed each patch):
  data/README.md "Game versions"; an update that keeps the client's
  version number is a new kept version `<patch>.<n>`, never a pin move
  (data/README.md "An update within a patch"; `node
  scripts/fetch-data.ts --dry-run --pins <rmx>,<555me>` counts what a
  move would touch; round 71).
>>>>>>>
```

"Correctness", the diagnosis views: `casts --fates` (the batch-6-mimino
report point 4).

```
@@@ CLAUDE.md
<<<<<<<
level no landing took, a moved landing's lost facts), `casts <fixture>
--passes` (each placement pass's casts and the stops pass 2 read), `casts
=======
level no landing took, a moved landing's lost facts), `casts <fixture>
--passes` (each placement pass's casts and the stops pass 2 read), `casts
<fixture> --fates` (each logged cast event's fate and the rule that
decided it: a cast event that isn't a press, an entity's start, a slot
swapped back, a tick, a move; castassembly.ts LOGGED_CAST_FATE_RULES,
docs/design/data.md "Cast events that aren't presses"; round 71), `casts
>>>>>>>
```

"Correctness", the unaided simulation's stage factors: a break phase is
an enemy action now (the backlog-after-round-70 point 1).

```
@@@ CLAUDE.md
<<<<<<<
situation.ts damageOptions; round 70: the 94 fights' mean −22.3 →
−24.9%, −25.3% with one teammate chain after a pre-fight press), never
a factor summed outside landedTotal;
=======
situation.ts damageOptions; round 70: the 94 fights' mean −22.3 →
−24.9%, −25.3% with one teammate chain after a pre-fight press), never
a factor summed outside landedTotal, but a break phase (Hard 11's ×0.1)
as an enemy action `breakPhase` at its logged start, ended by the
simulation's own Stagger break (engine stagerules.ts
breakPhaseModifiers, resources.ts breakPhasePoise; round 71: the three
Hard 11 fights −42/−63/−43% → −77/−85/−76%, the simulation never
breaking the bar);
>>>>>>>
```

"Worktrees and sub-agents", the lead's brief: `--split`'s `~file` and the
SHARED CLI module line (the round-70-unaided-variants report point 3).

```
@@@ CLAUDE.md
<<<<<<<
<agent>=<files|family:x>,…` flags a lead whose earlier fixes touched two
=======
<agent>=<files|family:x|~file>,…` (`~file`: may touch with a note; a
CLI command module two agents may add options to prints "SHARED CLI
module": both briefs name each agent's new option names, round 71)
flags a lead whose earlier fixes touched two
>>>>>>>
```
