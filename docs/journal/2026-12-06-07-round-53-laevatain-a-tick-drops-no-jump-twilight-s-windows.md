## 2026-12-06: Round 53: Laevatain, a tick drops no jump; Twilight's windows

**Goal:** three Laevatain leads over all 23 of her development logs: Twilight's length (f00d's 88.03 s FORCED
battle skill), her combo lock (42–45 frames in Twilight against 57), and 1a77's Melting Flame (also f879
112.55 s, c83c 70.06 s).

**Done:**
- **A detached landing drops no jump** (drivers.ts replayCast `contradicted`, 0b87d9e). The replay drops a
  jump when a logged landing falls in the part the jump skips. It judged a landing by its frame. A Magma Fragment
  tick spawned at frame 4 and landing past frame 30 therefore dropped her battle skill's 30 → 80 jump, the
  empowered path. Her battle skill then took the plain path, and her 4 Melting Flame were never used up. It now
  judges by schedule.ts `castBound`, as jumpCast does: a launched hit by its launch, a detached item not at all.
  f879's Scorching Heart starts (92.50, 112.57, 127.33 s) now match the replay's Melting Flame reaching 4. 1a77
  and f879 no longer have a Laevatain JUMPDROP (tests/decisions.test.ts).
- **1a77 60.46 s, diagnosed, not fixed:** no Melting Flame gain is too many. Her battle skill was the empowered
  one. Its extra hit found no enemy: 3 of the fragment's 10 ticks are logged, and no one hits from 61.98 to
  65.49 s. The data's use-up (FinishBuffAction at frame 104) runs without a hit. The replay's tail cut at its last
  logged tick drops the use-up the kit ties to the hit. This is a log-only reconstruction and the only such case
  in her logs (open-problems "Time gates", item 5's shut presses: 1a77's Si 72.50 s).
- **Twilight:** every window measured again with the placed hidden holds, and each rule of which stops hold
  Twilight fitted against them (open-problems "Laevatain's Twilight runs longer than its model", round 53). The
  14 closed windows scatter about ±1.5 s both ways around the model's 17.03 s; the best constant is 17.39 s. No
  kind of stop left out fits better (others' ultimates, others' casts, her combos, the hidden holds, Arcane's
  ultimate_skill2). f00d is the short end of that scatter. No kit change: no bias for a simulation.
- **Combo lock:** no mechanism in the data (her combo's timeline has no release near frame 45).
  Test 121 stays the way to decide it.

**Measures:** MEASURE

**Dead ends:** Forgeborn's kit-lanes (`wpn_sword_0006.valid`) printed nothing under either owner spelling I tried.
The Twilight survey needs the kit's duration set long, which the data build refuses without a `dataOverride`
(a scratch edit, reverted).
