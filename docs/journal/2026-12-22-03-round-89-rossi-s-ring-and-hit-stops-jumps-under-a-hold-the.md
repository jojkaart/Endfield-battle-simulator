## 2026-12-22: Round 89: Rossi's ring and hit-stops, jumps under a hold, the icon behind a buff's window

**Goal.** Four engine leads by what they do to a team comparison: Rossi's
sequence 2 (perfect 46 of 53 times in the log check, 4 of 43 in the unaided
simulation), a jump under a running hold, an Arts Burst on a Combustion's
last frame, three stale lines of the assumptions `simulate` prints.

**Rossi's sequence 2.** Both sides were off. The ring is right (sequence 1's
frames 52 to 64, the data's 0.5 s and 0.4 s).
- The check read the perfect hit at frame 29 of its cast. The data stops her
  0.4 s at frame 27 of that path (a HitStopAction, 10 frames held), so the
  hit comes 39 frames after the press, and every logged press was placed 10
  frames late: 60 to 76 frames after sequence 1, past the ring. The
  simulation pressed there and landed late. The logs alone show it
  (scripts/probes/rossi/sequence2.ts): 33 of 53 hits come 1.91 to 2.34 s
  after sequence 1's first afterhit, the ring plus 39 frames being 1.93 to
  2.30; the presses that missed (7) are all but one before the ring. Sequence
  1 has its own, 7 frames, while she's controlled (its two hits 203–244 ms
  apart in one group of casts, 416–460 in another).
- A `timeDilation` action now reads a skill's HitStopAction
  (kits.ts hitStopAsDilation), and a hit its own cast's stop holds carries it
  for the placement (KitHit.ownHeld).
- A hit-stop no longer holds its operator's buffs: held, Rossi's Wolven
  Blood outlasted the log's (8f32 plain 448 → 401); run on, that is gone and
  five Typhoeus logs gain. The target's part holds nothing (802e 442 → 366
  with it).
- The rule driver's 0.3 s player pressed 5 to 13 frames after the icon,
  always before the ring. It now waits for it (KitSkill.pressRing, buttons.ts
  pressRing), and a player profile misses a share (ringMiss). The example
  with Rossi gains nothing measurable (−0.18% ± 0.98): the perfect hit has
  the late one's multiplier, and nobody there consumes the extra Vulnerable
  stack. Mi Fu does: her unaided error went −52.7 → −35.3%.

**The others.**
- A jump on the frame a hold starts (a hit there breaks the Stagger bar):
  takeJump reads the hold from the action's playhead. No example fight in 80
  met it, no log moved.
- The burst: the game's Combustion ticks on a buff of its own of 11 s, so
  nothing at 10 s takes the tenth tick; the logs can't say (one series of
  303 reaches nine ticks). 2 of 2384 bursts in 80 fights met it.
- The assumptions a result carries come from the registry's words for the
  run's own readings.

**Found on the way.** A combo behind Rossi's sequence 2 icon waited for good
in earliestStart (its window has no end but a buff's), and under Tower 25's
combo rate the unaided run of 6a02 never came back: it waits for the buff's
end now.

**Decisions.**
- Kept though the hold-outs lose 15 plain hits (74.8 → 74.7%; mismatch 10.4%
  and damage 2.5% the same; 2 better, 3 worse, 1 mixed). What the
  development logs lose is Corrosion's ramp a step off for some hits (6a02
  16, 3f78 and 4a64 one), her combo's slow-down 10 frames earlier and the
  hidden holds placed anew around it; the cause is in the data and in the
  logs' timing apart from the check.
- Held back: a perfect start past the ring's end as a late press
  (docs/tried/2026-12-22-ring-end-late-path.diff).

**Checks.** Development plain 85.1 → 85.0%, 7 better, 5 worse; the times the
replay had to drop her late path's jump for a logged perfect hit 40 → 18
(`zmdlogs decisions --all --kind JUMPDROP`), the kit's own ring agreeing in
the others; the unaided
runs' mean −25.6 → −25.2% (d572 −40 → −29, 99fb −39 → −23, 2fd9 −56 → −46,
c7dd −37 → −23%; 802e −26 → −52%: her perfect hit at 34.47 s, half a second
after the late one's, finds no infliction to consume, so no Lift, no
Vulnerable for the next battle skill's wolves and no Razor Clawmark under
her ultimate). The lean core
agrees with the engine over 32 seeds; its Rust port isn't updated.

**Left.** The large one: every melee basic attack has such a stop on its
attacker, which the engine leaves out, and the logs' chains are 10–20%
slower for it (open-problems "Known model errors" 5): a bias between a melee
and a ranged operator in control, −1.8% on the Si team by a first try.
