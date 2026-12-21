## 2026-12-21: Round 78 C: the per-landing core's caches and the young generation

**Goal.** The speed round's agent C: the shared per-landing core (landHit,
runTriggers / runActions, situationAt, buffModifiers, computeDamage), from
allocation and line profiles of a rule run and of `zmdlogs totals c77c`,
every change behaviour-preserving to the last digit.

**Done.** Engine: context.ts `enemyHpAt` reads a sorted copy kept per
scenario list by binary search (it sorted a copy per call: 1.3% of c77c);
damage.ts computeDamage sums its zones in one pass (`zoneTotals`, the same
order of additions and products); actions.ts addBuff looks for the owner's
last cast only for a skill the owner can cast (`castableSkill`), and
runTriggers / eventMatches allocate nothing per trigger asked (`NO_STACKS`,
a module-level `has`); situation.ts situationAt reads its buff parts from
`buffPartsOf`'s last eight answers (half of a log replay's situations were
at a frame and buffs list asked before) and buffs.ts buffModifiers keeps
its last eight answers too (a third of its calls repeated one). Both are
rings of plain entries keyed by the buffs list (never changed in place),
operator, frame and context or cast: a WeakMap by list made an insert for
every new list, and the ring measured ×0.97 against it on c77c. Then the
largest single cost: GC was 14–18% of a log's replay and 7–8% of a rule
run, the default 16 MB semi-spaces scavenging the live states again and
again. packages/data heap.ts `SEMI_SPACE_MB` (64) goes to the CLI
(package.json's `efsim` script, main.ts's shebang), the test forks
(vitest configs' `execArgv`) and every replaying or rule-playing worker
(`WORKER_RESOURCE_LIMITS`: measure's, the rule pool's, the hits workers');
tests/young-generation.test.ts keeps the places in step. A flag set at run
time (v8.setFlagsFromString) reaches only isolates made later, so it is a
command-line flag and a worker's resourceLimits, never a call.

**Numbers** (unlocked benches, load 6–8 on 4 cores; `to quote` lines in
the hand-back): `zmdlogs totals c77c` base → head wall 58.5 → 42.7 s, CPU
65.1 → 51.6 s (×0.79; the engine changes alone ×0.97 and ×0.97 for the
ring, the young generation ×0.82 of the rest); the 32-seed Si-Mimino-
Rossi-Endmin `efsim rules` CPU 28.6 → 27.2 s (×0.95); four replay-heavy
test files CPU ×0.76 from the young generation. 128 and 256 MB semi-spaces
measured the same as 64 within the noise. Identity against 17fc5628:
same (every development log and hold-out, the compiled data); rule-runs
digests the same.

**Left.** What remains in the per-landing core is flat: runTriggers 3.6%
of c77c (its triggerState spread per firing a third of that: a persistent
triggerState has 53 readers), landHit 3.1% (its landing record's
conditional spreads), situationAt 1.7%, buffModifiers 2.4% with its
uncached body, computeDamage and computeHit under 1% each. The c77c
profile's large costs are the replay's own (resources.ts `sig` 12%,
replayrecord.ts `sample` 10%, agent A's) and GC; the state records'
per-step spreads (34–36 keys, triggerState about 63) are what the young
generation now absorbs.
