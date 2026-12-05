## 2026-12-04: Round 45 resources: the Si boss's revival and a boss rush's full start bar

**Goal.** Round 45, agent "resources" (base 19e74c0, beside the time-gates and operator-bias agents): why every
operator of 3f78 and 4a64 is short after the Si boss's ~21 s gap while the other seven Si fights aren't; and the
start bar (132 of 327 first ultimates short; Tower 19's "Operators enter battle with max Ultimate Energy" unread).

**Done.**
- **The Si boss's revival** (EnemyData.revival; packages/data stageRules.ts `loadRevivals`): its passive
  eny_0134_jsspsi_passive_phase_ctrl has a CheckHp ≤ 1 (literal, not a ratio) and one SendBattleSignalToLevel
  `bossturn`; the boss comes back at full HP about 20 s later. The level's answer (Json/LevelScriptData/dung02_bdg007/*)
  isn't fetched; the logs show every operator's bar full by the return. Engine resources.ts `reviveTeam` fills every
  bar (source `revival`, past blocks and efficiency); a simulation casts it with an enemy action `revival`
  (advance.ts enemyAct; an enemy without one refuses it). The log check's replay grants it as a ReplayEventStep
  (replaysteps.ts) at the frame before the boss's first hit after the away stretch where its damage reaches its Max
  HP (packages/logs revivals.ts `fixtureRevivals`, the first such stretch only: d774's and de6a's second is the death).
  Why the other seven weren't short: their first lives ended 54–135 s in with the bars full, the ultimates held
  through the stretch; 3f78's and 4a64's ended at 22.7 and 29.2 s, the bars just spent.
- **The start bar** (GameData.stageEnergy; tables/enemies.ts `loadStageEnergy`; packages/logs stage.ts
  `fixtureStartEnergy` → the replay scenario's `startEnergy`): full on every boss-rush stage (dungeonCategory
  `dungeon_bossrush`, no field says so: 98 of 103 first ultimates short at a start at 0, 16 under 5% of the cost) and
  Tower 19's three (the text; 15 of 16 short); 0 elsewhere (21 of 208 short, by under a third but Tower 24's two
  Endministrators). `efsim gamedata enemy` prints both ("modelled").
- **A guard the start bar exposed** (replayrun.ts `inferredPress`, one function, committed alone with a note): verified
  dbae (a mini boss rush, its stage inferred) went plain 68 → 45: its Liino's 2.95 s press, skipped at base for want
  of energy, was now inferred from the listing beside her 5.70 s placed ultimate, which gives the 5.89 s atkup run
  itself. The inference now refuses a press whose evidence a placed cast of its skill (same operator) starting before
  the evidence hit explains. tests/stage-energy.test.ts pins it (fails at its parent).

**Numbers.** `zmdlogs resources --all` (100 development fights): first ultimates short 132 by 9492 energy → 19 by
268; later 13 by 475 → 6 by 226 (3f78 and 4a64 to 0); SP unchanged (17 TOPUP casts, 290 SP). Measure (194c7a7
against 19e74c0): no log's verdicts moved in any group; energy short development 7 logs / 13 casts / 474 → 5 / 6 /
225, hold-outs 3 / 6 / 300 unchanged; the first measure without the guard had dbae mixed (plain 68 → 45). team-ab:
every team's own fight the same (its scenarios name no stage or revival). smoke: one 60 s timeout under load 9.8
(kit-liino-log 9090), passing alone.

**Decisions.**
- The replay's revival is a log event, not an enemy action: an enemy action runs on the enemy's clock, which the
  team's stops hold (it fired ~10 s late in 3f78). At the boss's return, not the life's end: 4a64's Arcane's
  Gloompurger Array ends inside the stretch and clears her bar (array_end), emptying a refill given earlier.
- The boss-rush start is by category, from the logs (no text says it), Tower 19's by its text; a stage of neither
  starts at 0. The view's "later ultimate" rule (a first press's bar unknown) stays as it was: buffreplay.ts isn't
  this round's.

**Open.** The SP at the return (3f78's 2 TOPUPs, 20 SP; the other eight lack none): in-game test 122, the level
script. f00d's Laevatain (189 of 300): the replay's Twilight ends at 89.10 s, her first plain cast is at 88.03 s, so
her 89.83 s extra hit's 116 energy is blocked: a Twilight-hold question (this window too long, the seven of test 21
too short). fc63's Gilberta (74 of 90) small, no mechanism found; Wulfgard's 1.18 needs logs.
