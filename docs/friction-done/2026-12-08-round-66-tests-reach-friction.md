# Round 66 friction, agent B: tests' reach, lint, premerge, edit.ts and measure (2026-12-08)

Task: friction round 66, agent B (branch of worktree agent-a83b04bd760529022, base 62742bc). Twelve tooling points:
- edit.ts' fences and its `@@` markers;
- the registry module and its scripts/ scans;
- test-inputs' named tests, `--chain` and stopForMain;
- snapshots' preflight;
- split-tests' citations and smoke warning;
- `measure --enemy` and variantRoute.

All of it was behaviour-preserving: identity said "same", snapshots said "current", and premerge passed with no
verdict moved.

## 1. measure.ts's run is one 650-line main, so its decisions can only be tested by matching its source text

- **What happened:** two of my points changed decisions made inline in measure.ts `main` (lines 607 to about 1256):
  - the `--enemy` selection (`keys = keys.filter(…)`);
  - the variant routing loop.

  Neither can be called from a test without a tree, a lock and a pool of workers. So I extracted the decision
  itself (`enemyKeys`, `variantRoute`) and then pinned the call site by regular expressions over measure.ts' text:
  - tests/holdout-blindness.test.ts "no selection reads a hold-out's enemy" requires every `enemyOf(tree` line to be
    the `enemyKeys(…)` call;
  - tests/measure.test.ts requires `variantRoute(` three times and the exact call text.

  These tests break on a harmless reformat. They are also the only proof that the run uses the shared function. The
  round-64 report had already hit this: the queue-time routing was written by reading the run's branch, because
  that branch couldn't be run.
- **Cause:** `main` mixes four phases in one function:
  - reading the options;
  - selecting the logs (named logs, `--several-targets`, `--with`, `--enemy`, `--changed placement`);
  - building the variant trees and routing them;
  - the pools and the printing.

  Each phase reads closures over `values`, `tree` and `isHoldout` declared earlier in main.
- **Suggestion:** move the selection phase into `selectKeys(values, { tree, holdout, teamOf, enemyOf, severalTargetsOf
  }): string[]`, and the routing loop into `routeVariants(variants, { assume, totalsJob, live, decide })`. Both are
  pure apart from the readers passed in. main calls them in the same order. Then:
  - the hold-out-blindness test calls `selectKeys` with readers that throw on a hold-out, for every option at once;
  - measure.test.ts calls `routeVariants` with a fake `decide`;
  - the two source-text tests go.

  `node scripts/split-module.ts` can't move code out of a function body, so this is a hand move. After it,
  `node scripts/identity.ts --base HEAD --worker` and a plain `npm run measure -- --base HEAD` show nothing moved.
