# Friction: round 45, resources (the Si boss's revival, the start bar)

Agent "resources", round 45, base 19e74c0. Journal:
docs/journal/2026-12-04-18-round-45-resources-the-si-boss-s-revival-and-a-boss-rush-s.md.

## 1. A log-timed event has no documented home: an enemy action drifted 10 s

**What happened.** The Si boss's revival refill was first scheduled as an enemy action (`EnemyActionSpec`, the way
Hard 18's enrage is) at the log's frame. In 3f78's replay it fired about 10 s late: enemy actions run on the "enemy"
clock, which every ultimate's and combo's stop holds, and the stretch after the life's end is full of the team's
stops. It took a replay trace to see why; the fix was a log-driven ReplayEventStep (replaysteps.ts, as
`shieldSpEvent`), at the log's frame.
**Cause.** Two mechanisms put a stage event into the replay (an enemy action on the enemy's clock, a ReplayEventStep
at a world frame), and nothing says which a log-timed event takes. docs/design/data.md's enrage paragraph says "a
simulation casts it with an enemy action `enrage`", which reads as the pattern.
**Suggestion.** One sentence in CLAUDE.md's stage paragraph and docs/design/data.md: "an event the log times (a
revival, a shield break) is a replaysteps.ts ReplayEventStep at the log's frame; an enemy action runs on the enemy's
clock, which the team's stops hold, and is for a simulation". Better still, `ReplayEventStep` and `EnemyActionSpec`
docs each naming the other.
**Why it helps.** The next boss mechanism (a phase, a summon) picks the right one first.
- **Files:** CLAUDE.md, docs/design/data.md, packages/logs/src/replaysteps.ts, packages/engine/src/timeline/state.ts

## 2. A stage helper needing awayWindows makes an import cycle

**What happened.** `fixtureRevivals` (a fixture-reading helper beside `fixtureStageOf` in packages/logs stage.ts)
needs the log's away stretches; `awayWindows` lives in enginecheck.ts, which imports stage.ts: a cycle. I moved the
helper into a new revivals.ts (scratch/mvrev.ts), one more file for one function.
**Cause.** `awayWindows` only reads the log's hits (no replay, no check) but lives in the check module.
**Suggestion.** Move `awayWindows` (and the lives arithmetic `lastLifeKilled` uses: damage reaching a whole number of
Max HPs) into a small log-reading module (e.g. packages/logs/src/logtimes.ts) that stage.ts, enginecheck.ts and
revivals.ts import; `node scripts/split-module.ts` does it as a move.
**Why it helps.** Stage rules read the log's shape (gaps, lives) without a cycle; the lives rule gets one home (it is
now written twice: enginecheck's and revivals.ts's).
- **Files:** packages/logs/src/enginecheck.ts, packages/logs/src/stage.ts, packages/logs/src/revivals.ts

## 3. First ultimates by stage kind needed a scratch script

**What happened.** The start-bar question ("which stages start full?") is a count of first ultimates short at a
start at 0, per stage kind (DungeonTable dungeonCategory). `zmdlogs resources --all --json` gives the records but
no stage; scratch/firsts.ts and firsts2.ts joined them with `fixtureStageOf` and the DungeonTable by hand (the first
version read only fixtures/pending and fx.stage, missing the root fixtures and the inferred stages: wrong counts in
a committed doc comment, fixed in a second commit).
**Suggestion.** `zmdlogs resources --by-stage` (or a `stage` field in each `--json` record from `fixtureStageOf`,
and its DungeonTable category): first ultimates short / under 5% of the cost per stage kind, the start energy the
data gives each.
**Why it helps.** A start-bar or stage-gain question is one command, and the evidence quoted in a doc is
reproducible.
- **Files:** packages/logs/src/resourcesview.ts

## 4. A boss's level script isn't fetched and no tool says a signal has a receiver

**What happened.** The revival's passive sends the level `bossturn` (SendBattleSignalToLevel); what the level does
with it (the refill) is in Json/LevelScriptData/dung02_bdg007/*, not fetched, so the mechanism rests on the logs.
`efsim gamedata enemy` counts the enemy's unfetched files but not the level's.
**Suggestion.** `gamedata enemy` names the level-script glob of the fight's stage (DungeonTable levelId/sceneId) when
an enemy skill sends the level a signal, with "not fetched"; the lead asks for the glob in a stage brief. For this
round: fetch `Json/LevelScriptData/dung02_bdg007/*` (packages/data tables.json).
**Why it helps.** A level-side rule (refills, phase buffs) is read from data, not inferred.
- **Files:** packages/cli/src/enemyview.ts, packages/data/tables.json

## What worked well

- `zmdlogs replay --energy` and `--trace-buff` found both the drift (point 1) and Arcane's array emptying the
  refill inside the stretch in minutes.
- `scripts/probes/resources/ultimates.ts` and the base's `resources --all --json` made before/after comparisons
  trivial; measure's answer cache made the base free.
- bash-guard's refusal of a reused commit message caught a wrong message before it was committed.

## Outcome (round 46)

- 1 (A log-timed event has no documented home: an enemy action drifted 10 s): done (91ecd97): agent B; docs/design/data.md says which mechanism a stage event takes (a replaysteps.ts ReplayEventStep at the log's frame, or an enemy action on the enemy's clock), and each type's doc names the other.
- 2 (A stage helper needing awayWindows makes an import cycle): done (9dde4e8): agent B; awayWindows and the lives' ends move to packages/logs/src/logtimes.ts; fixtureRevivals joins stage.ts, revivalEvent replaysteps.ts; revivals.ts is gone.
- 3 (First ultimates by stage kind needed a scratch script): done (cb62b86): `zmdlogs resources --by-stage` (resourcesview.ts fightStage, stageFirstsLines: per DungeonTable dungeonCategory, then per stage, the first ultimates, those short at a start at 0 and under 5%, the start GameData.stageEnergy gives); `--json` lines carry `stage`. From the kept records at df7954d: bossrush 98 of 103 short (start full), season tower 32 of 185 (Tower 19 15 of 16, full), high difficulty 2 of 39 (indie_hard032_s).
- 4 (A boss's level script isn't fetched and no tool says a signal has a receiver): done (c38e641): agent B; tables.json fetches Json/LevelScriptData/dung02_bdg007/*, packages/data levelScript.ts reads a scene's OnBattleSignal handlers, `efsim gamedata enemy` prints what the level does with a boss's revival signal; fetch-data.ts --union. The answer (ResetComboSkill and SetAtbValue at the revival, no energy) is on the new backlog's accuracy list.
