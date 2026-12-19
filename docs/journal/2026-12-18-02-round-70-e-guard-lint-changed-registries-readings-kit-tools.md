## 2026-12-18: Round 70 E: guard, lint-changed, registries, readings, kit tools

Goal: agent E's twelve weighted points of friction round 70 (a restart from f8b1f3b; the first try was lost
with a container change).

Done:

- **Stale commit messages** (the round-68-tests-reach report point 3, the round-68-unaided report point 4):
  the guard had compared the message file with HEAD's message raw since round 18, and three stale commits
  still went in. It now compares after git's own cleanup (bash-guard.ts cleanMessage), refuses a subject
  one of the branch's last ten commits has, and a file written before HEAD was committed (HEAD not a
  merge); `--amend` passes. Which of these the lost commits tripped can't be told (they were amended).
- **One reading check** (the round-68-engine report point 2): assumptions.ts readingProblem; context.ts,
  assume.ts, measure.ts and measure-worker.ts (agents B's and C's files, their call sites only) return or
  throw its text with their own prefix. The worker feature-detects it for an older tree; WORKER_BLOB set,
  no format bump.
- **lint:changed** (the round-69-census report points 4 and 5): an engine timing change (timeline/,
  assumptions.ts) plays `smoke --examples`; the pass record covers a TypeScript file restored to the merge
  base's text, so a revert commits without `--no-verify`.
- **Registries** (the round-68-unaided report points 1 and 8, the round-68-tests-reach report point 4): a
  change to registry-checks.ts runs the tests that read its answers; engine-assumptions' list of a log
  source's checks is arrayContaining; a test file with a `// scans:` header is judged by it alone, and
  `// scans: none` declares one that lists folders and reads no tree; tests/log-clock-holds.test.ts
  registers with a header, its REGISTRY_CHECKS entry gone.
- **Kit tools** (the round-68-engine report point 3, the round-69-fire-chains report point 3):
  kit-census's "Kit timers by clock" (kitTimers); `efsim kit`'s "swapped in by" line per ChangeSkillAction
  (buffData.ts skillChanges: owner, slot, duration, lifeTimeType, the buff whose end finishes it).
- **split-module.ts** (the round-68-measure-lock report point 3): localShadows, a checker over the file
  alone, so a local named like a top-level declaration is no reference; 3.7 s for a measure.ts dry run.

Problems: the clone was shallow (250 commits, its `.git/shallow` written the same day), so
tests/lint-changed.test.ts's quick-way test, which reads commit d91f283, failed at the base and
lint:changed with it; `git fetch --unshallow origin` fixed it for every worktree. Nothing moved a log:
identity against f8b1f3b, and snapshots:update at the end.
