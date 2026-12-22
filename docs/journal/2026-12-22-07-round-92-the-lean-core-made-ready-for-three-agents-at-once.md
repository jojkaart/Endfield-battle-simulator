## 2026-12-22: Round 92: the lean core made ready for three agents at once

Goal: the preparation of [stage 2's map](../design/lean-core.md#stage-2s-map), so that three agents can add the features
the kits still lack side by side, without waiting for each other or meeting in the same function.

**Seams.** What a trigger does and what a kit's action compiles to are a list, a line a kind, each a call into its
subsystem's file. The four steps of applying statuses left landing.rs for a file of their own (status_damage.rs) and ask
for no hit, so a trigger can call them. Lists everyone adds to have an entry a line, sorted. Not done as the map had it:
an empty function of statuses.rs in `zones()`; it would be code nothing uses until set A writes its first status there.

**Tests.** The player's rules one by one, the rule list's entries among the mutations, 60 rule lists made at random and
followed by both engines, SP by source and energy by operator compared. The random lists look for the first landing that
differs only once a list disagrees. The mutation test takes under half the time it did.

**Two refusals became rules**, since the rule was no longer than its refusal:

- A finisher waits until no enhanced basic attack has the attack button (Laevatain, Yvonne, Zhuang Fangyi, Typhoeus). The
  compiler writes it into the finisher's condition; the core needed nothing.
- A jump among the frames another one skips is never reached (eight kits). Only what the next press waits for had it wrong.

**Features all three sets need.** Crit mode `expected`, where every landing is the mean and no crit is ever rolled, and
triggers on events by the kind of skill behind them. And the cues round 88's list reads: an infliction, how full the
Stagger bar and an ultimate's gauge are. 70 of 145 kits play now (75 as the census counted before the review, each kit
alone; 64 before this round, counted the same way).

**Ceilings**, for the whole stage (the lead agreed): 4300 lines, 110 kinds, 130 state fields, from what each set's
features should take; and down to 300 lines a file, since the largest has about 210.

**Two doubts found** while comparing, both rules the engine has too, left on the
[list](../design/lean-core.md#settled-rules) with what a log would have to show: the player's cue reads the Stagger bar as
full between a Stagger's end and the next blow, and a teammate asked before a jump counts the frames it will skip.

**The review's findings** (a fresh agent's, at 1fa14b9c: 876 random fights agree but for the first) and what came of them:

- The player's cue read a Stagger bar at exactly 20% as 0.1999…, so "at least 20%" failed. Fixed: percent, worked out as
  the engine does; the random lists now draw every 5% step.
- A feature needs a kit that plays, and most kits need features of two or three sets, so no set could have committed
  alone. In stage 2 the rules' made-up kits count as users; the map says which kits wait for which two sets.
- Three rules no test held (a jump inside another's frames, a reaction made in a stop, when a reaction's DMG bonus is
  read) have one each, seen failing with its rule broken.
- Enemies were missing from the map: the example team is refused against 145 of 451. Ranks and control immunity are set
  A's, what a stage gives its enemies a round of its own after the sets; an enemy without a Stagger bar or without
  attributes at the fight's level is refused by name.
- Weapons nobody in the team can wear were never compared; the first operator wears them now. Trying them showed that the
  census was wrong: alone, a weapon that waits for a teammate's heal seems to play. It puts each kit into the team now,
  and 70 kits play, not 75.

**Many copies at once** (the owner's requirement): four processes started at a core nobody had built yet all came to the
same whole file, and four at a built one play the same fight at once; a principle and a test say so.

**Round 91's hit-stops ported.** An operator's own hit-stop is the scale of each of its frames, a curve like a
slow-down's: what the running skill still has to do comes later by what the stop has held by then, the buffs that end with
the cast move with it, and only an ultimate starts inside it. Every comparison test plays the real kits again. 59 lines of
the core, 3 kinds and one state field; the estimate had been 40, 0 and 1. The part it missed is that a hit's launch can be
unknown (the end of the cast doesn't stop it, and nothing says from when it is on its way): the engine moves those with
the stop, so the core has to tell them from launched ones.

**`combo-window-cooldown`** will move to `shut` (round 94). Tried in the core: a few lines, equal to the engine; they are in
the document's "Changes on their way", for the round that moves the default.
