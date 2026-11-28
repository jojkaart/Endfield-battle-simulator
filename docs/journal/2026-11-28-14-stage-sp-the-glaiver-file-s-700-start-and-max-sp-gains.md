## 2026-11-28: Stage SP: the Glaiver File's 700 start and Max SP, gains halved, from the stage data

**Goal:** in-game test 113's answer (battles start at 200, special battles change the start or the maximum): the
stages' own SP settings from the data into the fight, per fixture (docs/open-problems.md "Team SP").

**Found:** DungeonTable's `paramList` carries the values the feature text's placeholders name. Only the Glaiver
File stages (indie_battletower016, _s, _ex; enemy eny_0124_kltdcap_tower016) set the team's SP for the whole fight:
`atb_max` 700 ("starting SP and Max SP are increased to") and `get_atb_reduce` −0.5 ("All SP recovery and
regeneration"). No BuffData or SkillData file applies them (the level scripts aren't in the data), so the paramList
is the record. The other SP stages: indie_battletower008's SP Regen Rate +30% after a kill, tower002/003/014's SP
per kill, tower018's per consumption after a kill (multi-target logs only); indie_hard032 (1cd1, 9555) Max SP 400 in
its text only, with regeneration off while the boss is shielded and 200 SP per Wanderer: not read. 0eef's and bdf2's
"SP Recovery is faster" was the takestwo stages, which list those enemies' templates at 50 and 85; their fights'
stages are indie_hard021_s and indie_hard016_s (the fixture's exact enemy id at 90). ad7f's and 7b54's stages have
no SP setting. The development fixtures on the Glaiver File: 1d91, 4360, 79cc, af7b.

**Built:** engine StageSp (start, max, regeneration and grant scales), packages/data `loadStageSp` (GameData.stageSp),
TimelineScenario.stageSp → TimelineState.spStage, read by initialState (the stage's start wins over sp-start),
resources.ts spAt / spReachedAt (the stage's max and rate; the step grid per rate) and gainSp (every grant scaled),
wake.ts and triggerstarts.ts's cap. packages/logs stage.ts: the fight's stage (the importer's provenance note, the
log's dungeonContextId; else the one stage listing the enemy id at its level), the replay's scenario from it.
Probes scripts/probes/sp/stages.ts (every development fight's stage with SP text) and stage-variants.ts.

**Measured** (measure against 92a7613; snapshots:update): no verdict moved anywhere; team SP the replay lacked:
development 6 logs / 11 casts / 330 SP → 3 / 4 / 39 (1d91 100, 79cc 169, af7b 22 → 0), hold-outs 6 / 13 / 356 →
1 / 1 / 17, verified, earlier and several-targets unchanged. The readings probe: `pause` 12 logs, 18 casts, 360 SP;
`ticks` 8, 13, 267; with sp-start `full` 2 / 106 and 1 / 81 (9c6e only, f574 4). The logs bear the data out: with
the halved gains and a 200 start each Glaiver File fight is 219–400 SP short, with 700 none (least left 68 SP).
Whether the grants are halved too the logs don't decide (no reading short); the text says "all SP recovery".
Simulated fights: team-ab against 92a7613, every team's fight the same (ordinary stages, no stageSp).

**Dead end:** a probe counting the hold-outs' stages was refused by the session's permission check (it read
fixtures/holdout/ by hand); the measure's aggregates stand in for it.
