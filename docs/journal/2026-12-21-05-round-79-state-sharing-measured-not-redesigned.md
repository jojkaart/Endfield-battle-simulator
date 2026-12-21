## 2026-12-21: Round 79: state sharing measured, not redesigned

**Goal.** The owner's speed redesign: keep TimelineState persistent but stop
paying a full copy per change (transient steps, grouped sub-records or
persistent maps), chosen by measurement. Round 78's three agents had named
the state's per-step spreads (34–36 keys, triggerState's per firing) and GC
as the wall left. Base 17c275af.

**Done.** A census first, as the brief asked: scripts/probes/speed/spreads.ts
(a loader hook counts every object spread of packages/engine/src and
packages/logs/src per site; `--maps` the state's hidden classes; `--double
<min keys> --repeat k` makes each such spread k more times and reads the CPU
it adds). The 4-seed Si rules run: 1.47 M spreads, 302 k of a TimelineState,
341 k of 26 keys or more; c77c's `zmdlogs totals`: 0.79 M, 121 k, 134 k. A
spread of a 34-key object takes 0.2–0.7 µs in a microbenchmark, several
times a 10-key one, so the state's spreads are the dear kind, but there are
few of them: under the lock, every spread of 26 keys or more costs 2.1% of
the rules run's CPU and 1.3% of c77c's, every spread at all at most 3.4% and
1.9%. The state's hidden classes: 9 in the rules run, one 93% of its spreads
(12 in c77c, 93%): its readers are near monomorphic already. The tables and
the designs' bound are docs/design/timeline.md "State sharing (round 79)".

**Decision.** No design kept: each can win at most what the copies cost, for a
change through 142 spread sites and the logs' readers. The cheapest stand-in,
an eager literal of every field at the five hottest state sites, benched
within the noise (the 32-seed Si rules run CPU 58.73 → 58.07 s; c77c 18.14 →
17.78 s over six pairs, one earlier bench's ×0.90 noise):
docs/tried/2026-12-21-state-copy-literal.diff. No engine code changed, so
identity, rule-runs and measure have nothing to prove; the probe, the docs
and the tried diff are the commit.

**What's left.** Both profiles are flat (no function above 6% self; GC 6.8%
of the rules run and 7.2% of c77c with the 64 MB young generation): about
50 µs of CPU per landing (landHit 37% of the rules run inclusive, its
triggers and actions a third of that), earliestStart 20%, checkRuleRun 29%,
start-up 16%. The levers are work not done, not cheaper copies.

**Dead end.** Microbenchmarks of V8's object clone by size were unstable
(the same size 0.03–0.5 µs by what the site had seen before; one run showed
an edge between 25 and 26 keys, the next didn't): the in-place doubling is
the number to read, not a microbenchmark.
