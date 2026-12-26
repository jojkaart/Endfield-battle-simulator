## 2026-12-24: Round 112: the review's text and small tools

Goal: share 2 of [the backlog after round 110](../friction-done/2026-12-24-backlog-after-round-110.md), themes 8 to 17, the
smallest change for each cause.

Done, a commit each; the backlog has a line under every theme. The one new tool is `scripts/faults.ts`: a file of faults
in edit.ts's format, each put alone into a copy of the working tree, the named tests run, and "noticed by n", "NOTHING
FAILS" or "THE TESTS COULDN'T RUN". Everything else is a refusal, a header line or a rule in docs/review.md.

It was used on this round's own changes and found two gaps in tests I had just written: nothing failed when edit.ts took
the line break of a deleted line's end, nor when friction.ts named an agent's first snapshots run instead of the last.
Both have a test now. A third, `summary` not handing its records on, has none: it was tried on round 110's branches.

Decisions:

- faults.ts applies a fault with edit.ts's own `applyEdits`, not lean-break.ts's `brokenAt`: that one reads a text of
  digits as a line's number, and knows no `all`. It runs the tests once without a fault first, since a test that fails
  anyway would "notice" everything, and stops a run after four times that and a minute.
- A fault only the typecheck would refuse still runs: a typecheck a fault would cost more than the tests.
- Theme 15 asked for the commands' options to be imported. Tried, and lint:changed still didn't pick the test, because it
  goes by declared names and a command is a default export. One `// scans:` line does it.
- An old entry's dead link is a note only where the entry had the link before the branch, so a mistyped link in a new entry
  still fails.
- The snapshots' runs file had no commit, only a worktree's name, and a merged branch's name often isn't its worktree's. It
  records the commit from now on, so older rounds read "no full run recorded".

The code review found three faults, fixed with a test for the first two: faults.ts said "NOTHING FAILS" of a named test
file that never ran (vitest ends with 0 when any other file passes), commit-hunks applied `--edits a b --edits c` as a, c,
b, and a looping script that a test had started outlived the time limit, which now kills instead of asking.
