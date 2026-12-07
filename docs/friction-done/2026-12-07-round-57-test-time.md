# The test suites' time (2026-12-07)

Task: round 57's agent D. Measure where the default and logs suites' time
goes, cut the shared costs without changing behaviour, and add
scripts/test-times.ts with premerge's review flag. Branch
`worktree-agent-a1dfec5bdf16bf848`, base 525a2a9. The result is the
replay memo (packages/logs replaymemo.ts) and the default suite at ×0.69
wall and CPU.

## 1. A whole-suite A/B can't be queued at a fixed commit

- **What happened:** Each A/B of a suite (base against tree, plain
  against memo, memo check mode) was a whole default or logs run of 13 to
  19 min. Each one waited 30 to 81 min in the test lock's queue. I
  wrapped them as `node scripts/with-lock.ts --name … npx vitest run …`,
  but with-lock starts its command when the lock frees, so the run reads
  the working tree as it is then, not as it was when queued. I kept
  editing while one run waited (the memo check mode), so I had to stop it
  and queue it again. That cost one lost queue wait of about 40 min. To
  run at fixed code I then made each copy by hand:
  `node scripts/at-commit.ts <ref>`, then
  `with-lock … bash -c "cd scratch/at/<hash> && npx vitest run …"`. I also
  had to remember to pass `--patch` for uncommitted variants and
  `--remove` the copies afterwards. measure, team-ab and smoke all fix
  their code when queued; a plain locked test run is the one job that
  doesn't.
- **Cause:** with-lock is command-agnostic and has no idea of "the code".
  The "fix the code at queue time" logic lives separately in measure,
  smoke and verify-at. verify-at's `--snapshot --files` comes closest,
  but it runs the files as a test check (pass/fail). It doesn't take
  vitest's reporters, the env vars (`EFSIM_TEST_TIMES`,
  `EFSIM_REPLAY_MEMO_CHECK`) or a timing pair.
- **Suggestion:** Add `with-lock --at <ref> [--patch <diff>]` (and
  `--at worktree`: the tree as it is now, taken as a temporary commit).
  It would make the at-commit copy when queued, run the command inside
  it, and remove the copy afterwards unless `--keep` is given. `npm run
  bench` (which already runs under the lock with `--exclusive`) would
  take the same `--at` per command, so that `bench --at A "<cmd>" --at B
  "<cmd>"` is the paired A/B in one ticket.
- **Files:** scripts/with-lock.ts, scripts/bench.ts, scripts/at-commit.ts
  (exported for both), docs/design/tests.md ("Measuring a change").
- **Why it helps:** A suite-time or speed lead is a chain of whole-suite
  runs, and each queue wait is longer than the run. Losing one to a tree
  that moved costs about an hour. With `--at`, editing while a ticket
  waits is safe, just as it already is for measure. The cost is one copy
  per ticket (seconds; at-commit links the packages).

## 2. Finding where the replays go needed a temporary edit of the code under test

- **What happened:** The question was how many replays each test file
  runs, which repeat within a worker, and how long each takes. To answer
  it I temporarily instrumented `logBuffReplay` in
  packages/logs/src/logcheck.ts with an append to a JSON-lines file per
  call, and ran the whole default suite. While I did, the edit broke two
  source-scan tests: tests/fixture-data.test.ts and
  tests/assumption-readers.test.ts both read logcheck.ts's text. Their
  failures sat among the timings, and I had to tell them apart from real
  ones. Then I restored the file from a copy I had kept by hand
  (scratch/times/logcheck.orig.ts). There was no per-file timing either:
  premerge's vitest JSON report went into a temp folder that was deleted
  (since this round, `EFSIM_TEST_TIMES` makes scripts/vitest-progress.ts
  keep each file's and test's time, and scripts/test-times.ts reads it).
- **Cause:** The replay entry points have no gated trace of their own,
  and the instrumentation an agent adds changes the very source that the
  source-scan tests read.
