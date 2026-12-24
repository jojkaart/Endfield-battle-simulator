# Round 107: the diagnosis on the lean core (2026-12-23)

Task: step 3 of the lean core's stage 3; branch
worktree-agent-a01a878708823fb3f. The most costly points come first.

## 1. An option taken from a command leaves its callers behind

- **What happened:** `diagnose` lost `--workers`. The typecheck, the lint and
  every test lint:changed chose passed, and the code had gone to review, when a
  search by hand found that `scripts/profile.ts --alloc` still added
  `--workers 1` to a `diagnose` command, which would then have been refused.
- **Cause:** a test holds profile.ts's list (`POOL_COMMANDS`) to the commands,
  and it was red. It reads each command's file by a path built from the list, so
  nothing that chooses tests by imports or names knew of it: premerge would have
  been the first to run it.
- **Suggestion:** have the test import the commands (packages/cli
  commands/index.ts) and look at their options instead of reading their text,
  so that `vitest related` and lint:changed find it.
- **Files:** tests/profile.test.ts
- **Weight:** 1
- **Why it helps:** the later steps of stages 3 and 4 delete more such options.

## 2. The proof against the old code needs the old code

- **What happened:** the old engine's tables had to be deleted in the commit
  that proves the new ones equal. I saved 104 of its diagnoses to a file in
  scratch/ first and compared with that afterwards, at every later change.
- **Cause:** a comparison of two trees exists for a command's text
  (cli-ab.ts), not for the numbers of a function, each beside the other with a
  tolerance and the known differences counted apart.
- **Suggestion:** say it in docs/review.md as the way to do a replacement: save
  the old answers as JSON lines before the deletion, with the inputs in each
  line, and keep the comparing script until the review is over. Step 4 needs it
  again for contribution.
- **Files:** docs/review.md
- **Weight:** 1
- **Why it helps:** the reviewer can run the proof as well, and nobody keeps old
  code alive for it.

## 3. The slow lean tests are eleven minutes nobody expects

- **What happened:** the four files tests/slow/lean-*.test.ts took 670 s. A
  foreground call ended at its 600 s limit, and until they were done I couldn't
  change the code they read.
- **Cause:** lean-mutations.test.ts plays each made-up fight again for every
  number in it, and grows with every test added to the five files it imports.
- **Suggestion:** have lint:changed name these files with their usual minutes
  (scripts/test-times.ts knows them) when packages/lean/ changes, and look at
  splitting the mutations by the test file their fights come from.
- **Files:** scripts/lint-changed.ts, tests/slow/lean-mutations.test.ts
- **Weight:** 2
- **Why it helps:** every round on the core runs them.

## Outcome (round 110)

- 1 (An option taken from a command leaves its callers behind): in the backlog (2026-12-24-backlog-after-round-110.md point 15, share 2)
- 2 (The proof against the old code needs the old code): in the backlog (2026-12-24-backlog-after-round-110.md point 8, share 2)
- 3 (The slow lean tests are eleven minutes nobody expects): done but the minutes (8738e2c0): agent B: lint:changed names these files at its end as not run, with their command; their eleven minutes aren't said
