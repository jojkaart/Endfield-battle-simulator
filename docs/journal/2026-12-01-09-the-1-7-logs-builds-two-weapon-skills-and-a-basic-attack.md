## 2026-12-01: The 1.7 logs' builds: two weapon skills and a basic attack fitted, aff7's two Rams, an enemy's own ATK buff

**Goal:** round 28's "Builds" agent: docs/open-problems.md's 1.7 refresh items 4–7 (1b17's Pogranichnik and
Endministrator, 9d9b's +0.4–3.4% on everyone, Kay at 0 plain in aff7, 802e's Rossi −13.0%), base main 5c1e78e.

**Done:**
- **1b17:** Pogranichnik's weapon skill 2 at 9 (fit-build's one-input fit, 174 of 183, 58 of 58 clean; exported 7)
  and the Endministrator's basic attack at 9 (144 of 145 plain; 26 at 12). The virtual `chr_9000_endmin` roster has
  no skill levels; the check per group and level (scripts/probes/builds/skill-levels.ts) puts 1b17's other three
  groups and every group of c703 at 12, so the importer keeps 12 and its note now names the fit.
- **9d9b:** Arclight's weapon skill 3 at 9: the log lists OBJ Edge of Lightness's team buff at 0.084 a layer, level
  9's dmg_up (exported 7: 0.066); 18 → 434 plain of 478. fit-build couldn't see it (it scores the wielder's panel,
  not a kit buff's value), so `zmdlogs offsets` now lists weapon buffs whose listed value is another level's
  (buildoffsets.ts listedSkillLevels; tests/listed-skill-levels.test.ts: none in any development log as read).
- **aff7 (Hard 1):** two Heavy Rams under one id (kills at 23.19 s, 1.145 Max HP of damage, and 44.72 s, 2.081; two
  Typhoeus bursts at one ms; the stage text) as `severalTargets` (259 plain of 301 against 229); Kay's attribute
  nodes 2 (×0.958 on every kind before the kill; 0 → 24 of 27 with the rest), as 2ca3's Kay.
- **The check: an enemy's own attacker-side buff isn't the hit's** (logeffects.ts withoutOwnFood,
  isEnemyOwnAttackerEffect): the log lists the target's buffs, and a `buff_eny_*` ATK / DMG / crit line no team member
  gave was read as the hitter's: aff7's remaining Ram's ATK +0.02 (every operator ×0.988 after 23.4 s) and e49e's
  enemy's ATK +0.2 (buff_eny_0055_hscrane_skill2_atk_up, 92.1–108.2 s, every operator ×0.80–0.87). Outside the brief's files (no other agent's): one
  function, committed alone.

**Measured** (`npm run measure -- --base 5c1e78e --split commits`): development plain 75.0 → 78.0%, mismatch 10.5 →
8.2% (1b17 plain 658 → 950, 9d9b 18 → 434; aff7 122 → 259 moves to the several-targets row, 74.1 → 77.1% there);
hold-outs, verified and earlier unchanged. 1b17's total −0.1 → −0.6% is an offset undone: the Endministrator's basic
attacks at 12 (×1.24 on 118 hits) hid his one log-only hit (42,258, one hit with no landing); aff7 +1.0 → −1.9%
(Arcane's one log-only hit, Typhoeus's matched −2.2%). The enemy-buff rule moves no other measured log (e49e is
multi-target). Scoreboard (snapshots:update): development 52 → 51 fights, plain 75.0 → 78.0%, mismatch 10.5 → 8.2%,
mean |damage error| 5.9 → 6.0%; several targets 4 → 5 fights, plain 74.1 → 77.1%, |damage error| 5.0 → 4.4%; all but
the hold-outs matched 89.6 → 91.2%, plain 78.4 → 80.4%; hold-outs unchanged.

**802e's Rossi −13.0%** is one hit: the ultimate's slash2 at 59.02 s (1,608,042) 50 ms after the replay's
combo_crit ran out, read at expected crits in the total (−639k of −644k). The buff's end from its holds is off both
ways across logs (scripts/probes/rossi/combo-crit-ends.ts: late in 7 windows, early in 4): ranked in open-problems,
not changed.

**Decisions:** the fits are buildOverrides with their evidence, not import rules: the other sub-9 weapon skills of
the 1.7 rosters fit as exported (9d9b's Perlica and Zhuang Fangyi, 2de9, f4d7, 802e's Camille: each at 9 loses
every plain hit), so the two exports at 7 are single misreads, not a 1.7 export change. aff7 joins the
several-targets row rather than the development one, as 9c6e did.

**For the others:** 8bca has aff7's roster: Kay at nodes 2 there goes 0 → 18 plain of 96 (Stages' fixture, not
edited). c703 has 18 Cryst-burst twins at one ms (two-targets.ts).
