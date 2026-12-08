## 2026-12-08: Round 66 B: tests' reach, lint, premerge, edit.ts and measure

**Goal.** Friction round 66, agent B (base 62742bc): twelve tooling points from round 64's and 65's reports and the
backlog after round 64, behaviour-preserving.

**Done.**
- edit.ts: inside an `end` block or a created file's block a ``` fence's lines are text (an appended for-the-lead
  proposal no longer edits CLAUDE.md); the default markers refuse a git conflict marker's shape, and `@@<` / `@@=` /
  `@@>` blocks take any text (a merge's conflict region as the old text).
- REGISTRY_CHECKS moved to scripts/registry-checks.ts (split-module.ts), so lint-changed.ts and test-inputs.ts no
  longer import each other and lint-changed's imports are static. tests/measure-importers.test.ts is registered over
  scripts/, and unregisteredScan names a test listing scripts/ as it did packages/.
- test-inputs.ts: a changed declaration picks tests by its code uses (identifiers; a name other than a plain
  lowercase word also in string literals), comments and prose left out: runstate.ts's `where` named 135 test files
  (22 by the closure), now 3 (1). A name more than eight files use without importing it is "too common" and picks
  only its importers. `--chain <test> <source>` gives the import path, and `--related` names a changed file every
  test reaches: scripts/usage.ts reaches all 364 through vitest.shared.ts → setup-worktree.ts, a real import that
  every test run evaluates, not the folder read whole.
- stopForMain: premerge's and snapshots' main-moved decision per phase, one tested function. snapshots:update runs
  premerge.ts `preflight` before it queues (its own outputs aside) and stops on a problem (`--no-preflight`).
- split-tests.ts lists the lines citing the source by name with the registry tests naming the citing file, and warns
  when the moved tests leave smoke's set. A REGISTRY_CHECKS entry may be `citedIn` a file: lint:changed runs the kit
  assumptions index check for a changed test file docs/design/assumptions.md cites.
- measure: `--enemy` takes every hold-out whatever its enemy, never reading one (enemyKeys; the lead's decision), and
  the variant routing reasons are one function (variantRoute) the queue's estimate and the run both call.

**Decisions.** The usage.ts reach is left: cutting it means setup-worktree.ts without its static usage.ts import, or a
closure that tells an imported module from a script run (a spawned script runs its entry guard). Carried.

**Proposals for the lead.** docs/for-the-lead/round-66-b.md (CLAUDE.md's citation of REGISTRY_CHECKS, `--enemy`, the
edit.ts markers, snapshots' preflight, split-tests, lint:changed's named tests, `--chain`).
