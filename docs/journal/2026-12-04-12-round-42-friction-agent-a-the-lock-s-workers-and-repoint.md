## 2026-12-04: Round 42 friction agent A: the lock's workers and repoint, record summary, probes checked

**Goal.** Friction round 42, agent A ("tools", base 3abe499, beside agent B): the lock queue (the round-41-si-record
report point 2, the round-41-tangtang report point 1, the round-41-several-targets report point 5), every recorded
burst at once (the round-41-si-record report point 1), the probes' help and checks (the round-41-several-targets
report point 3, the backlog-after-round-40 point 6), measure's digests (backlog points 1, 2), cli-ab, zmdlogs-move
and identity (backlog points 3–5), and the round's paperwork. Nothing could move a number.

**Done.**
- **The lock** (testlock.ts, with-lock.ts, measure.ts). `with-lock --workers <n>`: a job of n threads is a single
  job weighing n of the three single slots (weightOf, singlesToEnd), so single jobs run on the cores left. A holder
  past its expected time reads "overdue by m min" in `--status` and the heartbeat, and its waiters say their
  estimate is a floor. `npm run measure -- --repoint [<pid>]` writes a `.repoint` file beside this worktree's
  waiting measure ticket; the waiter takes it before it may go, so the run reads a new snapshot from the same place
  in the queue (refused once started, for `--at` / `--live`, or a `--split` after HEAD moved).
- **measure.** `--explain-worse` names the top three counted parts per worse or mixed development log, each with its
  value before (the worker's part rows carry the logged value). Answers name their describing extras
  (WORKER_EXTRAS), and a kept answer without one prints "N of M answers predate …: --fresh". The plain run's
  decisions carry `ORDER:meets` / `ORDER:tiered` (scripts/order-meets.ts), so an order rule's variant runs with
  `--only-decided ORDER:tiered`.
- **`zmdlogs record --summary` / `--json`** over fixtures or `--all` (recordview.ts recordRows), development logs
  only.
- **Probes.** Every one of the 136 answers `--help` from its header before any work, and tsconfig.json and
  eslint.config.js now cover scripts/probes/**. tests/script-help.test.ts checks them, and lint:changed runs the
  typecheck when a probe changed.
- **zmdlogs-move.ts / split-module.ts** refuse to write over files that differ from HEAD (`--dirty`). identity
  prints the changed engine sources' `test-inputs --related` line after "the same". cli-ab's `--allow-fail` (round
  40) already compared a refusal, so the backlog-after-round-40 point 3 is closed as already so, with the output.
- **Paperwork.** The outcomes, the reports in docs/friction-done/ with docs/friction-done/2026-12-04-round-42.md,
  and docs/friction/2026-12-04-backlog-after-round-42.md. The backlog has no numbered point; two accuracy entries
  come from agent B's held-back parts.

**Checks.** `identity.ts --base 3abe499`: "Everything hashed is the same" (0 of 100 development logs, 0 of 29
hold-outs, a count). The related test files and lint:changed pass. The final snapshots:update and premerge after
the merge of main are in the hand-back.

**Decisions.**
- ORDER:meets alone reached 16 of 20 sampled logs, which would hardly narrow a run. The tiered count (a consumption
  or forced reaction at the meeting frame, the orders that can change a value) reached 10 of 20, so it is the one
  the docs name.
- A kept answer without the ORDER detail counts as reached: it is never silently left out.
- The probes' lint block relaxes five rules their style uses (non-null assertions, `any`, unused expressions,
  useless assignments, loss of precision) instead of rewriting them, because a probe may change only its `--help`
  and its types. eslint.config.js is no agent's file; the commit names it.

**Dead ends.**
- The first related-tests run had logcasts-landings time out at load 9; it passed alone in 115 s.
- holdout-blindness and landing-value-readers each needed a new export listed (engineSourcesLine; recordRows's
  landing value, labelled as the landing's own).
