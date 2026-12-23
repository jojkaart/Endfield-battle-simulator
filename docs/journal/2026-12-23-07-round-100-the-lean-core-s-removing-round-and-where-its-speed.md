## 2026-12-23: Round 100: the lean core's removing round, and where its speed went

Goal: the round that only removes, at stage 2's end (principle 15), and the
other ×1.28 of a landing's cost since `f5541ac2`, which nobody had explained.

### Plan (part 1: measured, nothing changed yet)

**Where the time went: into the frames, not the fight's rules.** Of a rule
run, stage 2 made the fight itself (its presses alone, no player) ×1.12 (95%
1.01–1.24) dearer; the same run with its player costs ×1.41, all of the rest
in what the player asks on each of 9000 frames. The quoted ×1.57 is per
landing, and round 97's lost combo triggers left 2763 landings a fight where
there were 3014: ×1.09 of it is a smaller divisor. By instructions the fight
is ×1.20 (24.0 → 28.9 M), nearly all in set A's `ad4c6e36` (a cast's Links,
the zones, the listeners' filter), none of it one thing. The fight's state
grew from 352 to 608 bytes (its five statuses 120 → 328: a reaction was 12
bytes, now 48 with its next tick and what it noted of the attacker), an active
buff 56 → 64, a scheduled entry 96 → 112; all in the first cache level still,
and copied only where a press is tried. No allocation came back. Dispatch
doesn't show: the match arms cost what they do.

**Speed steps**, each a patched copy measured over five example teams
(instructions of a rule run, exact) and on the Si team (CPU, few rounds):

| Step | Lines | Instructions a run | CPU |
| --- | --- | --- | --- |
| 1. The basic attack's button asks what is cheap and mostly says no first | 0 | −7 to −21% | ×0.92 (0.86–1.00) |
| 2. The player looks only when something can have changed | ~+45 | with 1: −41 to −49% | with 1: ×0.65 |
| Rejected: each button asked once a look, on top of 1 | +25 | −10%; on top of 2, 3% | – |
| Rejected: the same for the press itself, on top of 2 | – | at most 7–14% | – |

With 1 and 2 a rule run costs 9.7 ms where `f5541ac2` took 10.2 and the
core before this round 14.8 (25 rounds in turn, under the lock); a landing
3.50 µs against 3.38 and 5.37. Step 2: on
three frames of four nothing happens (no step of `advance`, no press), and
what a cue sees there can only change by a time the state knows: a cooldown,
window, status or Stagger ending, SP reaching a cost, a `since` running out.
Each of those owners says its next one, beside the `hold` it has already; the
player skips to the earliest. Compiling each cue to what it depends on is the
same knowledge written per cue instead of per owner: more code, and a new cue
could forget one. It is a kept value (principle 8), so it gets a line in that
table and a checking build: a cargo profile with debug assertions looks on
the quiet frames too and stops where the look finds something new, run over
every example team, both players and random lists in tests/slow. Known traps:
faster cooldowns (Zhuang Fangyi) end sooner than they say, so no frame is
quiet while they run; a condition on what is being played is refused in a
button's `available`.

**What goes.** Five conditions that ask for so much of something (a stack, a
buff's layers, an infliction, Vulnerable, stacks used up) are one: a value is
at least so much; the values are all there already. A condition that never
holds is "any of none". Two flags are conditions the kits' own language has:
a trigger on what the controlled operator did, and Stagger only of the
controlled operator's hit. The attack button as a cue (always lit: a
constant). A button's light worked out twice for the combo key and the ring.
The long literals of a status and a buff written out twice. The made-up kits
in the test that every kind has a kit: real builds do it (Arcane with Will
gear, a follower beside a teammate who takes control, an enemy immune to
control). **Looked at and staying:** the blocked ultimate energy as a factor
of its amount (the amount is fixed at the cast, the block judged as it comes:
other numbers), clearing energy as a negative gain (the report would count
it), and about twenty kinds and flags with one kit each, one short arm apiece,
that I found no ordinary kind for.
**For the engine round, since a number moves:** set A's one rule for what a
status's own damage sees, what Corrosion keeps of the attacker, SP before
damage as a second order of events, Combustion's ATK noted in several places.

### The plan's review, point by point

1. *Check by default*: taken. A suite of its own for the checking build would
   have missed the known trap: with faster cooldowns left out of the list, 0
   of 5 example teams, 0 of 30 random lists, 0 of 40 random teams and 1 of 25
   teams with Zhuang Fangyi show it. So whatever compares the core with the
   engine loads the checking build, and a made-up kit with a faster cooldown
   and a cue on it is a rule test.
2. *One kept value*: taken in the reviewer's form. The frame of `advance`'s
   next step is one more entry of the minimum, and a press makes it now.
3. *What reminds an author*: said at the enums Condition, Value and Cue and in
   "To add a feature"; point 1 catches what is forgotten.
