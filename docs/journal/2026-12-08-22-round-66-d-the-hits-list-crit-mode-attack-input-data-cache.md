## 2026-12-08: Round 66 D: the hits list, crit mode, attack input, data cache, profiling

Goal: friction round 66, agent D's five engine points, all
behaviour-preserving (base 62742bc).

Done:
- TimelineState.hits is a persistent append-only HitLog
  (packages/engine/src/timeline/hitlog.ts; the round-65-speed-friction
  report point 3). An append to the tip pushes onto a shared buffer, an
  append to an older log (a search's sibling) copies its prefix; readers
  go through `landedHits` / `hitCount` / `hitAt` / `hitsExact`, and
  tests/hit-log-readers.test.ts lists the direct uses. `efsim rules
  --seeds 32`, one worker, CPU: the Kay team 49.09 → 44.83 s (×1.10),
  the owner's team 28.71 → 23.94 s (×1.20) (docs/design/rules.md "Speed,
  round 66").
- packages/data/src/cache.ts keys the game-data cache on the engine
  modules data's imports reach through the barrels' re-exports (15
  files, was 42): a timeline-only change no longer rebuilds the data
  (the round-65-speed-friction report point 4).
- simulationCritMode and critTriggers moved to the core
  (timeline/context.ts). searchCritMode is now an alias for
  simulationCritMode. An expected-crits fight lists the crit triggers it
  mutes in TimelineContext.mutedCritTriggers and
  TimelineResult.mutedCritTriggers (the round-65-unaided-friction report
  point 2).
- timeline/buttons.ts attackInputSkill and chainSteps, read by
  search.ts nextBasicAttack, unaided.ts judge and replayrun.ts
  replayedSkill (the round-65-unaided-friction report point 3).
- profile.ts `--alloc` (the inspector's sampling heap profiler,
  preloaded in every thread) and `--lines <function>` (self ticks by
  line), folded in from scripts/probes/planning/allocations.ts.
  `zmdlogs which` now stems -ation and a final -e (the
  round-65-speed-friction report point 2).

Proof: `npm run measure -- --base 62742bc --with-smoke --with-team-ab
62742bc --with-identity 62742bc --with-rule-runs 62742bc`. No log's
verdicts moved. Identity found every replay record and the compiled data
the same. Smoke passed. Team-ab found every team's own fight the same.
Rule-runs found every digest the same, CPU 23.61 → 20.70 s.

Decisions:
- HitLog keeps its buffer in private fields, so the replay memo's
  deepFreeze and fingerprint see only `count`, and a frozen log still
  appends.
- It has no array methods, so the typecheck found every reader. A
  structuredClone'd state loses the class, so tests rebuild it with
  `withHits`.
- search.ts committedDamage sums by index in the old order, which keeps
  the result bit-exact.
- The muted-crit note is a result field, not an assumptions line,
  because `efsim simulate` already prints its own line for it.

Problems:
- tsc-driven codemod: a first name for the reader, `hitsOf`, clashed
  with tests' and packages/logs' own hitsOf helpers, so I renamed it to
  `landedHits`.
- The data cache's import scan reads cache.ts's own text. A comment
  quoting a relative path turned the trace off, so the comments name no
  paths.
- Splitting the commits by point took a verify-at snapshot and a
  save/restore script, because the edits for points 1, 3 and 4 shared
  files.
