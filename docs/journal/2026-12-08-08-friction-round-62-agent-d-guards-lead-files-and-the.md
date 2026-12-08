## 2026-12-08: Friction round 62 agent D: guards, lead-files and the paperwork

Goal: eight tooling points on the bash guard, lead-files and the
paperwork's tools, behaviour-preserving (base 75a0885), then the round's
paperwork for all four agents.

- **The guard's copy** (the round-60-test-reach report point 4): the
  hook runs the main checkout's scripts/bash-guard.ts; `--check` and
  `--check-file` now say on stderr which copy judged (guardCopy), and
  the header says how to try an edited guard from a worktree.
- **Kept-records views** (the round-61-arcane report point 3): the
  guard asks the view module's own `replays` for the logs it would
  still replay (viewLogsLeft), as the CLI does, so `resources|decisions|
  gates --all --kept-from <ref>` runs in the foreground; viewlock.ts
  viewLockKind takes that count (`left`).
- **`git merge` with its diffstat** (the round-61-teams report point
  5): refused unless `--no-stat` (`-n`), `--abort`, `--continue` or
  `--quit`; setup-worktree's note says `--no-stat --ff-only`.
- **Files lines** (the round-60-lock-team-ab-rules report point 2):
  `lead-files --files-line "<line>"` and `friction.ts size --files`
  flag a missing path, a package named alone, and a mixed-case name its
  file never mentions while another file declares it.
- **`--record`'s writers** (the round-60-records-paperwork report point
  1): a state field's assignments in timeline/ and packages/logs/src
  come first, STATE_KEY's rule lines left out.
- **windowOf** (the round-60-records-paperwork report point 2):
  statekey.ts windowKeyPart (the comboWindow rule's own map) and
  tests/helpers/state.ts windowOf; kit-arclight compares a window
  through it, so a new record field on the window breaks no exact test.
- **carry's From flags** (the round-60-records-paperwork report point
  3): a From entry naming docs/friction/ or a parenthesis that reads as
  history is printed on stderr before outcomes misreads it.
- **One definition of "an icon up"** (the round-60-measure-records
  report point 2): combo-order's `--fresh` counts through gatesview.ts
  pressIcons, the engine's iconQueue, as the kept rows do; on 4bfc, 79cc
  and 1d91 `--fresh` and the kept rows agree (79 presses, 26 with an
  older icon up), where the old `--fresh` gave 82 and 21.

Checks: `node scripts/identity.ts --base 75a0885` said "Everything
hashed is the same: a move"; smoke passed once friction.test's fake
stopped naming a packages/ folder (the source-scan registry took it for
a scan, ecfda8a); the named related test files passed. After merging main (A, B and C):
the final `npm run snapshots:update` changed no file ("No log's verdicts
moved"), and premerge passed (1669 s).

Paperwork: the eight processed reports (seven and round 60's backlog)
moved to docs/friction-done/ with their outcomes; every point done but
two, carried in docs/friction/2026-12-08-backlog-after-round-62.md:
`measure --enemy`'s hold-out count (the owner's decision) and A's
queue-time estimates of a totals-routed variant. measure's offsetLines
keeps its positional arguments (scripts/snapshots.ts calls it), noted
in the outcome, not carried. The round summary is
docs/friction-done/2026-12-08-round-62.md; the round's three reports of
A, B and C stay in docs/friction/ for the next round. The tests.md
counters table now says the two counts share one definition.

The CLAUDE.md lines are in docs/for-the-lead/round-62-d.md.
