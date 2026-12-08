# Round 65 agent B: the simulation's speed (2026-12-08)

Task: cut the simulation's structural costs without changing any result, measure each step on the Kay team, the
owner's team and `gear --rules`, prove it with measure, smoke, team-ab, identity and rule-runs, and write
docs/design/rules.md "Speed, round 65". Branch worktree-agent-ac5ec5befde7ff36c, base 81f32e6.

## 1. An exclusive bench's estimate was a floor, and everything queued behind it

- **What happened:** the lock's waits cost the round more wall time than the work:
  - the locked profile waited 34 min before I stopped it and ran `EFSIM_NO_TEST_LOCK=1 node scripts/profile.ts` instead;
  - the final `npm run bench -- --lock` (4 commands, `-n 2`) waited 59 min;
  - the `gear --rules` bench waited 68 min;
  - premerge waited 61 min.

  Most of the last hour was one exclusive ticket: agent C's `bench base-test tree-test base-logs tree-logs
  tree-memocheck`, estimated at "~5 min". It held the lock past 60 min. `with-lock --status` printed "overdue by
  23 min: the estimate is a floor" for half an hour while premerge's budget ran down.
- **Cause:** a `bench --lock` ticket names its runs, not their lengths, so its estimate comes from nowhere useful. A
  bench of test suites at two commits is, in fact, four suite runs. The queue orders and admits jobs by these
  estimates (the short lane, premerge's `--budget`), so one wrong estimate stalls every worktree.
- **Suggestion:** bench.ts estimates its ticket from what it runs:
  - each command's recorded duration (a vitest suite from test-times' premerge medians, an `efsim` command from
    with-lock's recorded runs of the same command line), times `-n`, summed over the commands;
  - a command it has never seen counts as 10 min each, not 5 min for the whole bench;
  - `--status` names the bench's per-command progress (`[kay-tree 2/2]`), which bench already prints on stderr, so a
    waiter can see how far it is.
- **Files:** scripts/bench.ts, scripts/testlock.ts, scripts/with-lock.ts
- **Why it helps:** premerge and measure size their waits and budgets from the queue's estimates. An honest
  estimate lets a waiter give up early and run unlocked checks meanwhile, instead of sitting an hour behind a
  "~5 min" job. Risk: none to results; only the queue's order.

## 2. Nothing showed where GC's 11% came from, nor a hot function's lines

- **What happened:** profile.ts put the garbage collector at 10.7% of a Kay run as one line, and the self-time table
  spread the rest over many functions of 1–4% each. I wrote two scratch tools:
  - an inspector `HeapProfiler.startSampling` over playRules runs, objects collected by GC included, summed by
    allocating function;
  - a reader of a profile's `positionTicks` that gives one function's self ticks by line.

  The first found the round's biggest leads: landing.ts addHits copying TimelineState.hits whole at every landing
  (16% of the allocations), runTriggers (7%), situationAt (6%), actionGate and cueHolds. The second showed
  runTriggers' triggerState spread (actions.ts:227) was a third of that function's self time. Neither shows in
  profile.ts's tables. Building and trusting them took about half an hour.

  They are scripts/probes/planning/allocations.ts now. Even so, `zmdlogs which "where does a rule run allocate
  memory, GC"` doesn't find the probe: its header says "allocates", and which matches whole words.
- **Cause:** profile.ts reads CPU profiles only, and its line numbers are a function's start, not the sampled lines.
- **Suggestion:**
  - profile.ts `--alloc`: the probe's sampling heap profile of the same command, as a table beside the CPU one, with
    `--base` like the others;
  - `--lines <function>`: the positionTicks table of a profile already made (`--read`);
  - fold the probe into it and leave the probe as a pointer;
  - zmdlogs which matches word stems (allocate/allocates/allocation), or the probe's header gains the words a
    question uses.
- **Files:** scripts/profile.ts, scripts/probes/planning/allocations.ts, packages/cli/src/commands/zmdlogs/which.ts
- **Why it helps:** a speed brief's file list comes from a profile (CLAUDE.md, the lead's paragraph). Without
  allocations, its biggest structural item (GC) points nowhere, and round 57's and round 65's agents both started
  from the CPU table's spread.

## 3. TimelineState.hits' type keeps the largest structural cost

- **What happened:** the allocation profile's top item is addHits' `hits: [...st.hits, ...landed]`. That is 2420
  hits in a 300 s fight, copied at every landing: O(n²), 117 MB of 707 MB sampled over two Kay runs. It is the one
  cut I couldn't make.
- **Cause:** TimelineState.hits is a `readonly LandedHit[]` read directly as an array:
  - in packages/engine: planning/policy.ts, policyguide.ts, policydiag.ts, payoffs.ts, search.ts and loop.ts,
    timeline/drivers.ts, and landing.ts withOtherTargets, which replaces a slot;
  - throughout packages/logs (the log check, the views), which was not mine.

  An array can't be shared between two states of different lengths, and states are kept (searches branch, the
  driver re-reads earlier states), so no trick inside landing.ts keeps the type.
- **Suggestion:** an engine-record round:
  - TimelineState.hits becomes a persistent append-only log: a chunked list with a `length`, an `at(i)`, iteration,
    and a `toArray()` memoised per instance;
  - every reader goes through engine functions, `hitsOf(st)` for the array and `forHits(st, f)` for a walk;
  - withOtherTargets becomes a per-slot override map on the log;
  - a test lists the direct `.hits` readers left, as tests/landing-value-readers.test.ts does for `.exact`.

  Its STATE_KEY rule hashes the same sequence. Measure: identity and team-ab the same; bench as round 65's.
