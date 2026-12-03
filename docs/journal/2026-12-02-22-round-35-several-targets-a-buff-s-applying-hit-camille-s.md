## 2026-12-02: Round 35 (several targets): a buff's applying hit, Camille's move no battle cast

**Goal:** round 35's several-targets leads (docs/open-problems.md "Several targets…", round 34's paragraphs): (1) an
HP check in the target assignment, (2) 7b54's log-only landings that Si's `death_linkline` uncovered, (3) what turns
Jade Vessel off at 7b54's 31.89 s combo, (4) an HP column in `zmdlogs targets`. Base main 57931b9, beside the order
and freezes agents.

**Found:**
- **7b54's largest log-only, Laevatain's 36.84 s extra hit (87,261, 8.26%), is the target assignment.** Her 34.47 s
  battle skill had Melting Flame 3, not 4 (`zmdlogs stack chr_0016_laevat:melting_flame 7b54`): the missing one is
  the Heat of Si's 29.50 s battle skill, which the assignment put on the slug hit last (T4) while the same hit's Jade
  Vessel DMG taken was read on the slug killed at 32.94 s (her Artful Intent's: `death_linkline`); the second replay
  put the Heat on T4, so Laevatain's 31.05 s Final Strike on the other slug absorbed none.
- **7b54's 31.89 s combo: nothing turns Jade Vessel off.** It reads 1 Yinglung's Edge layer with Jade Vessel on; the
  replay's second layer was Camille's 16.59 s Vesperwings move (vesperwings-move-cast `battle`). Every Si combo in a
  fight with a move fits `none` (scripts/probes/edge/layer-combos.ts): 7b54 31.89 s 0 → 11 of 11 plain, 6339's
  28.39 s (the old evidence for `battle`) has its 3 layers without the move since `death_linkline`.
- **The HP check doesn't help inside the greedy assignment.** Every Hard 33 log totals eight slugs of 132,072, 9c6e
  nine Wanderers of 369,801 (now each fixture's severalTargets.hp). Held to it, the targets' sums come near their HP
  (9c6e's 79.85 s pair +138,038 / −138,971 → +28,576 / −29,509; 6339's 19.91 s bursts exact), but as a filter f574
  −15.7 → −18.7% (its 35.68 s lift lost on its slug) and as a tie-break only 7b54's total moved, by a replay-only burst.

**Done:**
- targets.ts appliedHitTargets: a hit whose landing applied an enemy-side kit buff instance goes to the target the
  later hits show had it, where its own target was read without it, one other had it and opened with it within 1 s,
  and no other hit of its key shares its ms (without those guards 9c6e's 57.96 s Arcane ultimate moved and the next
  Wanderer's sum went −308k). Tests in tests/several-targets.test.ts (a synthetic case, 7b54's 29.50 s and 36.84 s).
- shielded-targets `casts` the default: with the empowered battle skill, Laevatain's 36.84 s combo (its event only)
  finds Combustion and lands 72k replay-only; `casts`, the mechanism round 33 built, puts it on a shielded slug.
- Camille's vesperwings-move-cast `none` the default; notes in suit_atk02 and Jade Vessel.
- `zmdlogs targets`: each target's logged damage and its difference from severalTargets.hp (the round-34
  several-targets report point 3). Dropped: docs/tried/2026-12-02-hp-check-assignment.diff.

**Measured** (`measure --split commits --base 57931b9`): the rule 7b54 plain 160 → 176, mismatch 36 → 19, −9.5 →
+11.2% (the combo); `casts` +11.2 → +2.5%; `none` plain 176 → 187, +2.3%; nothing else moved (16 logs read the
Camille reading, 2 of them hold-outs: unchanged). Scoreboard (snapshots:update, docs/accuracy.md): several targets
plain 79.2 → 81.5%, matched 89.7 → 91.1%, mismatch 9.7 → 8.2%, mean |damage error| 6.3 → 4.8%, within 5% 3 → 4; all but
the hold-outs mismatch 3.9 → 3.8%, |damage error| 1.6 → 1.5%, within 5% 79 → 80; development, verified, earlier and
hold-outs unchanged. team-ab: unchanged (every team's own fight the same). smoke passed.

**Left:** 7b54's 48.06 s final on the second slug (72,464 log-only, both finals ×1.328 the reading, a twin no state
fits) and Si's 25.77 s Inksoul burst (3.7% replay-only, a shielded hit's Artful Intent); an assignment that searches,
judged by the second replay's statuses (9c6e's pair). Camille's kit and replay-assumptions.ts were no agent's files
this round (two reading defaults, each committed alone).
