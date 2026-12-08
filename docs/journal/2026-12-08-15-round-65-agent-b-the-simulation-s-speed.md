## 2026-12-08: Round 65 agent B: the simulation's speed

Goal: cut the simulation's structural costs, behaviour-preserving, on 81f32e6, beside agents A (unaided simulation
and accuracy) and C (the suites' time).

Profile first (`node scripts/profile.ts`, the Kay team, 4 seeds, one worker), then an allocation profile (inspector
HeapProfiler sampling, collected objects included) and line-level self time from the profile's positionTicks: GC
11%, the allocations in landHit (its situation worked out up to six times a landing), runTriggers' trigger contexts
(an eager situationAt for the event operator per context), damage's modifier lists rebuilt per hit, castSkill's
cast-frame situation, and questions the rule driver asks at every frame it visits (ownHitsLanded, skillCosts, the
basic attack's chain heads, the combo icon).

Done (docs/design/rules.md "Speed, round 65"): a landing's situation and context kept per state and consumption;
lazy trigger check contexts (situation.ts triggerCheckContext); a hit's modifiers in one pass with the panel's kept
per panel; buffModifiers in loops; castSkill's situation only where read; per-state and per-context caches for the
rule driver's repeated questions; a situation's operatorBuffs are the ActiveBuffs themselves. Two edits outside my
files, one function each: timing.ts ownHitsLanded (a note to agent A in both commits) and status.ts expireStatus;
context.ts skillCosts (nobody's file).

Proof (`npm run measure -- --base 81f32e6 --with-smoke --with-team-ab 81f32e6 --with-identity 81f32e6
--with-rule-runs 81f32e6`): no log's verdicts moved, identity the same (0 of 100 development and 0 of 29 hold-out
replay records differ, the compiled data the same), smoke passed, team-ab every team's own fight the same, rule-runs
every "all" digest the same.

CPU seconds (`npm run bench -- --lock`, one worker, 81f32e6 → 7c0d6cd): `efsim rules --seeds 32` the Kay team
61.95 → 50.55 (×1.23), the owner's team 32.43 → 28.31 (×1.15), each with about 8 s of start-up; `gear --rules`
(Estella alone, 2 seeds, 1 pass) 261.46 → 205.72 (×1.27); rule-runs over the four lists 29.36 → 25.15 (×1.17).

The allocation profiler and the line-ticks reader are scripts/probes/planning/allocations.ts now.

Dead end: a WeakMap of each buff's operatorBuffs entry cost what the allocation had
(docs/tried/2026-12-08-operatorbuff-entry-cache.diff); handing the ActiveBuff itself replaced it.

What is left: TimelineState.hits copied whole at every landing (landing.ts addHits, 16% of the allocations, O(n²)
over 2420 hits a fight; a persistent list is a type change packages/logs reads), runTriggers' triggerState spread
(about 70 keys a firing), GC about 11%.
