# Improvement round 40, agent A (2026-12-04)

Task: friction round 40, agent A: measure's answer cache across jobs, the whiff and leave-out shares, tried.ts
refresh, cli-ab, test reuse across a merge, lead-files' default families, fixture-data, edit.ts after a restart,
check-links' anchors and the batch-order probe; then the round's paperwork. Branch of the worktree agent-a3b99dd….

## 1. A kept answer from before a describing extra reads as "nothing to say"

- **What happened:** after adding the whiff and leave-out shares to measure-worker.ts (a describing extra: no
  ANSWER_FORMAT bump, WORKER_BLOB updated), `npm run measure -- --logs 9d9b --variant fight-opening=damage` printed
  neither line: every answer was kept from earlier runs, which carry no `whiff` or `leftOut` field, and the printers
  skip a missing field the same way as an empty one. I spent about ten minutes reading the printers for a bug before
  re-running with `--fresh`.
- **Cause:** a kept answer doesn't say which extras its worker computed, so a printer can't tell "computed, none" from
  "not computed".
- **Suggestion:** the answer records its worker's WORKER_BLOB (or the list of extras it has); a printer whose field is
  absent from kept answers prints one line, "n answers predate <extra>: --fresh for it", instead of nothing.
- **Files:** scripts/measure-worker.ts, scripts/answer-cache.ts, scripts/measure.ts.
- **Why it helps:** every describing extra (whiff, leftOut, the next one) is checked once by the agent who adds it; a
  silent line looks like a bug in the new code.

## 2. The order probes run outside lint

- **What happened:** `npx eslint scripts/probes/order/` refused with "all of the files matching the glob pattern are
  ignored"; only `node scripts/typecheck-scratch.ts` checks a probe, which I found by trying.
- **Cause:** eslint.config's ignores cover scripts/probes/, and nothing in CLAUDE.md or scripts/probes/README.md says
  which check a probe gets.
- **Suggestion:** scripts/probes/README.md's header: "a probe is typechecked by `node scripts/typecheck-scratch.ts
  <file>`, not linted"; or lint:changed runs typecheck-scratch on a changed probe.
- **Files:** scripts/probes/README.md, scripts/lint-changed.ts.
- **Why it helps:** a probe edit gets its check without a refused command first.

## What worked well

- `measure --logs <id>` answered at once outside the lock, the base read from the answer cache every time.
- `node scripts/edit.ts <file>`: every multi-block change (TypeScript with backticks included) applied or refused
  whole, and `--status` (this round's) answered which ones a summary-continued session had applied.
- `npm run -s efsim -- zmdlogs statuses fc63 --inflictions` showed the probe's missed frame and the record that names
  the consumer in one call.

## Outcome (round 40)

- 1 (A kept answer from before a describing extra reads as "nothing to say"): carried (2026-12-04-backlog-after-round-40.md point 2)
- 2 (The order probes run outside lint): carried (2026-12-04-backlog-after-round-40.md point 6)