- **Files:** packages/engine/src/timeline/state.ts, packages/engine/src/timeline/landing.ts,
  packages/engine/src/timeline/statekey.ts, packages/engine/src/timeline/drivers.ts,
  packages/engine/src/planning/policy.ts, packages/engine/src/planning/search.ts, packages/engine/src/planning/payoffs.ts,
  packages/logs/src/enginecheck.ts, packages/logs/src/logcheck.ts
- **Weight:** 4
- **Why it helps:** the copy plus its share of GC is probably the largest single cost left in a simulation, and it
  grows with fight length, so `rules` at 300 s and the searches pay most. Risk: every hits reader moves;
  identity covers the log side and rule-runs' digests the simulation side.

## 4. Every engine edit rebuilt the game-data cache before a seconds-long check

- **What happened:** my per-step check was an in-process playRules over 4 seeds per team, comparing the totals' sum
  (about 6 s each). Every edit to a timeline file (situation.ts, timing.ts, context.ts, actions.ts, …) first rebuilt
  the game-data cache, about 10 s, printing "inputs changed since the last entry written: …
  packages/engine/src/timeline/situation.ts". Over about 15 edit-and-check cycles on two teams that was 5 min of
  rebuilds, with a compiled result that never changed: identity at the end said "compiled data and kits: the same".
- **Cause:** the cache key is the import closure of the data compiler. packages/data imports `@efsim/engine/core`,
  whose barrel re-exports the timeline, so every timeline module is an input, though the compiler calls none of it.
- **Suggestion:** key the cache on the engine modules the compiler's own imports reach by declaration:
  - the names packages/data imports from `@efsim/engine/core`, followed to their declaring files and those files'
    imports, as scripts/test-inputs.ts already does name by name through the barrels;
  - or split a `@efsim/engine/model` entry (the kit model, expr, effects, attributes) that packages/data imports
    instead of the core, with a lint rule like planning's `../core.ts` one.
- **Files:** packages/data/src/cache.ts, packages/engine/src/core.ts, eslint.config.js
- **Weight:** 2
- **Why it helps:** every speed or timeline round edits timeline files repeatedly and checks in seconds. Ten
  seconds of rebuild per edit doubles the loop. Risk: a narrower key that misses a real input serves stale data,
  so a test should compare the key's file list with the compiler's runtime module list.

## 5. The quick behaviour check per step isn't named anywhere

- **What happened:** CLAUDE.md names rule-runs (under with-lock, about a minute) and the full proof (a measure
  ticket) for a behaviour-preserving driver or timeline change. Neither fits the loop of edit, check, commit, ten
  times an hour. I wrote scratch/bench1.ts instead: playRules over seeds 1001–1004 in process, the totals' sum and
  the CPU milliseconds. Twice it caught nothing; it was the right size of check. `rule-runs.ts --team <name>
  --seeds 4 --quiet` without the lock would have done the same, with digests stronger than a sum, but its header and
  the README say "under with-lock", so I didn't reach for it.
- **Cause:** the docs name the expensive checks and not the cheap one, so each speed agent writes its own.
- **Suggestion:** rule-runs.ts's header and CLAUDE.md's speed paragraph name the per-step form: `node
  scripts/probes/planning/rule-runs.ts --team <name> --seeds 4 --quiet` outside the lock, seconds per team. Its
  `--base` stays the locked form for the final proof.
- **Files:** scripts/probes/planning/rule-runs.ts, scripts/probes/README.md, docs/design/rules.md
- **Why it helps:** the same digest checks at each commit as at the end, with no scratch script. A digest also
  catches a reordering a totals sum can hide.

## What worked well

- `npm run measure -- --base <ref> --with-smoke --with-team-ab <ref> --with-identity <ref> --with-rule-runs <ref>`:
  the whole proof in one ticket with one summary ("No log's verdicts moved", identity "a move", every digest the
  same).
- `npm run bench -- --lock --at A … --at B …` pins both commits' code at queue time, so I could keep editing and
  commit while it waited.
- docs/design/rules.md "Hot-path shapes" kept me off an object literal with getters. The LazyContext class it
  describes was the right shape for runTriggers' check context.
- `npm run lint:changed`'s named tests, plus premerge's reuse, kept each commit's check to seconds.
- `node scripts/tried.ts new <slug> --commits <a>..<b>` turned a superseded commit into a tried diff in one command.

## Outcome (round 66)

- 1 (An exclusive bench's estimate was a floor, and everything queued behind it): done (bb4c76d): agent A: a locked bench's estimate is its own commands' runs, its progress in `with-lock --status`
- 2 (Nothing showed where GC's 11% came from, nor a hot function's lines): done (b3a384f): agent D: `profile.ts --alloc` and `--lines`; `zmdlogs which` meets a word's forms
- 3 (TimelineState.hits' type keeps the largest structural cost): done (cc59659, aea7bd5): agent D: TimelineState.hits is a persistent append-only list (HitLog), its readers' scan registered; rules ×1.10 on the Kay team, ×1.20 on the owner's older team
- 4 (Every engine edit rebuilt the game-data cache before a seconds-long check): done (0f8fd96): agent D: cache.ts follows a build name through re-exports to its declaring module, so an engine edit the data doesn't read keeps the cache
- 5 (The quick behaviour check per step isn't named anywhere): done (cc87461): agent A: rule-runs names the quick check per step
