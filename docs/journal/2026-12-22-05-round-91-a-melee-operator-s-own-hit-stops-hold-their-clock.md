## 2026-12-22: Round 91: a melee operator's own hit-stops hold their clock; one derived mechanism for every kit

**Goal.** "Known model errors" 5: a melee operator in control attacked 10 to
20% faster than in the game and gained more SP and energy; a ranged one
didn't. A bias between teams.

**The data.** The compiler finds 294 enabled HitStopActions on an attacker
over the kept operators' skills (skillCompile.ts CompiledSkill.hitStops):
the frame, the seconds, the curve and the conditions around it.
- Nearly every basic attack's, dive's and finisher's asks for the main
  character; most battle skills', combos' and ultimates' ask for nothing.
  The logs agree with both. Two hits of one cast lie further apart by the
  stop between them (scripts/probes/hitstop/held-share.ts): Last Rite's
  attack 2 by 2.1 frames in control and −0.2 as a teammate, while
  Pogranichnik's battle skill holds a teammate 4.3 of 4.5 frames, Arclight's
  combo 4.0 and 4.6 of 4, Lifeng's battle skill 3.7 and 3.3 of 3.
- The named curves aren't in the data. Held, as a share of the duration:
  `char_normal_attack` all of it, `char_hard_stop` 0.85, the rest 0.95
  (`common`: 7 gaps, 0.95 ± 0.2). A direct curve gives its own.

**What changed.** One mechanism, round 89's `timeDilation` action:
- The loader derives a trigger on the skill's cast per stop (kits.ts
  hitStopTriggers), so no kit names one; Rossi's hand-written sequence 1 is
  gone. Two stay in kits because the compiler can't say their condition (the
  Endministrator's combo, within 5 m; Rossi's perfect path).
- A stop holds what the running cast still has to do, not a projectile or
  entity already out (Tangtang's spouts), and does nothing while the enemy
  is away: it sits under the hit's target search.
- A press judged at the cast waits for the stops still to come (timing.ts
  mayMove): Da Pan's fourth attack was let through at frame 25 instead of 32.
- The placement adds, landing by landing, what the cast's own stops hold it
  (KitHit.ownHeld), and the chain views shift a window by them.
- A cut tail no longer waits on a status's tick (replayrun.ts tailCuts): a
  Combustion tick is no landing of the cut cast (0c14 35.40 s).

**The chains.** The next step's press less its window's first frame, −1 to
+2 frames: 1382 → 1994 of 3949 logged pairs; Si, Laevatain, the
Endministrator, Last Rite, Mi Fu, Rossi and Chen now peak there, like the
ranged ones.

**The logs.** Verified unchanged. Development plain 85.0 → 85.0%, mismatch
5.0 → 5.1%, damage 1.3 → 1.2%; 5 better, 3 worse. Hold-outs plain 74.7%,
mismatch 10.4%, damage 2.5%, all unchanged (1 better, 3 worse).
- 4aa7 (−1 plain): Lifeng's battle slam, replay-only there, lands 6 frames
  later, and his Susceptibility misses one hit.
- 9090 (−1) and fc63 (−4, mismatch +3): Typhoeus's floating ultimate's ticks,
  already out, are no longer held by her 5th arrow's stop (the blast lands
  nearer the logged one); fc63's hidden hold moves from 98.40 to 95.26 s.
- d572 (−1): Rossi's finisher 2 frames later against a bleed tick.
- The unaided runs' mean error goes −25.2 → −26.1%: a logged press a few
  frames before its window now waits for it, as a ranged operator's always
  did, and the rest of the chain with it.

**489c, round 89's 752 → 747.** Rossi's crit buff from sequence 2 now starts
10 frames sooner, with her press, and ends 10 frames too soon. The logs' ends
fit the reading own-slowdown `holds` (her combo's own slow-down holds the
buff; 489c back to 752 and 3 mismatches), which over every log reads worse
(hold-out mismatch 10.4 → 11.2%). Left at the default, the evidence in
open-problems ("Rossi's combo Crit DMG window").

**The example teams** (32 paired seeds, both starts, 300 s):

| Team | In control | Change of the objective |
|---|---|---|
| Ink Melt | Laevatain, melee | −15.7% ± 0.7 |
| Estella, Si, Akekuri, Arcane | Estella, melee | −5.4% ± 0.4 |
| Si, Mimino, Rossi, Akekuri | Si, melee | −2.5% ± 1.1 |
| Typhoeus, Arcane, Liino, Kay | Typhoeus, ranged | −0.2% ± 0.6 |
| Typhoeus, Arcane, Liino, Perlica | Typhoeus, ranged | +0.2% ± 0.3 |

Laevatain loses most: her Twilight chain is held 18 frames on its 127, and
her Twilight battle skill 30 frames on about 64. Her list, tuned to the
faster chain, is part of it.

**Examples.** Six timelines stopped playing and are repaired in a commit of
their own.

**Tests.** tests/hit-stops.test.ts holds the mechanism. The kit tests that
assert SkillData frames read kits without the derived stops
(tests/helpers/rotation.ts withoutHitStops).