4. *Gaps*: while a buff speeds up cooldowns the next change is the next frame;
   every skill's SP cost counts, not only battle skills'; `playing` in a
   button's `available` is refused.
5. *Unit*: speeds are given a landing and a run, with their interval.
6. *Cautions*: the attack button stays a thing of its own with a constant cue
   (its delay starts again after each press); "never" is a constant of the
   compiler and "any of none" only what crosses the border; who is controlled
   is read as the event happens for a trigger and as the cast began for a
   hit's Stagger.
7. *Target*: below 4800 lines with step 2 in, 112 kinds, 130 state fields
   (from 4813, 118, 130), and the ceilings set there. The 4300 lines and 110
   kinds the design named were the kits' estimate: the noticing player came
   after it (429 lines of player, cues and list). What is left has a kit
   that needs it and no ordinary kind that says it with the same numbers.
   Set A's item 1 (the condition of a hit's extra part) went in with the
   strength; what is left of it, a second factor read as the damage is dealt,
   stays: Rossi, Yvonne and Typhoeus multiply by the stacks the landing
   itself used up and Catcher by a DEF its buffs raise, and everything else is
   read before the hit does anything. Its
   item 5 goes: "one more of the infliction that is there" is an ordinary
   infliction for each element, where that one is on; Repeat's second press
   stays a field.

### Done

**The speed is back.** Three cores in turn under the lock, 30 rounds of 8
seeds, Si's team, `node scripts/probes/speed/lean-cost.ts` (95% intervals):

| | a rule run | a landing | presses alone |
| --- | --- | --- | --- |
| f5541ac2 | 9.47 ms | 3.14 µs | 3.80 ms |
| 6b07f356 | 14.44 ms | 5.23 µs | 4.29 ms |
| this round | 9.52 ms | 3.44 µs | 4.29 ms |
| against 6b07f356 | ×0.649 (0.605–0.696) | the same | ×1.014 (0.981–1.048) |
| against f5541ac2 | ×0.973 (0.911–1.040) | ×1.062 (0.994–1.134) | ×1.136 (1.092–1.181) |

The removals and step 1 together: ×0.929 (0.897–0.961). By instructions a
rule run is 54 to 98 M over the five example teams, from 90 to 176. The fight
itself stays ×1.14 dearer than before stage 2: that is what the kits do.

**Sizes**, from 6b07f356 to here: 4813 → 4829 lines, 118 → 112 kinds, 130 →
130 state fields. The removals took 76 lines, step 2 costs 71, round 99's
event 33, hearing a step's events in one place took 20, the code review's two
fixes cost 8. The target, below 4800 with step 2 in, holds but for round 99's
33. The ceilings are these numbers.

**The checking build** costs 26 s of building beside the other's. Each moment
of `next_change` left out by itself (`lean.ts break`) is noticed by a test;
the sped-up cooldown by its rule test alone, as the review foretold.

**The three made-up fights nobody had looked into** (`random --made-up
--paths`): in seed 7446 the core was wrong, a stop on the frame of a jump let
the next basic attack start inside the stop, 11 frames early; fixed, with a
rule test. In 4738 the engine is wrong, and only for a press nobody could
make: it moves the moment a teammate is free along with a start that lies
before a jump already taken. 7509 is SP below nothing, where both are without
meaning. Typhoeus with Perlica and with Si: the known Corrosion entry.

### The code review's findings

1. *A wrong result, taken.* The fix for 7446 covered a way on that begins on
   the jump's own frame; one that begins inside the skipped frames opened at
   once, inside the stop. The core now asks when the skill reaches the first
   frame of it that is played (acting.rs `first_played`). A rule test in the
   combo form failed before. **Ink Melt**, three players, both starts, 16
   seeds: no press and no landing moves between the core before and after, so
   Laevatain's window (33–75, jump 24 → 75) never met a stop on that frame.
   Against the engine 83 of the 96 fights are equal before and after; the
   other 13 part in damage only, by at most 0.94% a hit (the Corrosion entry;
   Ardelia is in the team: all 96 are equal with its completed diff). A run's
   instructions stay the same within 0.05%, so the timing stands. `--paths`
   gives a combo a way into the battle skills too, but with the fix taken out 8500 such fights didn't show it: the
   rule test holds it, not chance.
2. *The engine's rule player* overlooks such a window by events: known model
   error 6, pinned; none of the 96 Ink Melt fights has it.
3. *A missing zone is named*, all eleven tested. 4. *The mutation test builds
   its core at its top level.* 5. *The checking build checks overflows.*
6. *The probe's line* says what it compares with.

**Tried and dropped:** a macro for the by-word structs of kinds.rs (it saved
lines and broke "no macros of our own"); taking the jump's frame as held along
with the skill (it mended 7446 and parted two others in 3000).
