## 2026-11-28: Improvement round 25: the test lock's cost, views from probes, stage facts

**Goal:** friction round 25 (eight reports, round 24's backlog, the lead's three lock episodes); base main at 10bd42c.
Summary: docs/friction-done/2026-11-28-round-25.md; new backlog docs/friction/2026-11-28-backlog-after-round-25.md.

**Done:**
- The lock: the queue's cost is the work queued (4 cores; the history's 500 runs: premerge 1059 min of lock time,
  measures 785, snapshots 356). scripts/answer-cache.ts keeps measure's and identity's answers by code (blob ids),
  job, fixture and readings, shared by every worktree: a base measured before is free, a fully kept measure skips the
  lock (keptMeasure). Kit-only variants replay only the logs with the kit (a Si diff: 39 of 78). The history records
  waits (`with-lock --history`); estimates per job shape. snapshots:update keys the tree by content and checks it
  while it waits. `merge --tests` is a job of its own.
- Views: zmdlogs subcommand modules (packages/cli/src/commands/zmdlogs/), `landings`, `counterfactuals` (and the
  factor stretches' top three), `record`, `cooldowns`; measure --hits' counted landings; `decisions --kind/--counts`;
  LOST names its flag.
- Facts and tools: the fixture `stage` field (76 development fixtures, the hold-outs left for the lead), `gamedata
  enemy`'s fight's stage, `find --operators`' reach, data.md's due-count misreading, commit-hunks.ts, `raw` by short
  id, tried.ts `Base:` and `run`, --patch repeatable, lead-files `--functions`.

**Decisions:** no admission by load (a second full job beside one slows both on 4 cores); the cache keys on the
replay's determinism, which scripts/identity.ts already rests on; the fixture field written only where the note or
the cached detail names the stage (6 fixtures stay inferred); decisions' kind filter on the existing `--kind`
(`--kinds` is totals' boolean in the one options object: backlog point 1).

**Dead ends:** the first fixture rewrite read the fixtures through devFixtures, which applies the buildOverrides, and
wrote them into the teams of the fixtures that have overrides; caught by the diff's size, redone from the raw files (round 25's own report point 1). A Si
kit variant to test the scoping failed the kit cross-check after the plain run (its own report point 2).

**Checked:** identity against 10bd42c: everything the same; snapshots:update at cd22e5c: every group unchanged, no
snapshot file or docs/accuracy.md changed, no key added; a complete measure's four files equal the snapshots' by
sha1 (backlog point 5's premise); no engine or data file changed (no team-ab).
