# For the lead: round-110-b

CLAUDE.md "Correctness", the Tests paragraph: `lint:changed` as it is now (a test file runs once per state of its
inputs, the whole project's typecheck, incremental, `--expect`), shorter by what the script's `--help` says.

```
@@@ CLAUDE.md
<<<<<<<
lint:changed` (ESLint on the files changed since `main`, seconds, its
last line `EFSIM-DONE lint-changed pass|fail` after a `FAIL:` line per
failed step, the
typecheck of the changed files and their direct importers when the
whole one doesn't run, the test files naming a declaration a changed
script or package changed (test-inputs.ts namedTestsOf: by its code
uses, comments and prose left out; a name more than eight files use
without importing it, "too common", by its importers, `--related
--named` too; after them the test files naming an exported caller of a
changed function, one hop, callersOf, round 84) within 30 s of their
premerge times, a changed source's
own test file (tests/<base>.test.ts) beside that budget, the rest named
(`--named-budget <s>`, 0 names them only; a vitest step whose only
failures are timeouts re-runs those files alone with a 300 s timeout, as
premerge does, and a pass there is a pass the commit guard takes,
lint-changed.ts vitestWithRerun, round 72; a changed file whose code an
added file took runs the tests quoting its path, moveSources), a line at
its start when
=======
lint:changed` (ESLint on the files changed since `main` and the
project's typecheck, incremental; its
last line `EFSIM-DONE lint-changed pass|fail` after a `FAIL:` line per
failed step, which names the failing tests; the test files naming a
declaration a changed
script or package changed (test-inputs.ts namedTestsOf: by its code
uses, comments and prose left out; a name more than eight files use
without importing it, "too common", by its importers, `--related
--named` too; after them the test files naming an exported caller of a
changed function, one hop, callersOf, round 84) within 30 s of their
premerge times, a changed source's
own test file (tests/<base>.test.ts) beside that budget, the rest named
(`--named-budget <s>`, 0 names them only); a test file that passed at
the same inputs, here or in premerge, isn't run again, nor by premerge
after a pass here (round 110); files that only timed out re-run alone
with a 300 s timeout, as in premerge; a tests/slow/ file is named, never
run; a failure a later commit mends:
`-- --expect "<words of its line>"`, never `--no-verify`, which hides
the next one too (round 110); a changed file whose code an
added file took runs the tests quoting its path, moveSources; a line at
its start when
>>>>>>>
```

The same paragraph's end: no check asks for a typecheck of its own any more.

```
@@@ CLAUDE.md
<<<<<<<
scripts/measure-jobs/), the fakeReplay tests
and the typecheck when BuffReplay or tests/helpers/replay.ts changed, and
=======
scripts/measure-jobs/), the fakeReplay tests
when BuffReplay or tests/helpers/replay.ts changed, and
>>>>>>>
```

"Worktrees and sub-agents", the commit recipe: the guard judges each commit it can read in a call, a message file by its
text alone, and an amend by what is staged.

```
@@@ CLAUDE.md
<<<<<<<
  (a new file `git add`ed first; the guard refuses a commit by pathspec
  of a path git doesn't know, or of TypeScript `npm run lint:changed`
  didn't pass at those contents, scratch/lint-changed.json, a file
  restored to the merge base's text counted as passed; beside another
  change's failure, `npm run lint:changed -- --paths <files>` checks
  those alone and adds their pass to the record, round 73; `--no-verify`
  overrides; and a message file holding the last commit's message after
  git's cleanup, the subject of one of the branch's last ten commits, or
  written before HEAD was committed: a Write refused in the same batch,
  round 70; `--amend` passes)
=======
  (a new file `git add`ed first; the guard refuses a commit
  of a path git doesn't know, or of TypeScript `npm run lint:changed`
  didn't pass at those contents, scratch/lint-changed.json, a file
  restored to the merge base's text counted as passed; beside another
  change's failure, `npm run lint:changed -- --paths <files>` checks
  those alone and adds their pass to the record, round 73; `--no-verify`
  overrides; and a message file holding the last commit's message after
  git's cleanup or the subject of one of the branch's last ten commits,
  round 70, `--amend` aside; rewording alone: `git commit --amend --only
  -F <file>`: without `--only` or paths an amend takes all that is
  staged, refused where the last commit didn't touch it, round 110)
>>>>>>>
<<<<<<<
  both folders, `-- docs/friction docs/friction-done`). Commit in a
  call of its own once the checks passed, never chained after them (`…
  | head && git commit` commits on head's exit status). The words
=======
  both folders, `-- docs/friction docs/friction-done`). Commit in a
  call of its own once the checks passed, never chained after them (the
  guard refuses TypeScript so). The words
>>>>>>>
```