- **Files:** scripts/measure.ts (main, enemyKeys, variantRoute), tests/holdout-blindness.test.ts ("no selection reads a
  hold-out's enemy", "no reach reads a hold-out's team"), tests/measure.test.ts (variantRoute's test)
- **Why it helps:** every later option that selects logs gets checked against the hold-out rule by one test that calls
  it. A change to the routing is tested by calling it, not by reading measure.ts.

## 2. lint:changed's named-tests budget leaves out the changed script's own test file

- **What happened:** every commit to scripts/test-inputs.ts printed `lint:changed: not run here, run before premerge:
  tests/test-inputs.test.ts (~17 s, past the 30 s budget), tests/decisions.test.ts (~22 s, past the 30 s budget)`.
  - lint:changed instead ran the quick files: engine-assumptions, split-tests, lint-changed and edit-guard.
  - The file most likely to fail, the one testing the module I had just changed, was never run there.
  - So after each lint:changed I ran `npx vitest run tests/test-inputs.test.ts` by hand, five times over the round.
- **Cause:** lint-changed.ts `budgetedTests` sorts the named files by their premerge time, quickest first, and fills
  the 30 s budget in that order. Nothing ranks a test file by how closely it belongs to the change.
- **Suggestion:** in budgetedTests, put first the test files whose name is a changed script's or source's base name
  (`tests/<base>.test.ts`, `tests/<base>-*.test.ts`). Run them even past the budget, and say so in the line (`running
  tests/test-inputs.test.ts (its own test, ~17 s, past the budget)`). Then fill the rest quickest first, as now. Its
  test, in tests/lint-changed.test.ts: with test-inputs.ts changed and a budget of 10 s, tests/test-inputs.test.ts is
  in `run`.
- **Files:** scripts/lint-changed.ts (budgetedTests, main's named-tests step), tests/lint-changed.test.ts
- **Why it helps:** the one check an agent runs after every edit covers the edited module's own tests. Today they are
  left for the agent to remember, or for premerge 20 minutes later.

## 3. The hold-out exclusions for a git command over the tree are spelled out again in each script

- **What happened:** split-tests.ts' new citation search needed `git grep` over the repository without touching
  hold-outs.
  - I wrote the exclusion list by hand (`CITATION_SKIPS`: `:!fixtures`, `:!tests/snapshots`,
    `:!tests/slow/pending-costs.json`, `:!*holdout*`, and the history folders).
  - To see how other scripts do it, I ran one Bash command that also grepped scripts/ for the pathspec. The bash
    guard refused the whole command, since the pattern names the hold-out folder; the Grep tool on scripts/ worked.
  - The Grep tool found the hold-out pathspec written out separately in eight scripts: bash-guard, holdout-refresh,
    holdout-split, journal, lead-files, premerge, split-tests and tried.
  - Nothing checks that a new git call over "." carries such exclusions. A missed one would print a hold-out path.
- **Cause:** the hold-out rule's pathspecs are knowledge each script re-derives. No module owns "what a git command
  over the tree must exclude".
- **Suggestion:** a leaf module, scripts/holdout-paths.ts, exporting `HOLDOUT_PATHSPECS` (`:!fixtures/holdout`,
  `:!tests/snapshots/log-verdicts-holdout.json`, `:!tests/slow/pending-costs.json`), used by the scripts above.
  Add a source-scan test registered in scripts/registry-checks.ts: a script that spawns `git grep`, `git status` or
  `git diff` with "." as a pathspec and doesn't spread HOLDOUT_PATHSPECS fails, naming the line.
- **Files:** scripts/holdout-paths.ts (new), scripts/premerge.ts (dirtyTree), scripts/split-tests.ts
  (CITATION_SKIPS), scripts/journal.ts, scripts/lead-files.ts, scripts/tried.ts, scripts/holdout-refresh.ts,
  scripts/holdout-split.ts, scripts/registry-checks.ts, a new tests/holdout-paths.test.ts
- **Why it helps:** a new tool that searches the tree gets the hold-out rule from one import, and the test catches the
  one that doesn't. It no longer depends on the author remembering, or grepping for, the rule.

## 4. split-module.ts' `--to` path is relative to the source's folder, and its error doesn't say so

- **What happened:** `node scripts/split-module.ts scripts/lint-changed.ts --to
  scripts/registry-checks.ts=REGISTRY_CHECKS,registryChecks --dry-run` answered only `split-module: no folder
  scripts/scripts`. It took a second try (`--to registry-checks.ts=…`), after re-reading CLAUDE.md's
  `../timeline/statekey.ts` example, to see that `--to` is relative to the source file's folder. Every other path on
  the line, the source included, is from the repository root. (Re-tried just now: same output.)
- **Cause:** split-module resolves `--to` against `dirname(source)`, and the error names the folder it built, not the
  rule.
- **Suggestion:** when `--to` starts with the source's own folder (`scripts/…` for a scripts/ source) and that folder
  doesn't exist below the source, take it from the root and say so (`split-module: --to scripts/registry-checks.ts read
  from the repository root`). Otherwise make the error say `no folder scripts/scripts: --to names the new file
  relative to the source's folder (scripts/): --to registry-checks.ts`. Add a test of both in
  tests/split-module.test.ts.
- **Files:** scripts/split-module.ts (the `--to` parsing), tests/split-module.test.ts
- **Why it helps:** a move is meant to be one command. Being refused over a path convention, with no hint, costs a
  re-read of CLAUDE.md's long paragraph.

## What worked well

- split-module.ts for the REGISTRY_CHECKS move:
  - it rewrote four importers and three doc citations;
  - it pruned both files;
  - the typecheck passed first time.
- identity's short-cut: "22 changed file(s), none of them read by the log check …: nothing hashed can move" settled
  that the round was behaviour-preserving in seconds.
- snapshots:update's kept-run reuse ("current") and premerge's per-file reuse kept the end of a scripts-only branch to
  one 22-minute premerge.
- `node scripts/edit.ts` batches. Once point 1's fence rule was in, an `end` append of fenced for-the-lead blocks
  worked as written.
- `test-inputs.ts --related <files> --named --since <base>` gave the exact list of test files to run before premerge.

## Outcome (round 68)

- 1 (measure.ts's run is one 650-line main, so its decisions can only be tested by matching its source text): done (5548334): agent C: measure.ts selectKeys and routeVariants, main's decisions as tested functions. The per-variant reach logic is left in main, in docs/friction/2026-12-09-round-68-measure-lock.md.
- 2 (lint:changed's named-tests budget leaves out the changed script's own test file): done (e028f41): agent D: lint:changed runs a changed source's own test file beside the named-tests budget.
- 3 (The hold-out exclusions for a git command over the tree are spelled out again in each script): done (2301e09, 3c87430, 7f6417b, b7c6aed, 73a95fd): agent D: the scripts' git listings over the tree take scripts/holdout-paths.ts HOLDOUT_PATHSPECS (test-inputs.ts, lead-files.ts' history, check-links.ts RENUMBER_PATHS). b7c6aed also closes the round-68-friction-tools report's point 3 early: that report stays open for the next round, its outcome to say so.
- 4 (split-module.ts' `--to` path is relative to the source's folder, and its error doesn't say so): done (05bf321): agent D: split-module's `--to` takes a root path that starts with the source's folder too.
