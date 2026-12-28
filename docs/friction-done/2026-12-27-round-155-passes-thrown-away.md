# Friction: round 155, a suite's passes thrown away by an edit elsewhere (2026-12-27)

Task: the eight points of rounds 151, 152 and 154 and the paperwork. Branch worktree-agent-a324393245c43e77e, merged at fda47376. Two
points, the most costly first; together about 40 minutes, nearly all of it a second premerge.

## 1. An edit during a premerge throws away the suite's passes, those it can't touch too, without a word

- **What happened:** the first premerge failed on two test files of the `test` suite. I read that while its `logs` suite still ran, and
  edited those two files (tests/snapshot-file.test.ts, tests/commit-hunks.test.ts) at 18:20:35; the suite ended half a minute later,
  all 15 files passed, 941 s. The next premerge ran all 15 again, 1111 s, though `node scripts/test-inputs.ts --changed 3639ddc2
  0599d349 --why` names seven files whose inputs differ, none of them in tests/slow/. The edit was my mistake; nothing told me what it
  cost, and I found the cause only for this report.
- **Cause:** scripts/premerge.ts keeps a suite's passes only if `cleanTree()` is the same tree after the run as before (after `const
  seconds` in the step's run: `recordPass`, `recordFilePasses`, `takePartial`). Any uncommitted change drops every file's pass, and no
  line says so.
- **Suggestion:** judge it a file at a time, as lint:changed and smoke do: a passed file whose key on the disk after the run is the key
  it had before keeps its pass (test-inputs.ts `sameInputs`), the whole suite's pass still only at an unchanged tree. And one line
  where passes are dropped: how many, and the changed paths that did it. Not tried. A file changed and changed back during the run is
  the hole the other two have already.
- **Weight:** 1
- **Files:** scripts/premerge.ts (takePartial, filePassRecords), scripts/test-inputs.ts (sameInputs, inputKeys), tests/premerge.test.ts
- **Why it helps:** the `logs` suite is the longest wait of a round, and the moment a failure is read is the moment one mends it.

## 2. lint:changed says nothing of the tests that only start a script

- **What happened:** my first commit made scripts/usage.ts `printHelp` refuse an option a script's header doesn't name. lint:changed
  passed on it and on every commit after it. Two tests that started a script with a made-up option (`--dryrun`, `--not-a-flag`) and
  expected its own words failed 70 minutes later, in the premerge.
- **Cause:** a script calls `printHelp` in its module body, and lint:changed looks for the test files naming the changed declaration or a
  named function that calls it. It printed "1 test file(s) name a declaration …, 3 name a changed function's caller alone". `node
  scripts/test-inputs.ts --related scripts/usage.ts` lists 129 test files, both failing ones among them, but lint:changed's "still to
  run" list doesn't have them.
- **Suggestion:** where a changed function is called in the module body of scripts, say so in lint:changed's last lines, with their
  number and the one command there is for it, `node scripts/premerge.ts --only test`, as for a change that moves fights (restLines).
  Not the 129 names. Not tried.
- **Weight:** 1
- **Files:** scripts/lint-changed.ts (restLines), scripts/test-inputs.ts (callersOf, namedTestsOf), tests/lint-changed.test.ts
- **Why it helps:** a change to what every script shares is the one whose effect nobody sees in the diff.

## What worked well

- The reports named the function at fault each time, and a finished check waited in the last agent's scratch folder: the eight points
  took an hour.
- `test-inputs.ts --changed <a> <b> --why` answered in seconds what had run again for nothing.

## Outcome (round 157)

- 1 (An edit during a premerge throws away the suite's passes, those it can't touch too, without a word): done (4da080e7): a passed file whose own inputs weren't written since the suite started keeps its pass, and one line says how many were dropped and by which paths. Beyond the suggestion: a path written during the run and put back drops its files' passes too, by its time on the disk. Not seen: an untracked file made and deleted during the run, and an edit put back in a run that was killed.
- 2 (lint:changed says nothing of the tests that only start a script): done (6b90ee49): its last lines name the functions that scripts call as they start and `premerge --only test`; probes aren't counted, nor a function only one script calls, which its own tests cover.
