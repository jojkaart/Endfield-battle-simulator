# Round 79: state sharing, measured and not redesigned (2026-12-21)

Task: the owner's speed redesign. Keep TimelineState persistent, but stop
paying a full copy per change: transient steps, grouped sub-records or
persistent maps, chosen by measurement. Base 17c275af. The census showed the
copies cost about 2% of a rule run and 1% of a log replay. No design was
kept. The tools are scripts/probes/speed/spreads.ts and
docs/design/timeline.md "State sharing (round 79)".

Branch: worktree-agent-a539d350d4a9716b8. Journal entry:
[2026-12-21-05](../journal/2026-12-21-05-round-79-state-sharing-measured-not-redesigned.md).

## 1. A redesign brief rested on a cost no one had measured

- **What happened:**
  - Round 78's three hand-backs named the state's per-step spreads as "the
    wall": 34–36 keys per step, triggerState about 63 keys per firing.
  - Round 79's brief was written on that premise, and so was the owner's
    choice of redesign.
  - None of the three hand-backs had measured the copies' share of the CPU.
    They counted keys and quoted one profile line: actions.ts:247 at 25–38%
    of runTriggers' self time.
  - That line is about 1% of the run.
  - The share was possible to measure. My first hour went into building the
    instrument (a loader hook that counts and doubles spreads). After that,
    the answer took ten minutes: about 2% of the rules run's CPU.
- **Cause:**
  - profile.ts gives time per function and per line. A cost spread over 142
    sites in 15 files never shows as one line.
  - Nothing asked a speed hand-back to price the cost it names as the next
    wall.
- **Suggestion:**
  - A speed hand-back's "what's left" quotes a measured share for each cost it
    names: a doubling run (spreads.ts `--double`, or the same trick for
    another construct) or a profile line, never a count of keys or calls alone.
  - docs/design/rules.md "Hot-path shapes" gets one paragraph on this.
  - Say it in docs/friction/README.md's request text for speed rounds.
- **Why it helps:** a round's brief, and the owner's choice of design, would
  rest on a number. Round 79 would have been a twenty-minute check rather than
  a redesign round.
- **Weight:** 1
- **Files:** docs/design/rules.md, docs/friction/README.md

## 2. A locked bench still ran at load 3–4, and its first result was noise

- **What happened:**
  - The brief said I was the only agent. Another worktree (agent-ade20c…)
    kept 15 short `efsim rules` tickets in the queue, so my locked benches
    waited 20–25 min each.
  - Load stayed at 3–4 on 4 cores through my "exclusive" bench.
  - The first bench (3 pairs) read c77c as CPU ×0.90 for a change that the
    census bounds at 1.3%.
  - A second bench (6 pairs) read ×0.98, with pairs from ×0.88 to ×1.07.
  - bench prints medians and one ratio. Nothing in its output said that ×0.90
    sat inside the noise; I only learnt it from the rerun.
- **Cause:**
  - bench.ts gives no per-pair spread. This is round 78 C's point 4, still
    open.
  - An exclusive ticket does not keep processes outside the lock off the
    cores, and bench doesn't say when they were there.
