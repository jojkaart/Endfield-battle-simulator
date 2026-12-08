# The lock, bench and the test-time tools (2026-12-07)

Task: friction round 58, agent A. A locked job at a fixed commit (with-lock, bench), a speed change's sameness proof
in one ticket, profile.ts's kept base, premerge's records and short hold, the slowest test on the progress line, the
replay memo's trace and the replay-identity comment. The branch is in worktree agent-ad49410aa0d0c0b13, on base
37962eb.

## 1. A commit's typecheck error went in because lint:changed wasn't run before that commit

- **What happened:** the premerge StepRun change (commit 7039c4a) passed its tests (`npx vitest run
  tests/test-times.test.ts tests/premerge.test.ts`) and `npx eslint`, so I committed it. Two commits later,
  `npm run lint:changed` ran the typecheck of the changed files and showed two `exactOptionalPropertyTypes` errors
  (TS2375: a `commit: string | undefined` given to an optional `commit?: string`) and one in a test's cast. Vitest
  strips types, so the tests never see a type error. The fix went into a later commit, so one commit on the branch
  doesn't typecheck.
- **Cause:** "commit each point as soon as its tests pass" says nothing about types. Vitest strips types, eslint here
  doesn't typecheck, and lint:changed is the only quick typecheck. Nothing ties it to a commit.
- **Suggestion:** a `pre-commit`-like check in scripts/bash-guard.ts. When a `git commit` command's pathspecs include
  a `.ts` file, the guard's message (it already judges every Bash call) could remind: "typecheck the changed files
  first: npm run -s lint:changed". Or, cheaper and in the docs, CLAUDE.md's commit line ("Commit in a call of its own
  once the checks passed") could name the check: "once `npm run -s lint:changed` passed (vitest strips types)".
- **Files:** CLAUDE.md (the lead's: "Worktrees and sub-agents", the commit line), or scripts/bash-guard.ts (a note on
  a `git commit` of .ts paths), tests/edit-guard.test.ts.
- **Why it helps:** a bisect or a cherry-pick of a commit in the middle of a branch stops failing on types. The cost
  is about 20 s per commit.

## 2. `git commit -- <paths>` of a new file fails, and the message file is gone by the retry

- **What happened:** my rule-runs commit named a new test file (tests/rule-runs.test.ts) in its pathspec. git refused
  it: "pathspec … did not match any file(s) known to git". In the same response I had already written the next
  commit's message to scratch/msg.txt, so the retry needed the first message rewritten as well as a `git add`.
- **Cause:** `git commit -F scratch/msg.txt -- <paths>` only takes tracked paths. CLAUDE.md's commit recipe doesn't say
  that a new file needs `git add` first, and every commit shares one message file.
- **Suggestion:** CLAUDE.md's commit recipe could say: "a new file: `git add <file>` first, in a call of its own".
  scripts/bash-guard.ts could also catch a `git commit … -- <paths>` naming an untracked path (`git ls-files
  --error-unmatch`) before git refuses it, and name the `git add`.
- **Files:** CLAUDE.md (the lead's: the commit recipe), scripts/bash-guard.ts, tests/edit-guard.test.ts.
- **Why it helps:** one refused commit and one rewritten message less per new file. It costs a sentence, or a
  `git ls-files` per commit command.

## 3. A probe's pure helpers can't be unit-tested without guarding its main

- **What happened:** rule-runs.ts ran its whole body at module top level (parseArgs, loadGameData, playRules). To test
  its new `--base` comparison I had to restructure it into exported helpers and a guarded `main`. Otherwise importing
  it from a test would have run every rule list.
- **Cause:** scripts/scratch-template.ts and the probes are written top-level, as scripts. Nothing says how a probe
  exposes a helper to a test.
- **Suggestion:** scripts/scratch-template.ts's skeleton could have the entry guard (`if (process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url))`) around a `main`, as the scripts/ tools have. A probe
  moved from scratch/ would then already be importable.
- **Files:** scripts/scratch-template.ts, scripts/probes/README.md (one line).
- **Why it helps:** the next probe that grows a mode worth testing needs no restructuring. It costs four lines in the
  template.

## What worked well

- `node scripts/edit.ts` with edits files: every multi-place change in measure.ts, premerge.ts and test-times.ts went
  in all at once.
- at-commit's `atCommit` and `outputInTree` made `with-lock --at`, `bench --at` and `rule-runs --base` a few lines
  each. The note in at-commit's comment about importing by namespace saved the base-copy link error.
- The bash guard's refusals name the safe form at once (heredocs, `node -e` over several lines, backticks in a sed).

## Outcome (round 60)

- 1 (A commit's typecheck error went in because lint:changed wasn't run before that commit): done (0f6d0e9): agent C: bash-guard: a commit by pathspec of an unknown path or of unchecked TypeScript
- 2 (`git commit -- <paths>` of a new file fails, and the message file is gone by the retry): done (0f6d0e9): agent C: bash-guard: a commit by pathspec of an unknown path or of unchecked TypeScript
- 3 (A probe's pure helpers can't be unit-tested without guarding its main): done (5cd0e9e): agent C: scratch-template: a main behind the entry guard, the helpers exported
