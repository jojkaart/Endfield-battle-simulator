# Round 45, time gates (2026-12-05)

Task: round 45's "time gates" brief (Laevatain's combo lock, castData.startCdFrame, Si's Final Stroke's empty
window, Kay's early combos), on worktree-agent-a4bf58b8203b7f521 from 19e74c0.

## 1. The gate rows from measure's answers are gone after any code change

- **What happened:** my pair probe (combo → next cast per operator, from `measuredRecords("gates", …)`) read measure's
  kept rows at the base. After my first kit commit it printed "0 of 100 logs' records … 100 replayed (none kept)",
  so every look at Laevatain's pairs had to wait for a full measure at the new code (11–16 min in the lock's queue)
  although neither of my changes could move a Laevatain gate.
- **Cause:** measuredRecords reads only answers at the tree's own code key; it has no way to read an earlier code's
  answers on purpose.
- **Suggestion:** a `--at <ref>` (or `--kept-from <ref>`) on `zmdlogs gates` / `cooldowns` / `resources` and on
  measuredRecords, reading that commit's kept answers and saying so in its first line; a probe then compares two
  codes' rows without replaying.
- **Files:** packages/cli/src/measured.ts, scripts/measured-records.ts, packages/cli/src/commands/zmdlogs/gates.ts.
- **Why it helps:** a question about one operator's timing at the base doesn't wait on the lock after an unrelated
  commit.

## 2. KitSkill.beside has no "always"

- **What happened:** Si's Final Stroke is a switchToBuffConfig cast whose condition always holds, so it is beside
  her action always. `"beside": {"all": []}` fails the schema ("must NOT have fewer than 1 items"); a guess,
  `{"buffActive": "inksoul"}`, left f4d7's forced Final Stroke (the replay lacked the Inksoul) on its timeline, which
  cost a measure to see. `{"potentialAtLeast": 0}` works but reads as a trick.
- **Cause:** `beside` takes a Predicate and the Predicate schema has no constant.
- **Suggestion:** `"beside": true` (KitSkill.beside: Predicate | true), or a `{"always": true}` predicate.
- **Files:** packages/engine/src/model.ts (KitSkill), the kit schema, packages/data/kits/operators/chr_0036_jsspsi.json.
- **Why it helps:** the next asSkillCast skill (the data has others) says what it means.

## 3. `zmdlogs cooldowns` doesn't name the cast that set the ready frame

- **What happened:** with startCdFrame, Rossi's 6a02 combo-2 pair showed `set` +0.40 s and `moved` −0.40 s, slack
  unchanged. It took a cli-ab run to see that a later cast (her cooldown group's) decides the ready frame, so the pair
  was no evidence either way; I first took it as counter-evidence.
- **Cause:** the view prints the first cast's cooldown and a net "moved", not what moved it.
- **Suggestion:** when `moved` isn't only holds, name the step that last set the skill's ready frame (a group member's
  cast at s, a reduction by trigger x), as `decisions --kind COOLDOWN` half does ("a reduction, a cooldown group's
  cast").
- **Files:** packages/logs/src/cooldownsview.ts, packages/logs/src/decisionsview.ts.
- **Why it helps:** a cooldown lead (Kay's seven early combos, each after a cut) starts from the cause.

## What worked well

- `scripts/edit.ts` batches for the docs and tests; `cli-ab.ts <base> -- zmdlogs cooldowns …` for a before/after of
  one view in one call; measure's "Time gates" line showed the Final Stroke change's gate effect (battle early 24 → 18)
  without a separate run.

## Outcome (round 46)

- 1 (The gate rows from measure's answers are gone after any code change): done (9863980): `zmdlogs gates` and `zmdlogs resources` take `--kept-from <ref>` (measuredrecords.ts keptRecords' `from`: that commit's code key from git and its fixtures' content), nothing replayed, no test lock, the logs it lacks left out and counted; scripts/measured-records.ts takes it too.
- 2 (KitSkill.beside has no "always"): done (9d69962): agent B; KitSkill.beside is `Predicate | true` (timing.ts besideAt for both readers); Si's kit says `true`; `efsim kit` prints "beside the running cast always".
- 3 (`zmdlogs cooldowns` doesn't name the cast that set the ready frame): done (66cab5a, ade9535): agent B; cooldownsview.ts cooldownSetters names the step that set a ready frame ("last set by …", or "holds only"), and a COOLDOWN line names the same setter; 6a02's teammates' slow-downs moving others' combo ready frames went on the new backlog's accuracy list.
