## 2026-12-19: Friction round 72: the paperwork

Goal: docs/friction/README.md step 5 for round 72 (base 1f85bb17, main after the merges at a24e86c3).

- The new backlog, docs/friction/2026-12-19-backlog-after-round-72.md: none of the processed reports' points carried
  (all 29 done), one new point from the lead's merge: `npm run merge -- --tests` crashed ("Cannot read properties of
  undefined (reading 'slice')") because scripts/merge.ts SAVED_TESTS and the merge-tests job's run record
  (scripts/runstate.ts, `scratch/runs/<job>.json`) are one path. Round 71's parked list, Declined section and
  accuracy list carried as they were (`friction.ts carry … none --lists`).
- The outcomes of round 71's seven reports and its backlog, drafted by `friction.ts outcomes --agents`, edited (the
  four reports' lint:changed timeout theme and the two reports' side-lane theme named once each; each agent's
  limit pointed at its round-72 report), appended by `outcomes --apply`, and the reports moved to
  docs/friction-done/ with the roadmap's friction line pointing at the new backlog (`friction.ts move-links`).
- The summary: docs/friction-done/2026-12-19-round-72.md.

No code changed; snapshots:update was not needed (`premerge --preflight`). The four round-72 reports stay in
docs/friction/ for the next round.
