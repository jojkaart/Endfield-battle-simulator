# Round 43 resources: SP and ultimate energy against the logged casts (2026-12-04)

Task: round 43's "resources" agent (base 7a4a1cb): measure per operator whether the replay's SP and ultimate
energy allow the logged casts and no more, then fix the largest lacks by mechanism. Branch: the worktree
agent-a282d0cbaf9f00eeb.

## 1. Ultimate energy was invisible in the replay

- **What happened:** the SP side had a view (`zmdlogs replay --sp`, BuffReplay.spTopUps), but nothing showed the
  energy at a logged ultimate. replayCast spends energy without a check (max(0, had − cost)), so a short bar left
  no trace in a verdict, a decision line or a snapshot. Before any ranking, I had to build BuffReplay.ultimates
  from the made casts' pre and post states, a view, snapshot keys and a probe: most of the round's first half.
  Arcane's 10 s energy block after her second ultimate (11 short later ultimates) then showed at once. It had sat
  as in-game test 32 ("ready") since the kit went in.
- **Cause:** energy enters the state's statistics (energyGained, energyOverflow) but no replay record. A cast's
  energy is read only by a simulation's gate, so the log check never looked.
- **Suggestion:** keep BuffReplay.ultimates (round 43) and add `zmdlogs replay <fixture> --energy`, the twin of
  `--sp`: each grant with operator and source, each ultimate's spend, and a line where a grant was dropped.
  Count dropped grants in gainEnergy (resources.ts) as a statistic, `energyBlocked[op][source]`, the way
  energyOverflow is counted. A blocked gain would then be a number, not an inference from a missing gain.
- **Files:** packages/engine/src/timeline/resources.ts (gainEnergy), packages/engine/src/timeline/state.ts (the
  field and its STATE_KEY rule), packages/logs/src/spview.ts or a sibling, packages/cli/src/commands/zmdlogs/replay
  options.
- **Why it helps:** a kit's block that runs too long (Arcane's) or too short shows as a count per fight without a
  probe. Cost: one field in the state (planning's state key ignores statistics already).

## 2. `efsim kit` shows no energy: not a hit's grant, not a buff's block

- **What happened:** to find why Arcane's bar stayed at 56.6 of 100, `efsim kit Arcane` printed each skill's SP
  and cost, but neither the combo hits' energy (kit triggers of kind `energy`) nor that gloompurge_arcana
  `blocksEnergy`. I read the kit JSON and grepped `blocksEnergy` / `"kind": "energy"` by hand, then matched the
  trigger ids to the energyGained sources (`kit:<trigger>`).
- **Cause:** the kit view (packages/cli/src/commands/kit.ts) prints the SP model's notes, but energy lives in
  triggers and buff flags that it doesn't summarise.
- **Suggestion:** in `efsim kit <operator>`, add an "Energy" line per skill (the energy triggers that fire on it,
  their amount or percentOfMax, ignoreBlock) and a "blocks energy" flag on a buff's line (with energyBlockSeconds
  from a skill's dataOverride).
- **Files:** packages/cli/src/commands/kit.ts.
- **Why it helps:** a resources question starts from the kit's gains and blocks; the view answers it in one call.

## 3. `zmdlogs resources --all` replays every fight again

- **What happened:** each `resources --all` run replayed 100 development fights under the test lock: about 40 min
  with the queue. One run had to be stopped because it began before the kit change, so it would have mixed code.
  The same replays had just run inside measure, whose answers are cached by code, fixture and readings.
- **Cause:** a view's records aren't part of measure's answers (scripts/measure-worker.ts WORKER_EXTRAS), so
  nothing reuses them.
- **Suggestion:** have measure-worker write each development log's resourceRecord as a describing extra in its
  answer, and let `zmdlogs resources --all --from-measure <dir>` (or the answer cache, keyed like measure's) read
  them. The same pattern fits any per-fight record view (`record --summary`, `totals --all`).
- **Files:** scripts/measure-worker.ts, scripts/measure-format.ts (no bump: a describing extra),
  packages/cli/src/commands/zmdlogs/resources.ts, packages/logs/src/resourcesview.ts.
- **Why it helps:** the view after a measure costs seconds instead of 40 min of lock. Risk: the records must stay
  keyed to the code they came from (the answer cache's key already is).

## 4. A stage lead's enemy files not fetched, in a round with no network

- **What happened:** the largest later lack left is team-wide in 3f78 and 4a64 after the Si boss's ~21 s revival.
  `efsim gamedata enemy 3f78` listed 109 files not fetched (Json/BuffData/buff_eny_0134*, Json/SkillData/eny_0134*).
  The round had no network, so the lead stays open.
- **Cause:** CLAUDE.md asks a stage lead's brief to name the glob, but this brief wasn't a stage brief. The lack
  only turned out to be a stage question after the measure.
- **Suggestion:** at a round's start, the lead runs `efsim gamedata stages --census` (or `gamedata enemy` per
  development log's enemy) and fetches every development log's boss glob once, so any agent can read a boss.
- **Files:** CLAUDE.md (the lead's paragraph), packages/data/tables.json.
- **Why it helps:** a lead found mid-round can be followed to its end in the same round.

## What worked well

- BuffReplay's made casts carry pre and post states, so the ultimates record was a short function, with no new
  replay pass.
- `efsim gamedata tree <skill>` showed ultimate_skill2's FinishBuffAdvanced at frame 0 directly: the data decided
  test 32 in one call.
- measure's answer cache made the base free, and the describing-key path (isDescribingKey, the hold-out sums) let
  the new line in without touching any verdict.

## Outcome (round 44)

- 1 (Ultimate energy was invisible in the replay): done (8f0deeb, 2d68e27): agent B: `zmdlogs replay <fixture>
  --energy` (energyview.ts: grants, spends, blocked gains) and TimelineState.energyBlocked, counted in gainEnergy.
- 2 (`efsim kit` shows no energy: not a hit's grant, not a buff's block): done (8f0deeb, 2d68e27): agent B: an energy
  line per skill and a buff's energy block in `efsim kit`.
- 3 (`zmdlogs resources --all` replays every fight again): done (ffd3564): measure's worker keeps each development
  log's ResourceRecord (MeasureAnswer.records, scripts/measured-records.ts); `zmdlogs resources` reads it from the
  answer cache for this code, fixture and readings (packages/cli/src/measured.ts) and replays only the rest
  (`--fresh`: all); with every log kept it takes no test lock (Subcommand.replays). After `measure --logs
  40d9,6339`: 1.2 s against 3.5 s, the same output.
- 4 (A stage lead's enemy files not fetched, in a round with no network): done (7d8aeff): the lead fetched the Si
  boss's files (SkillData eny_0134_jsspsi_*, BuffData buff_eny_0134_jsspsi_* and buff_eny_inkcommon_mech_jsspsi) before
  the round; CLAUDE.md's lead paragraph already says a stage lead names an unfetched enemy's glob and fetches it first.
