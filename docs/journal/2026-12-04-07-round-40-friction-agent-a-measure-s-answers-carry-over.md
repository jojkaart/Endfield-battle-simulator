## 2026-12-04: Round 40 friction agent A: measure's answers carry over, refusals compared, the paperwork

Goal: improvement round 40's agent A (base a3b8288, no network): measure, the answer cache and scripts/, beside
agent B's CLI split; then the round's paperwork for both agents. The round's summary:
docs/friction-done/2026-12-04-round-40.md.

Done, one commit per point (each names its report point):
- **measure `--hits` a second pass** (487b393): plain jobs first, the moved development logs' hit rows after, so a
  base or plain tree measured without `--hits` comes from the answer cache; a queued run prints the cache's
  coverage at the code and the base.
- **The whiff and leave-out shares** (3ac5d4e): describing extras of the worker (WORKER_BLOB only); measure prints
  them per group, hold-outs as means and counts only (tests/holdout-blindness.test.ts lists both printers).
- **cli-ab `--allow-fail`, `--ignore-times`, `--ignore`** (73f1a61); **`tried.ts refresh --commits`** (7f458e6);
  **`edit.ts --status`** (0c7eef3).
- **test-inputs `--merge` / `--merges`** (0c7179d) and the source-scan tests keyed by the trees they scan (a6d2e5d):
  round 39's six merges ran 0, 147, 0, 0, 297, 297 files again; fixture-data now comes up in `--related` for a
  packages/logs change.
- **lead-families `defaults`** (699b951): a new module falls into its directory's family.
- **`#test-N` anchors** (0d54fbf): docs/in-game-tests.md's 120 test headings; check-links refuses a heading's slug
  where it carries its own id, names the nearest anchor, `--fix`.
- **The order probes' status-record side** (373580e): fc63's 84.13 s frame (a trigger's consumption, no kit
  `applies`) now counted; fc63 11 → 16 frames.

Decisions: no file under packages/ (B's this round), so no identity run of A's own: nothing it hashes could move.
The two agents' own round-40 reports are carried whole into docs/friction/2026-12-04-backlog-after-round-40.md (the
coordinator's call), A's point 2 and B's point 4 as one point (the probes' checks); B's cli-ab point is carried with
a note that A's `--allow-fail` may already close it. The coordinator's measure digest of `totals --parts` (the top
three parts per mixed or worse development log, hold-outs aggregate only) is the backlog's point 1, not built.

Problems: a kept answer predating a describing extra printed no line (`--fresh` needed to see the new ones: the new
backlog's point 2); `npx eslint` refuses scripts/probes/ (ignored), only typecheck-scratch checks a probe (point 6).

Checks after merging main (08dc5f7): the touched tests passed; snapshots:update "No log's verdicts moved" (every group unchanged, no file rewritten); premerge at the final commit (the handback says its result).
