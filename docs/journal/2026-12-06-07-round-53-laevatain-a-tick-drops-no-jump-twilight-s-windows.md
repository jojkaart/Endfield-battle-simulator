## 2026-12-06: Round 53: Laevatain, a launched tick's jump drop (held back); Twilight's windows

**Goal:** three Laevatain leads, each checked over all 23 of her development logs:
- Twilight's length (f00d's 88.03 s FORCED battle skill)
- her combo lock (42–45 frames in Twilight against 57)
- 1a77's Melting Flame (also f879 112.55 s and c83c 70.06 s)

**Found:**
- **A launched tick drops her battle skill's jumps** (held back). drivers.ts replayCast drops a jump when a logged
  landing falls in the part the jump skips, and it judges each landing by its frame. jumpCast itself skips items by
  schedule.ts `castBound`: a launched hit by its launch frame, a detached item never. Her Magma Fragment ticks are
  launched at frame 4 and land past frame 30, so they dropped her 30 → 80 jump (the empowered path) and her
  37 → 215 jump (the plain path). That is 96 of the development logs' 139 JUMPDROP lines, all hers. Judged by
  castBound, f879's Scorching Heart starts (92.50, 112.57, 127.33 s) match the replay's Melting Flame reaching 4.
  - Measured at 0b87d9e against 2c04861:
    - No verdict, hit, bias or resource line moved in the verified, development or earlier logs.
    - One hold-out got worse (mixed: plain −25), and the hold-out kit fights went 88.9% → 88.6% plain.
    - team-ab: the same for every team. smoke passed.
  - Judging only a launched item by its launch frame measured identically.
  - Reverted. Kept in docs/tried/2026-12-06-launched-landing-no-jumpdrop.diff, to retry once her Melting Flame is
    right through a tail cut (the next point).
- **1a77 60.46 s: diagnosed, not fixed.** No Melting Flame gain is too many.
  - Her battle skill was the empowered one, and its extra hit at frame 104 found no enemy: 3 of the fragment's 10
    ticks are logged, and no one hits from 61.98 to 65.49 s.
  - The data's use-up (FinishBuffAction at frame 104) runs without a hit, and Scorching Heart restarts at 82.04 s.
  - The replay's tail cut at its last logged tick drops the use-up, because the kit ties it to the extra hit. So
    the replay has no Scorching Heart at 82.94–86.00 s: three hits at ÷1.2, her −2.70% bias in 1a77.
  - This is log-only and the only such case in her logs. The fix needs a tail cut whose landings whiff while the
    cast's own actions run on: friction report point 1.
- **Twilight: no change.**
  - Every window measured again with the placed hidden holds, and each rule of which stops hold Twilight fitted
    against them (open-problems "Laevatain's Twilight runs longer than its model", round 53).
  - The 14 closed windows scatter about ±1.5 s both ways around the model's 17.03 s; the best constant is 17.39 s.
  - No kind of stop left out fits better: others' ultimates, others' casts, her combos, the hidden holds, Arcane's
    ultimate_skill2.
  - Forgeborn (none of Twilight's own holds) now ends with the replay in 17 of 19 runs. So the scatter is
    Twilight's own, plus 0.6 s of the clock in f00d.
  - There is no bias for a simulation, so the kit stays.
- **Combo lock:** her combo's timeline has no release near frame 45. Test 121 stays the way to decide it.

**Measures:** Development, verified and earlier logs and their operator bias were unchanged by the held-back rule
(Laevatain's bias +0.20% mean, 6 of 18 fights beyond ±2%, before and after). The scoreboard doesn't move: no code
change is kept.

**Problems:**
- The Twilight survey needs the kit's duration set long, which the data build refuses without a `dataOverride`
  (a scratch edit, reverted).
- `measure --variant-patch` over every log failed twice at its end (EISDIR, friction point 2), so the variant was
  measured with `--patch` instead.
