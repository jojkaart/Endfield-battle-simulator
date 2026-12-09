## 2026-12-09: Round 68 D: tests' reach, lint-changed, hold-out paths, split-module

**Goal:** friction round 68, agent D (base 72f4768): ten tooling points from round 66's reports and the
backlog after it, about what a change reaches (test-inputs, lint:changed, snapshots:update), the hold-out
pathspecs, split-module's `--to` and the progress reporter's test. Behaviour-preserving: no scoreboard number moves.

**Done:**

- No test reaches scripts/usage.ts any more: the linking moved from setup-worktree.ts to scripts/worktree-links.ts
  (split-module.ts), which vitest.shared.ts imports (the backlog-after-round-66 point 1). A change to a script's help
  reruns only the tests importing a script.
- `--related --named` takes namedTestsOf's too-common rule through one helper, pickNamed (the backlog point 2).
- test-inputs.ts `declarations` compares a declaration printed without comments, so a doc-only pass over an
  interface's members names no test (the round-66-log-views report point 4; over e1fa8fe: none, where it named
  KitWindow and BuffReplay).
- The pending logs' check's key (logCheckKey) reads a .ts file of its closures by its code without comments
  (codeIds, "log check v2"): a comment or layout change in a packages/logs module keeps the kept runs and premerge's
  narrow key. Every other test file's key stays by blob, since a test may read a source's text. lint:changed says at
  its start when the branch, its uncommitted changes included (treeWithDisk), reaches that check (the
  round-66-friction-tools report point 2).
- `--log-reach` looks the kept run up (snapshots.ts keptPending) and names it, or says that none exists and
  snapshots:update will run the pending step; snapshots:update says why it runs that step (pendingStepWhy). This is
  the round-66-friction-tools report point 1.
- scripts/holdout-paths.ts (HOLDOUT_PATHSPECS, HOLDOUT_EXCLUDE_ARG) replaces the exclusions spelled out in premerge,
  split-tests, journal, tried and lead-files (E's, one call). tests/holdout-paths.test.ts fails for a script's git
  grep/status/diff/log/ls-files/show over "." that doesn't spread them (the round-66-tests-reach report point 3).
- A source-scan test registers itself by a `// scans: <tree>/` header line (registry-checks.ts headerScans,
  test-inputs.ts scansAt), with no edit of the shared REGISTRY_CHECKS (the backlog point 4).
- lint:changed runs a changed source's own test file (tests/<base>.test.ts) beside the named-tests budget (the
  round-66-tests-reach report point 2).
- split-module reads a `--to` path from the repository's root when it starts with the source's folder, and says
  so; otherwise its error names the rule (the round-66-tests-reach report point 4).
- tests/vitest-progress.test.ts runs the reporter in a real vitest child (EFSIM_TEST_DIAG): slots, one run, the
  test counts (the round-66-log-views report point 3).

**Decisions:** the comment-blind key is the log check's alone, not every test file's: a test may read a source's
text (headers, doc comments), and its source-scan key part reads trees by git id anyway. Point 4's split changes
vitest.shared.ts, so this branch itself reaches the pending logs' check once.

**Problems:** the first version of the own-test budget let a changed script's slow test use up the budget of the
quick named files; the own tests now run beside the budget.
