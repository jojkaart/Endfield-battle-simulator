# Round 65 C: the suites' time review (2026-12-08)

Task: the second review of the test suites' time (CLAUDE.md "Tests:"), behaviour-preserving. Measure where the time
goes, cut the shared costs, split the files over 40 s, end with `test-times --reviewed`. Branch
worktree-agent-a16b4c95b28c69cb0, base 81f32e6; merged into main.

## 1. An exclusive `bench --lock` is estimated from every other bench, whatever it runs

- **What happened:** I queued the review's paired proof: `npm run bench -- -n 1 --lock --names
  base-test,tree-test,base-logs,tree-logs,tree-memocheck --at 81f32e6 "npx vitest run" --at HEAD …`. That is five
  whole-suite runs of 12–15 min each, in one exclusive ticket. `with-lock --status` and the queue's heartbeat
  estimated it at about 5–15 min. It held the lock for 74 min, and every job queued behind it waited on that wrong
  estimate (agent B reported it). `with-lock --history 12` shows the cause: `job:bench`, 3 runs, median 7 min, max
  74 min.
- **Cause:** bench.ts takes its ticket with `holdLock(["bench", …], { kind: "job", exclusive: true, label: "bench"
  })` and passes no `expected`. testlock.ts `expectedMs` keys a ticket's history by `kind:label`, so every bench
  shares the key `job:bench`, whatever its commands are. Its estimate is the median of other agents' benches
  (a CLI timing of a few minutes), not the sum of its own commands' runs. For a whole-suite job I could also have
  split the work: one ticket per suite pair, and the memo check as its own `with-lock --kind tests` run.
- **Suggestion:**
  - bench.ts should pass `expected`: runs × the sum, over its commands, of each command's recorded median.
    - A `npx vitest run [--config vitest.logs.config.ts]` command reads `recordedMs(history, "tests:vitest")` /
      `"tests:vitest logs"`.
    - Any other command falls back to the kind default.
  - Its label should name its variants (`bench:base-test,tree-test,…`), so that one bench's history isn't another's.
  - Add `--expect <min>` as with-lock has.
  - The bench header should say that a bench of whole suites is best split into one ticket per pair, since an
    exclusive ticket stops the side lane too.
- **Files:** scripts/bench.ts, scripts/testlock.ts (expectedMs, keyOf)
- **Why it helps:** the queue's estimates are what agents plan their waits on. A wrong one under an exclusive ticket
  stalls every worktree for an hour without warning.

## 2. A tests ticket shows "holding" while it waits behind an overdue side-lane job

- **What happened:** My locked default-suite run (`with-lock --kind tests --name r65c-after1-test --at HEAD npx
  vitest run …`) printed "the test lock's turn came after 13 min". `--status` then showed it "holding for 16 min
  (expected ~20 min)". In fact vitest had not started: `ps` showed `flock …efsim-tests.lock.short flock
  …efsim-tests.lock` waiting. A side-lane measure.ts, expected 8 min, ran 21 min and was "overdue by 13 min". About
  19 of the 20 "holding" minutes were spent waiting for the side lane to drain. I spent several calls working out
  whether my run had hung.
- **Cause:** a main-lane tests/job ticket takes the short lock too once it is the head. The ticket is "claimed"
  from that moment, and `--status` and the heartbeat count it as running from `claimed`. The estimate of everything
  behind it then assumes the run has started.
- **Suggestion:** testlock.ts should record when the holder has both flocks (a `running` time beside `claimed`).
  Until then, `--status` should print "claimed, waiting for the side lane: <holder> (overdue by m min)". The
  queue's play-forward (`runSchedule`) should then start the claimed ticket's run at the side lane's expected end.
- **Files:** scripts/testlock.ts (Ticket, the status lines, the schedule), scripts/with-lock.ts
- **Why it helps:** a ticket that looks like it is running but makes no progress reads as a hang. The real culprit
  (an overdue side-lane job) stays unnamed, so nobody can act on it.

## 3. Splitting a test file broke a registry that cites it, found 20 minutes later by a full-suite run

- **What happened:** I split tests/buffreplay-typhoeus.test.ts with split-tests.ts. The tests for the kit
  assumptions typhoeus-sign-cooldown and typhoeus-combo-kept moved to tests/buffreplay-typhoeus-signs.test.ts.
  docs/design/assumptions.md's `# Kit assumptions` index cites each assumption's test file, and
  tests/engine-assumptions.test.ts checks that the cited file names the assumption. The split passed
  `prune-unused`, the moved files' own runs and `lint:changed`. The failure surfaced only in my next locked
  whole-suite run (31a8cf4 fixed the citations). The same index also cited 9090's volleys in the old file
  (docs/design/assumptions.md line 273), which no test checks.
