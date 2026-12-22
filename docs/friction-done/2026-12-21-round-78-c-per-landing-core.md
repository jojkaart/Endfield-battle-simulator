# Round 78 C: the per-landing core and the young generation (2026-12-21)

Task: speed round 78's agent C, the shared per-landing core (landHit,
runTriggers / runActions, situationAt, buffModifiers, computeDamage). I
was to profile allocations on a rule run and on `zmdlogs totals c77c`
and cut the largest allocators, with every change
behaviour-preserving. The largest single gain turned out to be V8's
young generation (packages/data/src/heap.ts, 64 MB semi-spaces), not a
code change.

Branch: worktree-agent-a590eb939fddb106b, base 17fc5628.

## 1. The scripts that start the CLI run it without the young generation, so profiles and benches measure the wrong process

- **What happened:**
  - After the semi-space change, `npm run -s efsim` gets the flag
    (package.json's script, main.ts's shebang). The scripts that start
    `node packages/cli/src/main.ts` themselves don't: bench.ts,
    cli-ab.ts, profile.ts, team-ab.ts, tried.ts and with-lock's
    at-commit copies.
  - My head profile of c77c (profile.ts) still showed GC at 16.8%. An
    efsim run with the flag spends much less there, so the next speed
    agent's profile shows GC where none is left to win.
  - For base against head I had to write the flag into the head
    command by hand (`'node --max-semi-space-size=64
    packages/cli/src/main.ts …'`). That bench then compares the flag
    plus the code against the base without it. Neither side is what a
    user runs at that commit.
- **Cause:** a V8 heap flag must be given when the process starts.
  Setting it from inside (v8.setFlagsFromString) reaches only isolates
  created later. Each spawning script builds its own `node <main.ts>`
  command line.
- **Suggestion:** packages/data/src/heap.ts exports `youngGenerationEnv(env
  = process.env)`. It returns `env` with YOUNG_GENERATION_FLAG appended
  to `NODE_OPTIONS`, unless `NODE_OPTIONS` already has a
  `--max-semi-space-size`. Every script that spawns the CLI or a
  command string passes `env: youngGenerationEnv()`: bench.ts (its
  shell commands too), cli-ab.ts, profile.ts profileRunFiles, team-ab.ts
  and tried.ts `run`. tests/young-generation.test.ts would list them
  the way it lists the Worker sites.
  - I tried it: `NODE_OPTIONS=--max-semi-space-size=64 node
    scratch/newspace.ts` (a loop of short-lived objects) reports a new
    space of 128 MB, the same as the command-line flag. Without the
    flag it reports 32 MB.
  - Because the environment comes from the script running now, an
    older commit's copy (bench `--at`, cli-ab's ref, profile `--base`)
    gets the flag too. Base and head then differ by the code alone.
- **Why it helps:** profiles show the GC users actually pay, and a
  base-against-head bench measures the code change.
