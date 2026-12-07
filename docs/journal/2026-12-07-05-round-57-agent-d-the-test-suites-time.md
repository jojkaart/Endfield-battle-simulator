## 2026-12-07: Round 57 agent D: the test suites' time

Goal: the first periodic review of the suites' time (the owner, 2026-12-07): premerge's default suite had grown to a
median of 18.6 min, the logs suite to 12.7 min (12-06), and only timeouts had ever split a file. Behaviour-preserving.

Measured (base 525a2a9, each suite alone under the lock; docs/design/tests.md "The suites' time" has the tables): a
replay (logBuffReplay) was 3036 of the default suite's 3960 file-seconds, and 917 s of it repeated a replay of the same
fixture and readings made earlier in the same worker (408 s inside one file). The logs suite is the pending shards
(one check per log, 1878 of 3941 s), log-cases and three planning searches.

Done:
- packages/logs replaymemo.ts, on in both suites (tests/setup-shared-data.ts; the logs suite now shares a worker's
  modules as the default suite does): readLogFixture keeps one deep-frozen fixture per unchanged file, placeHits' plain
  form and logBuffReplay without a trace or probe answer the same object for the same frozen data, fixture object and
  readings (16 kept). Off in the CLI and measure's workers. `EFSIM_REPLAY_MEMO_CHECK=1` fingerprints each kept answer;
  both suites passed under it, nothing changed a shared answer. The default suite: wall 1142 → 784 s, CPU 3624 → 2505 s
  (×0.69, a paired bench at load 3.8); the logs suite: wall 869 → 877 s, CPU ×0.94 (its busiest worker's chain is a
  shard and log-cases). identity --base 525a2a9: the same.
- check-crits' two d572 cases (~45 s each; one timed out at 66 s at the base) to tests/slow/check-crits-cases.test.ts.
- scripts/test-times.ts: premerge's whole runs' median per day per suite, each file's and test's latest premerge time
  (vitest-progress.ts writes efsim-test-times.jsonl when EFSIM_TEST_TIMES names the run; premerge sets it; a hold-out
  log's tests only summed), and a flag when a suite's last five runs after the review grew by a quarter over the review
  (docs/test-times.json, `--reviewed`); premerge prints the flag after its table.

Decisions: the memo keys a fixture by identity, not content: a replay's maps key LogHit objects, so a replay made from
one read of a log answered another read's hits wrongly (bdf2's Corrosion test lost its matches); sharing the read
fixture (frozen) gave the identity back. A disk cache shared across workers was ruled out (a replay holds closures);
measure's answer cache in the pending shards too (a test trusting a cached answer of its own code). The logs suite's
wall needs less work in its longest chain, not a memo.

Left: search-loop.test.ts (one ~170 s searchLoop at its top level: the default suite's slowest file, planning's speed),
the logs suite's search CLI tests; the review's minutes in docs/test-times.json are premerge's medians before times the
paired ratios (12.8, 13.8 min), to be read again against premerge's runs after the merge.
