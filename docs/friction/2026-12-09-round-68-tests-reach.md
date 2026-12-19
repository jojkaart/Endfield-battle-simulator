# Round 68 D: tests' reach, lint-changed, hold-out paths, split-module (2026-12-09)

Task: friction round 68, agent D. Ten points: comment-blind log reach,
`--log-reach` and its kept run, a shared scripts/holdout-paths.ts, the
usage.ts chain, the too-common rule in `--related --named`, a source
scan's self-registration, a comment-only interface change, lint:changed's
own test file, split-module's `--to` path, and a vitest-progress real-run
test. Branch worktree-agent-a0dac3bce34fed00f, base 72f4768.

## 1. A throwaway repository's copied scripts missed a new import; only the full premerge caught it

- **What happened:** point 3 made scripts/journal.ts import
  `HOLDOUT_PATHSPECS` from the new scripts/holdout-paths.ts.
  tests/merge.test.ts builds a throwaway git repository and copies a fixed
  list into it: `for (const f of ["journal.ts", "merge.ts", "usage.ts"])
  copyFileSync(...)`. It then runs `node scripts/journal.ts` there, which
  failed to load the missing module ("Command failed: node
  scripts/journal.ts", 2 tests).
  - lint:changed didn't run merge.test.ts. It names a test by the
    declarations it uses, and merge.test.ts names nothing from
    holdout-paths.ts. Its only link to the change is a file name in a
    string list.
  - The failure showed up only in the full premerge after the second
    merge of main. That cost a second premerge: about 11 min of default
    suite plus the lock's queue.
  - The fix was one word: holdout-paths.ts added to the list (73a95fd).
- **Cause:** the test hard-codes which scripts make up a runnable closure.
  An import a script gains later breaks it silently, and nothing in the
  reach tools connects "a script this test copies by name" to "that
  script's imports changed".
- **Suggestion:** two parts.
  - Add `copyScriptClosure(root, entries)` in tests/helpers/ (e.g.
    tests/helpers/script-copy.ts). It copies each entry script and,
    recursively, every relative `./x.ts` it imports statically.
    tests/merge.test.ts would call it with `["journal.ts"]` (plus
    merge.ts if the child ever runs it), instead of a list.
  - A source-scan check in tests/test-inputs.test.ts: a test file that
    calls copyFileSync or cpSync on a `scripts/` path goes through the
    helper.
  Today only tests/merge.test.ts copies scripts (a grep for
  copyFileSync and cpSync under tests/ finds four files, and the other
  three copy a fixture or packages/), so the helper costs little. Not
  tried: it's new code, not a command form.
- **Files:** tests/helpers/script-copy.ts (new), tests/merge.test.ts,
  tests/test-inputs.test.ts
- **Why it helps:** the next script that gains an import (holdout-paths.ts
  is now imported by nine scripts) doesn't fail a premerge an hour after
  the change. The risk is small: the helper copies a few more files.

## 2. snapshots:update replayed every pending log twice for a change identity had proven a move

- **What happened:** point 4 moved the package linking out of
  scripts/setup-worktree.ts into scripts/worktree-links.ts, which
  vitest.shared.ts imports. That puts the move inside the pending logs'
  check key: lint:changed said "this branch reaches the pending logs'
  check (closure scripts/setup-worktree.ts, closure
  scripts/worktree-links.ts, closure vitest.shared.ts)".
  - `node scripts/identity.ts --base main` then answered "replay records:
    0 of 100 development log(s) differ; hold-outs: 0 of 29 differ …
    Everything hashed is the same: a move".
  - snapshots:update still ran its pending step in full ("no kept run read
    these inputs (key ee46823490e9 …)"), and again after the second merge
    of main ("key 7fc10175f485"): about 15 min of locked suites each time.
  - Both runs ended "No log's verdicts moved". identity had already said
    so in about 4 min.
- **Cause:** snapshots:update reuses pending files only by an input-key
  match (snapshots.ts keptPending, test-inputs.ts logCheckKey). identity's
  proof that every replay record and verdict is unchanged is a separate
  result that snapshots:update doesn't read.
- **Suggestion:**
  - identity writes a proof record when it ends "same": its base commit,
    the tree, the logs it hashed and the hold-outs' count.
  - snapshots:update, when no kept run matches the key, looks for such a
    proof whose tree is the current tree and whose base has a kept pending
    run. If one exists, it copies the base's pending and hold-out files
    and says so ("pending step reused from <base>: identity proved a
    move").
  - A test first checks that identity's hash covers every field the
    pending snapshot files hold, including the describing keys (bias,
    share, category). If it doesn't, identity hashes the snapshot entries
    themselves.
- **Files:** scripts/identity.ts, scripts/snapshots.ts,
  tests/snapshot-file.test.ts, tests/identity.test.ts
- **Weight:** 3
- **Why it helps:** a move or a tooling change that reaches the check's
  closure would cost one identity run (about 4 min), not a full pending
  step per snapshots:update. The risk is a field identity doesn't hash;
  the coverage test guards it.

## 3. A commit took the previous commit's message from a stale scratch/msg.txt

- **What happened:** I sent two tool calls in one turn: the Write tool
  rewriting scratch/msg.txt, then `git commit -F scratch/msg.txt --
  tests/merge.test.ts`.
  - The Write was refused ("File has not been read yet": the file came
    from before the context summary).
  - The commit still ran, under the old message "For the lead: round 68
    D's CLAUDE.md lines", the subject of the commit before it.
  - I caught it in the commit's output and amended.
  - Unnoticed, `friction.ts outcomes` and `summary` would have credited
    the fix to the wrong point, since they read commit subjects.
- **Cause:** one message file is reused for every commit, and nothing
  checks that its text is new. The Write tool's read-before-write rule
  makes a refused rewrite likely right after a summary.
- **Suggestion:** scripts/bash-guard.ts, on `git commit -F <file>`, reads
  the file's first line. It refuses when that line equals the subject of
  HEAD or of one of the branch's last ten commits, saying "the message
  file still holds <hash>'s subject: rewrite it" (`--amend` excepted).
  Not tried: it's a new guard check, not a form of an existing one.
- **Files:** scripts/bash-guard.ts, tests/bash-guard.test.ts
- **Why it helps:** it stops a wrong subject before it reaches the
  outcome tools, at the cost of one git call per commit command.

## 4. A test's own `// scans:` header didn't stop the text match from flagging it

- **What happened:** tests/holdout-paths.test.ts carries `// scans:
  scripts/` (point 6's header). One of its test inputs held the string
  `"packages"` beside a folder listing. tests/test-inputs.test.ts's
  unregisteredScan then reported it as an unregistered packages/ scan.
  The workaround was to change the literal to `"docs"`.
- **Cause:** test-inputs.ts unregisteredScan treats the header only as
  extra registration (`own.some((p) => p.startsWith(...))`). It still
  runs the folder-literal text match over the whole file, test data
  included.
- **Suggestion:** a file with a `// scans:` header is judged by its header
  alone: unregisteredScan returns undefined once `headerScans(text)` is
  defined. `// scans: none` would declare a file that lists folders but
  scans no tree (today that needs a NOT_SCANS entry in test-inputs.ts).
- **Files:** scripts/test-inputs.ts, scripts/registry-checks.ts,
  tests/test-inputs.test.ts
- **Why it helps:** a test that declares what it scans is no longer
  second-guessed by string literals in its data, and opting out moves
  from a central list into the file itself.

## What worked well

- identity's "same" answered whether a move changed anything in minutes,
  well before snapshots:update finished.
- `runstate.ts --where` after the container restart named the killed
  premerge, the clean tree and the finished runs in one call.
- `premerge --preflight` caught that main had moved by 14 commits before a
  doomed run queued.
- `npm run journal` resolved both journal merge conflicts without any
  hand editing.
- scripts/edit.ts blocks and the for-the-lead dry run made the CLAUDE.md
  proposals checkable against the merged CLAUDE.md.

## Outcome (round 70)

- 1 (A throwaway repository's copied scripts missed a new import; only the full premerge caught it): done (6f936c36, 2c287d25): agent D: tests/helpers/script-copy.ts copyScriptClosure copies a script with its imports; tests/test-inputs.test.ts tests it and refuses a hand copy of a script.
- 2 (snapshots:update replayed every pending log twice for a change identity had proven a move): done (e70c7d6e): agent D: identity over every log hashes each log's snapshot entry too, and its "same" keeps a proof that snapshots:update reads to copy the pending step's files.
- 3 (A commit took the previous commit's message from a stale scratch/msg.txt): done (1cb87b9f): agent E: the bash guard refuses a stale message file (by git's cleanup, a recent commit's subject or its age).
- 4 (A test's own `// scans:` header didn't stop the text match from flagging it): done (70c7db24): agent E: a test's `// scans:` header judges that test alone; the registry has tests of its own.
