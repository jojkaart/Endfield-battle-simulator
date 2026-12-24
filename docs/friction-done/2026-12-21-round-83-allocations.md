# Round 83: allocations per landing (2026-12-21)

Task: verify, attribute, bound and cut round 79's "80 KB allocated per
landing" (the Si team's rules run and c77c's log check), behaviour-preserving;
branch worktree-agent-ad5f0c83e343fb1c9.

## 1. Timing numbers taken under a load the lock doesn't control

- **What happened:** the final bench (`npm run bench -- -n 3 --lock …`, one
  exclusive ticket) ran at load 13 to 15 on this machine, and the two
  locked 32-seed `alloc-census.ts` runs at 18 to 22. The bytes agreed run
  to run (±5 MB), but the GC pause share read 19.9% (base) and 9.9% (tree)
  where quiet locked runs of the same command had read 4.6%, and one base
  c77c run took 30.7 s CPU against 18.3 and 18.8 for the other two. Part of
  the load was my own: I ran an unlocked census while my bench held the
  lock. Telling noise from effect cost a second census pair (about 30 min
  in the queue) and left the GC column in the docs with a caveat.
- **Cause:** an exclusive ticket stops other locked jobs only. Unlocked
  work (scratch scripts, probes, foreground `efsim` runs of any worktree,
  this one's included) still runs beside it. bench prints the load but
  doesn't judge it, and nothing says which processes make it.
- **Suggestion:** bench (scripts/bench.ts) marks a run `loaded` when its
  1-minute load is above half the cores (`os.availableParallelism()`). The
  table counts the loaded runs, and the `to quote:` line says "n of m runs
  loaded". While an exclusive ticket is held, bench's heartbeat also names
  this worktree's own other node processes, from `ps`. alloc-census.ts
  prints the same mark, and also reports GC as CPU, not wall time:
  `--trace-gc-nvp`'s per-GC `pause` against `process.cpuUsage()`. Wall
  pauses grow with the load once the helper threads are descheduled. Not
  tried.
- **Files:** scripts/bench.ts, scripts/probes/speed/alloc-census.ts
- **Why it helps:** a speed round's quoted numbers come with their
  reliability, and an agent notices its own stray process before quoting.

## 2. A short job with no estimate blocks the side lane for half an hour

- **What happened:** two `with-lock --kind single` censuses were queued a
  minute apart. The base one (`at-commit.ts --run …`, no recorded runs)
  went to the main lane and ran at once. The tree one (`alloc-census.ts`,
  recorded runs under 10 min) went to the side lane. It waited 27 min
  behind a short `measure.ts unaided` ticket of the main checkout that was
  "overdue by 16 min; no estimate". It finished in 2 min once started.
- **Cause:** a short job runs beside another short job only once that one
  is past 3× its estimate. A holder with no estimate never gets there, so
  the side lane stays shut for as long as it runs. Meanwhile a job with no
  record skips the side lane altogether.
- **Suggestion:** in scripts/lockqueue.ts's side-lane rule, a holder with no
  estimate counts as past 3× after 10 min (the side lane's own bound).
  Check it with `with-lock --history 72 --what-if` on the recorded
  arrivals. Not tried.
- **Files:** scripts/lockqueue.ts, scripts/testlock.ts
- **Weight:** 2
- **Why it helps:** short probes stop waiting behind unestimated jobs. The
  risk is two short jobs side by side for a few minutes.

## 3. The first census after an engine core edit counts a game-data rebuild

- **What happened:** after edits to events.ts, effects.ts, status.ts or
  buffs.ts, the next census's start-up read about 5.2 GB instead of 0.16
  GB. The data compiler imports those modules, so the game-data cache was
  rebuilt inside the measured process. Edits under timeline/ didn't do
  this. Each such step needed a second run before its total meant anything:
  about 1.5 min a time, and once a wrong number before I saw why.
- **Cause:** the cache rebuild's "why" line goes to stderr, and the probe
  drops the command's output. Nothing in the census says a rebuild
  happened.
- **Suggestion:** alloc-census.ts keeps the child's stderr lines that match
  the game-data rebuild message and prints "start-up includes a game-data
  rebuild (<why>): run again for the run's own start-up". Better still, the
  probe runs `efsim gamedata` once before the measured process when the
  data cache is stale. Not tried.
- **Files:** scripts/probes/speed/alloc-census.ts
- **Why it helps:** no wasted or misread runs in an allocation round.

## 4. The closure-context cost isn't written where hot code is designed

- **What happened:** about a third of the bytes cut were closure contexts.
  An arrow that captures a function's parameters or locals makes V8
  allocate that function's context at every call, even on paths where the
  arrow is never created; in a loop body, a block context per iteration.
  The pattern sat in eventMatches, runTriggers, applies, kitSkill,
  expireStatus, nextDue, nextChangeAfter and the buffs.ts scans, all written
  after round 58's "Hot-path shapes" guidance, and found only by line marks.
- **Cause:** docs/design/rules.md "Hot-path shapes" covers record shapes,
  not closures. No tool lists hot functions holding capturing arrows. Mine
  was a scratch script that crossed a census's calls per landing with the
  functions' arrows.
- **Suggestion:** add a "Hot-path shapes" paragraph: in a function called
  per landing or more often, no arrow capturing its parameters or locals;
  use a module-level helper taking them as arguments, a plain loop, or
  `??=` for a lazy value. Cite the round-83 section of
  docs/design/timeline.md. Move the scratch scan to
  scripts/probes/speed/closure-scan.ts (`--help`, its README line): it reads
  an `alloc-census.ts --functions` output and lists the functions above n
  calls a landing whose bodies hold arrows.
- **Files:** docs/design/rules.md, scripts/probes/speed/closure-scan.ts,
  scripts/probes/README.md
- **Why it helps:** the next hot function doesn't reintroduce the waste,
  and a review can find it in seconds.

## What worked well

- `node scripts/commit-hunks.ts <file> --function a,b,c -F …` committed one
  function and its new helpers out of a file holding five changes, cleanly
  each time.
- `node scripts/probes/planning/rule-runs.ts --base <ref> --team … --seeds 4
  --zero --check --quiet` outside the lock proved each step exact in
  seconds. identity's answer cache made the base side free.
- `measure --with-smoke --with-team-ab --with-identity --with-rule-runs`:
  the whole final proof in one ticket, pinned at queue time, so main could
  be merged meanwhile.
- `at-commit.ts <ref> --run <probe> -- …` ran this branch's new probe on
  the base's code without copying anything.

## Outcome (round 110)

- 1 (Timing numbers taken under a load the lock doesn't control): closed: bench gives pairs, an interval and `decided` (5c8878ff)
- 2 (A short job with no estimate blocks the side lane for half an hour): done (212c46d3): agent A: a short job past its expected time, 6 min at least, no longer holds the side lane alone; what waited 27 min was the factor of 3, now gone
- 3 (The first census after an engine core edit counts a game-data rebuild): closed: the probe times the old engine's rule runs, which stage 4 ends; once (hit by one report, and a fix costs more)
- 4 (The closure-context cost isn't written where hot code is designed): closed: it is about the old engine's hot code, which stage 4 replaces