- **Suggestion:**
  - bench.ts prints each pair's B/A ratio and their range after the medians,
    for example: "CPU ×0.98 (pairs ×0.88–×1.07, 3 of 6 below 1)".
  - When the load during the runs exceeds 1.5 under `--lock`, bench adds a
    line naming the top CPU processes that were not its own runs (from `ps`
    at each run's end). Such a ratio is then read as noisy.
- **Why it helps:** a 10% false gain at this noise level would have been
  quoted. The spread line tells a reader whether to run again.
- **Weight:** 1
- **Files:** scripts/bench.ts

## 3. profile.ts still runs the CLI without the young generation

- **What happened:**
  - The brief's first command (`profile.ts --alloc … -- rules …`) put GC at
    13.0%.
  - A plain `node --max-semi-space-size=64 --cpu-prof …` run of the same
    command, read with `profile.ts --read`, put it at 6.8%.
  - With profile.ts's number, GC would have looked like a target twice its
    size.
- **Cause:** round 78 C's point 1, not done yet. profile.ts builds its own
  `node packages/cli/src/main.ts` command line without heap.ts
  YOUNG_GENERATION_FLAG.
- **Suggestion:** as round 78 C proposed:
  - heap.ts `youngGenerationEnv()` adds the flag to NODE_OPTIONS.
  - profile.ts, bench.ts's commands, cli-ab.ts, team-ab.ts and tried.ts
    `run` pass it to the processes they spawn.
  - Until then, profile.ts adds YOUNG_GENERATION_FLAG to its own spawn.
    spreads.ts does this; it imports heap.ts by path, because importing
    `@efsim/data` would load the engine before its hook is registered.
- **Why it helps:** the first profile a speed agent reads shows the GC that
  users actually pay.
- **Weight:** 1
- **Files:** packages/data/src/heap.ts, scripts/profile.ts, scripts/bench.ts,
  scripts/cli-ab.ts, scripts/team-ab.ts, scripts/tried.ts,
  tests/young-generation.test.ts

## 4. "Hot-path shapes" quotes nanoseconds that depend on the benchmark's own site

- **What happened:**
  - I microbenchmarked V8's object spread by key count. Three versions of the
    same benchmark disagreed:
    - one showed a sharp edge between 25 and 26 keys (40 ns → 300–600 ns);
    - another showed 34 keys at 55 ns;
    - a third (each size its own `new Function` site) showed 21 keys at
      210 ns.
  - The cause was the site's history: how many hidden classes it had seen,
    and closures sharing one feedback vector.
  - I wrote the 25/26 edge into the design doc, then had to take it out.
  - The in-place doubling, measured in the real engine, was the only stable
    number.
- **Cause:** docs/design/rules.md "Hot-path shapes" lists ns figures from a
  round-57 scratch microbenchmark. It doesn't say they depend on the site's
  history, so the next agent writes a microbenchmark and trusts it.
- **Suggestion:**
  - Add a line to "Hot-path shapes":
    - a shape's ns figure in a microbenchmark varies several-fold with the
      site's history;
    - a construct's cost in the engine is measured in place, by making it
      k more times at its sites (scripts/probes/speed/spreads.ts `--double`
      for spreads);
    - a microbenchmark only ranks shapes.
  - Name spreads.ts there as the template for another construct (a
    `Map.get`, a `.filter` copy).
- **Why it helps:** it saves the hour I spent on microbenchmarks, and keeps a
  wrong threshold out of the docs.
- **Weight:** 1
- **Files:** docs/design/rules.md

## What worked well

- **The doubling method:** make a construct k more times at its own sites,
  under the lock, three runs a side. It bounds a cost that is too spread out
  to show in any profile, and it needed no change to the engine.
- **`node scripts/tried.ts new <slug> -- <files>`, then `bench --at 17c275af
  --patch <the diff>`:** I could bench the dropped prototype again after
  reverting the tree, with the diff as its only record.
- **identity's "nothing hashed can move" answer and premerge's reuse:** a
  docs-and-probe branch was proved in seconds plus one suite run.
- **`profile.ts --read` on a plain `node --cpu-prof` run:** a way around the
  missing flag (point 3) without editing profile.ts.

## Outcome (round 84)

- 1 (A redesign brief rested on a cost no one had measured): carried (2026-12-22-backlog-after-round-84.md point 18)
- 2 (A locked bench still ran at load 3–4, and its first result was noise): done (5c8878ff): agent B: with the round-78-a-replay-speed report's point 1, and what else used the CPU meanwhile, under `--lock` too.
- 3 (profile.ts still runs the CLI without the young generation): done (e007bf9f): agent B: with the round-78-c-per-landing-core report's point 1.
- 4 ("Hot-path shapes" quotes nanoseconds that depend on the benchmark's own site): carried (2026-12-22-backlog-after-round-84.md point 19)
