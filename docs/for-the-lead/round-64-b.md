# For the lead: round-64-b

Round 64's agent B (lint, tests' reach, premerge and the guard).

"Worktrees and sub-agents", the "Long runs" item: one Monitor per run's
output file, and what to do after a summary (the round-63-gilberta-camille
report point 2; `runstate --where` now marks a run whose process is gone
without an EFSIM-DONE line as STOPPED).

```
@@@ CLAUDE.md
<<<<<<<
  completion notice is enough, Monitor only for a job with an EFSIM-DONE
  line; never `| tail` a background test run, give it
=======
  completion notice is enough, Monitor only for a job with an EFSIM-DONE
  line, one Monitor per run's output file; after a summary, `node
  scripts/runstate.ts --where` first (a run whose process is gone
  without an EFSIM-DONE line reads STOPPED: stop its Monitor, `--rerun`
  starts it again) before a new Monitor; never `| tail` a background test run, give it
>>>>>>>
```

"Tests:", the `npm run lint:changed` sentence: its closing verdict, the
tests naming a changed declaration, the registry's text match on a
changed test file and the journal note (the round-62-views-kit-checks
report point 1, the round-62-measure-reach report point 1, the
round-62-guards-paperwork report point 2, the round-62-rules-lock report
point 3).

```
@@@ CLAUDE.md
<<<<<<<
lint:changed` (ESLint on the files changed since `main`, seconds, the
typecheck of the changed files and their direct importers when the
whole one doesn't run, `smoke --examples` for a changed kit file, the
=======
lint:changed` (ESLint on the files changed since `main`, seconds, its
last line `EFSIM-DONE lint-changed pass|fail` after a `FAIL:` line per
failed step, the
typecheck of the changed files and their direct importers when the
whole one doesn't run, the test files naming a declaration a changed
script or package changed (test-inputs.ts namedTestsOf) within 30 s of
their premerge times, the rest named (`--named-budget <s>`, 0 names
them only), the source-scan registry's text match on each changed test
file, a note when the branch changes code and adds no journal entry,
`smoke --examples` for a changed kit file, the
>>>>>>>
```

"Worktrees and sub-agents", the premerge sentence: `--preflight` before
anything queues and `--stop-if-main-moved` (the round-62-views-kit-checks
report point 3 and the round-63-gilberta-camille report point 3).

```
@@@ CLAUDE.md
<<<<<<<
no further suite once they no longer fit, and ends `EFSIM-DONE premerge
partial` (exit 75): the passed steps are reused, so run it again rather
than raising the limit. A game-data
=======
no further suite once they no longer fit, and ends `EFSIM-DONE premerge
partial` (exit 75): the passed steps are reused, so run it again rather
than raising the limit. Before the final snapshots:update and premerge
queue: `node scripts/premerge.ts --preflight` (seconds, no lock: a clean
tree, the journal entry, main's code or snapshot commits merged, the
docs/for-the-lead/ files still applying); premerge and snapshots:update
say at their start when main has code or snapshot commits the branch
lacks, and with `--stop-if-main-moved` stop there or give up the lock's
wait when main moves meanwhile (`partial`: merge main, run it again). A game-data
>>>>>>>
```
