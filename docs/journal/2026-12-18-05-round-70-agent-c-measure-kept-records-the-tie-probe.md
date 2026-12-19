## 2026-12-18: Round 70 agent C: measure, kept records, the tie probe

**Goal:** friction round 70's measure points (a restart of agent C's lost first try, base f8b1f3b): the unaided
error per variant and per split part, one declaration per measure job kind, each variant's reach a tested
function, smoke before a timeline measure, an unaided-only measure's lock estimate, the kept-records views'
`quiet` flag, and one tie-order probe.

**Done:**
- `measure --unaided` compares its sides by fight, operator and gate (packages/logs measuredrecords.ts
  compareUnaided, unaidedComparisonLines: the moved fights, operators whose mean moved more than a point, combos
  a gate held or dropped), runs each `--variant` / `--variant-patch` / `--variant-edits` on its own tree (a kit-only
  patch on its teams' fights) against the plain tree, and each `--split` part on the fights whose unaided run the
  whole change moved, even where no verdict moved (round-69-census point 1). A two-log check: combo-queue=free
  −16.5% → −9.0%. The record is B's to reuse for `zmdlogs unaided --against-patch`.
- A measure job kind is one scripts/measure-jobs/context.ts JOB_KIND_SPECS entry; the worker's dispatch, identity's
  `--worker` checks and the view builders read it, and tests/answer-cache.test.ts names each missing piece
  (round-68-measure-lock point 1). `identity --base f8b1f3b --worker` on two logs: every job kind the same; worker
  blobs rewritten, no format bump.
- measure.ts variantReach / variantNeedsPlain (round-68-measure-lock point 4), tests/measure-reach.test.ts.
- measure plays `smoke --examples` before it queues a timeline/ or assumptions.ts change and refuses a broken
  example unless `--no-smoke-first` (round-69-cast-locks point 1); CLAUDE.md lines in
  docs/for-the-lead/round-70-c.md.
- An `--unaided` measure is labelled "measure.ts unaided" in the lock's history, and one whose other answers are
  kept is estimated from its unaided work (keptWork, UNAIDED_COST_FACTOR 2) until the label has runs
  (round-68-unaided point 5).
- `zmdlogs totals --by event` and `zmdlogs unaided` read kept records with keptLine's shared count line
  (`rest: "left out"`); `gates` keeps `quiet` for its second record of the same answers (round-68-measure-lock
  point 6).
- scripts/probes/timing/tie-order.ts `--by slot|pair|kind|opener|controlled[,…]` from measure's kept combo windows
  (`--kept-from`), `--fresh` the replay; tie-kinds.ts retired (round-69-team-chains point 2). At f8b1f3b's kept
  records: by kind an infliction's icon before a forced reaction's 0 of 19 (5 beyond 1 s), round 69's count; by
  slot 97 of 308 in slot order (round 67: 96 of 307 from the replay).

**Decisions:** the kept form of tie-order can't tell an `ahead` opening (GateWindow keeps no event kind); adding one
would change gatesview's record and the answers' format, so `--fresh` keeps the exact count. `--by controlled`
needs the replay's state and is refused without `--fresh`. Smoke-first runs on the working tree only; with `--at`
it names the smoke command instead.

**Problems:** the first try of this agent was lost; the restart redid every point from f8b1f3b. Nothing here
changes what the replay, the check or the unaided run computes: the scoreboard and the unaided error (−16.5% on
the two-log checks, unchanged at both sides) stay as they were.
