## 2026-12-05: Round 49 accuracy categories: kit and stage fights

**Goal** (the owner, 2026-12-05): divide the scoreboard's logs into fights whose error is likely the operators' kits'
and fights whose error is likely the stage's mechanics'.

**Done.**
- packages/logs fightcategory.ts `fightCategory(data, fx)`: "stage" when any criterion holds, else "kit", read from
  the fixture's stage (fixtureStageOf) and enemy in its version's data only (its CategoryFixture type has no hits).
  Per criterion over the 100 development fights: a high-difficulty stage (DungeonTable dungeonCategory
  `dungeon_highdifficulty`, the "Agony" stages) 20 (six of them several-targets); a stage rule compiled onto the
  enemy (EnemyData teamBuff, statusRules, breakPhases, numberShield, openingShield, enrage, revival) 36, 27 outside
  the high-difficulty stages (Tower 25 6, Tower 24 7, Tower 19 4, Gloomwald's Rage 1, the Si boss 9); a stage rule a
  loader left out 1 (Hard 31); a stage param no reader takes 4 (Tower 19 at 1.6, also marked by its shield: see
  dead ends); a stage enemy 4 (STAGE_ENEMIES' Hard 33 slug 3, and SCRIPTED_ENEMIES' Ruan Yi 1). Together 48 stage,
  52 kit. Every fight enginecheck.ts stageFight marks (12) is a stage fight (tests/fight-category.test.ts).
- The snapshots' describing key `category stage` (snapshotentry.ts, one statement; accuracy.ts isDescribingKey).
  snapshots:update: keys added only, no log's verdicts moved.
- docs/accuracy.md "By fight category" under By group (whose rows are unchanged): per group but several targets its
  kit and stage fights, the hold-outs only with at least 8 fights in each part (accuracy.ts HOLDOUT_PART_MIN; else
  one row and a sentence why), and every log but the hold-outs and several targets. `--compare` prints the category
  rows both sides have; `--regroup` carries today's categories onto the reference. README's Accuracy table shows the
  rows and what each category means.
- The numbers (the scoreboard at this branch): development kit 36 fights 0.8% mean |damage error|, stage 29 at
  1.0%; the hold-outs split (kit 15, stage 14): kit 1.5% (matched 95.3%, 14 within 5%), stage 5.7% (matched
  83.6%, mismatch 13.5%, 11 within 5%). The kit model holds on fights it was never debugged against about as on
  those it was; the hold-outs' error is mostly the stage fights'.

**Decisions.**
- The brief's candidate marks were half debugging-made: a fixture's stageFactors are written only while debugging a
  development log and the stage status is read from hits, so a rule on them would put every hold-out among the kit
  fights and make the split prove itself. The rule reads only what the game data say of the stage and enemy; Ruan
  Yi's guard, known only from 94e2's stageFactors, enters as an enemy id (SCRIPTED_ENEMIES), so a hold-out against
  her counts as stage too.
- A stage's team SP (Tower 16, 21: 17 fights) and start energy (boss rushes, Tower 19: 31) are no criterion: the
  replay reads them beside the logged casts and they move no hit's damage.
- Level scripts: no criterion; only the scenes tables.json lists are read (the Si boss's), so it would depend on what
  is fetched. Her revival is EnemyData.revival, already a stage rule.
- The several-targets group stays whole (log reconstruction), as the brief asked.

**Dead ends / problems.** stagereads.ts reads the newest DungeonTable against the fight's version's data: 1.6's
compiled Tower 19 opening shield has 5 stacks, the newest table's shieldstack 3, so the four 1.6 Tower 19 fights read
"unread" with their own data (the By stage table passes the newest data and says "-"). Whether the 1.6 replay of
Tower 19 counts 5 opening stacks where the game had 3 is open (docs/friction/2026-12-05-round-49-categories.md point
1).
