## 2026-12-26: Round 134: a cut, a jump and a stop take of a cast what has not left it

**Goal.** Make right what a simulation plays where casts are cut, jump or
are held by a stop: known model errors 8 and 9 and the kit jumps of "Time
gates" 14 ([open-problems](../open-problems.md)).

**1. A shot not yet thrown is lost with its cast.** 100 hits outlived every
cut, also one before they were thrown. Now each has the frame it leaves its
cast on (`launch`), read from the data's first hop: the projectile's launch,
the entity's spawn, the buff. The kit load fails where neither the kit nor
the data says it. Cuts, jumps and the operator's own hit-stops go by that one
frame in both engines (schedule.ts `castBound`, the core's `OfCast.leaves`).
The logs agree: of 32 shots of 8 casts due over 15 frames after a cut none
landed (`scripts/probes/timing/cut-shots.ts`); of 29 due 10 to 15 frames
after it 6 did, about what a cut placed a flight too early leaves.

**2. A skill is on the frame a stop found it on.** A stop moves an action's
start at once by all it takes, and windows, the exclusive frame, jumps and
counters read the frame off that start: too low while the stop runs. All ask
timing.ts `skillFrameAt` now (`Fight::skill_frame`), as the channels had since
round 129. It also mended known error 6.

**3. No kit jump is judged too early** but Rossi's, mended in round 77: the
data sets the flag the others read on frame 0. `efsim kit` now says when each
jump's `if` is judged.

**What it moved.** The log check: one development log worse by 0.1 points and
one hold-out by two verdicts, no group's mean by more than 0.1 points. The
unaided simulation −20.6 → −21.2%: two fights, af7b and db87, whose log puts a
combo of Arcane's too late (below), so that her ultimate cuts it. The teams,
against main on both starts: Typhoeus-Kay −2.9 ± 0.5%, Ink Melt −1.9 ± 0.5%,
Typhoeus-Perlica −1.8 ± 0.4%; Si's −0.6 and Estella's +0.3% are within the
noise. Their order stays. They lose no hits: a player waits for the last shot
to leave before pressing on, and that waiting costs.

**The review's findings.** Both mechanisms stood.

- Arcane's combo had been given `launch` 0, for three logs whose touch lands
  though her ultimate comes at once. Wrong: her combo's own Susceptibility is
  listed before those ultimates, so the casts began about 11 frames sooner
  than we place them. The data's 9 is back, the placement in open-problems.
- Three delayed triggers of hers and Si's belonged to no cast, marked
  `detached` without a launch. They have one now, and that can't happen again:
  `detached` said nothing `launch` doesn't, so the field is gone from kits and
  engines, and two of its four exceptions with it.
- "0 of 53" counted 21 shots of one misplaced cast. Said right everywhere.
- In a combo's slow-down a launch still falls due too late, so a cut there can
  lose a shot already thrown, and a teammate's next attack waits too long:
  known error 10 says so now. It is the next step on this path.
- Tests for what two planted faults had not been noticed by, and for a jump
  that brings a launch forward.

**Dead ends.** Zhuang Fangyi's attack 2 (held back in round 128) isn't made
right by the general rule: measured again, one hold-out fight still gets worse
([diff](../tried/2026-12-25-zhuangfy-attack2-flight.diff)). Taking the field
`detached` off Tangtang's waterspouts made six logs worse: they are a
trigger's hits, and the log placement alone read it there; they say `launch` 0.
So does the made-over Laevatain of the synchronized loop's slow test, whose hits no
cut ever took: on her real ones that search finds no exact loop within 12 rounds
(beams 6 and 8), as before this round with her projectiles in flight.
The 60 s timelines of the Estella and the Typhoeus-Perlica team lost 5 and 17%
to steps that no longer fit; a search from nothing found worse ones. After the merge
`timeline-from-list.ts` (scripts/probes/planning/) found better ones for Typhoeus-Perlica
in seconds, taken: 5,654,203 full, 3,888,692 from zero.
