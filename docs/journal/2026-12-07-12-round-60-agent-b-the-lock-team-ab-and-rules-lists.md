## 2026-12-07: Round 60 agent B: the lock, team-ab and rules lists

Goal: friction round 60's theme of comparing teams and rules lists and of jobs at fixed code (base b4e3b2b).

Done, a commit each:
- team-ab: identity and seeds in one short ticket for the default teams (the round-59-combo-windows report point 2),
  and a paired change ± se row per start plus the objective across starts (the round-59-rule-driver report point 1),
  from `efsim rules --per-seed`; a base without that option gets no paired rows, said on stderr.
- with-lock `--at`: the command's files checked at queue time: a git-ignored one copied into the copy, one the commit
  lacks refused before the queue, one that differs said, an absolute script path refused (the round-59-rule-driver
  report point 2 and the round-59-cooldowns report point 5, one fix).
- `efsim simulate|repair <ref>:<path>`: a scenario at a commit, its builds from the same commit under
  scratch/at-files/ (the round-57-teams report point 6).
- Fixed-shape rules lists for tests, tests/helpers/rule-lists.ts (the round-57-teams report point 5).
- The searches' `--out` and `efsim rules --format` in the examples' form; the guided search flags a never-fired rule
  and leaves it out of `--out` when every run is the same without it; a round's estimate on stderr (the
  round-57-teams report point 2).
- `efsim rules <scenario> <a> <b>…` (or a folder, `--priorities`): several lists on common seeds and both starts in
  one table, with the engine's rulesFight (the round-57-teams report point 1).

Decisions: the per-seed numbers go through a prose line, not a JSON output, to keep the change small; my own report's
point 1 asks for `efsim rules --json`. Point 1's third suggestion (single-threaded jobs of minutes in the side lane)
is left: `--kind short` already is that lane, and changing which kinds share it is a scheduling decision of its own.

Checks: identity against b4e3b2b the same (0 of 100 development logs, 0 of 29 hold-outs), team-ab unchanged,
snapshots:update "No log's verdicts moved", nothing written. CLAUDE.md lines: docs/for-the-lead/round-60-b.md.
