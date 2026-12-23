## 2026-12-23: Round 96, agent B: what a kit remembers and gives, in the lean core

Goal: set B of [stage 2's map](../design/lean-core.md#stage-2s-map): buffs, stacks, energy, SP and the values a kit's numbers
are read from, as far as the kits need them, so that they play on the lean core and give the old engine's fight.

**Done.** All rows of the set, and no kit lacks anything of it: modifiers under a condition; stacks; ultimate energy given,
taken, blocked; buffs on attributes; how a buff is given (its length, its layers, to whom, until when); Links a kit gives;
costs and cooldowns that buffs change; food. The map says how the less plain parts are built.

**Decisions.**
- A stack is a number with a limit. As a buff without effects it was tried first, over every kit that has one, and can't
  say three things that kits do (the map names them).
- How long a buff lasts and how many layers come at once belong to what gives it, not to the buff.
- What the compiler can turn into something the core knows, it does: a buff given to one operator alone is as many buffs as
  there are operators, a Link is a buff of the team's, a skill's block on energy is a buff.
- A modifier's condition is judged where the hit reads the modifier, in the hottest loop. Counted, it is 0.01% of a run of a
  team that has one, and the loop itself 0.6% more of a team that has none: judging it at events would save next to nothing.

**Found on the way.**
- *Of several of a buff that count as one, the weakest goes at their limit.* The core dropped the oldest, and Mi Fu lost her
  stronger Amaranthine Cleave to two weaker ones. `builds` (205 equal), random teams and made-up fights had not shown it:
  the made-up kits had no such buff. An example's rotation did
  (`node scripts/probes/timing/lean-rotations.ts`), and the made-up kits have such buffs now.
- What a buff had left is read as it ends, not when a trigger hears of it: the slow-down of the skill that ended it had
  held its clock by then (Ink Melt's team, frame 819; set C found the cause).
- *The stage had made a landing dearer,* 28,433 → 32,396 instructions on the example team, all of it one line of set A's:
  each judged press looked through every buff that is on for one that changes the attack button. The operator's buttons
  name those buffs now: 28,468. `node scripts/probes/speed/lean-instructions.ts` counts this exactly, whatever else the
  machine does; CPU time waits for the stage's last speed run.
- The engine's own: a Corrosion applied inside a stop, and a new reaction taken for the one it replaces
  ([Changes on their way](../design/lean-core.md)). With the first mended in a copy, two more of the examples' rotations are
  equal (Si, Laevatain, Liino, Gilberta; Typhoeus, Arcane, Liino, Perlica).

**What still differs, and what isn't known.**
- Of 2,038 made-up fights three differ, each as the reaction taken for another one would have it.
- The examples' lists, two seeds: Typhoeus's teams with Arcane parted ways at frames 1198 (Kay) and 1893 (Perlica), and so
  did the rotation of Estella, Si, Akekuri and Arcane from zero (3 frames). All three were one thing: the core played the
  reset of Arcane's combo 9 frames into it, as a step of the cast, where the engine works it out at the cast. With that
  alone moved in a copy of the old core (and a combo pressed in between slowed only until the reset) all three are equal.
  Set C had mended it by then. The guess here before, that the engine gives back too much, was wrong for these: with
  nothing given back to whom a slow-down spares they stayed as they were.
- Three examples need the enemy's attacks at frames of their own and weren't compared: Catcher's, Ember's, Purrchena's.
- Random teams' fights differ in about one of twenty since main's new player of the rule lists is in the engine: the core
  still has the one before. With the engine's old player files put back in a copy, 250 of 250 are equal, 60 of them with
  Arcane.

**The review** (at f5678021) found no kit that plays wrong: 18 fights with Arcane's two touches in one window, which this
round had never played, are equal. Mended after it: a status of no stacks or more than 4 is refused, or stops the fight
with a name; unknown fields beside three more conditions and values are refused; what no kit needed is gone from the core
and refused by the compiler.
- *Dead end:* one of those refusals was at first any stack group whose buff ticks as it is given, and refused Liino, whose
  ticks only heal. The border test then called an exemption unneeded, because her kit was no longer among those it
  tries. A refusal is checked with `lean.ts census` before anything else is believed.
