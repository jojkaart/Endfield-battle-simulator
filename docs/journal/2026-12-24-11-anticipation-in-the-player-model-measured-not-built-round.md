## 2026-12-24: Anticipation in the player model: measured, not built (round 117)

Goal: do the logs' players press sooner on cues they expect, would that change
which team, list or gear the simulator names, and what is the smallest design
if so. A plan and a measurement, no code for the engines.

- **No** to the first: of 1090 combo icons 3 came from a teammate's own attack,
  so nearly every icon is one the player lit (the enemy's attacks no log
  records), and inside one log a skill that
  usually lights an icon gets its combo 0.03 ± 0.06 s later than one that seldom
  does. An own skill's icon is pressed 0.24 ± 0.05 s sooner than an own
  attack's, which the certainty of the cue doesn't explain. Players differ more
  than cues do. All of it: docs/design/rules.md "Expected cues".
- **No** to the second: with that difference in a prototype of the lean core, the
  average delay kept, 18 fixed lists move by −2 to +2%, each about its own error.
  Even with every own skill's icon at the quickest players' 0.30 s only
  neighbours up to 3.5% apart change places. The prototype is
  docs/tried/2026-12-24-expected-combo-icons.diff.
- So nothing is built, and the third question has a price only: about 55
  lines and three numbers a profile.
- **What came out instead**: how fast a player sees SP cross a cost decides
  between lists (a precise list gains 5 to 17% where that is as fast as an icon,
  a casual one 1 to 8%), and it is the class the logs say least about: 53 presses,
  mostly SP saved on purpose. The roadmap has it now.

Beware, for the next one who reads delays: a combo's logged cast event comes
0.3 to 0.7 s after its first frame (its own slow-down), so the placement's frame is
the one to count from; and a third of the icon delays hold another press, which
makes them long without anybody being slow.

New probes: scripts/probes/player/cue-causes.ts and lists-by-player.ts.