- **Weight:** 2 (one helper, six spawn sites, the test's list)
- **Files:** packages/data/src/heap.ts, scripts/bench.ts,
  scripts/cli-ab.ts, scripts/profile.ts, scripts/team-ab.ts,
  scripts/tried.ts, tests/young-generation.test.ts

## 2. `profile.ts --alloc` on a rules command profiles only the main thread, and says nothing

- **What happened:** the brief's first command, `node scripts/profile.ts
  --alloc -- rules examples/si-mimino-rossi-endmin.scenario.json
  examples/si-mimino-rossi-endmin.rules.json --seeds 4`, gives a CPU
  profile per thread (4 .cpuprofile files) but one .heapprofile, the
  main thread's. Its allocation table is module loading: v8
  `deserialize` 20.5%, `decode` 12.9%, `compileSourceTextModule` 8%.
  None of the engine appears. I took that for a flat profile, then went
  around it with scripts/probes/planning/allocations.ts under the lock,
  a queue of over an hour that day.
- **Cause:** allocPreload's sampler writes its profile from
  `process.on("exit")`. The rule pool's threads are `unref`ed and never
  closed (rulespool.ts openRulesPool), so they die with the process and
  their exit handler never runs.
- **Suggestion:** for `--alloc`, profile.ts adds `--workers 1` to a
  command that takes it (rules, diagnose, gear --rules, gear-loop,
  search) unless the words already have one. Either way, it prints a
  line when the run's CPU profiles cover more threads than its heap
  profiles. I tried the first part: with `--workers 1` added by hand,
  the same command's table is the engine's (buffPartsOf 8.5%,
  runTriggers 5.9%, landHit 5.3%, castSkill 4.9%, 6.2 GB sampled
  against 154 MB).
- **Why it helps:** the round's prescribed first step answers the
  question it asks.
- **Weight:** 1
- **Files:** scripts/profile.ts

## 3. Nothing counts how often a hot function's arguments repeat, which every cache decision needs

- **What happened:** whether to cache situationAt, buffPartsOf and
  buffModifiers depended on how many calls repeat an earlier call's key:
  - c77c: 390,664 situationAt calls, 184,868 repeats; buffModifiers
    211,812 calls, 72,488 exact repeats;
  - one rules seed: 9,590 situationAt calls, 3,272 repeats.

  `zmdlogs which "how many times a function is called and how often
  its arguments repeat"` names nothing; profile.ts gives time, never
  counts. I wrote counters into the engine as a temporary edits file
  (scratch/instr.txt, a `globalThis.__probe` object), ran an in-process
  probe (scratch/hitrate.ts: a rule run or a logBuffReplay of one
  fixture), and reversed the edits with `node scripts/edit.ts --reverse`.
  I did that three times, once per cache.
- **Suggestion:** a probe, scripts/probes/speed/repeats.ts `--function
  <file>:<name> [--key <args idx,…>] (--rules <team> | --fixture <id>)`.
  It wraps the named export of an engine module (an ESM loader hook
  that rewrites the export, or, simpler, a `--patch` measured on an
  at-commit copy like measure's variants) and prints calls, distinct
  keys and repeats of the last key (the hit rate of a last-answer
  cache) and of any earlier key (a map's). Its line goes in
  scripts/probes/README.md. A first version could take the counting as
  an edits file the probe applies to an at-commit copy, which is what I
  did by hand.
- **Why it helps:** a cache becomes a measured decision before the
  code is written. One of mine (a WeakMap per buffs list) cost a third
  of what it saved, until a ring replaced it.
- **Weight:** 2
- **Files:** scripts/probes/speed/repeats.ts, scripts/probes/README.md

## 4. An unlocked bench can't tell a 3% change from the noise

- **What happened:** the lock queue was over two hours most of the day,
  so a locked `bench --lock` of seven commits would have waited about
  140 min. I stopped it and benched unlocked at load 6–12. One command's
  repeats ranged from 49.4 to 60.1 s wall in one bench. bench prints
  medians and a ratio (`×0.97`) with no spread, so the ×0.97 claims
  this round quotes can't say whether they are within the noise.
  Behaviour-preserving changes worth about 3% are this round's common
  size, and the brief's drop line is 3%.
- **Suggestion:** bench.ts already alternates A and B. It also prints
  the ratio of each adjacent pair (B_i / A_i, CPU and wall) and their
  spread: "CPU ×0.97 (pairs ×0.95–×0.99, 3 of 3 below 1)". Its `to
  quote:` line follows with the command as now. CPU seconds of a
  single-threaded command move less with load than wall time, so the
  pairs' CPU spread is the line to read unlocked.
- **Why it helps:** an agent can tell a real 3% from load without a
  two-hour exclusive ticket, and a hand-back's ratio carries its own
  error.
- **Weight:** 1
- **Files:** scripts/bench.ts

## 5. profile.ts ends without a done line, and `--read --lines` reprints the whole tables first

- **What happened:**
  - `node scripts/runstate.ts wait <log> profile` on a finished profile
    said "STOPPED … no EFSIM-DONE profile line" (exit 3), the same as
    for a job that died. I had to read the log to learn it had
    finished.
  - `profile.ts --read <dir> --lines runTriggers` prints the self and
    inclusive tables (about 50 lines) before the line table. My grep
    for the table missed its heading, "runTriggers's self time by
    source line", so I read the file twice.
- **Suggestion:** profile.ts ends with `EFSIM-DONE profile pass|fail`
  on stdout, as bench and measure do. With `--read` and `--lines` (or
  `--children`), it prints only the asked table, and `--tables` keeps
  the old output.
- **Why it helps:** a sub-agent, which only waits through runstate,
  sees a finished profile as finished, and a line question costs one
  short read.
- **Weight:** 1
- **Files:** scripts/profile.ts

## What worked well

- identity.ts against the base with the answer cache: "same" over
  every log in one background call, after each batch of commits. It
  made "behaviour-preserving to the last digit" cheap to prove.
- The final measure with `--with-smoke --with-team-ab --with-identity
  --with-rule-runs` in one ticket gave the whole proof in one wait. It
  also measured the code as queued while I merged main meanwhile.
- `profile.ts --lines <function>` pointed at the exact costly line:
  actions.ts:246's triggerState spread, 38% of runTriggers' self time.
- vitest 5's `test.execArgv` reached the forks with no other change.
  tests/young-generation.test.ts checks it from inside a fork
  (`process.execArgv`).

## Outcome (round 84)

- 1 (The scripts that start the CLI run it without the young generation, so profiles and benches measure the wrong process): done (e007bf9f): agent B: scripts/young-generation.ts youngGenerationEnv, taken by bench, profile, cli-ab, team-ab, tried, with-lock, at-commit, unaided-at and measure-gate; a script of its own, not in heap.ts as suggested, where it would have moved every log's replay key.
- 2 (`profile.ts --alloc` on a rules command profiles only the main thread, and says nothing): done (24d8b341): agent B: `--alloc` runs a rules, diagnose, gear --rules or gear-loop command with `--workers 1`, and says when fewer threads gave a heap profile than a CPU one.
- 3 (Nothing counts how often a hot function's arguments repeat, which every cache decision needs): carried (2026-12-22-backlog-after-round-84.md point 17)
- 4 (An unlocked bench can't tell a 3% change from the noise): done (5c8878ff): agent B: with the round-78-a-replay-speed report's point 1: bench's pairs, interval and verdict (scripts/bench-noise.ts).
- 5 (profile.ts ends without a done line, and `--read --lines` reprints the whole tables first): done (18524900): agent B: profile.ts ends `EFSIM-DONE profile pass|fail|killed`; `--read` prints only the tables asked for (`--tables`: every one).
