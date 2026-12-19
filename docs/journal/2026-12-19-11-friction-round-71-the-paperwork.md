## 2026-12-19: Friction round 71: the paperwork

Goal: friction round 71's paperwork (docs/friction/README.md step 5), on main after every branch merged (6afd70ca;
the round's base d7384bdd).

Done:
- Outcomes of the nine processed reports (round 70's seven, the owner's Si-Mimino-Rossi-Endmin team report, round
  70's backlog), drafted by `friction.ts outcomes --agents` and appended by `outcomes --apply`: 44 points, all done.
  The drafts missed four of B's commits' points (63d2e05b, 9bdc84e5, ee676a15 name "the round-70-tests-reach report",
  the slug without its `-lock`) and named agent E's commits "no agent's merge" (its merge's subject reads "Merge round
  71 agent E: …"); both filled by hand.
- The new backlog, docs/friction/2026-12-19-backlog-after-round-71.md: no numbered points; round 70's parked list,
  Declined section and accuracy list carried as they were (`carry none --lists`).
- The summary, docs/friction-done/2026-12-19-round-71.md; the reports moved; the roadmap's friction line.
- docs/open-problems.md "Known model errors found by round 71": Laevatain's teammate chain doubled after her ultimate
  takes control (C's tests/teammate-invariants.test.ts KNOWN_DOUBLED, antal-focus and gilberta-gravity-field) and the
  Estella example list failing the example checks at 300 s (D; a 15 s guard on rule 10, −0.3%), each with its fix
  and what it moves.

Decisions: the round-70-friction-docs point 1's second half (lint:changed's log-reach line naming the files that
reach the pending logs' check), which agent A left as B's file, was not carried: lint-changed.ts logReachLine has
named the first four reaching files since 2301e09f (round 70), and `node scripts/test-inputs.ts --log-reach --since
d7384bdd` prints them by file. The two model errors are accuracy items for a round that may move examples, so
open-problems holds them, not the backlog; C's and D's round-71 reports (points 3 and 1) ask for the tooling around
them. E's Hard 11 break phase worsened those fights' unaided numbers (the simulation never breaks the bar there); E's
report point 1 has the next step.

Final snapshots:update: "No log's verdicts moved", every group unchanged, no file changed (it ran the pending logs'
step, since no kept run covered main's inputs at 6afd70ca: 4 files, 322 tests).