- **Cause:**
  - split-tests.ts knows nothing of the files that cite the source file by path.
  - lint-changed.ts runs tests/engine-assumptions.test.ts only for a kit file or docs/design/assumptions.md, not for
    a test file that the index cites.
- **Suggestion:**
  - split-tests.ts should end by listing the citations of the source path outside it (`rg -n '<src path>' docs
    packages scripts tests`, hold-out paths excluded), each with the test that reads that file where one is known.
    For docs/design/assumptions.md that test is tests/engine-assumptions.test.ts.
  - lint-changed.ts REGISTRY_CHECKS should also run tests/engine-assumptions.test.ts when a changed test file is
    cited in docs/design/assumptions.md.
- **Files:** scripts/split-tests.ts, scripts/lint-changed.ts (REGISTRY_CHECKS)
- **Why it helps:** a split is meant to be a move. The registries that cite a test by path are the one thing a move
  can break, and they should fail within seconds, not on the next suite run.

## 4. Moving tests into tests/slow/ silently dropped them from smoke

- **What happened:** to share one searchLoop with the CLI tests, I moved search-loop.test.ts's loop-search checks
  into tests/slow/search-loop-cli*.test.ts. smoke.ts runs `SMOKE_FILES` (path prefixes) and adds `SMOKE_SLOW` only
  with `--full`. So a plain smoke, which CLAUDE.md describes as running "kit tests, loop searches", stopped running
  the loop searches. Nothing failed. I noticed only when I read smoke.ts for the proposal file, and fixed it with
  `SMOKE_SLOW_PLAIN` (`-t` leaving out the CLI tests, 56debc0).
- **Cause:** smoke's coverage is a list of paths. A test moved out of a listed file leaves smoke with no signal.
  split-tests.ts doesn't know smoke.ts's lists.
- **Suggestion:** split-tests.ts should warn when `inSmoke(src) && !inSmoke(dest)` (smoke.ts exports inSmoke):
  "the moved tests leave a plain smoke: add <dest> to SMOKE_FILES or SMOKE_SLOW(_PLAIN)".
- **Files:** scripts/split-tests.ts, scripts/smoke.ts (inSmoke)
- **Why it helps:** a later round that splits a smoke file for time would otherwise silently thin out the check
  every timing change relies on.

## 5. A review's per-file table, the test-count proof and the heap needed scratch tools

- **What happened:** the review asks for "a per-file table (vitest's JSON reporter, or a reporter writing
  `TestModule.diagnostic()`…)". No such tool exists (`zmdlogs which "per test file collect and setup time and heap
  of a vitest run"` names only vitest-progress and test-inputs). Round 57's reporter was not kept, so I wrote these
  again:
  - scratch/r65/diag-reporter.ts: per file, its collect, setup, tests, worker, load and heap.
  - diag-table.ts: the table, the sums and heap p50/p90.
  - count-diff.ts: per-file test counts between two runs. This is the "test count kept" proof, since moved tests
    change each suite's count apart.
  - same-worker.ts and cross-workers.ts: before 8ea20f1 added the by-fixture sums, `--replays` could not tell a
    re-made placement from new work.

  Building them took about an hour of the review, and the next review will write them again.
- **Cause:** test-times.ts reads premerge's durations only (efsim-test-times.jsonl). The diagnostics that a review
  needs exist only inside vitest's reporter API.
