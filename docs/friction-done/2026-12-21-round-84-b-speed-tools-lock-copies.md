# Round 84 B: speed measurements, the lock's copies, the merge script (2026-12-21)

Task: friction round 84's agent B, nine points on bench, profile, with-lock,
the merge script and the speed probes. All were done; scripts, tests and
docs only.

Branch: worktree-agent-a0176b1a2ac6aae9b, base bc557a4d. Journal entry:
[2026-12-21-13](../journal/2026-12-21-13-round-84-b-speed-measurements-that-say-their-noise-and-the.md).

## 1. A row added to scripts/probes/README.md makes premerge run every test file again

- **What happened:**
  - My branch changed scripts, tests and docs, and `test-inputs.ts
    --log-reach` said "none". Premerge still ran the whole default suite
    (383 files, 477 s) and 13 of the 17 slow files (223 s) under the lock,
    after a wait of about 25 min.
  - Its log doesn't say why. I found out only while writing this report:
    `node scripts/test-inputs.ts --changed 932a3b8d 248a4ebb --why` prints
    "399 shared scripts/probes/README.md". Without that one line, 70 of the
    384 `*.test.ts` files at the branch's head have a moved key.
  - The probes' README takes a new row from almost every round, so this
    isn't rare. Of the two merges into main before mine, the one that
    touched it (bc557a4d) moved all 383 keys. That one also changed kits,
    and its keys move without the README too. The one that didn't touch it
    (932a3b8d) moved 61.
- **Cause:** test-inputs.ts `sharedLines` puts every non-TypeScript file
  under packages/, tests/ and scripts/ into every test file's key. That is
  meant for tables, configs and kit JSON. scripts/probes/README.md is the
  only Markdown file tracked under those folders, and it goes in with them.
  The logs check's key already leaves Markdown out (`notReadByLogCheck`,
  round 68); the ordinary keys don't.
- **Suggestion:**
  - `sharedLines` skips `.md` files. A test that reads the README still gets
    it through the folder or scan part of its key. I checked this by calling
    `inputKeys` with a `sharedOut` that drops `.md` files, on a tree where
    only the README differs. 64 test files still move, among them
    tests/doc-links.test.ts, the one whose links depend on it. I have not
    made the change itself.
  - tests/test-inputs.test.ts pins both halves: an edited README moves
    doc-links' key and not, say, tests/damage.test.ts's or another test
    of one engine module.
  - Premerge says at its start when one shared input moves every key: "every
    test file runs again: shared <path> changed". `keyReasons` has the words
    already.
- **Files:** scripts/test-inputs.ts (`sharedLines`), scripts/premerge.ts,
  tests/test-inputs.test.ts
- **Why it helps:** a branch that adds a probe and no engine code would run
  about a fifth of the files, not all of them, and hold the lock that much
  less. The risk is a test that reads the README by a path its key can't
  see. None turned up: only tests/test-inputs.test.ts and
  tests/lint-changed.test.ts name the file, as made-up paths.

## 2. The bash guard skips its commit checks when the commit is chained with another command

- **What happened:**
  - `npm run lint:changed` ended `EFSIM-DONE lint-changed fail`: a registry
    test failed (tests/runstate.test.ts, for my new scripts/copy-outputs.ts).
    I had queued the commit in the same batch, expecting the guard to refuse
    it after a failure. It went in.
  - lint:changed did its part: it writes the pass record
    (scratch/lint-changed.json) only on a pass. The commit call was `git
    commit -q -F scratch/msg-6.txt -- <paths>; sed -n … <file>`, with a read
    for the next point after the `;`.
  - I fixed the test and amended the commit. Without the FAIL line in the
    batch's output, the next agent to notice would have been premerge.
- **Cause:** bash-guard.ts `commitPathspecs` returns undefined for a chained
  command (`chained(command)`), so `commitPathsRefusal` skips all three
  checks: unknown paths, TypeScript no passing lint:changed checked, and
  dropped exports. Nothing says they were skipped.
- **How to reproduce** (nothing is committed; the hook uses the same code):
  1. Append `const wrong: number = "x";` to scripts/shell-words.ts, without
     running lint:changed.
  2. Write one of these commands to scratch/guard-cmd.txt and run `node
     scripts/bash-guard.ts --check-file scratch/guard-cmd.txt`:

     | Command | Verdict |
     | --- | --- |
     | `git commit -q -F scratch/msg-repro.txt -- scripts/shell-words.ts` | refused: "no passing lint:changed checked as it stands" |
     | the same, then `; git log --oneline -1` | ok |
     | the same, then `&& git log --oneline -1`, or a newline and that command | ok |
     | `git add scripts/shell-words.ts && ` and the same | ok |
     | `git commit -q -F scratch/msg-repro.txt` (no `--`) | ok |
     | `git commit -qam x` | ok |

  3. Put scripts/shell-words.ts back.
