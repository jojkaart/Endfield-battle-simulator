## 2026-12-05: Improvement round 50: one lock ticket, view-gated variants, coverage and the paperwork

Goal: friction round 50's agent A, on 180812b: the tools, the lock and the paperwork for seven reports and round 48's
backlog (27 points, 30 by the new weighting). Agent B took the views, records and data readers
(docs/journal/2026-12-05-13-round-50-agent-b-views-records-and-data-readers.md). Summary:
docs/friction-done/2026-12-05-round-50.md.

Done (A):
- `measure --with-smoke` and `--with-team-ab <ref>`: one lock ticket at one pinned code; `smoke --at`; `with-lock
  --status` names a redundant ticket.
- `measure --variant-patch <diff> --logs-moved-by <view>`: the view at both trees on the development logs before
  queueing (scripts/measure-gate.ts). None moved: it stops. At most three: outside the lock. Otherwise the moved logs
  and every hold-out.
- `cli-ab --script`, vitest-progress's TIMEOUT, pending-costs.json keyed by a hash for a hold-out, `lead-files
  --command` and the brief's paste line, `zmdlogs fixture`, a cached view's estimate and its guard, the hold-out
  classification sentence, `friction.ts size` weighting an engine state point as two.
- scripts/test-coverage.ts: each test file's functions through V8 precise coverage (vitest.coverage.config.ts,
  tests/helpers/coverage-setup.ts), read by `test-inputs --related --covered`. Cost measured first with `npm run
  bench`: CPU ×1.40, wall ×1.67, so it is a recorded run, not the default suite.
- The paperwork: docs/friction/2026-12-05-backlog-after-round-50.md (four points: `measure --enemy`'s hold-out count
  waiting on the owner, B's three), the outcomes, the reports moved, the roadmap line.

Decisions:
- `--logs-moved-by` never runs its view on a hold-out. The variant runs on every hold-out whatever the view said, so
  nothing selects or counts hold-outs by what a view saw.
- Coverage is a separate config, not a reporter on the default suite: V8's counters reset on each take, and the
  suite runs with isolate:false, so the setup file takes coverage per test file in its own hooks.
- The merge of main had one conflict, the zmdlogs SUBCOMMANDS line (B's `events`, A's `fixture`): both kept. The
  round-50-tools report point 2 suggests building that list from the directory.

Checks: `node scripts/identity.ts --base 180812b`: "Everything hashed is the same: a move" (0 of 100 development logs,
0 of 29 hold-outs; data the same). No engine change, so no team-ab. After main's merge (B's branch included), the final
snapshots:update rewrote no file ("No log's verdicts moved", every group unchanged) and the premerge at e4fceb0
passed every step (journal, typecheck, lint, test, logs, tools; 72 min with the lock's queue).

Problem: pending-costs.json's old commits still name hold-outs in their removed lines. Nothing refuses a `git diff`
over the file (the round-50-tools report point 1).
