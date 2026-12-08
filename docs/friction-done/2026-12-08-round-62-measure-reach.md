# Round 62: measure and test reach (2026-12-08)

Task: friction round 62's agent A. Five points: a totals-only measure job reusing the plain tree's replay,
measure's printers on one options record, one ancestor walk for kept answers, `measure --with-named-tests`, and
test-inputs' key reasons and per-file snapshot reads. Branch of worktree agent-a104e49c0afd02bef, base 75a0885.

## 1. A test of a script outside the brief's list failed only at premerge

- **What happened:** for the totals job I edited scripts/identity.ts (no agent's file), adding two totals checks to
  `workerChecks`. Before each commit I ran the test files of my brief's list (tests/measure*.test.ts,
  answer-cache, test-inputs, holdout-blindness, smoke*) and `npm run lint:changed`, which passed. Six commits
  later the first premerge failed on tests/identity.test.ts: it pins `workerChecks`' labels. That cost a premerge
  (771 s, plus the lock wait) and a second one (322 s).
- **Cause:** lint:changed runs ESLint, the typecheck and a fixed set of registry checks, never the tests that
  name a changed declaration. The commit guard asks only for lint:changed's pass. `node scripts/test-inputs.ts
  --related scripts/identity.ts --named` would have named tests/identity.test.ts, but nothing in the commit path
  prompts for it, and a brief's test list covers the agent's own files only.
- **Suggestion:** have lint:changed end with the `test-inputs.ts --related --named` files for the changed
  scripts/*.ts and packages/*.ts. Print the ones that ran since their inputs last changed apart from the ones
  that didn't, as "not run since this change: <files>". When their recorded time is small (premerge's own file
  times, scripts/test-times.ts), lint:changed could run them under a budget of about 30 s.
- **Files:** scripts/lint-changed.ts, scripts/test-inputs.ts
- **Why it helps:** a test pinning a changed declaration fails at the commit that broke it, not at premerge after
  six more commits. The cost is seconds per commit, and the budget bounds it.

## 2. The fixture registry belongs to each module instance: a check from another tree read as wrong data

- **What happened:** the totals job runs a variant tree's `entryOfCheck` (packages/logs snapshotentry.ts) on a
  check the plain tree's modules made. It worked only once the `raw` data passed in came from the variant
  instance's own `loadGameData()`, not from the plain tree's. `fixtureData`'s registry of which data goes with
  which fixture is per module instance, so another instance's data object isn't found there. I learned this by
  debugging; nothing in the code said it. I wrote it into entryOfCheck's doc comment afterwards.
- **Cause:** fixtureData keys its version data by the identity of the GameData object, in a module-level
  registry. Code that loads two trees side by side (measure-worker's totals job, identity --worker, any future
  cross-tree job) meets it without warning.
- **Suggestion:** when fixtureData gets a GameData its registry didn't make, throw a message naming the cause:
  "a GameData from another module instance (another tree's @efsim/data?): pass this instance's loadGameData()".
  Also add one line to docs/design/tests.md "Measuring a change" for a job that loads two trees.
- **Files:** packages/logs/src/fixturedata.ts, docs/design/tests.md
- **Why it helps:** the next cross-tree job (a placement-only job, a view at two trees in one process) finds the
  rule from the error message, not by bisecting.

## 3. An at-commit copy with a constant set needed a scratch script for its diff

- **What happened:** to check the totals route I needed copies of the base with a constant changed (onesided.ts
  `END_MS`, enginecheck.ts `LEAVING_EDGE_MS`, replayrun.ts `TAIL_NEAR_MS`) as variant trees. `at-commit.ts --patch`
  takes a diff. My hand-written `-U0` diff didn't apply, so I wrote scratch/mkpatch.ts around measure's
  `combinedPatch` to make one with context. That took three attempts.
- **Cause:** `--set <file>:<CONST>=<value>` exists for measure and for `tried.ts new|run`, but not for
  at-commit.ts or with-lock.ts `--at`, the tools that make a copy for anything else.
- **Suggestion:** give at-commit.ts (and with-lock.ts `--at`, which calls it) `--set <file>:<CONST>=<value>`,
  repeatable, through the same one-line declaration rewrite measure's `--set` uses. The copy's name hashes the
  sets as `--patch` hashes the patch.
- **Files:** scripts/at-commit.ts, scripts/with-lock.ts, scripts/measure.ts (export the rewrite)
- **Why it helps:** a constant's variant tree for a probe or a two-tree check takes one command, with no
  hand-made diff.

## 4. Whether a routed variant answers as its own replay has no check at real variants

- **What happened:** identity --worker checks the totals job with a copy of the tree as its variant (the same
  code). Whether a real totals-only variant's totals answer equals that variant's own entry job I checked with a
  scratch script, scratch/totals-check.ts: three logs and three constant variants, every field equal, hits rows
  included. That script dies with my worktree. The next change to the totals route, to totalsOnly's rules
  (scripts/measure-totals.ts) or to a TOTALS_SIDE function has no way to repeat the check.
- **Cause:** identity's worker check compares trees, not a variant routed against the same variant replayed.
- **Suggestion:** add `measure --check-totals <n>`. For each routed variant it also runs the plain entry job on
  the variant tree for n development logs and prints "totals route: the same on n logs" or the first differing
  field. Alternatively, move scratch/totals-check.ts to scripts/probes/measure/totals-route.ts with a `--set`
  variant argument.
- **Files:** scripts/measure.ts, scripts/measure-jobs/totals.ts, scripts/probes/README.md
- **Weight:** 2
- **Why it helps:** a widened TOTALS_SIDE or a looser totalsOnly rule is checked against real replays in one run,
  not trusted.

## 5. measure.ts's exports have callers outside it that its own tests don't show

- **What happened:** for the Sides record I changed `offsetLines`' signature with the other printers.
  scripts/snapshots.ts calls it, so its typecheck broke. lint:changed's typecheck caught it in seconds, and I put
  the signature back. tests/holdout-blindness.test.ts lists every export of measure.ts by what it prints, but not
  who else calls it.
- **Cause:** measure.ts is both a CLI and a library for snapshots.ts, identity.ts and others. Its export list
  doesn't say which exports are shared.
- **Suggestion:** a comment line above each measure.ts export imported elsewhere ("also scripts/snapshots.ts"),
  or a test that lists measure.ts's exports imported by other scripts. `node scripts/test-inputs.ts --related`
  already knows the importers, so a `--importers <file>` line would print it.
- **Files:** scripts/test-inputs.ts, scripts/measure.ts
- **Why it helps:** a printer refactor knows its other callers before it starts. Small: the typecheck catches the
  break anyway.

## What worked well

- `node scripts/identity.ts --base <ref> --worker` proved the worker move the same at every job kind in one
  ticket. Adding a check to it was a few lines.
- The answer cache made measures of the base free after the first, and `--logs` measures of three logs ran
  outside the lock in seconds.
- scripts/edit.ts blocks were reliable for multi-site TypeScript edits with backticks and template literals.
- test-inputs.ts's ImportGraph (named closures, literals per module) was a good base: the snapshot reads and
  key reasons were small additions.

## Outcome (round 64)

- 1 (A test of a script outside the brief's list failed only at premerge): done (3d70bcd): agent B: lint:changed runs the tests naming a changed script's or package's declaration, within a budget
- 2 (The fixture registry belongs to each module instance: a check from another tree read as wrong data): done (67b08d7): agent A: fixtureData's error names another module instance's GameData as a cause
- 3 (An at-commit copy with a constant set needed a scratch script for its diff): done (2ee7e30): agent A: at-commit and with-lock --at take --set <file>:<CONST>=<value>
- 4 (Whether a routed variant answers as its own replay has no check at real variants): done (82c3364): agent A: a probe checks a totals-routed variant against its own replay
- 5 (measure.ts's exports have callers outside it that its own tests don't show): done (8a8aade): agent A: measure.ts's exports that other scripts import name them where declared