- **Suggestion:**
  - Split the command at its top-level `;`, `&&`, `||` and newlines, as
    `chained` already finds them, and give each part that is a `git commit
    … -- <paths>` to `commitPathsRefusal`. The first row above is that
    check: the same part alone is refused.
  - `git add x && git commit … -- x` would then be refused for its unknown
    path. That is the documented form already: the add in a call of its own.
  - A `git commit` without `--` could check the staged TypeScript files
    (`git diff --cached --name-only`), or `-a`'s tracked changes. A merge's
    commit has to be let through: it takes main's files, which no
    lint:changed on the branch recorded.
  - Not tried as code.
- **Files:** scripts/bash-guard.ts (`commitPathspecs`, `commitPathsRefusal`),
  tests/edit-guard.test.ts
- **Why it helps:** the rule "a commit needs a passing lint:changed" is
  relied on when calls are batched. Today it holds only for a lone command,
  and an agent who chains one read after the commit loses it without a word.
- **Weight:** 1

## 3. lint:changed's last lines don't name the registry test that failed

- **What happened:** the closing FAIL line listed ten test files, then
  "(registry checks: vitest's FAIL lines above name the file)". I read the
  end of the output through `tail`, as one does with a run of several
  hundred lines, so the name was gone. I ran eight of the ten files again to
  find the one (tests/runstate.test.ts), about 20 s and one more call.
- **Cause:** since round 71 the registry checks run as one vitest process.
  lint-changed.ts builds the FAIL detail from the list it asked for, though
  `vitestWithRerun` has that run's JSON report, which names each failed
  file and test.
- **Suggestion:** the detail comes from the report: `lint:changed: FAIL:
  tests/runstate.test.ts "leaves scratch/runs/ to the run records…" (1 of 10
  registry checks)`, then the command that runs it alone. The list of ten is
  only for a run that wrote no report. The named tests' and the moved
  sources' FAIL lines have the same shape and could use the same helper. Not
  tried.
- **Files:** scripts/lint-changed.ts, tests/lint-changed.test.ts
- **Why it helps:** the two lines every agent reads say what to fix.

## 4. A helper only scripts use, put in packages/, moves every test's key

- **What happened:** two reports proposed `youngGenerationEnv()` in
  packages/data/src/heap.ts, beside the flag it uses, and I wrote it there
  first. No package reads it, only nine scripts. The change was working when
  I noticed what it would cost, and I moved it to scripts/young-generation.ts
  and edited the nine imports again.
- **Cause:** nothing warns when a suggestion is written or when the brief is
  cut. The measured difference for one more export (`logReach` and
  `inputKeys` on an edited tree):

  | File | Reaches the pending logs' check | Test files whose key moves |
  | --- | --- | --- |
  | packages/data/src/heap.ts | yes | 384 of 384 |
  | scripts/young-generation.ts | no | 48 of 384 |

  heap.ts reaches them all because the vitest configs import it.
- **Suggestion:**
  - A line in docs/friction/README.md under "What a report contains",
    **Files:**: a helper only scripts/ use goes in scripts/, even when the
    constant it reads is a package's, since a packages/ file moves the log
    check's and most tests' keys.
  - `friction.ts size --files` could flag a Files line that names one
    packages/ file among scripts/ files only: "read by scripts alone? then
    scripts/ keeps the logs' and tests' passes".
- **Files:** docs/friction/README.md, scripts/friction.ts
- **Why it helps:** it saves the rework when noticed. When not, it saves
  replaying every log and rerunning every test for a script's helper.

## What worked well

- **A private lock queue** (`EFSIM_TEST_LOCK_FILE=<file>`): I tried
  `with-lock --at`'s copy-back for real in one second, without queueing
  behind five other agents.
- **Running the old and new probes on the same command and diffing the
  output:** the censuses are exact counts, so "the same but for CPU seconds"
  proved the shared hook.ts in two short runs.
- **Making real merges again:** a detached worktree at a past merge's first
  parent, merged with the new code and compared with the hand merge, tested
  the merge rule on the cases that caused the report.
- **The reports' tried forms:** "I tried it: `NODE_OPTIONS=…` reports a new
  space of 128 MB" and the quoted failing bench command let me start from a
  known answer.
- **Premerge's preflight** said that no snapshots run was needed, which saved
  a second lock ticket.

## Outcome (round 110)

- 1 (A row added to scripts/probes/README.md makes premerge run every test file again): done (5ef47e14): agent B: a Markdown file under scripts/ is an input of the tests that read it, not of every test
- 2 (The bash guard skips its commit checks when the commit is chained with another command): done (1131da99, 6887d47d): agent B: the guard judges each `git commit` of a call it can read, by its paths, `--all` or the index
- 3 (lint:changed's last lines don't name the registry test that failed): done (0ff52d09): agent B: a failed step names up to five failing tests and the command that runs their files alone
- 4 (A helper only scripts use, put in packages/, moves every test's key): closed: the helper was moved; once (hit by one report, and a fix costs more)
