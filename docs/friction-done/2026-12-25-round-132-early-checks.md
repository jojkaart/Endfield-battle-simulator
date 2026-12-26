# Round 132: what a change breaks, found early (2026-12-25)

Task: seven points of three reports with one theme, what a change breaks shows only in premerge, one failure at a
time. Branch: worktree-agent-a965fc444bf789051, base 21df2d4a, tested at aa5491a2, merged. The first point was found
only while writing this, in the round's own logs; the round should have found it.

## 1. A commit of docs alone makes 88 test files run again, the core's mutations among them

- **What happened:** my journal commit (26225b04, eight files, all under docs/) sent lint:changed through the 13 lean
  test files it had passed minutes before: 124 s for a commit of text. The whole price: `node scripts/test-inputs.ts
  --changed 48ae2aff 26225b04 --why` names 88 of 448 test files, each of them for `folder docs`, the lean tests for
  nothing else. By premerge's last times they are 2,018 s of file time, 733 of them tests/slow/lean-mutations.test.ts,
  which alone was as long as my last premerge's whole logs suite (734 s).
  It also takes back part of what this round built: the early `premerge --only test,logs` runs once the behaviour is
  final, the journal entry comes after it, and then the premerge runs these 88 again, passes or not.
- **Cause:** a test file's key holds a folder its import closure names in a string, and two modules name docs/ for
  nearly everyone. (a) packages/cli/src/commands/assumptions.ts reads one file, "../../../../docs/design/assumptions.md";
  test-inputs.ts `foldersOf` takes one named file for that file only where the string starts with "docs/", so it takes
  this one for the whole folder. (b) Every lean test comes to scripts/check-links.ts by lean-kits.ts, lean.ts,
  at-commit.ts and edit.ts (`node scripts/test-inputs.ts --chain tests/lean-acting.test.ts scripts/check-links.ts`),
  and edit.ts wants only `damagedText` from it, which looks at a text and reads no file.
- **Suggestion:** both, since either alone leaves the lean tests in. (a) `foldersOf` drops leading "../" before it asks
  whether one file is named. (b) `damagedText` moves to a module without a path in it, which edit.ts imports
  (`node scripts/split-module.ts scripts/check-links.ts --to damaged-text.ts=damagedText,DamagedLine`; its dry run
  goes through, without the type it refuses a cycle). Tried on the import graph in memory, no file changed: now 88
  files and 2,018 s; (a) alone 77 and 1,778; (b) alone 87 and 2,003; both 49 and 277, no lean test among them. A test
  that holds it: a commit that changes docs/journal.md alone reaches no tests/lean-*.test.ts.
- **Files:** scripts/test-inputs.ts, scripts/check-links.ts, scripts/edit.ts, tests/test-inputs.test.ts
- **Why it helps:** nearly every branch ends with a commit of docs. Risk of (a): a file that builds a path from such a
  string by adding to it; the rule for "docs/x.md" has the same one.

Closed by round 132, 03838036: both, for docs/ alone; an example, which names other files, is always its folder now (six
tests had kept a pass past a changed build).

## 2. Which files failed in past premerges is kept nowhere

- **What happened:** the brief asked whether the round's change would have shown the failures the reports name.
  efsim-premerge-steps.jsonl beside the test lock says that a suite failed, not in which files. I took the files that
  ran and left no pass, from three records joined by time, with two scratch scripts (30 and 60 lines). For some runs
  that gives files that may only not have been reached or kept, so I read the causes in the commits by hand. The numbers
  in the journal (12 files in eight red runs) rest on that, and the scripts go with the worktree.
- **Cause:** `StepRun` has `timeouts`, a count, and no names; the reporter knows them and prints them to a log in
  scratch/.
- **Suggestion:** `StepRun.failed`: the failed files' names, written where the step is recorded. No view for it: a
  line of `jq` reads it. The next review of what premerge catches late then counts instead of guessing.
- **Files:** scripts/premerge.ts, tests/premerge.test.ts
- **Why it helps:** rounds 124, 128, 129 and 132 all argued about which failures come late, each from its own few.

Closed by round 132, 77eb54ff: `StepRun.failed`, printed by `friction.ts summary`'s checks line.

## 3. The made-up kits' count says nothing of what a mode is there to try

- **What happened:** I wrote into docs/design/lean-core.md that the made-up fights try channels, since round 129's fault
  was one. No kit had any; the reviewer found it by reading the generator. The run's own line couldn't have told me:
  for `--paths`, 1,000 fights, it reads "attacks 35708, battle skills 6523, combos 2128, ultimates 2120, control taken
  back 0, Staggers 200" and then eight kinds of damage, each 0.
- **Cause:** scripts/lean-random.ts `hadWords` prints one list for every mode, made for the damage modes. What
  `--paths` is about (jumps taken, casts begun or held in a stop, channels) isn't counted.
- **Suggestion:** each mode counts its own things, a thing that never came up printed as such, and
  tests/lean-made-up-fights.test.ts asks that none of its mode's is 0. Not tried.
- **Files:** scripts/lean-random.ts, scripts/lean-made-up-paths.ts, scripts/lean-made-up-control.ts, tests/lean-made-up-fights.test.ts
- **Why it helps:** "1,000 fights, equal" is only worth what the fights had in them; a generator that stops making
  something would stay green.

Closed by round 132, 791327ec, more simply: every mode's line counts the presses with a jump, a channel and a stop, and
the test asks it of `--paths`.

## What worked well

- `verify-at <ref> --test`: the new test fails at the commit round 129 had to undo and passes at its fix, in a minute
  each. That is the best proof such a test can have.
- `test-inputs --changed <a> <b> --why`: point 1's cause in one call, once I asked.
- The code review found what my own tests couldn't: that lint:changed's last line said nothing for a kit alone.
- `npm run merge -- --resolve` for the journal's conflict: seconds, nothing by hand.
- One premerge, passed at the first try.

## Outcome (round 133)

- 1 (A commit of docs alone makes 88 test files run again, the core's mutations among them): done by round 132, 03838036
- 2 (Which files failed in past premerges is kept nowhere): done by round 132, 77eb54ff
- 3 (The made-up kits' count says nothing of what a mode is there to try): done by round 132, 791327ec
