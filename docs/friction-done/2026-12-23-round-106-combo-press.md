# Round 106: a combo press uses its icon up (2026-12-23)

Task: the reviewed rule in both engines, the placement it showed, then the
example lists searched again. Result: the rule and the placement merged first,
eight new lists and five team pages after them. Branch:
worktree-agent-a911571648c3f552a, base 93b22be5.

## 1. No command plays every example list for both players at two commits

- **What happened:** the round's main table is 19 lists, two players, two
  starts, under the old rule, under the new one, and with the new lists. Three
  scratch scripts made it (play a checkout's lists, pair two such runs seed by
  seed, pair lists across them), and about 60 numbers went into five pages by
  hand.
- **Cause:** `team-ab` plays the five example teams' lists for the precise
  player; the variants and the casual lists, which the owner plays from, are
  left out. `efsim rules a:b c:d` plays them, on one tree.
- **Suggestion:** `node scripts/team-ab.ts --base <ref> --lists all`: every
  `*.rules.json` of examples/ and examples/variants/, each for the players
  tests/policy-checks.test.ts holds it to, on the lean core, with its scenario
  (or, where the two trees' lists differ, a third column: the old list at the
  new code), and the checks' verdict.
- **Files:** scripts/team-ab.ts, packages/cli/src/rules.ts, docs/design/tests.md
- **Weight:** 3
- **Why it helps:** any change of an engine rule needs this table, and rounds
  98 and 106 each built it by hand.

## 2. The best list of a neighbour was never tried

- **What happened:** the Perlica team gained 7.2% (casual 11.3%) from two ideas
  its own variant's list had held since November (Arcane in INT mode). Two
  guided searches from the team's list hadn't found them.
- **Cause:** the round-98-searches report point 2, met again: a search starts
  from one list and no other list of the same operators is a candidate.
- **Suggestion:** that point's `--edits-from`, and by default the lists in
  examples/ and examples/variants/ whose team shares three operators.
- **Files:** packages/cli/src/guided.ts, packages/cli/src/commands/rules.ts
- **Weight:** 2
- **Why it helps:** it was the round's largest gain, found by accident.

## 3. A search's list has to be made plainer by hand

- **What happened:** the round-98-searches report point 1 again: all eight new
  lists were taken apart rule by rule on fresh seeds. In one of them a rule
  that looked worthless on 64 seeds turned out to be worth 0.7% ± 0.2 on 128.
- **Cause:** as there.
- **Suggestion:** as there, `--simplify`; and its drops judged on at least
  128 seeds where the bar is 0.3%: on the lean core that is seconds.
- **Files:** packages/cli/src/guided.ts
- **Weight:** 3
- **Why it helps:** half of this step's comparisons.

## 4. The branch `main` can be behind the main everybody merges into

- **What happened:** the lead's merges went to origin/main and to the lead's own
  branch, while the local `main` stayed at the round's base. `git log
  HEAD..main` was empty and `premerge --preflight` said "main merged" while
  six commits were missing.
- **Cause:** preflight, snapshots:update and lint:changed read the ref `main`
  alone.
- **Suggestion:** one function for "main": whichever of `main` and
  `origin/main` is ahead of the other, and a line when they differ.
- **Files:** scripts/premerge.ts, scripts/lint-changed.ts
- **Why it helps:** a branch passes its premerge against an old main, and the
  suites run twice.

## 5. The next change waits while the last one is being tested

- **What happened:** snapshots:update and premerge read the working tree for
  about an hour, waits included, and meanwhile nothing in it may change. The
  lists, pages and tests of step 4 were made in an at-commit copy instead,
  tested there, and carried over as a patch.
- **Cause:** CLAUDE.md names the copy for running older code, not as a place to
  work.
- **Suggestion:** a line in docs/design/tests.md "The waiting rule": the next
  step's work goes into `node scripts/at-commit.ts HEAD`, comes back with `git
  diff` and `git apply --3way`.
- **Files:** docs/design/tests.md
- **Why it helps:** an hour of a round.

## Outcome (round 133)

- 1 (No command plays every example list for both players at two commits): carried (2026-12-26-backlog-after-round-133.md point 10)
- 2 (The best list of a neighbour was never tried): done by round 133, 09fa2648: `rules --guided` takes several lists and searches from each
- 3 (A search's list has to be made plainer by hand): done by round 123, 45c52bd2: the search takes away as well as adds, and ends with a ladder of plainer lists
- 4 (The branch `main` can be behind the main everybody merges into): dropped: only the lead merges into `main`, and an agent's brief names the base commit
- 5 (The next change waits while the last one is being tested): carried (2026-12-26-backlog-after-round-133.md point 13)