- **Suggestion:**
  - scripts/vitest-progress.ts should write one JSON line per file to `EFSIM_TEST_DIAG=<absolute file>`: file,
    state, tests, collect, setup, duration, the worker's pid and heap, load. Premerge could set it as it sets
    EFSIM_TEST_TIMES.
  - `node scripts/test-times.ts --diag <file> [--top n]` should print the table: file-seconds, collect, setup and
    tests, heap p50/p90/max, and the slowest files.
  - `test-times --diag <a> --against <b>` should print the per-file test-count differences and both suites' totals.
  - The scratch versions are in scratch/r65/ of this worktree until it is removed. Copy them before then if wanted.
- **Files:** scripts/vitest-progress.ts, scripts/test-times.ts, docs/design/tests.md ("The suites' time")
- **Weight:** 2
- **Why it helps:** every fifth round repeats a review. Its measuring step becomes two commands, and the
  test-count proof becomes one line instead of a hand comparison of two suites' totals.

## 6. The largest shared cost left is a fixture's first replay in each worker, and Vitest's config can't group them

- **What happened:** after the cuts, 350 s of the default suite's 1439 s of replays is the same fixture's first
  replay made again in another worker (524 s at the base). Each worker keeps its own memo, and a fixture's test
  files land on whichever worker frees first. I checked what the config could do:
  - Vitest's pool gives `queue[0]` to the first free runner, so no config option ties files to a worker.
  - `sequence.sequencer` orders the queue, but neighbouring files still go to different workers.
  - A shared memo across workers would need serialising BuffReplay, which keeps functions and closures.
- **Cause:** the suite runs as one vitest process with three workers. Files are spread over workers by load, not by
  the fixtures they read.
- **Suggestion:** premerge (and `npm test` with a flag) could run three vitest processes, each with `--maxWorkers 1
  --minWorkers 1` and a file list:
  - The lists come from a partition by fixture. test-inputs.ts already knows which test files replay which
    development logs (`--fixtures`).
  - Each group is weighted by the file times premerge records, packed into three bins.
  - The vitest-progress lines and the done line are merged.
  - Measure it with `npm run bench --lock` against one process. The risk: a worse balance can lengthen the wall
    even as the CPU drops.
- **Files:** scripts/premerge.ts, scripts/test-inputs.ts, scripts/test-times.ts, vitest.config.ts
- **Weight:** 3
- **Why it helps:** up to about 350 s of CPU per default-suite run, and part of the logs suite's 177 s at base. It is
  the one share of the suites' time that no memo key can reach.

## What worked well

- `EFSIM_REPLAY_LOG` with `test-times --replays` (round 58) gave the review's whole replay picture with no source
  edit. Adding the by-fixture sums to it was a small change.
- `split-tests.ts` with `--header` and `prune-unused` made each split mechanical. It kept the test counts, and the
  halves compiled first time.
- `npm run bench --lock --at <ref> … --at HEAD …` gave a paired before/after of both suites at the same load from
  commit copies, with no stash or checkout.
- `identity.ts --base` gave a four-minute "same" for the memo changes, and `EFSIM_REPLAY_MEMO_CHECK=1` showed the
  memo pinning kept every placement unchanged.

## Outcome (round 66)

- 1 (An exclusive `bench --lock` is estimated from every other bench, whatever it runs): done (bb4c76d): agent A: a locked bench's estimate is its own commands' runs
- 2 (A tests ticket shows "holding" while it waits behind an overdue side-lane job): done (1e29c1b): agent A: a claimed ticket waiting for the side lane isn't shown as running
- 3 (Splitting a test file broke a registry that cites it, found 20 minutes later by a full-suite run): done (820108b): agent B: split-tests.ts lists every line outside the two files that cites the source, with the registry tests naming each citing file; lint:changed runs the assumptions index check for a test file it cites
- 4 (Moving tests into tests/slow/ silently dropped them from smoke): done (820108b): agent B: split-tests.ts warns when the moved tests leave smoke's set (smokeWarning)
- 5 (A review's per-file table, the test-count proof and the heap needed scratch tools): done (cb18030, 02c3b27): agent C: `test-times --diag`, a review's per-file table and test-count proof (a worker is a vitest run's slot)
- 6 (The largest shared cost left is a fixture's first replay in each worker, and Vitest's config can't group them): tried and dropped (4eb8692): agent C: fixture-packed shards of the default suite, ×0.98 wall on one pair, within noise (docs/tried/2026-12-08-fixture-packed-shards.diff)
