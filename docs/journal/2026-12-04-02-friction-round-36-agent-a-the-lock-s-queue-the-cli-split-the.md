## 2026-12-04: Friction round 36, agent A: the lock's queue, the CLI split, the round's paperwork

Goal: agent A's half of friction round 36 (base b5f93e4, beside agent B:
docs/journal/2026-12-04-01-friction-round-36-agent-b-log-check-readers-and-placement.md), and the round's paperwork
after B's merge. Six reports and round 35's backlog, 20 numbered points, plus the lead's theme: the lock's queue.
None of it may move a number.

Done (the round summary: docs/friction-done/2026-12-04-round-36.md):

- **The lock's queue.** `with-lock --history 24 --by-kind` first: 1585 min of waits, premerge's vitest 412 min and
  the snapshots suites 310 min the largest, team-ab 72 min of wait for a 3-min run. scripts/test-inputs.ts keys each
  test file by its inputs (imports name by name through the barrels, folder and file literals, the shared configs);
  premerge runs only the files whose key changed since a pass, snapshots:update puts back a kept run with the same
  inputs (`--fresh`), `merge --tests` records its passes. team-ab's seeds take a short slot for one or two teams; a
  stacked measure says `--split commits` at queue time; `--several-targets` reuses a kept measure; `with-lock
  --status` names a measure ticket's commits.
- **The CLI split.** scripts/zmdlogs-move.ts moves one view (usage where it stood, its own options, helpers, imports,
  index, the views family; `--help` byte for byte, tsc, eslint); 22 views moved, each checked with cli-ab at the
  commit before. zmdlogs.ts 985 → 417 lines.
- `hits --against` prints the replay-only landings a reading moved (6271's two); `measure --explain-worse`, one
  digest per worse or mixed log; lead-status lists the tests citing a lead; the lead-files families are data
  (docs/lead-families.json).
- The paperwork for both agents: docs/friction/2026-12-04-backlog-after-round-36.md (point 1's rest, B's two measure
  points, B's three readings on the accuracy list, Tower 19's shield stacks dropped: fixed in round 38).

Decisions: the By-stage labels (the round-35-tools report point 2) closed as is: 2.2 s, a stale stage already fails
tests/accuracy.test.ts. Per-file reuse helps docs-only and narrow branches (31 of 288 files), not a merge where both
sides changed core code (round 38's four merges: 277 of 277): the lead's merges are the lever, so the "For the lead"
lines ask for one batch merge and one merge of main per agent, at its end.

Dead ends: the move tool's first runs copied consts declared after a branch or shadowed inside it (screen) and named
a module after an import (census); each was caught by the tool's own help and lint check, fixed in the tool, and the
move made again. cli-ab can't compare two refusals or a view printing its run time (my friction report).

Checks: `node scripts/identity.ts --base b5f93e4`: a move (0 of 100 development logs, hold-outs 0 of 29, a count).
After the merge of main (098b5d4): snapshots:update and premerge, results in the hand-back.
