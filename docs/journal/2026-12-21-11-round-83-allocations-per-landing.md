## 2026-12-21: Round 83: allocations per landing

**Goal.** Round 79's sampled heap profile put about 80 KB on each landing of
the Si team's `rules` run; the owner asked what that is. Verify it, attribute
it, bound it, cut the largest sources.

**Done.**
- scripts/probes/speed/alloc-census.ts: the bytes from V8's GC accounting
  (GCProfiler, with --trace-gc-nvp beside it) per phase and landing, by
  innermost function (`--functions`, the heap's used size at each wrapped
  call, nothing sampled), by line (`--lines`), and the CPU a GB of garbage
  costs (`--bound-garbage`).
- The number is real: 3793 MB by GCProfiler, 3814 by the tracer, 3770 by
  the sampler, over 47,660 landings, 79.6 KB each (22,299 of them the
  checks' replays). c77c: 345 KB a landing, the log check's own work most
  of it. About a thousand small objects a landing, no big one: closure
  contexts made at every call of a function holding a capturing arrow, lists
  built to be read once, and HeapNumbers (17.5% of the bytes: double fields
  read megamorphically, ActiveBuff.expiresAt's Infinity among them).
- The bound: 0.50 s of CPU a GB, so the run's 3.4 GB were 17% of its CPU.
- Cuts, each exact (identity "same", the rule runs' digests unchanged):
  castSkill's teammate flag, lazy buff lists, closures out of eventMatches,
  runTriggers, applies, kitSkill, expireStatus, nextDue, nextChangeAfter and
  the buffs.ts scans, one buffDueOf per buff list, and in the log check
  countedInstances, buffFile, buffSkillType, teamStackCaps and logModifiers.
  Si run 79.6 → 62.4 KB a landing (32 seeds: 74.5 → 57.5), c77c 345 → 279
  KB; CPU, 32 seeds 53.3 → 47.3 s (×0.89), c77c 18.8 → 17.8 s (×0.94); the
  numbers and the bench in docs/design/timeline.md "Allocations per landing
  (round 83)".

**Decisions.** The HeapNumbers (about 0.5 GB, 2.7% of the CPU at the bound)
were left: a sentinel for an endless expiry or fixed shapes for every buff
and modifier is a shape change across the engine for under 3%. GC tuning is
no lever (a larger young generation: CPU ×1.01).

**Problems.** The machine's load (13 to 22 under the lock, other worktrees'
unlocked jobs) made the GC pause shares and the bench noisy; the CPU medians
are quoted with their load.
