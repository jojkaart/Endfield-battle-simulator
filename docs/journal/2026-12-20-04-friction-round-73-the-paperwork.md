## 2026-12-20: Friction round 73: the paperwork

Goal: friction round 73's paperwork (docs/friction/README.md step 5), after the three agents' branches merged into
main (9e983351, the CLAUDE.md proposals applied in ecddac18). Base of the round: fbc28f03.

- **The new backlog**, docs/friction/2026-12-20-backlog-after-round-73.md: no numbered point. All 12 of the round's
  points (round 72's four reports and its backlog's one) were done; `friction.ts carry … none --lists` carried the
  parked list, the Declined section and the accuracy list unchanged, no report having brought a parked entry back.
- **The old backlog's point 1** got its "Closed by" line here (agent B's 0dc650a3 and 62905396: merge's saved test
  list at scratch/merge/saved-tests.json), since the round's agents don't edit the reports.
- **The outcomes**: `friction.ts outcomes --agents` drafted all 12 as done; each line edited to say what was built,
  and two decisions named: test-times' premerge records before the label fix count only as whole runs, which drops
  premerge's own narrowed runs of that time too (A), and tests/policy-checks.test.ts stays whole at a 26.4 s median
  (C). Applied with `outcomes --apply`, the five reports moved to docs/friction-done/.
- **The summary**, docs/friction-done/2026-12-20-round-73.md, and the roadmap's friction line pointing at the new
  backlog.
- **Problem**: the brief carried no final-checks line per agent, and the agents' worktrees were gone, so the
  summary's "How behaviour was checked" is pieced together from their journals and round-73 reports (A's and C's
  premerge reuse counts, B's preflight line), which the README's step 5 says it shouldn't be. No snapshots:update ran
  here: a docs-only change, and every agent's check said none was due.
