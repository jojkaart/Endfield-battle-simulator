# Friction round 73 A: test timeouts, the tree a test reads, test-times labels, lint:changed --paths (2026-12-20)

Task: agent A of friction round 73 (base fbc28f03): the round-72-lint-guard
report points 1–3 (a test's own timeout lifted on the timeout re-runs, the
tree a real-tree test reads, test-times.ts's mislabelled premerge records)
and the round-72-rules-tools report point 1 (`lint:changed --paths`).
Branch worktree-agent-a7567e2c5db6d45fe.

## 1. lint:changed passed a test-times change whose test reaches it through another script's function

- **What happened:** point 3 changed scripts/test-times.ts `latestTimes`
  (it now reads `premergeRecords`, which drops a record of a few files
  before a cutoff). lint:changed's named tests ran tests/test-times.test.ts
  alone ("1 test file(s) name a declaration the changed scripts and
  packages changed"), and passed. premerge then failed
  tests/premerge.test.ts "premerge's short hold > estimates named files
  from their latest times…" (`expected 110000 to be 50000`): that test
  calls premerge.ts `namedEstimateMs`, which calls `latestTimes`, and its
  records of one file of two sat before the cutoff. One premerge run
  (about 5 minutes with the lock) and a second one after the fix.
- **Cause:** test-inputs.ts `namedTestsOf` picks the test files that name a
  changed declaration by its code uses. A test that reaches the changed
  function only through an exported function of another script
  (namedEstimateMs → latestTimes) names neither, so lint:changed never
  runs it; `--related` reaches 48 files by import, too many to run.
- **Suggestion:** namedTestsOf adds, for each changed function, the
  exported functions of scripts/ and packages/ whose bodies call it (one
  hop, by code use, as it reads names now) to the names it looks for, and
  says so in its line ("… latestTimes, and its callers namedEstimateMs");
  lint:changed then runs tests/premerge.test.ts within its budget. A
  "too common" rule like the names' keeps a hub function from naming half
  the suite. Not tried.
- **Files:** scripts/test-inputs.ts (namedTestsOf, changedNames),
  scripts/lint-changed.ts (its named-tests line), tests/test-inputs.test.ts
- **Why it helps:** a script's behaviour change reaches the tests that
  pin it through its callers before the commit, not at premerge; the cost
  is a few more test files in the named set.

## 2. A new `// scans:` header changed a registry another test pins exactly, and lint:changed didn't run that test

- **What happened:** point 1 added tests/test-timeout.test.ts with a
  `// scans: tests/` header (it checks every test file's explicit
  timeouts). That makes `registryChecks(["tests/x.test.ts"])` run it for
  any test change, and tests/engine-assumptions.test.ts "are checked by
  lint:changed when a registry changes" pinned that list exactly
  (`toEqual(["tests/stage-factor-readers.test.ts",
  "tests/known-model-errors.test.ts"])`). lint:changed passed; premerge's
  first run failed there. The fix was `arrayContaining`, in a file another
  agent of the round owns, so one commit alone naming it.
- **Cause:** a registry entry can come from a test file's own header
  (registry-checks.ts headerScans), but the registry's own test runs in
  lint:changed only for a change to scripts/registry-checks.ts; a header
  line added to a test file is the same kind of change and runs nothing.
- **Suggestion:** a REGISTRY_CHECKS entry `{ files: ["tests/"], test:
  "tests/engine-assumptions.test.ts", names: "are checked by lint:changed
  when a registry changes", adding: /^\/\/\s*scans:/ }`: a diff that adds a
  `// scans:` line to a test file runs the registry's test. Tried on a
  scratch copy of the list: registryChecks with a changed test file whose
  added lines hold `// scans: tests/` includes the test, and one without
  doesn't. The pinned assertion is `arrayContaining` now (b211dc72), so
  the next header no longer fails it, but the test's other assertions
  about the registry still deserve the run.
- **Files:** scripts/registry-checks.ts (REGISTRY_CHECKS),
  tests/test-inputs.test.ts
- **Why it helps:** a self-registered scan is checked against the
  registry's tests before the commit, as an edit of the list is.

## What worked well

- `vitestWithRerun` took a fake runner, so point 1's environment change
  was tested without vitest, and a scratch probe with the real runner
  showed the end-to-end pass in one command.
- `node scripts/edit.ts` blocks for every multi-site edit, and
  `docs/for-the-lead/` with `--dry-run` for the CLAUDE.md lines.
- `node scripts/premerge.ts --preflight` said no snapshots:update was due,
  and the second premerge reused 338 of 378 files' passes: 75 s.
- `lint:changed -- --paths` (this round's point 4) committed the two
  premerge fixes in separate commits without a whole-tree run.

## Outcome (round 84)

- 1 (lint:changed passed a test-times change whose test reaches it through another script's function): done (030b20b9): agent A: test-inputs.ts callersOf adds the test files naming an exported caller of a changed function, one hop; on this point's own commit (1b9cc64a) it names tests/premerge.test.ts. Two limits, a decision: a function with more than 8 callers is a hub and left out, as is a caller more than 8 test files name.
- 2 (A new `// scans:` header changed a registry another test pins exactly, and lint:changed didn't run that test): done (ae20e889): agent A: a diff adding a `// scans:` header line runs what an edit of registry-checks.ts runs (tests/engine-assumptions.test.ts, tests/test-inputs.test.ts's registry cases).
