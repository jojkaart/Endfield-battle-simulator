## 2026-12-23: Round 96, agent C: who acts, when, and a cast's path on the lean core

Goal: set C of [stage 2's map](../design/lean-core.md#stage-2s-map): triggers and what they do to skills, cooldowns, combo
windows, chains, jumps, stops, the enemy's attacks, who is controlled; so that the kits play on the lean core and give the
engine's fight.

**Done.** All rows of the set but one: dives, dodges and the cues no list uses wait for the first list that needs them.
205 builds of the example team are equal to the engine, none is refused. `lean.ts random --made-up --paths` makes fights of
casts' paths; it, the fights of triggers that apply something and the ones of hits are in the slow suite, with the seeds
that differ and why. Round 97's engine changes are in the core.

**Decisions.**
- *The reset of the combos' slow-downs is worked out as Arcane's cast starts*, as in the engine. The review found that this
  is wrong for a cast cut before its frame 9, and asked for a step of the cast. Built so, what is made between the press and
  that frame got time back it had never waited, and 30 of 36 fights of her teams came apart; worked out at the cast 1 did.
  The lead chose the second until whatever is made inside a stop waits out its rest (the engine's next round).
- A reset gives time back per operator and cast: not to a cast pressed inside the slow-down, nor to who was spared by it.
- The engine's line for a Corrosion under two stops is measured and held back
  (docs/tried's corrosion-held-by-both-stops, adopted in round 101): hold-outs 4 better, 0 worse, but 7910 loses 141 plain
  hits while its total goes from 1.9% to 0% off.
- Of the review, not done: dropping an operator's old once-a-cast limits (at most 10 wait at the end of 300 s), and another
  way of finding the rings (no shorter).

**Found on the way.**
- A shrunk made-up fight can show another difference than the fight it came from: two of my explanations of the resets came
  from such fights and were wrong. The whole fights said what it was.
- The engine counts a Corrosion as older from Arcane's press on by what her reset will give back
  ([Changes on their way](../design/lean-core.md)).

**What still differs.**
- By the same presses 39 of 40 fights of the five example teams are equal. The other (Typhoeus, Arcane, Liino, Perlica from
  zero, seed 1004) is the Corrosion under two stops: with the held-back line it is equal. So is, by set B's account, the
  rotation of Si, Laevatain, Liino and Gilberta, the only one of the examples' rotations that plays and differs.
- By their rules every example team but Si, Mimino, Rossi and Akekuri parts from the engine within two minutes, half of the fights in the first six seconds, and 4
  of the slow suite's 60 random lists do: the core's player still waits per rule, the engine's per thing it sees (set D's
  work). That this is the whole cause is read off the code, not shown. The slow suite is red until then.
- A landing takes 30,351 instructions on the example team, 29,303 before this merge. Its fights have 3% fewer landings
  since a trigger during the cooldown is lost; a whole run takes the same.
