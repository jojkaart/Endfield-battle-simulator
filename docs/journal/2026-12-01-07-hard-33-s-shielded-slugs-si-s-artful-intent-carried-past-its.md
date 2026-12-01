## 2026-12-01: Hard 33's shielded slugs: Si's Artful Intent carried past its slug's death, shielded casts a reading

**Goal:** the several-targets row's largest cause (docs/open-problems.md "Several targets: the one-sided landings
ranked by cause", item 1: hits on Hard 33's number-shielded slugs, about 60 points over the four fights): what a
shielded hit still does, the shielded stretch in the replay, 6339's skipped Si presses. Base main 2747fdf.

**Found:**
- **The shield, from the data:** buff_common_eny_numshield adds −9999 in the product zone (the hit deals 0), its
  abilityEvent 101 only shakes the count's UI, and it carries none of the immunity tags buff_common_full_immune adds to
  buff_common_damage_immune's (status and control immunity): only the damage is taken. The count at 0
  (buff_common_enemy_numshield_zero) gives the team 20 SP and ends the slug's shield buffs. From the logs: a shielded
  hit applies its debuff (6339: Camille's 13.63 s battle skill, no hit logged, her fire Susceptibility listed from
  14.089 s on the next slug's hits) and its SP runs the buffs it gives (f574's Akekuri combo, castsFromSpBuffs).
  Whether it inflicts no log decides (Camille's weapon Heat DMG, which needs an infliction, isn't listed at 14.09 s).
- **6339's Si was not a shielded press:** the log shows a purge at the 10.35 s kill (her 4.53 s hit's slug), which
  ended her Artful Intent in the replay (a burst mark at 10.83 s the log hasn't), so her 10.91 s press found no Artful
  Intent and her logged 19.91 s Inksoul burst no landing. The data: inkhurteffect's abilityEvent 1 (owner's HP at 0)
  saves the buff's lifetime into an ink phantom with her Inksoul's linkline and moves the slot to Final Stroke.
- **7b54's twins are Yinglung's Edge:** `zmdlogs hits 7b54 --layers chr_0036_jsspsi:suit_atk02.edge` implies 3 layers
  at the 15.13 s combo and exactly 1 at the 31.89 s one, where the replay counts 3 (Camille's 16.59 s move, Si's
  24.80 s Initial Stroke, her 29.00 s battle skill).

**Done:**
- targets.ts CARRIED_PAST_DEATH / carriedPastKills, buffreplay.ts replayKitBuffs' purge step (a "may touch" edit,
  committed alone): a purge at a logged kill of a fight read per target leaves Si's Artful Intent. 6339 −4.5 → +0.2%,
  plain 124 → 123 (Frontiers' DMG on Si's 26.31 s attack 2), the Inksoul burst at the replay's record of every slug
  (73,466 against 60,940 each).
- @efsim/data NUMBER_SHIELD_ENEMIES (enemyFacts.ts, Hard 33's slugs), replay assumption shielded-targets (targets.ts
  SHIELDED_TARGET, shieldedLandings; enginecheck.ts replayTargets and fightTotals' "shielded"): `casts` puts a cast none
  of whose kit landings is logged on a shielded target in the replay with the statuses per target (its statuses there
  its own; the entries kept from replay to replay, as Laevatain's 36.84 s combo hit's `if` fails there and would
  otherwise come back on the target hit last); the totals leave it out. Default `none` (below).
- tests/shielded-slugs.test.ts; docs/design/assumptions.md shielded-targets, data.md "Shielded targets".

**Measured** (measure --at d8b59ed --base 2747fdf, variants; every row but several targets unchanged): the carry alone
(shielded-targets `none`) the row's mean |damage error| 6.1 → 5.0%; `casts` 5.8% (7b54 +2.7 → −5.9%), `landings`
7.3%; battle-sub-skills `main-only` on top of `casts` the row plain 73.9 → 76.6%, 7b54 plain 151 → 175 and +2.5%, but
development plain 83.1 → 82.8% and the hold-outs 83.1 → 82.9%. Scoreboard (snapshots:update): the several-targets row plain 74.0 → 73.9%, mismatch 12.6%, mean |damage error|
6.1 → 5.0%, replay-only 9.05 → 8.50%, log-only 12.97 → 11.52%; 6339 mixed (plain 124 → 123, −4.5 → +0.2%); every
other row unchanged. tests/views.test.ts's trigger-landing NOLAND example moved from 6339's ink (which lands now) to
9c6e's 47.49 s Liino volley.

**Decisions:** shielded-targets defaults to `none`: `casts` is the mechanism, but in 7b54 the shielded casts' replay-only
offset its 47–48 s twins, which fit no slug's state (Yinglung's Edge) and the twin gate leaves out; once they fit,
`casts` is to be measured again. Si's Artful Intent alone is carried, not every debuff: no purge at a kill at all
measured worse (docs/tried/2026-12-01-no-purge-at-kills.diff, 6339 +5.3%: the dead slug's statuses kept). The carried
buff is a list in targets.ts with the data's evidence, read only where several targets die; a second would make it a
kit field. The press inferred backwards (the brief's question 3) wasn't needed: the press was made once its buff was.

**Left:** Yinglung's Edge's layers in 7b54 (which casts CheckSkillType [2] sees: tests 29, 106); the Inksoul burst's
record per target; the shield break's 20 SP; the partial shielded casts (6339's 32.24 s battle skill) and trigger
landings (7b54's 25.77 s Inksoul burst).
