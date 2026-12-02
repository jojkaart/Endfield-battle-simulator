## 2026-12-02: Si's press after a carried death is no Initial Stroke

**Goal:** the round 34 several-targets agent's held-back diff (docs/tried/2026-12-02-si-death-linkline.diff), applied
by the lead after the round's merges: Si's kit was the hit-stop agent's file that round.

**Done:** Si's kit gains `death_linkline`, a `targetDeath` trigger: when a target carrying her Artful Intent
(buff_chr_0036_jsspsi_xianjing_inkhurteffect) dies and she has no Inksoul yet, she gets the Inksoul. The data:
inkhurteffect's abilityEvent 1 (its target's HP at 0) spawns the ink phantom with her linkline and moves her battle
skill's slot on, so the next press is no Initial Stroke. In 7b54 her 33.15 s press, 0.2 s after the 32.94 s kill,
had been made as Initial Stroke and gave the 47.18 s combo a third Yinglung's Edge layer; it now reads 2.

**Results (snapshots:update):** several targets plain 78.5 → 79.2%, mismatch 10.7 → 9.7%, mean |damage error| 4.9 →
6.3%; all but the hold-outs matched 94.5 → 94.6%, |damage error| 1.5 → 1.6%, within 5% 80 → 79; every other group
unchanged, the hold-outs too. Only 7b54 moved: plain 151 → 160, mismatch 48 → 36, per-hit |error| 5.70 → 4.95%, its
total 2.7 → −9.5%. The total is an offset undone: the replay-only shielded casts no longer cancel 7b54's log-only
landings, which are the next lead (docs/open-problems.md, "Several targets"). team-ab unchanged (no single-target
fight has a death), smoke passed.
