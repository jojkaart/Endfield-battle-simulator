## 2026-12-02: Round 34 (several targets): Yinglung's Edge in the slug fights, units by their latest instance

**Goal:** round 34's several-targets leads (docs/open-problems.md "Several targets: the one-sided landings ranked by
cause", "Hard 33's Woodcraft Slugs"): (1) 7b54's Yinglung's Edge layers (3 at the 15.13 s combo, 1 implied at the
31.89 s one where the replay counts 3; the 47 s twins), tested across every log with Si; (2) 9c6e's slug split after
round 33's 5th-shot start (122/37 where it was 144/16). Base main b0fcc51, beside the hit-stop and Kay agents.

**Found (Edge):**
- Si's strokes count: battle-sub-skills `main-only` against the default over every development log
  (scripts/probes/edge/layer-combos.ts on `zmdlogs hits --all --layers chr_0036_jsspsi:suit_atk02.edge`) breaks 8
  combos that fit (c83c 9.50, 36.25, 82.80 s; 0c14 122.5; e989 7.39; c779 65.41; 8056 143.5; f4d7 116.9) and fixes
  only 7b54 47.18 s.
- 7b54 47.18 s has 2 layers: the third was Si's 33.15 s press made as Initial Stroke, 0.2 s after the kill (32.94 s)
  of the slug her Artful Intent was on. The data (inkhurteffect at the death with no Inksoul yet: the ink phantom
  takes her linkline, the slot moves on to Final Stroke) says it is none; 6339's 10.91 s press after its 10.35 s kill
  is the same case. A `targetDeath` trigger in Si's kit giving her the Inksoul fits it (24 of 28 slashes plain).
- 7b54 31.89 s stays open: 1 layer with Jade Vessel's next-combo DMG (on from the logged 29.50 s Immobilization) is
  the same value as 3 without it. A press past 20 s of the battle skill's hit read as the ending press (the 2026-11-23
  timing: Initial Strokes 1.6–19.4 s after the hit, mark-ending presses 20.6–33.7 s) was built and dropped: 7b54's
  24.81 s stroke took the Link stack its 29.50 s battle skill lacks without it, and 8056's strokes past 20 s across the
  boss's phase pause are real. Camille's move counted or not decides no verdict (7b54 2.7 → 2.5% without it): kept.

**Found (9c6e):** neither split. Every target of a fight that ends in a kill dies of capped damage, so its hits sum to
its HP (scripts/probes/targets/target-hp.ts; total over kills): nine Wanderers of 369,801; at b0fcc51 the "T10"
(58.90–63.34 s, 78,903) and T4's hits before 58.90 s (290,277) are one target, and the pair killed at 79.85 s
(505,590 / 230,830) should be ~369.8k each. Why 0.29 s moved it: the earlier 5th shot gave Arcane's 58.90 s burst its
landing, so Detonation Unit's Arts DMG Taken ran 58.97–80.20 s in the first replay; the assignment named a unit by its
earliest live instance, so the 70–77 s hits read without it decided it off on both slugs, and the 77.46 s bursts and
78.46 s sheep, ×1.225 with the newer 76.53 s instance, fitted no target and went to the one hit last. 6339's two
19.91 s Inksoul bursts (no landing the check reads) sat on one slug, +60,940 over its HP.

**Done:** targets.ts unitsAt names a unit by its latest live instance (9c6e's 63.34 s slug one target again, −2,870 of
its HP; tests/target-statuses.test.ts's bound back to 1); suit_atk02's note. Held back for Si's kit (the hit-stop agent's file):
docs/tried/2026-12-02-si-death-linkline.diff. Dropped: docs/tried/2026-12-02-pull-within-20s.diff and docs/tried/2026-12-02-unread-twins.diff (landing-less twins
on two targets: 6339 exact to its HPs, no verdict, but the twin's new target took an id no landing names and 28 hits
left their landing's target; found by premerge). Probes
scripts/probes/edge/layer-combos.ts, scripts/probes/targets/target-hp.ts.

**Measured** (`measure --split commits --base b0fcc51`, then `--several-targets` and `--logs 6339,7b54,f574`): unitsAt
9c6e plain 313 → 318, per-hit 4.70 → 3.49%, total 4.7 → 4.8% (offset undone: replay-only bursts no longer offset its
log-only), aff7 plain 259 → 269, mismatch 17 → 14, −1.9 → +1.1%; development, verified
and hold-outs unchanged. The held-back diff: 7b54 plain 151 → 171, mismatch 46 → 36, per-hit 5.70 → 4.70%, total
2.5 → −9.7% (offset undone); shielded-targets `casts` on top of it 7b54 −9.7 → −11.4%, so `none` stays. Scoreboard
(snapshots:update, docs/accuracy.md): several targets plain 77.2 → 78.5%, matched 88.4 → 88.6%, mismatch 10.6 →
10.3%, |damage error| 5.0 → 4.9% (9c6e mixed, aff7 better); all but the hold-outs plain 85.7 → 85.8%, |damage error|
1.6 → 1.5%; development, verified, earlier and hold-outs unchanged. After merging main (round 34 Kay and hit-stop),
against main's: several targets plain 77.2 → 78.5%, matched 88.4 → 88.6%, mismatch 10.9 → 10.7%, |damage error| 5.0
→ 4.9%; every other group as main's (the hit-stop merge's own snapshots: no verdict of mine moved). No smoke or team-ab: no engine timing or kit
behaviour changed (the kit edit is a note).

**Left:** the 79.85 s pair's split (the assignment's tie-break is the target hit last, not its HP left) and an HP
check in the assignment; 7b54's 31.89 s Jade Vessel; the held-back diff, then 7b54's log-only landings it uncovers.
