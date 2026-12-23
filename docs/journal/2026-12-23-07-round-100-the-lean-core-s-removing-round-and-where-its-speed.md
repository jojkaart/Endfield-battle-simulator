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
| 1. The basic attack's button asks what is cheap and mostly says no first | 0 | −7 to −21% | ×0.94 |
| 2. The player looks only when something can have changed | ~+45 | with 1: −41 to −49% | with 1: ×0.72 |
| Rejected: each button asked once a look, on top of 1 | +25 | −10%; on top of 2, 3% | – |
| Rejected: the same for the press itself, on top of 2 | – | at most 7–14% | – |

With 1 and 2 a rule run costs 11.0 ms where `f5541ac2` took 10.9. Step 2: on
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
