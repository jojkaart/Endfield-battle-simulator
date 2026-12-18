## 2026-12-18: Round 70 agent B: unaided variants, stage factors, refusal reasons, window events

Goal: five friction points on the unaided simulation of the logs (restarted from f8b1f3b
after the first try was lost).

Done:
- **Stage factors** (the round-69-census report point 2): a scenario input,
  TimelineScenario.damageFactors (state.ts DamageFactor), which situation.ts damageOptions
  turns into a multiplicative modifier per landing (scenarioFactorModifiers), so
  landedTotal carries it; unaided.ts unaidedScenario fills it from stage.ts
  stageDamageFactors (the fixture's stageFactorsOf windows in frames). The six stage fights
  moved as the factors say (8915 +43.3 → −16.7%, the Hard 11 fights −36 to −76 points);
  the 94 one-target fights' mean −22.3 → −24.9%. byElement stays keyed by name: an
  ELEMENTS import in stage.ts put planning/policy.ts in the log check's closure
  (test-inputs.ts resolves a barrel name by name, and policy.ts has a local ELEMENTS).
- **Which condition refused a press** (the round-69-team-chains report point 3):
  timing.ts unavailableBy / unavailableWords on situation.ts failedPart (expr.ts
  failingLeaf) and predicateWords; earliestStart's error and judgeFrom's "unavailable to
  frame n (buffActive gloompurge_arcana)" name the part.
- **`zmdlogs unaided --against <id>=<r> | --against-patch | --against-edits |
  --against-set`** (its point 1, the view half): readings in-process, code variants through
  scripts/unaided-at.ts (a pinCopy of the working tree); packages/logs unaidedab.ts pairs the
  runs (per fight, operator, gate and press). The record (UnaidedAb) is offered to agent C's
  measure half.
- **recordWindows** (the round-68-unaided report point 6): TimelineScenario.recordWindows
  makes withWindowEvent record in a simulation; `unaided --windows` reads the simulation's
  own openings and refreshes instead of sampling the state.
- **The forced run's pre-fight press** (its point 7): teammatesteps.ts forcedTeammateRun
  makes BuffReplay.beforeLog's casts through withCastBeforeLog. Liino's free time 599 →
  185 s, her steps +334% → −46%; all operators +3.2% → +0.7% steps.

Found on the way: withCastBeforeLog kept both the state's scheduled teammate attacks and the
pre-fight run's re-scheduled ones, so in the 13 fights with a pre-fight press every teammate
of the unaided run (since round 67) ran two chains (1d91's Arcane 73 steps against 38). The
run now starts without them and the merge keeps the state's own: those fights 1.5–5 points
lower, the 94 fights' mean −25.3% (|·| 25.6%). The log check has no teammate attacks:
identity same.

Checks: identity same (100 development logs, the hold-outs a count, compiled data), team-ab
the same for every team, rule-runs every list the same (CPU ×1.01), smoke failed only on
test-inputs' planning reach, fixed by the byElement commit. No scoreboard move.

Left: the Hard 11 break phase ends at the log's Stagger break, not the simulation's own;
`zmdlogs unaided --all`'s per-skill line by failed part (A's CLI file); the measure half of
the variant view (C).
