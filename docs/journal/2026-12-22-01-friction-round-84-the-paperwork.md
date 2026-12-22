## 2026-12-22: Friction round 84: the paperwork

Goal: round 84's paperwork (docs/friction/README.md step 5), from main at d1a7307e, after its four branches (base
bc557a4d) had merged.

- **The new backlog**, docs/friction/2026-12-22-backlog-after-round-84.md. Round 84 read 69 points (rounds 73 to 81;
  round 73's backlog had none): the commits and the four journal entries name 44, all done whole. Each of the other 25
  was checked in the code at d1a7307e: one was done before the round (the owner's gear scenario, committed by round 76),
  24 still hold and are carried as 20 points, where several reports ask for one text (the speed rules, two doc
  comments, two lines for the lead).
- **Brought back from the parked list**: round 5's "Status and Stagger modifiers identified by their `source` text",
  which round 75's contribution report hit again. Nothing newly parked: every carried point is a first carry.
- **The accuracy list had stale entries**: the Si boss's revival was modelled in round 47 (44c69e39) and is dropped;
  the staged rule search (round 81), a cut tail's own actions and one rule for what a jump skips (both round 55) now say
  what was built and what is left. Nothing in the paperwork checks that list against the code; an accuracy round that
  works on an entry should close it there.
- **The outcomes, the summary** (docs/friction-done/2026-12-22-round-84.md) and the move of the nineteen files to
  docs/friction-done/; the roadmap's friction line points at the new backlog.
- **Problem**: the brief had no final-checks lines, as in round 73, and the agents' worktrees were gone. The suites'
  results per commit are in premerge's step records (efsim-premerge-steps.jsonl beside the test lock, in the git
  folder), which filled the summary; whether agent C ran snapshots:update is in no record.
- **The next round** has 56 points (80 weighted): the backlog and the reports of rounds 82, 83, 84 (A
  to D) and 87. That is two rounds of up to four agents: the tools first (guard and lint, the lock and test-inputs, the
  rules tools, small views and docs), then the engine, the log replay and kits, once nothing else is changing them.

Documentation only: no code changed and no snapshots:update was needed.
