# Round 140 B: a fill that names its code too late (2026-12-26)

Task: five friction points on examples, team pages and documents. Branch: worktree-agent-a34db0faa93067aa2, base
ab1cf7d5, merged at 59e4a85c.

Two points. The first is a mistake of mine that is on main, found while writing this report.

## 1. A page's fill can keep the old code's numbers under the new code's key

- **What happened:** since ea5f8974 a fill keeps what each case came to under a key of all code. `fill` in
  scripts/team-pages.ts reads that key after it loaded its modules, and since 2ed71ec5 also after it asked which test
  files have no pass, which took 3 to 8 s here. An edit in between isn't noticed: the old code plays, and its numbers are
  kept as the new code's. Tried: clock.ts edited 3 s after the start (a comment, own cache folder); the fill went on,
  played 16 cases and kept them under the edited file's key. Had it been a rule, every later fill at that code, in any
  worktree, would have taken the old numbers, and the page's head would have named the new code.
- **Cause:** the refusal that is there ("the code was changed while it was loaded") compares two readings that both come
  after the loading. I put the slow question in front of it a commit later and didn't look at the order again; the tests
  give `TeamPage` a cache and never run `fill`.
- **Suggestion:** the line `const [now, earlier] = [treeCodeKey(ROOT), answerCache(ROOT, {})]` becomes the first of `fill`.
  Tried with the same edit: "the code was changed while it was loaded: start again". What is left is the time Node takes to
  import the modules, under a second; a file under packages/ or schemas/ newer than `performance.timeOrigin` refused at the
  same place would close that too (not tried).
- **Until then:** don't edit packages/ or schemas/ in the first 10 s of a fill; a fill in doubt is made again with
  `EFSIM_NO_ANSWER_CACHE=1`. My own fills had no edit beside them.
- **Files:** scripts/team-pages.ts, tests/team-pages.test.ts
- **Why it helps:** the point asked for exactly this never to happen: "a wrong 'still today's' is worse than ten minutes".

Closed by the lead: the key is read first in `fill`.

## 2. A fill can't be stopped by the usual signal

- **What happened:** the trial above sent the fill SIGTERM at each of its 16 cases, and it played on until I killed it by
  its process id with SIGKILL. A stopped fill that goes on would still write its page minutes later, over whatever was
  edited since.
- **Cause:** done-line.ts `doneJob` takes the signals over to stop its child processes first. Of the scripts that use it
  only team-pages.ts does its work in its own process without a pause, so the handler never gets its turn.
- **Suggestion:** `doneJob` hands its body a `run`; team-pages.ts starts its fill through that as a child process, as the
  others do their work, or it leaves the signals alone, having nothing to clean up. Not tried.
- **Files:** scripts/team-pages.ts, scripts/done-line.ts, tests/done-line.test.ts
- **Why it helps:** a fill takes up to 12 minutes, and stopping it is what one does on seeing a mistake.

## What worked well

- `lint:changed` and `premerge` with passes that count again: the whole premerge took 12.5 minutes.
- Trying the claim of a report before writing it: point 2 came out of the trial of point 1.

## Outcome (round 140)

- 1 (A page's fill can keep the old code's numbers under the new code's key): done by the lead, 4da4b44a: `fill` reads the key before it loads anything
- 2 (A fill can't be stopped by the usual signal): carried (2026-12-26-backlog-after-round-140.md point 3)