- **Suggestion:** In packages/logs/src/replaymemo.ts (every
  logBuffReplay and plain placeHits call now passes through `memoized`),
  add `EFSIM_REPLAY_LOG=<file>`. Each call would append `{file (the test
  file, from vitest's worker state), kind, fixture id (a hold-out as
  "holdout", never its id), hit|miss, ms}`. Then `node
  scripts/test-times.ts --replays <file>` would print, per test file, its
  replays, misses, repeats and seconds, with the hold-outs summed.
- **Files:** packages/logs/src/replaymemo.ts, scripts/test-times.ts,
  tests/replay-memo.test.ts, docs/design/tests.md ("The suites' time").
- **Why it helps:** The next periodic review (CLAUDE.md: every fifth
  round, or when test-times' flag fires) starts with the answer instead
  of an edit of logcheck.ts and a broken run. The cost is one env check
  per call when the variable is unset.

## 3. bench discards output and prints no done line, so a long pair can't be followed

- **What happened:** The decisive numbers were two paired benches, `npm
  run bench -- "<suite at base>" "<suite at tree>"`. One took about 40 min
  of runs after its queue wait. scripts/bench.ts spawns each run with
  `stdio: ["ignore", "ignore", "pipe"]`, so for 40 min the output file
  showed nothing: no "run 1 of 2 A", no vitest progress, and no
  `EFSIM-DONE` line for Monitor's until-grep to wait on. CLAUDE.md's wait
  pattern needs that line. I wrote a scratch waiter
  (scratch/waitfor.ts) that polls for bench's final table, and checked
  `with-lock --status` by hand to see whether the run had started.
- **Cause:** bench was written for commands of seconds. It sends no
  progress to stderr and prints no done line like the other long jobs.
- **Suggestion:** In bench, print a stderr line as each run starts and
  ends (`[A 1/2] 812 s cpu 2504 s load 3.8`). Add `--keep-output <dir>`,
  which writes each run's stdout and stderr to `<dir>/<name>-<k>.log`, so
  a vitest-progress reporter inside the command can be followed. End with
  `EFSIM-DONE bench pass|fail` on stdout.
- **Files:** scripts/bench.ts, tests/done-line.test.ts (if it lists the
  jobs with a done line), CLAUDE.md (the wait paragraph's job list).
- **Why it helps:** It brings timing runs of whole suites in line with
  every other long job: they can be waited on with the documented
  Monitor line, and a failing or stalled run shows while it runs, not
  after 40 min. The cost is a few lines.

## 4. The lock history's premerge rows changed shape over time

- **What happened:** test-times' "median suite time per day" has to
  read premerge's suite runs from `.git/efsim-tests.lock.history.jsonl`.
  The rows had three shapes. Before round 56 they were keyed
  `premerge:vitest` and `premerge:vitest logs`. Since round 56 there is
  one ticket, `premerge:suites test+logs`, with both suites in one
  duration. The earliest rows have no `at`. I had to union them with
  `efsim-premerge-steps.jsonl`'s step rows (files "all") to get one time
  per suite, and work out which rows were reused or partial runs. That
  took about half an hour of reading testlock.ts and premerge.ts.
- **Cause:** The lock history records lock tickets, not suite runs, and
  each change to premerge's queueing changed what a ticket covers.
- **Suggestion:** premerge writes one row per suite that it actually ran
  (not reused) to the steps file: `{suite, files: "all" | n, seconds,
  at, commit, timeouts}`. test-times would read only that file.
  testlock.ts's history stays about the queue.
- **Files:** scripts/premerge.ts, scripts/test-times.ts,
  tests/test-times.test.ts.
- **Why it helps:** The suite-time trend, which the owner asked to be
  reviewed periodically, stops depending on how the lock's tickets happen
  to be cut, and the next change to premerge's queueing can't silently
  break it. The cost is that the trend restarts from this row shape
  (test-times keeps the old reading for the past).

## 5. The brief's file list left out the hot functions' files

- **What happened:** The brief gave me the test configs, tests/helpers/
  and the scripts, plus answercache.ts and packages/data as "may touch
  with a note". Measuring showed that the shared cost was repeated
  replays (917 of the default suite's 3036 replay-seconds were repeats
  within a worker), and the only behaviour-preserving cut was a memo at
  the call sites. Those were logcheck.ts `logBuffReplay`, logcasts.ts
  `placeHits` and logs.ts `readLogFixture`, none of which the brief
  named. I made the change as one function per file, committed alone,
  and said so in the report, but first I had to stop and check that the
  edits were defensible under the brief.
- **Cause:** A test-speed brief is written before the measuring, so it
  can name only the test side's files. The cost always turns out to be
  in the code the tests call.
- **Suggestion:** The suite-time review's brief names, as "may touch
  with a note", the files of the functions the previous review's profile
  found hottest. For this round those are packages/logs/src/logcheck.ts,
  logcasts.ts, logs.ts and replaymemo.ts, and `node scripts/test-times.ts`
  could print them once point 2's replay log exists. Add one line to
  CLAUDE.md's periodic-review sentence saying so.
- **Files:** CLAUDE.md (the periodic review's sentence),
  docs/design/tests.md ("The suites' time").
- **Why it helps:** The next reviewer doesn't have to choose between
  stopping to ask and stretching the brief. The risk is small: the memo
  is identity-checked (`node scripts/identity.ts --base`) and has its own
  check mode.

## 6. Why a replay can't be shared across equal fixtures is written nowhere

- **What happened:** My first memo keyed fixtures by content (a hash of
  the file). A test of bdf2's Corrosion then lost matches, because a
  replay's maps key `LogHit` objects by identity. A fixture equal in
  content but read separately gives hits that no map entry finds. It
  cost one failing run and an hour to trace. The fix was to key by
  identity plus content, and to make `readLogFixture` return one frozen
  fixture per path, size and mtime.
- **Cause:** BuffReplay and LogBuffReplay rely on the identity of the
  fixture's hit objects, but neither their types nor docs/design say so.
- **Suggestion:** A doc comment on `LogBuffReplay` (packages/logs
  buffreplay.ts) and one sentence in docs/design/tests.md's "Shared
  replays" bullet: a replay belongs to the fixture object it was made
  from, and its maps key that object's `LogHit`s by identity, so a cache
  keys fixtures by identity (replaymemo.ts) and a test that copies a
  fixture replays it again.
- **Files:** packages/logs/src/buffreplay.ts, docs/design/tests.md.
- **Why it helps:** The next cache, or a test helper that clones
  fixtures, doesn't repeat the content-key mistake. It costs two
  comments.

## What worked well

- `npm run bench`'s alternating paired runs, with CPU seconds and load:
  the ×0.69 result was clear despite a load of 3 to 4.
- `node scripts/identity.ts --base 525a2a9` confirmed that the memo
  moved no log (0 of 100, 0 of 29 hold-outs) in one run.
- at-commit copies. Once made, they gave each A/B side its own code.
- `scripts/edit.ts` and the bash guard's refusals, which name the safe
  form.
- premerge reusing suites that had already passed at the same tree.
- `isolate: false` with the frozen shared data, which made a
  process-wide memo possible with no setup per file.

## Outcome (round 58)

- 1 (A whole-suite A/B can't be queued at a fixed commit): done (2738f0c): with-lock `--at HEAD|worktree|<ref>` (agent A).
- 2 (Finding where the replays go needed a temporary edit of the code under test): done (b2f654e, 235832d): EFSIM_REPLAY_LOG and `test-times --replays` (agent A).
- 3 (bench discards output and prints no done line, so a long pair can't be followed): done (2738f0c): bench `--lock`, `--keep-output` and its done line (agent A).
- 4 (The lock history's premerge rows changed shape over time): done (7039c4a): premerge's step rows carry the commit, the verdict and the timeouts; test-times reads the trend from them (agent A).
- 5 (The brief's file list left out the hot functions' files): done (37962eb): the lead's CLAUDE.md line (a review brief names the replay's shared entry points as "may touch with a note").
- 6 (Why a replay can't be shared across equal fixtures is written nowhere): done (235832d): BuffReplay's doc comment and docs/design/tests.md (agent A).
