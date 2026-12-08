## 2026-12-08: Round 65 C: the suites' time

**Goal.** The second review of the test suites' time (CLAUDE.md "Tests:", the owner 2026-12-07), behaviour-preserving:
measure first, cut the shared costs, split the files over 40 s. Base 81f32e6. The numbers and what is left:
[docs/design/tests.md](../design/tests.md#the-suites-time) "Round 65, the second review".

**Measured.** A per-file diagnostic reporter and `EFSIM_REPLAY_LOG` over both suites, each alone under the lock. The
memo's own repeats were small (51 s); counted by fixture alone, a fixture replayed again in the same worker took 818 s
(other readings, a copied fixture, or a placement the LRU had dropped while it kept the replay keyed by it: 271
placements re-made) and a fixture's first replay made again in another worker 524 s. Collect was 573 s, 270 of it two
files' top-level work (search-loop's two searches, arcane-int-logs' c77c replay), each made again in the logs suite.

**Done.**
- The searches' checks beside the CLI tests that make the same searchLoop (tests/slow/search-loop-cli*.test.ts): one
  search each instead of two. smoke still runs them without `--full`, leaving out only the CLI tests
  (smoke.ts SMOKE_SLOW_PLAIN); `--full` adds the --sync file too.
- c77c's INT checks beside log-cases' c77c case (one replay of c77c's 60–69 s).
- replaymemo.ts: a kept replay keeps its placement (an entry another kept entry's key names isn't evicted; the
  capacity counts the loose ones), and none and `{}` readings are one key (`readingsPart`, placeHits and
  logBuffReplay, one commit each with a note).
- Tests that copied a fixture for no change read the plain one (logcasts-offsets, buildfit-fit's 04d4).
- Splits of the files over 40 s: buffreplay-typhoeus (three files; 9090's tests together, buffreplay's 9090 Stagger
  test with them), gates-view, logcasts, views, onesided, buffreplay-listing, logcasts-offsets' Ardelia test,
  policy-startcheck's Typhoeus team.
- `test-times --replays` prints the by-fixture sums (the share no memo key shares).
- Paired by `npm run bench --lock`: the default suite wall 868 → 687 s, CPU 2603 → 2169 s (×0.79, ×0.83). The logs
  suite wall 722 → 769 s, CPU 2153 → 2139 s: its wall is its busiest worker's chain.
- Proof:
  - identity against 81f32e6: "the same".
  - `EFSIM_REPLAY_MEMO_CHECK=1` over the default suite passes.
  - Tests: 3778 + 412 → 3769 + 422. Ten moved to the logs suite, and one test was added (the memo's pinning).

**Problems.** tests/engine-assumptions.test.ts failed after the Typhoeus split: docs/design/assumptions.md's kit
assumptions index cites each assumption's test file, and that file must name the assumption. Its two Typhoeus lines
now cite the -signs file. A split checks the registries citing the old file first (`rg -l <old file> docs packages
scripts`).

**Left.**
- A fixture's first replay in each worker (350 s): Vitest's pool hands the next file to whichever worker frees
  first, so only a premerge-level sharding by fixture would share it.
- c77c's replay cost (resources.ts and replayrecord.ts: the engine's speed).
- payoffs-chains' top-level search.
