## 2026-12-01: Improvement round 28: the test lock's queue, builds and stages tools, placement joins and short pauses

**Goal:** friction round 28 over four reports (round 27's own, the 1.7 builds, the stages, Typhoeus's hover pause) and
round 27's backlog, every file free, on main at 36e4782; no network; no number may move.

**Done** (summary and per-point outcomes: docs/friction-done/2026-12-01-round-28.md):
- The test lock (the largest cost: 1117 min of waits in a day, half of them short jobs behind short jobs): a short job
  queued ahead of a waiting premerge step, test suite or exclusive job goes first; a quick short job (3 min or less by
  its history) counts as arriving 15 min earlier; the estimates and `with-lock --status` play the queue forward; a
  premerge suite step that passed at the same clean tree isn't run again (`--no-reuse`); snapshots:update writes into
  a staging directory and publishes by renames; lint:changed runs the source-scan tests.
- Journal numbers: `journal:new` after every branch's and worktree's entries of the day; `npm run journal` renumbers a
  collision (the merged-into side's entries keep theirs) and rewrites the citations; merge.ts passes HEAD^1 after a
  clean merge.
- Builds: `fit-build --skill-levels` (1b17's Endministrator at basic 9 in one command), skill buffs listed at another
  level, the offsets screen's team-wide note naming `differences`, the import's several-targets screen (flags exactly
  the five marked development logs).
- Views: `casts --joins` (a join's inputs recorded on PlacedJoin), `away --casts` (the stretched-casts probe as a view),
  `offsets --edges` (a stageFactors entry ready), `gamedata enemy` with a stage's params filled in,
  `scripts/data-ls.ts` (the sources' files fetched or not; `--show`), the ZMDLogs detail's key shape
  (scripts/zmdlogs-shapes.ts) with the synthetic builder held to it.

**Decisions:** the lock keeps premerge's per-step tickets (a single ticket for a whole premerge would hold short jobs
longer) and lets older short jobs in between; a quick job's head start ages like the kinds'. A premerge pass is reused
only at the same clean tree (content, not commit), so docs-only changes still rerun the suites (docs are tested). Two
entries of one day are renumbered at the merge, not historical ties already on main. A buff's carrier at import
(builds point 3) changes every fixture: the backlog's point 4. missedCasts' trial over every step moves verdicts: the
accuracy list, with two leads the new tools found (8056's stretched strings at 62–68 s, Tower 24's BuffData upstream
unfetched).

**Checks:** identity against 36e4782, snapshots:update and premerge: in the round's summary.

**Dead ends:** none worth a docs/tried/ entry.
