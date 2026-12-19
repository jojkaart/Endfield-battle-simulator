# Round 70 E: guard, lint-changed, registries, readings, kit tools (2026-12-19)

Task: friction round 70, agent E. Six points: the commit guard refusing a stale
message, one `readingProblem` in packages/engine/src/assumptions.ts,
lint:changed's examples and pass record, the source-scan registries' headers,
kit-census timers by clock and `efsim kit`'s swapped-in skill, and
split-module.ts's local shadows. Branch worktree-agent-a0b2c25d80fd73ab7, base
f8b1f3b. It was a restart of a stopped run.

## 1. A shallow clone fails a test that names an old commit

- **What happened:** tests/lint-changed.test.ts failed in this worktree with a
  git error about a missing commit. Its "quick way" test reads
  `textAt("d91f283", f)` (line 95), and tests/measure.test.ts names the same
  commit. The clone had been made shallow: `.git/shallow` was written at
  2026-12-18 21:26 and held 250 commits. Nothing said so. It took a
  lint:changed run, a re-run of the test file alone, reading the test, and
  then `git cat-file` before `git fetch --unshallow origin` fixed it. That
  cost about 15 minutes and blocked the commit guard meanwhile, because the
  guard wants a lint:changed pass.
- **Cause:** the tests assume a full history, and nothing checks for that.
  scripts/setup-worktree.ts prints the worktree's commit against main's, but
  not whether the repository is shallow. A shallow clone's missing commit
  shows up as a test failure that looks like a code error.
- **Suggestion:**
  - In scripts/setup-worktree.ts, run `git rev-parse
    --is-shallow-repository` (tried here: it prints `false` now, `true`
    before the fetch). When it prints `true`, add a line: "this clone is
    shallow (n commits): tests naming older commits fail; `git fetch
    --unshallow origin`".
  - tests/setup-shared-data.ts or vitest.shared.ts could print the same line
    once per run.
  - Optionally, a test helper that reads a historical commit could skip with
    that message instead of failing: `textAt` in tests/lint-changed.test.ts,
    and the d91f283 cases in tests/measure.test.ts that run git.
- **Files:** scripts/setup-worktree.ts, tests/lint-changed.test.ts,
  tests/setup-shared-data.ts
- **Why it helps:** the next agent in a shallow worktree reads the cause in
  setup-worktree's first lines instead of debugging a test. The check costs
  one git call.

## 2. Two branches that touch worker files conflict on the WORKER_FILES blobs

- **What happened:** my point 2 changed scripts/measure-worker.ts, and agent
  C changed timeline/context.ts. Both branches ran `node
  scripts/answer-cache.ts --worker-blob --write`. Their merge conflicted on
  the WORKER_FILES blob lines in scripts/measure-format.ts. The lead resolved
  it by hand: one side's file, then a reset blob for the merged file, with no
  format bump.
- **Cause:** a blob is derived from the files' contents, like the journal
  index, so two branches touching any worker file always conflict there.
  scripts/merge.ts `classify` rebuilds the journal and takes our snapshots,
  but leaves this conflict to a person, although its resolution is the same
  every time.
- **Suggestion:** in scripts/merge.ts `classify`, add a class for a conflict
  whose hunks lie only in measure-format.ts's WORKER_FILES blob lines.
  Resolve it by taking our side and running `answer-cache.ts --worker-blob
  --write` on the merged tree. Then print the line `--worker-blob` prints
  ("the formats stay the change's decision"), so the lead still decides any
  ANSWER_FORMAT or JOB_FORMATS bump.
  
  Any other hunk in that file stays a manual conflict. A test in
  tests/merge.test.ts would check `classify` and the resolution on a
  conflicted measure-format.ts made in a temporary repository
  (tests/helpers/script-copy.ts copyScriptClosure).
- **Files:** scripts/merge.ts, scripts/answer-cache.ts, tests/merge.test.ts
- **Why it helps:** after this round's worker edits, every round that touches
  the engine's readings or the worker hits this conflict. The fix removes one
  hand-resolved conflict per such merge. The risk is low, because a blob is
  only a hash of the merged file.

## 3. measure-worker.ts runs other commits' engines, which a moved engine function must allow for

- **What happened:** replacing measure-worker.ts's own readings check with
  the engine's `readingProblem` broke measures at older commits. The worker
  imports the measured tree's @efsim/engine, not this tree's, so a base
  before round 70 has no `readingProblem`. I found this only by reading the
  worker's top lines, which already feature-detect `allAssumptions`. Then I
  wrote a second fallback, for `readingProblem` and `isReading`. Nothing in
  the worker's header, docs/design/tests.md or CLAUDE.md's WORKER_FILES text
  says that the worker runs against other trees' packages.
- **Cause:** the rule that "a worker module calls the measured tree's
  packages and must work at every kept commit" lives only in the code's
  existing fallbacks. A brief that says "point 2 call sites only" invites a
  plain call.
- **Suggestion:**
  - Add one line to scripts/measure-worker.ts's header and to
    docs/design/tests.md's measuring section: "the worker imports the
    measured tree's packages (`--at`, `--base`): a call to an engine or logs
    export added after the oldest commit a measure may name feature-detects
    it, as `allAssumptions` and `readingProblem` do".
  - Optionally, `node scripts/identity.ts --base <old ref> --worker` already
    runs both workers; a test could import the worker's job context against
    a stub engine that lacks a new export, and expect the fallback.
- **Files:** scripts/measure-worker.ts, docs/design/tests.md
- **Why it helps:** the next change that moves an engine function into one
  shared place, as this round's point 2 did, knows to keep the old path. The
  cost is two lines of docs.

## What worked well

- `node scripts/identity.ts --base f8b1f3b` gave a "same" proof for the whole
  branch in one run. With it, snapshots:update reused the pending step and
  premerge's log suites agreed.
- `node scripts/runstate.ts wait … --limit 9.5` worked across a container
  restart that killed a snapshots run: `--where` named the stopped run, and
  rerunning it cost nothing but the queue.
- `scripts/bash-guard.ts --check-file` tested the edited guard before its
  merge, without touching the hook the main checkout runs.
- docs/for-the-lead/ blocks with check-links' "proposed for the lead" let the
  CLAUDE.md lines go in at the merge with no stale-citation failure on the
  branch.

## Outcome (round 71)

- 1 (A shallow clone fails a test that names an old commit): done (36e8f47c): agent B: setup-worktree says when the clone is shallow.
- 2 (Two branches that touch worker files conflict on the WORKER_FILES blobs): done (28622464): agent B: `npm run merge` sets the WORKER_FILES blob ids of a measure-format.ts blob conflict.
- 3 (measure-worker.ts runs other commits' engines, which a moved engine function must allow for): done (ea74848d): agent A: measure-worker.ts and docs/design/tests.md say the worker runs other commits' engines.
