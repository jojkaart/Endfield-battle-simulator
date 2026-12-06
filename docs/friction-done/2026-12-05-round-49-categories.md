# Round 49: the scoreboard's fight categories (2026-12-05)

Task: split the accuracy scoreboard's groups into "kit" and "stage" fights by a rule decided from each fixture's stage
and enemy before any error is read (packages/logs fightcategory.ts, scripts/accuracy.ts, README's Accuracy table),
the hold-outs as aggregates only. Branch: the round-49 categories worktree, base 742795d.

## 1. stagereads.ts pairs the newest DungeonTable with the fight's version's data

- **What happened:** the category's "a stage param no reader models" criterion marked the four Tower 19 development
  fights (489c, 9847, 9c0b, db87) and nothing else. `stageParamReads(fixtureData(data, fx), "indie_battletower019_ex",
  …)` gives `shieldstack 3: reader null`, while the same call on the newest data names the opening-shield reader, and
  the scoreboard's By stage table (which passes `loadGameData()`, the newest) shows "-". The four fights are game 1.6
  logs; 1.6's compiled `enemies.eny_0127_bigents_tower019.openingShield.stacks` is 5, the newest data's 3, and
  stagereads.ts reads DungeonTable through `readTable`, the checkout's (the newest) table, whatever the data's
  version. About 20 minutes to find out why the criterion's count disagreed with the census.
- **Cause:** stageParamReads matches a table of one version against data compiled from another. The same mismatch
  may hide a real one: if the 1.6 replay of a Tower 19 fight reads 5 opening stacks where the stage gives 3, the
  first two stacks' casts deal 0 in the replay and not in the game (not checked here: the lead's to decide).
- **Suggestion:** stageParamReads reads the DungeonTable of the data's own version (the pins cache's file for
  `versionOfData(data)`), or takes the table as an argument from a caller that knows the version; a test pins that
  the 1.6 data's Tower 19 shieldstack is read. Separately, check 489c's opening stacks against 1.6's
  loadOpeningShields (`efsim zmdlogs replay 489c` at the fight's start).
- **Files:** packages/logs/src/stagereads.ts, packages/data/src/stageRules.ts (loadOpeningShields at 1.6),
  tests/fight-category.test.ts (its criterion counts).
- **Why it helps:** the "unread params" flag (the By stage table, `gamedata stages --census`, the category) says the
  same for a fight whichever data a caller passes, and a 1.6 replay may gain a stage fact it lacks.

## 2. readTable parses DungeonTable on every call

- **What happened:** stageParamReads calls `readTable("rmxlinux", "DungeonTable")` per fight; the category over the
  100 development fixtures took ~2 s until it cached per data, stage and enemy (fightcategory.ts unreadCache), and
  snapshotEntry runs it once per log in every suite and measure worker.
- **Cause:** packages/data sources.ts readTable has no cache (each call `parseJsonExact`s the file), so each reader
  of a table caches on its own or pays again.
- **Suggestion:** a per-process cache in readTable keyed by source, table and data directory (frozen results, as
  GameData is), or a `readTableCached` beside it for the readers that call per fight.
- **Files:** packages/data/src/sources.ts, packages/logs/src/stagereads.ts, packages/logs/src/fightcategory.ts.
- **Why it helps:** stage readers per fight stop re-parsing a large table; one cache instead of one per reader.

## 3. The stage marks the brief listed were half hand-written, half data

- **What happened:** the brief listed stageFight's marks (the fixture's stageFactors, a stage status read from the
  hits, STAGE_ENEMIES) beside data marks (unread params, a revival, stageRules.ts). stageFactors are written only
  while debugging a development log, and a stage status is read from hits, so neither can mark a hold-out: a rule
  using them would have put every hold-out among the kit fights. The rule had to be rebuilt from what the game data
  say of the stage and enemy (DungeonTable dungeonCategory, the EnemyData stage fields), and a test pins that it
  covers every stageFight mark.
- **Cause:** "stage fight" had one definition (enginecheck.ts stageFight) made for a development-only column
  ("Without stage fights") and no statement of which marks are symmetric between development logs and hold-outs.
- **Suggestion:** docs/design/tests.md "What a hold-out output may say" gains one sentence: a classification shown
  for the hold-outs reads only what an import writes (the fixture's stage, enemy, team, version), never a field a
  debugging round adds (stageFactors, buildOverrides, pauses, openOffsets) nor a hit. fightcategory.ts's
  CategoryFixture type already enforces it for the category.
- **Files:** docs/design/tests.md.
- **Why it helps:** the next blind split (by stage kind, by game version) starts from the right inputs.

## What worked well

- The describing-key route (a totals key the snapshot code writes for every fixture, isDescribingKey, the entries
  aggregated in accuracy.ts) needed no new reader of the hold-out fixtures: the category reaches the scoreboard
  through the same path as `stage` and `several targets`.
- tests/holdout-blindness.test.ts's "classify every export" made the new exports' blindness explicit at once.
- `efsim gamedata stages --census` printed every development stage's feature text and readers in one call: the
  survey the rule was decided from.

## Outcome (round 50)

- 1 (stagereads.ts pairs the newest DungeonTable with the fight's version's data): done (75ebe40, f9d0933): stagereads.ts and fightcategory.ts read the log's version's DungeonTable; Tower 19's 1.6 shieldstack is 5 there, and docs/open-problems.md says the opening stacks are each version's own.
- 2 (readTable parses DungeonTable on every call): done (75ebe40, b7b375c): `readTableCached` (sources.ts, on versionCache) parses it once per version and process.
- 3 (The stage marks the brief listed were half hand-written, half data): done (bf7e101): docs/design/tests.md's "What a hold-out output may say" names what a hold-out classification may read: only what an import writes (stage, enemy, team, version, the game data), never a hand-written fixture field.
