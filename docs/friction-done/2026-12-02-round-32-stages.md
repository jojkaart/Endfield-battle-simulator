# Round 32 stages: Hard 11's break phase, Hard 33's shield SP (2026-12-02)

Task: model Hard 11's ×0.1 phase ending at the Stagger break with the breaking hit inside it (8bca, c627, c6d8), and
Hard 33's shield-break 20 SP (6339, 7b54, f574), from the bosses' BuffData; the round-32 stages agent's worktree branch.

## 1. A stage factor's window was tested in five places, each with its own `[from, to)`

- **What happened:** to put the breaking hit (the hit at `to` that lists a Stagger bar) inside a break phase, the
  window test had to change in enginecheck.ts `stageModifiers` and `stageNote`, logcheck.ts `readingsOf` (passing
  `hit.t`), statuspairs.ts `statusValueFits`, views.ts `critReading` and the LAND line, and burstsview.ts: each did
  `fx.stageFactors?.find((w) => t >= w.from && t < w.to)` itself, three of them on a ms rather than the hit, so the
  breaking hit's identity was lost before the test. Finding them took a grep over `stageFactors` and `w.to` (the
  latter matches every away and kill window too), and four of the files were outside the brief's list.
- **Cause:** no single function owned "which stage factor covers this logged hit"; the readers took a ms because
  the window was a ms interval.
- **Suggestion:** done in this round: packages/logs stage.ts `stageFactorAt(fx, hitOrMs)` is the one test, its doc
  says every reader takes it. A lint rule (or a test like tests/assumption-readers.test.ts) that refuses
  `stageFactors?.find(` outside stage.ts would keep it so.
- **Files:** packages/logs/src/stage.ts, eslint.config.js (or a new tests/stage-factor-readers.test.ts).
- **Why it helps:** the next stage rule (a phase ended by another event, a guard by side) changes one function.

## 2. abilityEvent 21 and 22 (the Stagger break and its recovery) aren't in the enum map

- **What happened:** the Hard 11 born buff ends its ×0.1 phase on abilityEvent 21 and creates the next state on 22;
  `gamedata tree` printed them without a name. Reading them took `gamedata handlers abilityEvent 21` and `22` and
  three other files (buff_common_armor_elite ends itself on 21; Tower 22's Inklion passive hides on 21 and shows on
  22) to decide break / recovery, about 10 minutes.
- **Cause:** packages/cli gamedata.ts ENUMS.abilityEvent (and docs/game-data-format.md) are filled from the kits'
  notes; enemy-side events never came up.
- **Suggestion:** add `21: "the holder's Stagger break"` and `22: "its Stagger recovery"` to ENUMS.abilityEvent with
  the evidence above in docs/game-data-format.md "abilityEvent numbers" (packages/data stageRules.ts
  STAGGER_BREAK_EVENT names the same evidence).
- **Files:** packages/cli/src/gamedata.ts, docs/game-data-format.md.
- **Why it helps:** every enemy and stage buff that reacts to a break (bosses' phases, armour) reads at once.

## 3. No view gives a several-targets fight's targets as spans

- **What happened:** to see when each slug's shield broke I needed each target's first and last logged hit and its
  kill. `zmdlogs replay --targets` prints a `[Tn]` per LAND line, so I first parsed that output in a scratch script;
  its labels are the landings' targets, which differ from the check's hit assignment (6339's T2 had no LAND line but
  a kill), so I wrote a second script on `logBuffReplay(...).replay.targets.assignment`. `zmdlogs which` names no view
  for it.
- **Cause:** the assignment (targets.ts TargetAssignment) is printed only per landing, never per target.
- **Suggestion:** `zmdlogs targets <fixture>` (or `replay --target-spans`): per target its first and last logged
  hit, its kill (or "no logged kill"), its hit count, and since round 32 whether targets.ts `shieldBreaks` counts its
  first hit as a shield the hits broke (scratch/slug-spans.ts of this round is the shape).
- **Files:** packages/logs/src/targets.ts (a spans helper), a view module beside replayview, packages/cli zmdlogs
  usage.
- **Why it helps:** every several-targets question (kills, shields, twins) starts from these spans.

## 4. Each locked run queued 18–20 minutes behind the other agents

- **What happened:** two measures and the snapshots each waited 18–20 min for the test lock behind the other two
  agents' measures and variants, more than their own runs (4–5 min); premerge took 58 min.
- **Cause:** three agents measuring at once, each run holding the lock for every log.
- **Suggestion:** a measure whose change touches only data read for a few enemies (here eny_0090_wgabyss_hdg011, the
  slug) could replay only the logs against those enemies first (as `--variant-patch` of kit files does for a kit),
  with the full measure once at the end.
- **Files:** scripts/measure.ts (the reach of a change by enemy id).
- **Why it helps:** a stage change's first answer in a minute instead of 25.

## What worked well

- `gamedata tree`, `who`, `handlers` and `data-ls --show --local`: the whole BuffData chain (born buff → phase →
  attributes; zero buff → ObtainCostAction) read in minutes, and what isn't fetched named by its glob.
- `replay --sp`'s TOPUP and SP lines showed the shortfall and then its fix directly, and measure's "sp short" line
  gave the per-log before → after.
- `measure --split commits` told the Stagger-scale commit moved nothing on its own.

## Outcome (round 31)

- 1 (A stage factor's window was tested in five places, each with its own `[from, to)`): done (91f2b85):
  tests/stage-factor-readers.test.ts refuses a search of LogFixture.stageFactors (.find, .filter, .some, a for … of)
  in packages/*/src or scripts outside stage.ts. Nothing offended at the base (stageFactorAt was already the one test).
- 2 (abilityEvent 21 and 22 (the Stagger break and its recovery) aren't in the enum map): done (af3e2f9): ENUMS and
  docs/game-data-format.md with the evidence; `gamedata tree buff_common_armor_elite` prints "abilityEvent 21 (the
  holder's Stagger break)". At the base it printed the number alone.
- 3 (No view gives a several-targets fight's targets as spans): done (1a10371): `zmdlogs targets <fixture>` (the
  check's assignment: per target first and last hit, kill, hits, who dealt them, shields broken), targets.ts
  targetSpans (shieldBreaks reads it: the same spans). 6339: 8 targets, T2 and T7 broken.
- 4 (Each locked run queued 18–20 minutes behind the other agents): done (c2f5e0c): `measure --enemy <id>` and, for a
  long queue, the narrower form names the logs against the enemies a change's lines name (enemyReach); `with-lock
  --status` ends with a measure's wait and run and this worktree's tickets.
