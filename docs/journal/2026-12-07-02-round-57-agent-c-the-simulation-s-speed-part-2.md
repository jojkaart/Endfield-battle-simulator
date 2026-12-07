## 2026-12-07: Round 57 agent C: the simulation's speed, part 2

Goal: a faster simulation for team runs (the owner's rotation searches and team comparisons), behaviour-preserving, on
525a2a9, beside agents A (combo windows), B (the owner's rule lists) and D (the test suites' time).

Profile first (`node scripts/profile.ts --base 525a2a9`, unlocked, 4 seeds): on the owner's team at the base,
playRules 11.10 s of 15.73 s sampled; advance 37.5% (landHit 24.4%), runTriggers 11.6%, cueHolds 11.6% (ultimateReady
9.1%), nextChangeAfter 11.3% (spCostAt 6.0%), situationAt 9.2%, buttonSkill 8.3% (skillAvailable 7.4%), GC 15.8% self.
On the Kay team: playRules 23.22 s of 27.57 s; cueHolds 5.10 s, skillAvailable 4.81 s, situationAt 4.61 s, startsNow
4.23 s, spCostAt 2.31 s, advance 9.28 s. `gear --rules` (Estella, 2 seeds, 1 pass): diagnose 64%, advance 51%.

Dead end first: the brief's lazy `situationAt` as an object literal of own getters (spread-safe: a spread reads them
all) made the run slower (15.73 → 16.58 s sampled): V8 builds a literal with accessors property by property, about
2.1 µs each against 31 ns for the eager literal and 8.5 ns for a class with prototype getters (a scratch
microbenchmark). Kept as docs/tried/2026-12-07-situation-getter-literal.diff.

Done (every commit one function where the file is another agent's or nobody's, named in its message):
- situation.ts `decideAt`: a predicate decided on a LazyContext (prototype getters, computed when read), only where
  the context never leaves the call: skillAvailable (timing.ts, a note to A). situationAt gathers its buff lists in
  one pass (the same lists, order and keys).
- policy.ts: the combo and ultimate cues answer false before buttonSkill when none of the button's skills could be
  lit (cooldown, window; the least energy cost, kept per panel).
- wake.ts nextChangeAfter: the button skills' costs kept per panel, the SP cost attribute read once per operator
  (resources.ts spCostExtraAt / spCostWith); buffs.ts buffAttr 0 at once without the attribute on any buff;
  resources.ts maxEnergy kept per context.
- actions.ts runTriggers (a note to A; not openCombo): the triggers indexed by the event types their `on` can match
  (events.ts onEventTypes, tests/trigger-index.test.ts), and a trigger's evaluation context built only when it reads
  one.
- drivers.ts applyNow: the event stepping's press skips earliestStart, which startsNow has just answered;
  landing.ts landHit hands damageOptions its own situation (it worked out one it threw away).
- rule-runs.ts `--all`: every example list.

Sameness, all at 75469e6 against 525a2a9: rule-runs `--zero` on the four example lists (full and from zero), every
"all" digest the same (CPU 43.13 → 26.17 s); team-ab "unchanged" (every team's own fight); smoke passed; measure: no
log's verdicts moved, every group unchanged; identity: 0 of 100 development replay records differ, hold-outs 0 of 29
(a count), the compiled data the same.

CPU seconds (`npm run bench`, one worker, at-commit copies of both): the owner's team's 32 seeds 48.79 → 31.38 s
(×1.55); the Kay team's 32 seeds 107.54 → 60.97 s (×1.76); `gear --rules` (Estella, 2 seeds, 1 pass) 459.70 →
256.38 s (×1.79). After: playRules on the owner's team is advance 45%, landHit 28%, runTriggers 10%, GC 11%.

Not done (would change nothing but is a bigger change): the simulation itself is what's left (advance about 45% of a
run, landHit 28%, GC 11%); triggerSituation's eventOperator as a lazy context (about 1%: it would leave the call). No
speed-up found that would change a result.
