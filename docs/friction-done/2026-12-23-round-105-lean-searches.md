# Round 105: the rule searches on the lean core (2026-12-23)

Task: step 2 of the lean core's stage 3; branch
worktree-agent-ad74920888c49e211. The most costly points come first.

## 1. Nothing tells whether a number is tested

- **What happened:** the review put 11 faults into the searches at once, and
  53 of 53 tests passed. I had run those tests and taken them for a check. The
  faults were of the kind a move makes: another first seed, a check that never
  runs, a word swapped.
- **Cause:** the searches' tests compared shapes (how many rows, which kind of
  edit), since a search took minutes on the old engine.
- **Suggestion:** a small script like the one I used at the end: a file of
  faults (name, file, old text, new text), each put in alone, the named tests
  run, the file restored, and a line per fault with the tests that fail or
  "NOTHING FAILS". It runs in a copy (at-commit.ts), not in the tree. An author
  then does it before the review, and the review can ask for it.
- **Files:** scripts/edit.ts, scripts/at-commit.ts
- **Weight:** 2
- **Why it helps:** a review shouldn't be the first to notice it.

## 2. Every copy of the tree builds the lean core again

- **What happened:** `with-lock --at HEAD`, `at-commit.ts` and verify-at each
  make a new copy, and the first fight there waits for cargo, some 40 s, under
  the lock and inside the time I was measuring. The CPU seconds of
  `gear-loop` had to be quoted "one build among them".
- **Cause:** builtCore keeps its builds by the hash of core/'s files, but in
  the checkout's own node_modules/.cache/efsim/lean/, which a new copy has
  empty.
- **Suggestion:** keep the finished .wasm files (not cargo's target folder) in
  the main checkout's cache, where every worktree and copy finds them.
- **Files:** packages/lean/src/build.ts
- **Weight:** 1
- **Why it helps:** every job of every round pays it.

## 3. A locked job doesn't say what it cost

- **What happened:** the round's question was CPU, old against new.
  with-lock's last line has the exit code alone, so `gear-loop` ran a second
  time, inside a script that measures it.
- **Suggestion:** wall seconds and CPU seconds (user and system, children
  included) on with-lock's EFSIM-DONE line.
- **Files:** scripts/with-lock.ts
- **Weight:** 1

## 4. A probe that runs at an older base breaks on its imports

- **What happened:** `rule-runs.ts --base <ref>` runs this tree's script on
  that commit's packages. I had made it import a class the base's CLI doesn't
  have, and found out from the coordinator's question, not from a test.
- **Suggestion:** lint:changed, for a changed probe that takes `--base`:
  typecheck it in a copy of the merge base.
- **Files:** scripts/lint-changed.ts, scripts/probes/planning/rule-runs.ts
- **Weight:** 1

## Outcome (round 110)

- 1 (Nothing tells whether a number is tested): in the backlog (2026-12-24-backlog-after-round-110.md point 9, share 2)
- 2 (Every copy of the tree builds the lean core again): in the backlog (2026-12-24-backlog-after-round-110.md point 1, share 1)
- 3 (A locked job doesn't say what it cost): done (10164e5d): agent A: with-lock ends with the job's seconds and CPU seconds
- 4 (A probe that runs at an older base breaks on its imports): closed: fixed in f64422d5; once (hit by one report, and a fix costs more)
