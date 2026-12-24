# Friction round 84 A: run records, lint's callers, the guard, small tools (2026-12-21)

Task: agent A of friction round 84, eleven weighted points of the round-73, 74, 75 and 81 reports, all tooling
(branch worktree-agent-ade29cf05fdcdf8fa, base bc557a4d). A light round: three points.

## 1. A premerge of one minute of work waited 29 minutes in the short lane

- **What happened:** my final premerge had one suite left to run (the logs suite's passes were reused), expected at
  88 s, so it queued as a short job. It waited about 29 min,
  behind the main checkout's `measure --unaided` (estimated 4 min, still running past 20), an identity (~9 min) and
  two rollouts.ts jobs (~9 min each). `node scripts/with-lock.ts --history 3` shows it isn't one case: 15 `efsim
  rules` runs with a median run of 1 min waited a median of 32 min.
- **Cause:** lockqueue.ts orders the lane by arrival. A quick short job (QUICK_MS, 3 min or less) gets a fixed 15 min
  head start (QUICK_HEAD_START), which is less than what already waits once six agents queue 9-minute short jobs. The
  running job then can't be passed either until it is past 3× its estimate, and the `measure --unaided` estimate was
  about a fifth of its run.
- **Suggestion:** try an order by how long a job has waited against its expected run (waited ÷ expected, highest first,
  so a 1-minute job passes a 9-minute one soon and no long one starves), beside the present rule in `with-lock
  --history 72 --what-if` (lockqueue.ts replayArrivals), and keep it only if the short lane's median and longest waits
  both improve. Apart from that, look at why the unaided measure's estimate was 4 min for a run of 21. Not tried.
- **Files:** scripts/lockqueue.ts (queueOrder, QUICK_HEAD_START), scripts/measure-queue.ts (the unaided run's
  estimate), tests/testlock.test.ts, docs/design/tests.md
- **Weight:** 2
- **Why it helps:** in a round of several agents each one ends with a premerge, and most of its time is this wait. The
  risk is a long short job waiting longer, which the what-if's longest wait shows.

## 2. `test-inputs.ts --related` takes 40 s because it resolves the same imports again for every test

- **What happened:** I ran `node scripts/test-inputs.ts --related scripts/lint-changed.ts scripts/test-inputs.ts
  --named` to check my change to it. Chained after a lint:changed it ran past the Bash call's 2 minutes. I ran it
  again alone (68 s under load), suspected my own change, built an at-commit copy of the base to compare (the same
  47 s of CPU there) and took a profile. About five minutes, for a cost that was there before me.
- **Cause:** relatedTests walks each of the 399 test files' closure on its own, and ImportGraph.deps answers a file's
  imports anew each time: of 47 s, 46 are in deps (resolve 32 s, most of it path.normalize). `--related` does the walk
  twice for the two readings (names and barrels) and once more per changed file in reachesAllLines, which alone is
  30 s of the 47.
- **Suggestion:** keep deps' answer per file and reading in the graph, whose tree never changes. Tried on an at-commit
  copy: a private `depsOf` map keyed `${named}\0${file}` in ImportGraph, deps reading it and the present body moved to
  a `readDeps`. `--related packages/engine/src/timeline/landing.ts scripts/usage.ts --at be2227e5 --since bc557a4d~20`
  gives the same output to the byte in 3.6 s in place of 40.8 s. The tests weren't run on the copy.
- **Files:** scripts/test-inputs.ts (ImportGraph.deps), tests/test-inputs.test.ts
- **Why it helps:** CLAUDE.md sends agents to this command before running tests. premerge's keys, smoke, lint:changed
  and snapshots build the same graph, so they may gain too (not measured). The kept arrays are shared: deps' callers
  must not change them (none does today).

## 3. The guard refuses a commit message written before the previous commit, though it is a new one

- **What happened:** I wrote each commit's message file while the previous point's checks ran, one new
  `scratch/msg-<n>.txt` per commit as CLAUDE.md asks. Twice (points 8 and 11) the guard refused: "was last written
  before the last commit, so it holds an earlier commit's message". It didn't: both held messages no commit had. Each
  time I wrote the same text into another new file and committed again.
- **Cause:** bash-guard.ts staleMessage has three tests: the last commit's message, the subject of one of the
  branch's last ten commits, and the file's time against HEAD's. The case behind them (round 70: a Write refused in
  the same batch left an earlier commit's message in the file) is caught by the first two; the third also refuses
  every message drafted ahead.
- **Suggestion:** drop the time test, or let it refuse only where the file's subject is that of any commit since the
  merge base with main (more than the last ten), and otherwise print the subject it is about to commit as a note.
  Tried by calling staleMessage from a scratch script: without `mtimeS` my refused message passes, and an earlier
  commit's message is still refused by its subject.
- **Files:** scripts/bash-guard.ts (staleMessage), tests/edit-guard.test.ts, CLAUDE.md's commit paragraph ("or written
  before HEAD was committed", through docs/for-the-lead/)
- **Why it helps:** drafting the next message during a wait stops costing a rewrite and a call. What would no longer be
  refused is a leftover message that was never committed; the note shows it.

## What worked well

- Each report's own episode made a check: the callers' rule was run on the report's commit (1b9cc64a) and then over
  the last 40 code commits, which showed the two limits it needed before any agent met them.
- `lint:changed -- --paths` for one point's files: seconds of tests in place of every test the branch had touched.
- `node scripts/edit.ts` for every edit of several places, tests included.
- `test-inputs.ts --log-reach` and premerge's preflight both said no snapshots:update was due, and why.

## Outcome (round 110)

- 1 (A premerge of one minute of work waited 29 minutes in the short lane): in the backlog (2026-12-24-backlog-after-round-110.md point 34, share 6)
- 2 (`test-inputs.ts --related` takes 40 s because it resolves the same imports again for every test): done (06718b3e): agent B: `test-inputs.ts --related` takes 4 to 6 s, 59 to 65 before
- 3 (The guard refuses a commit message written before the previous commit, though it is a new one): done (1928bb4e): agent B: a message file is judged by its text alone, not by when it was written
