# Fixtures and tests

Part of the [design](../design.md): Fixtures, tests, snapshots and the accuracy scoreboard.


- **Language-neutral fixtures** in `fixtures/` (repo root), one JSON file
  each: `scenario`, `expected` (totals, per-hit values or stats), `tolerance`,
  and `provenance` (source URL or file, date, game version, data submodule
  commits it was verified against). TypeScript tests read them now; Rust
  tests read the same files later.
- **Tolerance per fixture:** exact (or ±1 for rounding) for in-game verified
  values; looser for other simulators' outputs (they can be ~10% off for
  some operators).
- Fixture values are observations, so Zero Sanity's in-game per-hit tables
  and End-DPScope's scenario totals can be used. **Don't copy Zero Sanity's
  game-data JSON:** it's hand-curated, partly sourced from Endaxis
  (unlicensed), and we load from the submodules.
- **Unit tests** for each formula zone and each data adapter.
- **Cross-check test:** the tables the engine uses must be identical between
  the two `data/` sources.
- **Consistency tests:** the data compiler is deterministic (build twice,
  compare); a forked simulation equals one run from scratch; the same seed
  gives the same result.
- A fixture whose value changes after a data update is reviewed, never just
  re-recorded: balance change or bug.
- **Snapshots** (`tests/snapshots/`, 2026-10-24) are a regression baseline,
  not expected values with provenance (principle 11 doesn't apply to them,
  and they never stand in for a fixture): `examples.json` pins every
  `examples/*.scenario.json` result (total, hit and cast counts, damage per
  operator, a digest of the hits, whole and per 10 s; a failure lists the
  hits from the first window that moved), `log-verdicts.json` the verdict
  counts per operator of every verified log fixture (a ratchet: no fewer
  plain, plain + assumed or total matches, no more fallbacks), and
  `log-verdicts-pending.json` those of every pending fixture (exactly: they
  only pin the current state); the hold-outs' are in
  `log-verdicts-holdout.json` (since round 4), so a diff of the pending file
  names no hold-out: never diff or open the hold-out file, read its effect
  in `node scripts/accuracy.ts --compare <ref>` (aggregates only). A deliberate change: `npm run
  snapshots:update` (scripts/snapshots.ts: every snapshot emptied and
  written again with `EFSIM_UPDATE_SNAPSHOTS=1`, so the result depends only
  on the code), and the file's diff goes in the commit with the reason.
  The examples' or the kits' file alone, for a commit in the middle of a
  branch: `EFSIM_UPDATE_SNAPSHOTS=1 npx vitest run tests/examples.test.ts`
  (or tests/kits.test.ts), seconds and no lock; the test's failure names it.
  At its end snapshots:update runs the other test files that read a changed log's
  fixture (round 10: a feature test pinning one log's total failed only
  at premerge); a failure there makes the run "fail" with the snapshots
  kept.
- **The accuracy scoreboard** (docs/accuracy.md, scripts/accuracy.ts) is
  computed from the verdict snapshots and the hold-out split: per group
  (verified, development, hold-out, earlier pending) the shares of plain
  matches, matches and mismatches, the mean |total damage error| and the
  fights within ±5%, and the same per operator over every log but the
  hold-outs. `snapshots:update` writes it, a test checks it matches the
  snapshots, and `node scripts/accuracy.ts --compare <ref>` gives the change
  against another commit with each log's direction by the fit measure (more
  plain matches, fewer mismatches, a smaller |damage error|; hold-outs only
  as counts). The pending check's failures and shard summaries use the
  same measure. Its "By fight category" table (round 49) splits each group
  but several targets into kit fights (an ordinary enemy and stage: the
  error is the kits' and the replay's general rules') and stage fights (a
  high-difficulty stage, a stage rule on the enemy, a rule or param no
  reader takes, a stage enemy: the error may be the stage's), decided from
  the fixture's stage and enemy only (packages/logs fightcategory.ts, the
  entries' describing `category stage` key), never from an error.
- **A test and the examples** (round 62, the round-61-teams report
  point 6: replacing the Perlica team's searched rotation broke
  tests/kit-camille.test.ts, whose Golden Age test read Liino's buff at
  `30 * 20` frames, a moment the old rotation happened to give): a kit's
  timing belongs to the kit, so a kit test plays a rotation of its own
  (tests/helpers/rotation.ts `playRotation`, which also names the step
  that can't start and the readings it plays under) or reads an example
  relative to the cast it checks (`sc.rotation[first].at + 30 * 6`), or
  takes only the example's team (`rotation: []`, as kit-kay and
  kit-liino do). The team examples with a rules list are re-searched
  and repaired; a fixed frame of their rotation is a test of the
  rotation, not of the kit. Round 62's check found the other reads at a
  fixed frame on kit-specific solo examples only, after a slice of their
  first casts (kit-antal now reads relative to the cast).
  A rule list likewise: a test that needs one takes a list of its own or
  tests/helpers/rule-lists.ts `fixedRules`, a run's rotation is
  `playRules` of one, and only a test about the examples (they play, their
  checks, their snapshot, both engines alike) reads theirs. A test of a
  played fight asserts its claim's bound and names it, never the frame or
  number one seed gave: any engine change deals the fight again (round 99:
  a press "exactly one frame after" came two after at all of eight seeds,
  the claim still true). Round 127 gave all five teams another list and
  seven examples another rotation: beside the snapshot five tests failed,
  which now read a fixed list. tests/example-list-readers.test.ts holds
  each test file that reads an example's list to a line saying why any
  list will do (round 130).
- **A state's copy and its fields** (round 68, the round-66-engine report
  point 5: making TimelineState.hits a class, HitLog, broke every test that
  forked a state with `structuredClone(s)`, which keeps an instance's data
  but not its prototype, and about 70 files that read `st.hits` as an
  array): a test forks a state with tests/helpers/state.ts `cloneState`
  (structuredClone, then each class field rebuilt: a field that becomes a
  class adds its line there), and reads its landings through `landedHits`,
  `hitCount`, `hitAt` or `hitsExact` (engine hitlog.ts, re-exported by
  that helper), never `st.hits` itself; a combo window's timing through
  its `windowOf`.
- **`npm test`** runs everything but the slow checks; **`npm run
  test:logs`** (`tests/slow/`, a few minutes: the pending fixtures in four
  shards, the negative control, the search's beam ratchets, and single
  tests of tens of seconds) runs them, and `npm run check` runs both.
- **Shared data and module state** (round 26): the test files of a worker share one frozen GameData per game version
  and their modules (vitest.config.ts `isolate: false`, tests/setup-shared-data.ts): a test that needs different data
  makes a copy (`adoptAsLoaded(copy, like)` where the code must take it as the loader's own, as fixtureData moves only
  data the loader made), and module state a test sets (forbidDefaultVersion, an env variable) is reset in `afterEach`.
  Since round 57 the logs suite shares them too (vitest.logs.config.ts).
- **Shared replays** (round 57, [the suites' time](#the-suites-time)): the setup file turns on packages/logs
  replaymemo.ts, so a worker's files share the fixtures they read (readLogFixture: one deep-frozen object per unchanged
  file), the plain placements and the replays without a trace or probe (placeHits, logBuffReplay: the same frozen
  data, fixture object and readings answer the same object). A test never changes a fixture, placement, replay or
  check it didn't make itself: it copies first (a frozen fixture throws at once; `EFSIM_REPLAY_MEMO_CHECK=1 npx vitest
  run …` fingerprints each kept replay and placement and throws where a caller changed one). A test that wants a
  replay made afresh (a timing, a probe) passes a trace or probe, or reads the fixture's copy (`{ ...fx }`). A replay
  belongs to the fixture object it was made from: its maps key that object's `LogHit`s by identity (buffreplay.ts
  BuffReplay), so a cache keys fixtures by identity (replaymemo.ts), never by content alone, and a copy is replayed
  again (round 58, the round-57-test-time report point 6: a content key lost a bdf2 test's matches).
- **A test that spawns the CLI or a guard** pins every cache the spawn can read (the answer cache, measure's kept
  records, the hit-record cache) by its environment or arguments, never by the machine's state, as it pins the test
  lock's variables (round 64, the round-63-laevatain-wulfgard report point 1: tests/edit-guard.test.ts's hook spawn
  read the kept records the lead's base measure made, and failed at every round's base; its premerge key, test-inputs.ts,
  can't see such state). The guard's switch: `EFSIM_GUARD_KEPT_RECORDS=off` (bash-guard.ts viewLogsLeft judges a
  kept-records view by `--all` alone); a test of a cache's answer stubs it (viewLogsLeft's `subcommands`).
- **A test's own timeout** (round 73, the round-72-lint-guard report point 1: vitest's per-test argument, `it(name,
  fn, 30_000)`, wins over the command line's `--testTimeout`, so a timeout re-run alone timed such a test out again at
  its own 30 s) is tests/helpers/timeout.ts `testTimeout(ms)`, never a bare number: the timeout re-runs of premerge,
  smoke and lint:changed (scripts/vitest-progress.ts RERUN_ARGS and RERUN_ENV, which its printed re-run command
  carries) set `EFSIM_TEST_TIMEOUT=300000`, which lifts it, and a 300 s hook timeout. tests/test-timeout.test.ts holds
  every test, describe and hook under tests/ to it.
- **A test of the real tree** (a source scan, a closure, a header rule) reads the working tree, never the commit alone
  (round 73, the round-72-lint-guard report point 2: a helper-header test that read `treeAt("HEAD")` failed in
  lint:changed while the headers were only on disk, and the commit guard wants that pass before the commit that makes
  it pass): files from the disk, or `treeAt(snapshotCommit(ROOT, { quiet: true }).commit)` for a Tree. Only a test of
  test-inputs' own rules on a fixed tree (an edit the test makes to it) reads `treeAt("HEAD")` (tests/test-inputs.test.ts
  "the log check's reach", its `onDisk()` and `head`).
- **Test output:** vitest 5 shows a file's `console.*` output only when
  the file fails (unless `--silent=false`). A line meant for every run (a
  shard's summary, a "keep the gain" hint) goes through
  `process.stdout.write`.
- **Snapshot files** that don't parse (merge conflict markers) are read as
  empty by an update run and fail otherwise with the fix (tests/snapshot.ts
  `readStored`); snapshot tests record their entry before any assertion
  that can fail, so an update never keeps a stale entry. One writer
  (`formatSnapshot` / `writeSnapshotFile`) lays out every snapshot file;
  `node scripts/snapshot-keys.ts <file> --rename <regex> <to>` renames
  keys after a file move without running the tests, printing counts only.
- **Record fields and exact shapes** (2026-11-16): fields the engine keeps
  only as records for analyses (an infliction's `by`, a landing's
  `facts`) aren't part of behaviour. Behaviour
  tests match the fields they mean with `toMatchObject` (element, stacks,
  expiresAt; kind, level, consumed); one test per record pins its exact
  shape (packages/engine/test/status.test.ts "pins the record-only
  field's"). Adding a record then touches that one test.
- **The pending shards** (tests/slow/logs-pending-*.test.ts) are balanced
  by each log's check time in the last snapshot update
  (tests/slow/pending-costs.json, written by scripts/pending-costs.ts from
  snapshots.ts's vitest report with `snapshots:update -- --costs`, on a
  quiet machine when rebalancing; a new log falls back to its hit count).

## The suites' time

Every agent waits on the two suites (premerge runs both under one ticket of the test lock), so their time is a cost
on every round, and it grows unless someone looks (the owner, 2026-12-07): premerge's default suite went from a median
of about 3 min early on to 11 min on 12-01 and 18.6 min on 12-06, the logs suite 7.4 → 12.7 min in the same days,
while the files were only split when one timed out.

- **`node scripts/test-times.ts`** prints each suite's median whole premerge run per day (the lock history's
  `premerge:vitest` / `premerge:vitest logs` rows before round 56, premerge's step runs since: efsim-premerge-steps.jsonl,
  one row per vitest run premerge started, since round 58 with its commit, whether it passed and how many files only
  timed out, so a crashed run and a timeout re-run's row are no suite time), the slowest files and
  single tests from premerge's own runs (efsim-test-times.jsonl beside the lock: scripts/vitest-progress.ts writes a
  run's times there when `EFSIM_TEST_TIMES` names it, as premerge does; a hold-out log's test only as the shards' sum),
  and the last review (docs/test-times.json) against the median of each suite's last five whole runs. When a suite grew
  by a quarter since the review, it and premerge (after its table) print one `test-times:` line: time for the next
  review. A review ends with `node scripts/test-times.ts --reviewed [--minutes test=<m>,logs=<m>]` (a review that cut
  the suites gives the minutes its own runs after the cut took) and the file committed.
- **A review** reads where the time goes before cutting: a per-file table (since round 66, the round-65-test-time
  report point 5: `EFSIM_TEST_DIAG=<an absolute file> npx vitest run --logHeapUsage
  --reporter=./scripts/vitest-progress.ts …` appends a line per file, `TestModule.diagnostic()`'s collect, setup and
  tests, its test count, worker and heap, and `node scripts/test-times.ts --diag <file>` prints the table: each
  suite's sums, the heap's p50/p90/max, the workers' balance and the slowest files; `--diag <after> --against
  <before>` is the test-count proof of a review's moves, per suite and over both), a per-call count of the
  shared work (round 57 counted every logBuffReplay call by fixture, readings and test file), then the biggest shared
  cost first. Since round 58 (the round-57-test-time report point 2: round 57 counted the replays by a temporary edit
  of logcheck.ts, which broke two source-scan tests meanwhile) the count needs no edit: `EFSIM_REPLAY_LOG=<an absolute
  file> npx vitest run …` appends a line per call through replaymemo.ts `memoized` (the test file, kind, fixture, a
  hold-out's as "holdout", hit, miss or off, ms) and `node scripts/test-times.ts --replays <file>` prints per test file
  its calls, replays made, repeats in the same worker and their seconds, then the fixtures (hold-outs one summed line).
  A review's brief names the files of the hottest functions this finds as "may touch with a note". CLAUDE.md's per-file limits (a file over ~40 s split, a test of tens of seconds to tests/slow/) keep the
  workers balanced but cut nothing: a split file replays its fixture once per half.
- **Round 57, the first review** (base 525a2a9; each suite run alone under the lock, the before and after paired by
  `npm run bench` at the same load):
  - *Where the time went.* The default suite (322 files, 3 workers) spent 3960 file-seconds at load 6–13: tests
    3400, collect 550 (search-loop.test.ts's searchLoop at its top level alone 174), setup 6 (the shared GameData
    loads once a worker). 441 logBuffReplay calls took 3036 of them: the replay was over half of the suite, and 917 s
    of it repeated a replay of the same fixture and readings made earlier in the same worker (408 s in the same file:
    a test's helper called twice, checkLog after logBuffReplay, a view after another; 1503 s across the run). The
    slowest files: search-loop 178 s, buffreplay-typhoeus 149, logcasts 125, buffreplay 124, check-crits 119 (its two
    d572 tests ~50 s each, one timed out), target-statuses 105, views 92, kit-liino-log 82. The logs suite (15 files):
    the four pending shards 1878 of its 3941 file-seconds (every pending and hold-out log checked once, nothing
    repeated), log-cases 583 (c77c 169 s, d572 140 s), payoffs-chains' top-level search 263, the two search-loop CLI
    tests 380.
  - *Cut.* The replay memo above (packages/logs replaymemo.ts), on in both suites, and the logs suite sharing a
    worker's modules as the default suite does; check-crits' d572 cases moved to tests/slow/. The default suite: wall
    1142 → 784 s, CPU 3624 → 2505 s (×0.69 both, load 3.8). The logs suite: wall 869 → 877 s, CPU 2559 → 2410 s (×1.01, ×0.94, load 3): its wall
    is its busiest worker's chain (a pending shard and log-cases), which the memo barely shortens. A worker's memory: heap p50 0.85,
    p90 1.4 GB (16 replays or placements kept, every development fixture read).
  - *Left:* search-loop.test.ts (one searchLoop of ~170 s at its top level; round 57's agent C worked on the
    planning's speed) and the logs suite's two search CLI tests; the pending shards are one check per log (measure's
    work, its answer cache not trusted by a test).
- **Round 65, the second review** (base 81f32e6; scratch tools: a diagnostic reporter per file and the replay log):
  - *Where the time went.* The default suite (337 files, 3778 tests, 3 workers, alone under the lock at load 6.4):
    3327 file-seconds, collect 573 (search-loop.test.ts's two top-level searches 169, arcane-int-logs' c77c replay
    101), tests 2742; its 870 replays made 2211 s, of which only 51 s repeated a key the memo had kept (same fixture,
    readings and placement in one worker). By fixture alone the rest showed: 818 s re-made a fixture already replayed
    in the same worker under other readings, another placement or a copied fixture (271 placements made again: a
    replay's key holds its placement's identity, and the LRU had dropped the placement while keeping the replay), and
    524 s were a fixture's first replay made again in another worker. The slowest files: search-loop 174 s,
    buffreplay-typhoeus 114, arcane-int-logs 101, control-path-and-crits 78, gates-view 75, logcasts 66, views 66,
    policy-startcheck 65, buildfit-fit 64. The logs suite (17 files, 412 tests): 2356 file-seconds at load 5.1,
    log-cases 357, the pending shards 966, payoffs-chains' top-level search 205, the two search CLI tests 284 (each
    made the in-process searchLoop the default suite's search-loop.test.ts made again).
  - *Cut.* The whole searches' checks moved beside the CLI tests that make the same searchLoop
    (tests/slow/search-loop-cli*.test.ts: one search each instead of two; a plain smoke runs them, the CLI's own test
    left out, smoke.ts SMOKE_SLOW_PLAIN); c77c's INT checks beside log-cases' c77c case (one replay); the memo keeps
    a kept replay's placement with it (replaymemo.ts: an entry another kept entry's key names isn't evicted, the
    capacity counting only the loose ones) and keys none and `{}` readings alike (readingsPart: placeHits,
    logBuffReplay); tests that copied a fixture for no change read the plain one (logcasts-offsets' unset builds,
    buildfit-fit's 04d4 read once); the files over 40 s split (buffreplay-typhoeus in three, 9090's tests together;
    gates-view, logcasts, views, onesided, buffreplay-listing, logcasts-offsets' Ardelia, policy-startcheck's
    Typhoeus team), each half reading its own fixtures. `test-times --replays` sums the replays by fixture alone (made
    again in the same worker; a first replay made in several workers): the share no memo key shares. The default
    suite, paired by `npm run bench --lock` (one exclusive ticket, load 3.6–3.9): wall 868 → 687 s, CPU 2603 → 2169 s
    (×0.79, ×0.83), 3769 tests in 346 files (10 moved to the logs suite, one added: the memo's pinning); unpaired, its
    file-seconds 3327 → 2140 and its replays 2211 → 1439 s. The logs suite (paired the same): wall 722 → 769 s, CPU
    2153 → 2139 s (×1.07, ×0.99), 422 tests (the 10 moved in): the moved checks share its own search and c77c replay,
    so its CPU kept still; its wall is its busiest worker's chain, about a third of its CPU, which no cut here
    shortened. A worker's heap with the pinning: p50 1.08, p90 2.08, max 2.51 GB.
  - *Left:* a fixture's first replay in each worker (350 s after the cut: a fixture's tests spread over workers;
    Vitest's pool hands the next file to whichever worker frees first, so no config pins them: a premerge-level
    sharding by fixture would; round 66 tried it, three single-worker processes packed by fixture, wall 595 → 585
    s and CPU ×0.98 on one paired bench, no win beyond noise: docs/tried/2026-12-08-fixture-packed-shards.diff); the re-made replays under other readings (561 s, distinct work); c77c's replay (60–69
    s, its own cost in resources.ts and replayrecord.ts: the engine's speed); payoffs-chains' top-level search; the
    pending shards.

## Measuring a change

Round 3 (2026-11-18), after agents spent half their sessions waiting on
`snapshots:update` to try an idea:

- **The game data of each side** (2026-12-01): every tree a tool builds
  under `scratch/at/` reads its own commit's game data (scripts/at-commit.ts
  links its `data/` to its gitlinks' pins and fetches every version its
  `packages/data/versions.json` keeps), so a data bump measures as any
  change; the summaries' `data …` lines name the versions each side read
  ([data.md](data.md#game-versions)).

- **A job that loads two trees in one process** (a measure worker's totals
  job, identity `--worker`, a view at two trees): each tree's packages are
  a module instance of their own, and @efsim/logs fixtureData knows only
  the GameData its own instance's @efsim/data loaded, so a function of one
  tree takes that tree's own `loadGameData()`, never the other's (round 64:
  fixtureData's error names both causes, a hand-made copy and another
  instance's data).

- **`npm run measure`** (scripts/measure.ts) runs the log checks the
  verdict snapshots record on worker threads (all 73 logs in about a
  minute), writes what the snapshot files and the scoreboard would become
  to `scratch/measure/<time>/` and prints the scoreboard's change and each
  log's direction against the snapshots committed at HEAD. Nothing tracked
  is written; hold-outs only count. `--with <op>` / `--enemy <id>` (the
  logs against an enemy, its id or part of it: a stage or enemy change's
  first answer, round 31; every hold-out too, round 66) / `--logs <ids>` measure
  a selection (the rest keep the reference's entries; an id part matches
  an id's start first, as the docs' four-digit ids mean), `--changed
  placement` only the logs whose placed casts differ from the reference
  code's, `--assume <id>=<reading>` an open reading (the kits' or the
  engine's). On a clean tree it ends "The log verdict snapshots would stay
  as they are (byte for byte)".
- **Its default reference** (round 15, alesh-rare-fin report point 1: the
  first measure of a task compared against snapshots 51 code files older
  than main's code, so main's unmeasured merges read as the task's
  change): with none of `--base`, `--against` and `--at` named, the
  snapshots at HEAD are the reference only when they are the code's own,
  or the code's own at the merge base with main (the branch's commits are
  then the change measured); otherwise the merge base's code is measured
  as `--base` (its CPU doubles), and the first line of the summary says
  which (`--against-snapshots` compares with the snapshots anyway).
- **What kind of field moved** (round 9): a log whose direction is
  "other" (neither plain, mismatch nor |damage error| moved) says which
  fields did: the verdict classes' net change ("assumed −2, fallback +2"),
  the totals keys, operators new or gone. The hold-outs' moves the same
  way, summed per direction with operator keys as counts, then how many
  moved hold-outs have each operator (never which log): enough to judge
  "a reclassification" or "the Endministrator's hold-out" blind.
- **The code is fixed at queue time** (round 5): a measure that waits
  for the lock runs a snapshot of the working tree as it was when queued
  (scripts/at-commit.ts `snapshotCommit`: a commit made with a temporary
  index, tracked changes and new files, the branch and index untouched),
  in its own worktree under scratch/at/, removed after; so keep editing
  while it waits. `--live` reads the tree when the run starts instead
  (keeping its place in the queue: queue with it when the code will
  still change and the run should take the latest); a snapshot run says
  at its start when the tree's code moved on since it was queued (round
  29, the round-30 team-buffs report point 5).
  team-ab does the same. So queue a list of variants once the reading's
  code is settled, and try a reading on the few logs in question first
  with the views' `--assume` (`zmdlogs hits|bursts|replay --assume`):
  the slug and status-pairs round queued five variants, improved the
  reading while they waited 40 min, and measured all five again.
- **Any locked job at a fixed commit** (round 58, the round-57-test-time
  and round-57-speed reports' point 1: a whole-suite A/B and a speed
  change's base side, wrapped in with-lock, read the edits made while
  they waited, about 40 and 90 minutes of queue lost): `node
  scripts/with-lock.ts --at <ref> [--patch <diff>]… [--keep] <command>`
  makes an at-commit copy when queued (at-commit.ts `pinCopy`: a
  directory of its own per job, `scratch/at/lock-<hash>-<pid>`) and runs
  the command there, its cwd, removing the copy after; `--at worktree`
  is the tree as it is now (a snapshot commit), and `--at HEAD` on a
  dirty tree says what it leaves out. Relative paths in the command are
  the copy's; what it writes under scratch/, or at a path it names, moves
  back to the checkout after the run, to the same path or, where that
  would overwrite a tracked file or one that isn't what was copied in,
  under scratch/from-copy/ (scripts/copy-outputs.ts; round 84, the
  round-81-c-search-speed report point 4 and the round-74-d-si-rossi
  report point 3: a census's `--out scratch/census-1.json` went with the
  copy). Many short jobs of one kind (a list per candidate, per gear) are
  `with-lock --each <file> --name <prefix>`: a command a line, each its
  own ticket and log, the next queued when the one before has its turn
  (scripts/lock-each.ts; round 84, the round-80-slot-swap report point 5:
  27 one-minute searches were 27 calls paced by hand); past 110 min it queues
  no further line, ends `partial` and names the first line left, where the
  same call with `--from <n>` goes on; `--lanes <n>` keeps it to n at once,
  for a brief that gives an agent one lane (round 110, the round-88-casual-lists report point 4: the Bash tool's
  2 h limit killed chains with a half-hour search running). A plain with-lock command says at queue time, when a wait
  is expected, that it reads the tree when its turn comes. `npm run
  bench -- --lock --at <A> "<cmd>" --at <B> "<cmd>"` is a paired A/B of
  two commits' code in one exclusive ticket (its copies made before it
  queues); `--keep-output <dir>` keeps each run's output
  (`<name>-<k>.log`), a stderr line marks each run's start and end, and
  it ends `EFSIM-DONE bench pass|fail|killed`. Its ticket expects runs ×
  the sum of its commands' recorded runs (lockqueue.ts commandMs: `npx
  vitest run` the suites' medians), 10 min a run for a command never
  recorded, said at queue time, `--expect <min>` declaring another (round
  66, the round-65-speed report point 1 and the round-65-test-time report
  point 1: a 74-minute bench of five suite runs was estimated at 7 min,
  every bench's shared median); `--status` shows its run (`at [tree-test
  1/2]`). An exclusive ticket stops the side lane too: a bench of whole
  suites is better one ticket per pair.
- **Speed: the process measured.** Every script that starts the CLI or a
  command itself (bench, profile, cli-ab, team-ab, tried, with-lock,
  at-commit) gives it the CLI's young generation through `NODE_OPTIONS`
  (scripts/young-generation.ts `youngGenerationEnv`), an older commit's
  copy too: a profile's GC is the one a user pays, and two sides of a bench
  differ by their code alone (round 84, the round-78-c-per-landing-core
  report point 1 and the round-79-state-sharing report point 3: a
  profile put GC at 13.0% where the CLI's own was 6.8%).
- **Speed: a ratio and its noise.** bench runs its sides in turn and
  prints, under the medians' ratio, the CPU's ratio pair by pair, its mean
  with a 95% interval, and `decided` or `UNDECIDED` with about how many
  pairs would decide at that noise (scripts/bench-noise.ts, round 84: a
  ×0.90 of 3 pairs under the lock was a change bounded at 1.3%). A change
  of a few percent that stays undecided is settled by the changed
  functions' own times at both commits, `node scripts/profile.ts --base
  <ref> -- <command>`, that function's line quoted, or bounded by a k×
  run: `node scripts/probes/speed/repeat-bound.ts --fn <file>:<function>
  -- <efsim args>` makes its calls k more times in place, and the CPU
  added ÷ k is their cost, with its interval (a probe with counters of its
  own: scripts/probes/speed/hook.ts; round 84, the round-81-a-buffs-per-hit
  report point 2 and the round-81-b-compiled-kits report point 1). A bench that wasn't alone says which
  processes used the CPU: jobs outside the lock run beside a locked one.
- **Which hits moved:** `--hits` lists, for each development log whose
  entry moved, the hits whose verdict changed (time, operator, event,
  verdict and logged ÷ primary before and after): a few per kind of
  change in the summary, all in `hits.txt` beside it, each with the
  modifiers that moved at it (kit buffs gone, new, changed in value).
  The per-hit reference without `--base` is the code of the commit that
  wrote the reference's snapshots (round 7: after a code-only commit,
  HEAD's code is the measured code and "no hit's verdict changed").
  `--changed placement` also names the casts that moved (~, paired as
  packages/logs/src/castpairs.ts `pairCasts` pairs placements: the casts
  that stay first, then the moved ones by nearest start), those placed
  only before (-) and only now (+). Under `--hits` each moved log's placed hidden holds
  (`zmdlogs holds`' 0.512 s units: placed, earliest–latest) come too,
  the units placed elsewhere, new or gone listed: "the holds placed
  again" in one line instead of a diff of traces (round 9).
- **Several readings at once:** `--variant <id>=<r>[,<id>=<r>…]`
  (repeatable) measures each on the same snapshot in one run (summaries
  per variant, files under `variant-<n>/`); not chained measures, each
  fixing its own snapshot (round 7). Since round 11 the same code without
  any variant is measured too, and each variant's summary also gives its
  moves against that plain tree: the variant's own effect, apart from what
  the tree changed since the snapshots (`--no-plain` skips that run). Since
  round 20 the plain tree's own summary against the reference comes first
  (the break-placement report point 3: "what does my tree do" was derived
  from the two variant blocks, and misread once).
- **A change gated on a fixture mark** (round 20, the twins report point
  2): `--several-targets` measures only the fixtures marked
  `severalTargets` (6339, 7b54, 9c6e), a minute per iteration in place
  of every log; the final measure stays full.
- **Which part of a batch moved which log** (round 11; a batch of four
  changes took three more measures and a wrong claim to split):
  `--split files [--group a,b]` measures the whole change against
  `--base` (default HEAD: the working tree's change), then each changed
  file's diff alone on the base (`--group` puts the files under those path
  prefixes into one part, for parts that don't build alone; `--only a,b`
  instead makes two parts, those files and the rest: "did these move it"
  for the price of two, round 14; docs and
  tests are left out), and `--split commits --base <ref>` each first-parent
  commit of `<ref>..` the code against the one before (the working tree's
  own changes last). Each part is measured only on the logs the whole
  change moved; the summary ends with the logs no part moved alone (parts
  acting together). Tried on the placement leads' range (`--split commits
  --at 9c209b3 --base c6f1874`): 1cd1 and af7b by 00876b1, 4d60 by the
  merge that brought the Empyrean's end in. `--split hunks` (round 18,
  the replay-only report point 1: three rules in one file took a
  hand-made reverse patch and a measure each) measures each diff hunk
  alone on the base; hunks whose changed lines carry one `split:<name>`
  comment are one part, `--only a,b` splits only those files' hunks (the
  rest one part), and more than 24 parts is refused. Each part's lines
  end with how many of the hold-outs the whole change moved it moves the
  same way alone (counts per direction: "worse 1 (this part alone: 1
  worse)"), which says which rule a hold-out-only regression comes from
  without naming the log. Round 21 (the interrupted-casts report points 1
  and 2): a part whose replay threw a code error (a name only another
  hunk declares, caught per cast: every moved log read as losing every
  landing, a "−100%") is "not measured alone" with the error
  (scripts/code-errors.ts; the whole measure says so too, before its
  numbers), and at queue time a hunk that uses a name only another hunk
  declares is named (mark them with one `split:<name>`). `--at`,
  `--base` and `--against` are pinned to their commits at queue time: a
  commit made during the wait doesn't reach the split, whose head line
  names both commits. A `--split` without `--base` (round 31, the
  round-32-control-end report point 1: a clean tree's split measured
  HEAD against itself) gets HEAD when the working tree has changes (the
  tree's change is split), the merge base with main when the tree is
  clean (the branch's commits), and is refused on main's own commit; a
  base with the measured code's own tree is refused at the start.
- **A constant's value** (round 18, the status-pairing report point 2:
  a commit, an edit, a diff and a revert per value): `--set
  <file>:<CONST>=<value>` (repeatable) measures the code with that
  constant's one-line declaration (`[export] const CONST = …;`, exactly
  one in the file, checked before the queue) set to the value, as a
  patch made from the code measured and kept under
  scratch/measure/patches/ (the summary names it: the docs/tried/ diff
  for free). As a `--variant` entry, `<file>:<CONST>=<value>` measures
  that variant on its own patched worktree, so `--variant
  x.ts:WIDE=30 --variant x.ts:WIDE=16` compares two values against the
  plain tree in one run. Not with `--live`; with `--patch`, only on
  other files. The value is source text pasted as it is: a string
  constant needs its quotes inside the argument, `--set
  'x.ts:MODE="any"'` (round 20).
- **What a moved hold-out's replay did** (round 18, the placement-cases
  report point 2: a data-right change cost one hold-out 23 plain and was
  dropped unexplained): the summary counts the moved hold-outs' replay
  decision lines by kind on both sides (`zmdlogs decisions`' SKIP,
  TAILCUT, TAILKEPT, JUMPDROP, MADE, …), as net changes summed per
  direction ("worse (1): JUMPDROP −3"), against `--base`, the plain tree
  (a variant) or the snapshots' writer's code, measured for those
  hold-outs alone. Kinds and counts, never a log, an operator or a skill:
  "What a hold-out output may say" below.
- **More variants after a variant run** (round 23, the combo-hold report
  point 2): a `--variant` run writes its plain tree to
  `<out>/plain.json`; `--plain-from <that out>` reuses it where the code
  (the git trees of packages/, scripts/, fixtures/), the readings and the
  logs are the same, else measures it again and says why;
  `--trust-plain` reuses it across a code change (a new reading's
  branch), each variant's own-effect lines saying so. A variant run says
  its replays and minutes when queued, and prints per variant the logs
  whose hidden holds it placed again (the plain tree's against the
  variant's, the run's dropped bounds; hold-outs a count): a rule on one
  clock moves the others' hits through the holds (round 29, the own-buff
  holds report points 1 and 3); the dropped bounds a Stagger's flatness
  dropped are counted apart, "inside a Stagger" (HoldsSig.stills, round
  54). A section's code record (measured-code.json) is decided by
  measure.ts folderRecords and written after its summary, so a record
  that fails is a line of the summary, not a lost section (round 54).
- **One ticket for a reading's whole evaluation** (round 50, the
  round-49-combo-gates report point 1): `--with-smoke` and
  `--with-team-ab <ref>` run smoke (`smoke --at`) and team-ab (`--now`)
  at the measured code inside measure's own ticket, after its replays:
  one queue wait for the three; `--with-team-ab-variant <id>=<r>[,…]`
  (repeatable) adds team-ab `--variant` there, a reading's team cost
  (round 54, the round-53-combo-windows report point 6: five tickets of
  one worktree waited one after another). `with-lock --status` names this
  worktree's waiting measure or team-ab a later ticket of its own makes
  redundant, and a smoke or team-ab a later `measure --with-*` runs.
- **A variant patch measured on the logs a view moves** (round 50, the
  round-49-statuses report point 4: a two-line castassembly.ts variant
  waited 45 min for a handful of logs): `--logs-moved-by "<view>
  [args]"` with one `--variant-patch` runs `zmdlogs <view> <id>` per
  development log at the code and at the patched code, at queue time
  and outside the lock (a view that reads the log: control, casts,
  raw), then measures the variant on the logs whose output differs and
  on every hold-out (never run through the view); at most three moved:
  a `--logs` measure of them at once, outside the lock (the hold-outs
  at the final full measure); none: no run.
- **Two measures that change the same logs** (round 12, cooldown-clock
  report point 1: b7b3 better under each of two changes alone, mixed
  under both): each run writes `moved.json` (when it was queued, its code,
  the development logs it moved, the hold-outs as a count), and the
  summary's "Moved by an earlier measure too" line names the development
  logs this run moved that a measure queued in the 12 hours before it
  moved too. Where both moved a log, measure one on top of the other
  (`--patch` the other's diff, or `--base`).
- **What a mixed log's digest names, and a kept answer's age** (round 42,
  the backlog-after-round-40 points 1 and 2): `--explain-worse` names,
  per worse or mixed development log, the three matched parts by
  |counted − logged| with each one's value before the change (round 39's
  9c6e "mixed" needed `zmdlogs totals --parts` at both commits for it).
  The worker's answers name the describing extras they computed
  (scripts/measure-jobs/entry.ts WORKER_EXTRAS); a kept answer from a worker before
  one prints "N of M answers predate …: --fresh" instead of reading as
  "nothing to say" (counts only, hold-outs among them).
- **An order rule's reach** (round 42, the round-41-several-targets
  report point 5): the plain run's decisions carry `ORDER:meets` (a frame
  where two operators' acting landings meet, unordered by the logged ms
  and the bars: flip-batches' candidates) and `ORDER:tiered` (a
  consumption or forced reaction among them; scripts/order-meets.ts), so
  an order rule's variant runs with `--only-decided ORDER:tiered` on
  about half the development logs instead of all (10 of 20 sampled at
  3abe499: probes/order/meets-sample.ts); a kept answer without the
  detail counts as reached.
- **The reference's own code:** the summary's first line says when the
  snapshots compared against were written by an older commit's code (the
  comparison then holds every code commit since): `--base HEAD` measures
  this tree against HEAD's code alone (round 11).
- **A change that is no registered reading:** `--patch <diff>` measures
  the code (at `--at`, else the tree as queued) with a diff applied in a
  worktree of its own, the diff copied at queue time; `--base HEAD` gives
  the patch's own effect. One half of a change, a log tool's old rule, an
  experiment: write it, `git diff > scratch/x.diff`, `git checkout` the
  files, measure (round 8: an edit-and-revert of three call sites, and a
  half-reverted tree's risk, otherwise). A diff measured and dropped goes
  to [docs/tried/](../tried/README.md) with its measure in a header, named
  in its open-problems paragraph, so `--patch docs/tried/<file>` measures
  it again once what blocked it is fixed (round 9).
- **What the log loses without a tail** (round 21, the tail-cut report
  point 2): `zmdlogs decisions --why-kept <fixture>` replays once per
  TAILKEPT line with that tail cut (ReplayProbe.cutCasts, the snapshots'
  check composed on it: counterfactual.ts) and lists the logged hits
  whose landing, class or primary reading moved, with a count per class
  change; seconds per kept tail, no lock. A tried diff whose context went
  stale: `node scripts/tried.ts refresh <diff>` makes it again on HEAD
  (git apply -3 in a scratch worktree) under the same header, or names
  the files whose hunks conflict.
- **Options before the queue** (round 13: `measure -- --help` waited
  5 min for the lock, then failed): measure parses its options and
  checks `--assume` / `--variant` readings against the registered
  assumptions before it queues, and `--help` / `-h` prints its header's
  usage (scripts/usage.ts); snapshots, premerge, team-ab and verify-at
  take `--help` too, team-ab checks `--base` and the teams' files first.
- **A variant's own hits** (round 13): with `--variant … --hits` each
  variant's summary also lists the hits it moved against the plain tree
  (the same code without it), and hits.txt has them in full: the first
  question after "this reading moved db87" without two `zmdlogs hits`
  runs and a diff. A patch's own hits: `--patch <diff> --base HEAD --hits`,
  or `node scripts/cli-ab.ts HEAD --patch <diff> -- zmdlogs hits <fx>`.
  A script of this checkout run at another commit's code (cli-ab's
  `--placement`, at-commit.ts `--run`, `outputInTree`) links against that
  commit's packages: import by namespace (`import * as logs from
  "@efsim/logs"`) and test for a name newer than the ref before calling
  it, or the run fails to link there (round 18: scripts/placement-lines.ts).
- **The negative control in every measure** (round 7): the verified
  logs measured are also checked with every value ×0.97 and ×1.03, the
  bound test:logs fails on, flagged `!`; a reading fitted to the damage it
  is judged on shows at the first measure, not at premerge.
  `--no-negative` skips it.
- **A new test that should fail before the change:** `node
  scripts/verify-at.ts <base> --test <file> [-t <name>]` runs the tree's
  copy of the test at the base (seconds) and says whether it fails there
  (round 7: a verdict test passed at the base too; the hit it named
  didn't read the change, the hits after it did).
- **Against other code:** `--at <ref>` measures a commit in its own
  worktree (scripts/at-commit.ts), so the working tree stays editable;
  `--base <ref>` measures two commits' code on the same logs (an A/B that
  doesn't trust either side's committed snapshots). Never copy older source
  files over the tree while a job runs on it. A `--patch` without `--at`
  goes on top of the tree as queued: one the working tree already has is
  refused before queueing, naming `--at <the commit before it>` (round 10).
  A probe being edited, at another commit's code: `node
  scripts/at-commit.ts <ref> --run <script> [-- args]`. A log new since that commit
  (an import on this branch) is measured there on this tree's copy of its
  fixture (round 6).
- **Two code variants, neither an open reading:** commit variant A (a WIP
  commit on the branch), make variant B in the working tree, then `npm run
  measure -- --base HEAD`: B (the tree, fixed at queue time) against A's
  code on the same logs; with `--hits` for the hits that differ. For more
  variants, a commit each and `--at <ref> --base <ref>`, or (round 22, the
  needed-pairing report point 3) one diff per variant on one base:
  `--variant-patch a.diff --variant-patch b.diff` (repeatable, each a
  worktree of its own, one queue slot and one base run, each also against
  the plain tree; with `--set` on other files, not with `--patch`). Don't register a
  temporary reading in the assumptions registry to compare two variants
  (round 6: the hidden-holds round added and removed a `world` reading to
  measure "the operators' clocks too"): `--assume` is for the open
  questions the registry lists, and a reading added for one measurement
  leaks into `efsim assumptions` and `--assumptions` checks if forgotten.
- **A move checked as a move** (round 22, round 21's own report point 1):
  `node scripts/identity.ts --base <ref> [--data] [--replay] [--logs
  <id,…>]` hashes the compiled data and kits and each log's default replay
  record by part (placement, casts made, tail cuts, landings with frames,
  refs and damage, statuses, applied slow-downs, hidden holds, failures)
  at `<ref>` and in the tree as queued, about 4 min for every log under
  the lock's short lane, and names the differing parts per development log (the
  hold-outs: a count). The same everywhere: the move moved nothing a
  verdict reads; a difference is where to look before snapshots:update.
- **`npm run snapshots:update`** stays the final step before a commit
  that moves verdicts (it also rewrites the example and kit snapshots and
  checks every test's assertions). It reads the working tree, so since
  round 21 (backlog after round 20 point 2) it takes the code's key at
  queue time (snapshots.ts codeKey: HEAD, the tracked changes and the
  untracked files, its own outputs and docs left out) and fails, the
  files put back, when the code changed by the time the lock came or the
  suites ended, naming the paths: edit docs while it waits, or commit
  and run it in a worktree of its own.
- **What a change breaks far from its own tests** comes in three steps, each
  naming all it finds in one run (round 132), and premerge takes the passes
  of each:
  1. `npm run lint:changed`, at each commit: what names the change, within
     30 s; for a timing rule or the lean core also 600 fights of made-up kits
     (tests/lean-made-up-fights.test.ts). Its last lines name what is still
     to run: steps 2 and 3 for a change that moves fights (a timing rule, a
     kit, the lean core), the whole test suite for a function that scripts
     call as they start (a test that only starts one is named by nothing;
     round 157), for any other the files it reaches without a pass.
  2. `npm run smoke` (scripts/smoke.ts, 2 to 3 min), before the first
     measure, team table or search with the change: the tests that play whole
     fights (every kit's, the searches over rotations, lists and slots, the
     examples), which nothing else names.
  3. `node scripts/premerge.ts --only test,logs`, once the behaviour is final
     and committed and before the last measure: premerge's own finds before
     the closing sequence, not after it.

  A test of the tools that needs a fight to show something (a cut only one
  player makes) reads the number it compares with from the same code, or
  says in the failure that the fight no longer shows it: the four such
  files that a kit's timing turned red in rounds 128 and 129 (repair,
  rule-searches, slot, the synchronized loop) had found no fault.
  `smoke -- --examples` plays the examples alone and ends `EFSIM-DONE
  smoke-examples` (round 127). `efsim repair
  <scenario> --write` for an example that stops playing. Since round 48
  (the round-47-combo-windows report point 6) it also names the engine
  and data files changed since the merge base with main, the test files
  outside its own that name a changed declaration (`--named` runs them),
  and for a timeline/ file or assumptions.ts that both suites are the
  related run: a timing rule or a default reading moves tests that never
  name it. `node scripts/test-inputs.ts --related <files>` lists the
  named test files first (the declarations changed since `--since`,
  default the merge base with main; a helper's through its exported
  callers, an assumption's entry by its id), then the ones that only
  import them; `--named` the first list alone (the round-47-stage-resources
  report point 4).
- **A fight against one enemy** (a stage or enemy test): `efsim examples
  --against <enemy> [--count combo]` plays every example retargeted at it
  and lists which play, their totals and casts per skill type (round 34).
- **Team numbers:** `node scripts/team-ab.ts --base <ref>` compares each team
  page's example (by default every examples/ team with a rules file, the
  owner's Typhoeus-Arcane-Liino-Kay among them, round 56; a `--team` list
  leaving out one whose kits changed says so) at the base code and here:
  every hit of its scenario's timeline and its list on 32 seeds from both
  starts, for all three players, a row each. It says how many of the 64
  fights differ, never "unchanged": a rule about what a slower player can
  still reach moves nothing for the fast one (round 139), and none of 64
  leaves room for a rare change. One thread for two to four minutes, so no
  lock. Which commit cost a list 4%: several `--base`, a column each
  against the first, and `--list <scenario.json>:<rules.json>` (or `all`:
  every list of examples/ and its variants) for the same list at each.
  A reading's team
  cost on one tree: `--variant <id>=<r>` (repeatable, instead of
  `--base`; a comma joins readings into one variant) compares the tree
  plain against each variant's `--assume`, a column per variant with its
  change against plain (round 52, the round-51-combo-queue report point
  1: a new reading whose default keeps the old behaviour is a no-op for
  `--base`). An example that stops playing on one side is said in its row
  ("stops playing under …" with the error), never a failed run. A patch or
  an edits file on HEAD, the tree untouched: `node scripts/at-commit.ts
  HEAD --patch <file> --run scripts/team-ab.ts -- --base HEAD`.
- **Verifying a commit while editing:** `node scripts/verify-at.ts [<ref>]
  [--steps typecheck,lint,test]` runs premerge's steps in the commit's
  worktree.
- **The shared lock** (scripts/testlock.ts) is a queue in arrival order;
  premerge, test suites and short jobs go ahead of long jobs (with-lock)
  that arrived up to 20 min before them, and a worktree's second, third, …
  waiting job (or short job) counts as arriving 20 min later each, so one
  agent's batch of rule searches doesn't hold everyone else's (round 5). Short jobs (measure, `with-lock
  --kind short`: minutes) have a side lane: they run beside a long job,
  never beside a premerge, a test suite, another short job or a
  `--exclusive` job (timing runs: `with-lock --exclusive npm run bench`).
  Round 33 (a probe queued as short held the side lane 15 min, expected
  2): a short job running past its expected time (and 6 min) lets the
  next short job start beside it in a second slot (`<lock>.short2`, which
  premerge, test suites and exclusive jobs take too; a worktree on older
  scripts doesn't), never a third; `--status` names it. Until round 110
  that took 3× its expected time (the round-83-allocations report point 2:
  27 min behind a measure expected to take 8): 72 h of the history replayed
  give 6980 → 5460 min of waits, with two short jobs at once for 200 min
  instead of 70 (the replay keeps each run's length, whatever runs beside it).
  Round 42 (the round-41-si-record report point 2: three single jobs and
  a measure of one worktree waited 45–60 min behind a `--workers 3` probe
  wrapped as a plain job, 20 min past its estimate, while `--status` said
  "starts in ~1 min"): `with-lock --workers <n>` queues a job of n
  threads as a single-threaded job taking n of the single slots, so other
  single jobs run on the cores left beside it (declare the real count); a
  holder past its expected time reads "overdue by m min" in `--status`,
  and each ticket waiting for it says so (its estimate is then a floor:
  stop it and requeue narrower, or wait). Round 62 (the
  backlog-after-round-60 point 3, the lead's decision: round 57's dozen
  scoring tickets of a few minutes each spent most of their time behind
  premerges and half-hour suites): a `with-lock --kind single` job of one
  thread expected under 10 minutes (its `--expect <min>`, else the median
  of its label's recorded runs; lockqueue.ts `singleLane`) runs as a short
  job, in the side lane beside a long job; a first run with no record or
  a longer one stays a single job. Since round 133 it takes the main lane
  where that starts it sooner, both waits played forward as it queues
  (lockqueue.ts `jobLane`, by the place a stopped ticket of it left), and
  says so: short jobs take turns, and two jobs
  declared 9 min waited 13 and 21 where the same two declared 15 had
  waited 4 (the round-125-slot report point 3).
  `with-lock --history 72 --what-if` plays the history's
  arrivals both ways (then only its last 500 lines): 94 such jobs, those queued
  with `--kind short` among them though the rule asks only `--kind
  single`, waited 771 → 380 min, every job 3544 →
  2897, no kind more than before, no longest wait longer. Ordering the
  waiting jobs by time waited over time expected made the waits longer
  (7136 → 7263 min of 804 runs, 7889 with the single jobs), and a premerge
  as a short job from 5 min instead of 2 moved one run of 61 (both left as
  they were). Round 72 (the round-71-player-model report point 2 and
  the round-71-rossi-combo-ultimate report point 1: a 6-min `gear
  --rules` on 3 workers waited 63 min and five 2-min `efsim rules` runs
  67 min each, in the main lane behind premerges): a job of several
  threads goes there too (`with-lock --workers 3 --expect 3 …`; its
  record read as a plain, single or short job), as a measure, a short
  job of several workers, always has; beside a running single job only
  while the cores cover both (lockqueue.ts coresCover). A plain job whose
  record is under 10 min says that `--workers <n>` would send it there.
  `efsim rules` without `--guided`, and `diagnose`, play on the lean core
  since round 103, on all the machine's threads since round 170: seconds, no
  lock (`rules` says so in its first line where it plays on the old
  engine for a team or list the core refuses: that needs it). Declared as 3 workers they held all of the single slots: of the
  first 37 locked rule jobs after it, 10 ran under 2 min and waited 99
  min, and a replay without those ten gives 484 → 407 min of waits for
  everyone (round 110).
  Measured on the history before it was lived with (lockqueue.ts
  replayArrivals plays the last 72 h's arrivals and run times through the
  queue's rules): the 12 plain or single runs under 10 min waited 460 →
  90 min, premerges 488 → 454, test suites 433 → 427, short jobs 95 →
  170 (the side lane's turns). A queued job whose code or arguments a
  fix overtook keeps its place: stop it and queue it again within 30 min
  (testlock.ts claimPlace: the first new ticket of the same worktree, kind
  (short and single are one) and label takes a stopped one's arrival; a measure's label names its
  options, so with others it queues from the back; round 110, the
  round-85-rollouts report point 1).
  Round 28 (half a day's waits were short jobs behind short jobs, and a
  short job waited out every premerge step queued since): a short job
  queued ahead of a waiting premerge step, test suite or exclusive job
  goes first (each premerge step took the lock again until round 56), and a quick one
  (3 min or less by its history: smoke, a
  merge's related tests) counts as arriving 15 min earlier. A premerge
  suite step that passed at the same clean tree before (any worktree's
  premerge or verify-at: the git directory's efsim-premerge-passes.jsonl)
  isn't run again (`--no-reuse` runs it). An edit while a suite runs costs
  the passes of the test files that read what was edited, whether they ran
  before it or after, and premerge says which paths; every file's, where
  one was written and put back (premerge.ts `standingPasses`; round 157).
  snapshots:update writes into a
  staging directory and replaces tests/snapshots/ by renames at the end,
  so a job reading the tree meanwhile (a snapshot commit, accuracy
  --compare) never sees an emptied file.
  Waiting lines go to stderr: at the start who holds it, what is ahead and
  the estimated wait (the queue played forward from earlier runs'
  durations), then every 5 min the wait and its estimate alone (round 110,
  the round-85-rollouts report point 6: 61 long lines before the 6 that
  mattered); `node scripts/with-lock.ts --status` lists the
  tickets in the order the lanes are expected to start them, then what a
  measure queued now would wait and run, and this worktree's own tickets
  (round 31, the round-32-kay report point 4: four measures queued at once
  each waited for all the others; one `--split commits` or one `--variant`
  run of several variants waits once). A premerge, test suite or
  exclusive job that claims the main lane while a short job runs in the
  side lane is "claimed …, not running yet: waiting for the side lane:
  <that job>" until it ends; its run time counts from its start
  (Ticket.running), and the queue's play-forward starts it at the short
  job's expected end (round 66, the round-65-test-time report point 2: a
  suite read "holding for 16 min" behind an overdue measure, and looked
  hung). Wrap each job on
  its own, never a batch script, and never in `timeout` (the wait counts
  against it): background mode with the Bash tool's own limit. A zmdlogs
  view that takes the lock itself (packages/cli/src/viewlock.ts) runs as
  a new CLI process when its turn comes, so it reads the tree then: a fix
  made while it waits needs no requeue (round 66, the round-65-unaided
  report point 1: three requeues, an hour of queue each, on the belief
  that it kept its queue-time code); under with-lock it takes no ticket
  of its own, and it ends with `EFSIM-DONE zmdlogs-<view> pass|fail` on
  stderr (round 68, the round-67-world-hold report point 6), which
  `runstate.ts wait <file> zmdlogs-<view>` waits on. Every command under
  the lock is spawned only when its turn comes (testlock.ts
  runLockedAsync), with-lock's too unless `--at` fixed it. To try the
  lock's behaviour (a lock point checked at the base, as the friction
  process asks) without queueing behind every worktree's real jobs,
  `EFSIM_TEST_LOCK_FILE=<absolute file>` before the command makes a
  private lock and queue beside that file (round 68, the round-66-lock
  report point 2: found only by reading testlock.ts):
  `EFSIM_TEST_LOCK_FILE=<abs>/scratch/lk node scripts/with-lock.ts
  --status` prints "test lock: free; 0 ticket(s)".
- **Limits** (round 5: runs killed in the queue before doing any work):
  the Bash tool's background limit starts with the command, so the queue's
  wait counts. Start every locked job (measure, smoke, snapshots,
  premerge, with-lock) in background mode from the start, never in the
  foreground, with the maximum limit (2 h, 7200000 ms) unless you know the
  queue is empty; the first waiting line gives the estimated wait plus run
  and warns when it passes 2 h. A kill in the queue ends with `EFSIM-DONE
  <job> killed (in the queue after N min: nothing ran)`: a resubmit, not a
  failure. Round 56 (three round-55 reports' point 1: premerge queued
  again before each suite and the timeout re-run, at the back each time,
  and was killed in its second or third wait): premerge queues once, one
  ticket (testlock.ts holdLock, key `premerge:suites test+logs`) held from
  its first suite to the end of the last, the re-run inside it; its line
  before the wait gives each suite's estimate and the queue's wait
  against its budget (`--budget <min>`, 110 by default, from its start).
  It gives up the wait once the suites no longer fit the budget, and
  starts no suite or re-run past it: `EFSIM-DONE premerge partial`, run
  it again, what passed is reused. Narrow a measure (`--logs`, `--with`, `--enemy`) when the queue
  is long: a long queue's first line names the narrower form (a kit
  change's logs, a change naming enemy ids' logs: narrowerLines).
  Round 46 (the round-45-bias report point 1: a one-node gear change
  measured `--base` replayed all 129 logs, 40 min under load, after "about
  a minute"): queued, a measure says its own work first (measure.ts
  costLine: the plain entries the answer cache lacks at the code and the
  base, their CPU seconds from tests/slow/pending-costs.json over the
  workers, slowed by the load beside them), and a plain `--base` run whose
  change edits kit files only (kitBaseReach: `git diff --name-only`, docs,
  tests and scripts/ aside) measures the code on the logs whose team has
  a changed kit (teamReaches) and takes the base's entries for the rest,
  which can't move; it says so in one line, the hold-outs a count
  (`--no-kit-reach` measures every log; no `--assume`, variant, patch,
  `--set`, `--split`, `--changed` or `--live`). Round 64: a variant
  routed to the totals job is priced as one shared replay of every log
  (variantRoutes decides each variant's route at queue time as the run
  will), and a measure whose lacking entries a live measure ticket
  computes too (its code or base the same commit and readings: the
  lead's base measure of a round) waits for it and reads the cache again
  (`--no-wait-peer` replays at once; not past PEER_WAIT_MAX_MS).
- **Merging** (the lead): `npm run merge -- <branch>…` merges one branch
  or a batch in order (snapshot conflicts taken from our side and
  regenerated once: `--snapshots`), then saves the related tests of the
  code both sides changed (source files of a package both touched, and
  files both touched) to scratch/merge/saved-tests.json and prints the
  lock's estimated wait and run; `npm run merge -- --tests` runs them
  (`npx vitest related --run`) under the lock as a job of its own, in
  background mode, ending `EFSIM-DONE merge-tests pass|fail|killed`
  (round 25: run in the foreground behind the queue, a merge outran the
  Bash tool's limit with nothing tested; `--no-test` only prints the
  command): branches that each pass premerge can still break each other
  (round 5's batch: a tick hold from one, hit-shown bleed ticks from the
  other). A Markdown file where both sides only added lines at one place
  (parallel agents' rows in scripts/probes/README.md, their sections in a
  design doc) keeps both, ours first, and is named to read; an agent's
  `git merge --no-stat main` stopped at conflicts gets the same rules
  from `npm run merge -- --resolve` (round 84, the
  round-81-b-compiled-kits report point 3).
- **What the queue costs, and what it's spent behind** (round 25: every
  agent of round 24 waited 20–66 min per locked job): `node
  scripts/with-lock.ts --history [hours]` reads the lock's history (each
  run's job, wait, start, worktree and the jobs ahead of it on arrival
  since round 25): per job its runs, median run, median and longest wait
  and lock time, and the waits split over the jobs they were behind;
  since round 29 also what ran during each wait (from the run times:
  `ahead` is only what was queued on arrival), `--by-kind` as a waiter
  kind × running kind table.
  premerge's two steps and measure's shapes (`variants`, `some logs`,
  `hits`, `split`) are separate jobs there, so each estimate is its own.
- **Work a job needn't do** (round 25): measure and identity keep each
  log's answer by its code (git blob ids of packages/ and schemas/, the
  worker's answer format, the game data; packages/cli and packages/lean are
  left out, as no worker reads them, but for the fights of the team pages,
  which they play: answercache.ts `KeyFor`, round 150), its fixture, the
  readings and the job, in the
  main checkout's node_modules/.cache/efsim/measure-answers/, shared by
  every worktree (scripts/answer-cache.ts; `--fresh` measures again): a
  base run any measure made before, the merge base with main for one,
  costs nothing, and a measure whose answers are all kept (or with at most
  20 s of work left: keptMeasure) runs at once, outside the lock. A
  `--variant-patch` of kit files only replays the development logs whose
  team has the kit (kitReach) and every hold-out (kitReachKeys), and a `--variant` of readings alone only the logs whose
  plain run read one of them (round 30: the worker records each run's
  reads, MeasureAnswer.read; a reading never read runs the very same
  replay and check). The worker's text isn't in the key (round 30, round
  29's own report point 1): ANSWER_FORMAT and each kind's JOB_FORMATS
  entry are (packages/logs/src/answercache.ts, the key's own module since
  round 46: the round-44-tools report point 1, so packages/cli reads kept
  answers with one typed call; it and measuredrecords.ts sit outside the
  code key, KEY_LEFT_OUT), bumped when an answer is computed differently;
  a new describing extra keeps every kept answer (they lack it, as an
  older commit's would). Each job kind computes in a module of its own
  (scripts/measure-jobs/: entry, placement, negative, identity; the
  worker a dispatcher; round 46, the round-44-structure report point 1),
  and tests/answer-cache.test.ts says which formats a changed script
  decides (scripts/measure-format.ts WORKER_FILES: each script's blob id
  and its kinds; `node scripts/answer-cache.ts --worker-blob --write`
  sets the blob ids, the bump left to the change; `npm run lint:changed`
  runs the check when one changed: round 44, the round-42-tools report
  point 2 and the round-43-time-gates report point 4).
- **Per-fight view records from measure's answers** (round 44, the
  round-43-bias report point 2, the round-43-resources report point 3, the
  round-43-time-gates report point 3: a per-operator view over every log
  replayed every fight again, 9 to 40 minutes under the lock, right after
  a measure had). The worker keeps each development log's records in its
  entry answer (MeasureAnswer.records, a describing extra: the resources
  record, the gates' cast rows, the bias rows; scripts/measured-records.ts
  recordsOf, from the check it made anyway, milliseconds), never a
  hold-out's (recordsWanted). `zmdlogs resources`, `zmdlogs gates` and
  scripts/probes/bias/operator-bias.ts read them from the answer cache
  for this code, the fixture and the run's readings (keptRecords,
  packages/logs/src/measuredrecords.ts since round 46) and
  replay only the logs it lacks (`--fresh`: every log); a view whose logs
  are all kept takes no test lock (Subcommand.replays). The gates' combo
  windows come from the same check since round 46 (the round-44-tools
  report point 2): the worker traces a development log's team windows
  (gatesview.ts gateWindowTrace through snapshotentry.ts composeCheck's
  `trace`, which only records: the entry is the same, the time too) and
  keeps them (`gateWindows`); since round 54 (the backlog-after-round-52
  point 2) gateRows takes them from the replay's window history
  (BuffReplay.windowHistory, every replay's: no trace read), one record
  per opening with its stretch (GateWindow `stretch`), and
  windowStretches groups by it; a record kept before is judged from its
  windows as before. `--kept-from <ref>` on both views (round
  46, the round-45-time-gates report point 1: after a kit commit every
  look at the base's gate rows waited on a full measure) reads that
  commit's kept records instead (its code key from git, its fixtures'
  content), nothing replayed, the logs it lacks left out and counted.
  `node scripts/measured-records.ts [--kept-from <ref>] [ids…]` counts
  the kept logs per view. Round 60: the replay's decision lines are a
  record too (`decisions`, the round-59-cooldowns report point 3), which
  `zmdlogs decisions` reads without `--assume` (`--kept-from`, `--fresh`);
  the gate rows' older icons carry their class (PressIcons.why, the
  round-59-combo-windows report point 1), which
  scripts/probes/timing/combo-order.ts reads (`--fresh` replays); and a
  view at a tree whose code kept none names the newest commit among HEAD
  and its 29 ancestors whose code did (measuredrecords.ts keptElsewhere,
  the round-58-records-views report point 1: an agent commits while its
  measure waits in the queue, and the kept answers sit under the queued
  commit's code key), before the lock's queue too (keptMissingLine).
  Round 66 (the backlog-after-round-64 point 2): `damageSides`
  (damageclock.ts damageSidesRecord: every kit buff's windows in
  frames, and per kit buff and holder the hits whose damage decides it,
  packed as tuples, about 60–110 KB a fight), which `clock --kit-buff
  --by-damage` and `kit-lanes` read (`--kept-from`, `--fresh`); a test
  pins each view's lines from the record, through JSON, against its own
  replay (tests/clockview.test.ts, tests/listing-gaps.test.ts).
  Round 68 (the round-66-log-views report point 2: the first
  damageSides was 224 KB a fight, and rounding its ms to shrink it moved
  hits across a window's edge): a new record kind holds frames, not ms (a
  window's `appliedAt`; a view rebuilds ms as `f * 1000 / FPS`), the
  replay's exact values, never rounded ones, and tuples with an index
  table where a shape repeats; its builder taking data and a fixture
  starts with fixtureData (tests/fixture-data.test.ts); its median size a
  fight stays under scripts/measured-records.ts `RECORD_BYTES_BUDGET`
  (100 KB: `node scripts/measured-records.ts --sizes [--kept-from <ref>]
  [ids…]` prints each kind's median and largest bytes a log from the
  answer cache, nothing replayed; at 72f4768 the medians ran from 1.7 KB,
  resources, to 77 KB, damageSides). The kinds are declared once, each
  with its record module (packages/logs measuredrecords.ts
  `RECORD_VIEW_MODULES`, the backlog-after-round-66 point 5), and a view
  that only reads kept records passes measuredRecords `rest: "left out"`
  for a line that says so. The unaided simulation's runs are a job of
  their own (scripts/measure-jobs/unaided.ts, the round-67-teammates
  report point 3): `npm run measure -- --unaided` keeps each development
  log's run at the code and `--base` and prints each side's mean error,
  and `zmdlogs unaided --all --kept-from <ref>` reads them, no replay and
  no lock (without it the runs kept at this code, the rest replayed;
  `--fresh` replays all).
- **The time-gate counters** (round 60, the round-59-cooldowns report
  point 2: round 59's brief quoted four counters as if one, and an hour
  went to telling them apart). Each counts its own unit; a view's false
  match shows as one counter moving apart from the others. A brief that
  quotes one names its command. The account every view prints of a
  replayed log (accountfill.ts checkAccount, round 102) reads the same
  gate rows: its "still on cooldown", "without a combo icon" and "past an
  older combo icon" are the first three counters' numbers for the fight
  (tests/account.test.ts).

  | Counter | Command | One count is | Kept answers | Last quoted (round 59, after its fixes) |
  |---|---|---|---|---|
  | cooldown early | measure's "Time gates" line (gatesview.ts gateSummary over the gate rows) | a logged cast before its row's ready frame (GateRow.cooldown, less than −1 frame) | the entry's Shares.gates, every log (hold-outs a group sum) | 30 of 1048 (development) |
  | combo window shut | the same line | a logged combo press whose window the replay had shut (GateRow.window false) | the same | 20 of 1202 |
  | older icon up | the same line (round 60); scripts/probes/timing/combo-order.ts | a press with another operator's older icon up, by its least explained one (`slow-down`, `cooldown`, `other`) | the same; the development rows' classes by operator in the gate rows | round 60 at 18b8eb0: `--fresh` 230 (80 slow-down, 85 cooldown, 65 other); the kept rows 240, of them 37 `pressed` and 203 classed (73, 73, 57); round 62 (the round-60-measure-records report point 2): `--fresh` reads the engine's icon queue too (gatesview.ts pressIcons), so both count one definition, and the old `--fresh`'s own-skill windows (Rossi's 9 "cooldown" presses) are gone |
  | stretches opened inside the cooldown | `zmdlogs gates --all --windows-in-cooldown --assume combo-window-cooldown=trigger` | a window stretch whose every opening came inside its combo's cooldown, pressed or not, before or after the ready frame | the gate windows (GateWindow.ready), development logs | 21 pressed before the ready frame |
  | presses `shut` turns | scripts/probes/timing/shut-presses.ts `--from <ref>` | a press shut by default and open under combo-window-cooldown `trigger` | the gate rows of both measures (the plain one and the `trigger` variant) | 14 of 56 before the ready frame |
  | COOLDOWN decisions | `zmdlogs decisions --all --kind COOLDOWN` | a decision line: a cast (any kind, ultimates and battle skills too) the replay made before its own cooldown had it ready | the decision lines (round 60: `--kept-from`) | 31 |
  snapshots:update keys the tree by content, not HEAD (a
  commit of the same tree, a probe under scripts/probes/, a docs/tried/
  diff are no change) and checks it every 20 s while it waits, giving up
  the wait at the first change rather than after it.
- **Long runs end with one line** `EFSIM-DONE <job> pass|fail`
  (snapshots, premerge, measure, verify-at, team-ab, smoke; a vitest run
  with scripts/vitest-progress.ts: `EFSIM-DONE vitest pass|fail <passed>/<files>`,
  each FAIL line followed by its failed tests' names and first error
  lines, none under a wrapper that sets EFSIM_PROGRESS_DONE=0, round 44;
  with-lock
  `EFSIM-DONE <name> exit <n>`, name from `--name`, on stderr since round
  9, so a redirected stdout is the command's own output;
  `node scripts/lean.ts match`, `builds`, `random`, `models`, `same`, `speed`, `break`:
  `EFSIM-DONE lean-<what> pass|fail`) and `EFSIM-DONE <job>
  killed` when a signal stops measure, snapshots, premerge or
  with-lock (waiting included). premerge's "pass" comes only from its own
  end with every step passed (scripts/done-line.ts; round 5, after a
  premerge killed by its limit printed "pass" over a failed test step).
  Since round 10 premerge and snapshots are TypeScript throughout
  (scripts/premerge.ts with its preconditions, scripts/snapshots.ts;
  `doneJob` runs every step as a child it can stop): on a signal the running
  step and all it started get TERM and up to 5 s to end, else KILL
  (scripts/stop-started.ts, with-lock's too), then the job's cleanups run
  (snapshots puts its files back) and the `killed` line follows. No shell
  script holds logic: a tracked `.sh` is one `exec node <script>.ts` line
  (scripts/premerge.sh for habits, .claude/hooks/session-start.sh for the
  harness), which tests/done-line.test.ts checks. They
  keep a state file (`node scripts/runstate.ts` lists them: started, at
  which code, finished or interrupted by a restart). Wait for your job's
  own name, since a script around several jobs prints several lines:
  `until grep -qE '^EFSIM-DONE measure ' <log>; do sleep 15; done`.
  **The waiting rule** (round 66, the round-64-lint-premerge report
  point 3, the round-64-measure-identity report point 7, the
  round-64-paperwork report point 6: a premerge or snapshots:update in
  the lock's queue outlived Monitor's 30 minutes, re-armed by hand each
  time): a job started in the Bash tool's background mode wakes you with
  its own completion notice, so waiting on it needs nothing more. A run
  whose notice you won't get (started before a summary, or a with-lock
  job inside another), or a done line you want before the process ends:
  `node scripts/runstate.ts wait <output file> <job>` in background mode
  with the 2 h limit, its own end the wake-up (exit 0 pass, or its job's
  own success word, identity's `same`: runstate.ts DONE_SUCCESS; 1 another
  done line; 3 a STOPPED run or no file; 75 its limit, 115 min: start it
  again). A file no process has open (the writer of a job that prints no
  done line, a plain view, has ended, or died) is STOPPED once quiet 5 s,
  its last line named (round 70, the round-69-team-chains report point
  6: such a wait ran its whole 9.5 min). Monitor only for a wait sure to end within 30 minutes (no lock
  queue ahead). The two cases (round 68, the round-66-lock report
  point 1: a sub-agent's final premerge sat 40 minutes in the queue):
  - a lead or an interactive session, which can end its turn and be woken:
    start the job in background mode and let its completion notice wake
    you;
  - a sub-agent, whose turn ends with its last reply (SubagentHandback),
    so a background notice never reaches it: start the job in background
    mode, then `node scripts/runstate.ts wait <output file> <job> --limit
    9.5` in the foreground (under the Bash tool's 10-minute cap), called
    again on each exit 75. That line says how far the run has got
    (runstate.ts waitProgress): the lock queue's estimate ("in the lock's
    queue for 12 min, estimated ~20 min more") or the tests' count
    ("tests: 295 of 348 files done").
  The next step needn't wait: while a suite or snapshots:update reads the
  tree, its work goes into a copy (`node scripts/at-commit.ts HEAD`), is
  tested there and comes back as a patch (round 106: an hour of a round).
- **A test that a child is gone** reads `/proc/<pid>/status`'s `State`
  (`Z`, a zombie, counts as gone), not `process.kill(pid, 0)`, which a
  zombie passes: this container's init reaps orphans about a second late,
  so a job that exits right after signalling its children leaves them
  "alive" to `kill(pid, 0)` (round 10: the ported done-line test failed
  so; done-line.ts now waits for its children itself).

## The unaided simulation of the logs

Round 65 (agent A): the scoreboard judges the log check, which places
every cast at the log's frame without a rotation's checks, holds the
clocks the log shows held, reads unjudged buffs from the listing and
leaves whiffs out. `efsim zmdlogs unaided <fixture…|--all>` (packages/logs
unaided.ts) measures what that hides from a simulation: the presses the
check's replay made (BuffReplay.made) played as a rotation, each no
earlier than its logged frame (RotationAction.at), per operator in order
(across operators the head that starts first goes first, so one held
press doesn't push a teammate's), the attack input's chain presses before
a logged chain step (chainPresses); everything else the engine's:
cooldowns, SP, energy (an ultimate waits for it), combo windows and the
icon queue, cast locks, buffs, expected crits, teammates' own attacks
(teammates.ts); the stage's start energy and SP, the enemy's HP and away
stretches as the replay reads them. A press a gate other than its own
operator's action holds past that operator's next logged press, or that
can never start, is dropped. Per press the gate that held or dropped it
(cooldown, lock, sp, energy, window, queue, control, other) and its own
hold; per fight and operator the damage against the log's, by bias.ts
kind; over fights per operator beside the log check's mean bias (measure's
kept bias records). Development logs only: no hold-out is run.

Round 67 (agent A): the run applies the log's clock holds a simulation
doesn't make, at their logged frames (on its own path then; round 68: as
the scenario's TimelineScenario.clockHolds, unaided.ts unaidedClockHolds):
by default the fixture's whole-game pauses (LogFixture.pauses, every
clock held, the operators' too: a pause is the player's or the export's,
and the logged presses after it are on the paused clock; 2ca3's 3.64 s
pause alone had made the fight −67.9%), with `--holds hidden` also the
log check's hidden holds on the world's clock (BuffReplay.hiddenHolds),
`--holds none` neither; `--holds none,pauses,hidden` runs every fight
under each with one replay and sets the per-operator mean errors side by
side (unaidedHoldsLines): what the hidden holds explain of a simulation's
error.

Round 84 (agent D): the first questions of an unaided deficit read
measure's kept runs (`measure --unaided`, then `--kept-from <ref>`:
seconds, no lock). `--by-hit` (unaidedbyhit.ts, UnaidedRun.byHit): fewer
hits or weaker hits; the gap is exactly count + value + the check's own
error, over the fights, per operator and per landing key. The
queue's holds by what the check has of the same icon at the same press
(UnaidedPress.ahead, gatesview.ts checkIcon): the combo-queue reading's
share told from the simulation's own late or early windows. `--windows
<op>|all --summary` (UnaidedPress.simOpener): a shut window's opener late,
another first, or never. `--chain-pairs --offsets`: presses against the
chain window's first frame. After `--against…`, the landings one side
lacks, those pushed past the fight's end marked (runLandingMoves).
`--stagger` (the bar per press) replays its fights, as the other state
questions of unaidedstate.ts do.

## The measure worker

Round 56 (the round-54-tools report point 3: a totals-only measure point
was sized only after reading measure.ts, the worker and entry.ts). How
`npm run measure` (and scripts/identity.ts) computes an answer:

- **The pool** (scripts/measure.ts `pool`): one call runs a list of jobs
  on worker threads, all loading one tree's code with one set of readings
  (`workerData: {tree, assume}`); each answer comes back, with the job
  its worker had in flight (one at a time, so one log may have jobs of
  several kinds in one call; round 71), to a callback as
  it lands, the jobs largest first (tests/slow/pending-costs.json's
  costs). A run with a base, variants or a split calls `pool` once per
  side: two trees' code are never loaded in one worker.
- **The tree a worker loads** (scripts/measure-worker.ts): it imports the
  tree's `packages/{logs,data,engine}/src/index.ts` by path, after
  checking that the tree's `node_modules/@efsim/*` links point at its own
  packages (a worker never silently reads another checkout's code), and
  loads that tree's game data once (its commit's pins:
  [data.md](data.md#game-versions)). The trees: the working tree, or the
  snapshot a queued run took (`scratch/at/measure-<commit>`, removed
  after); `--at` and `--base` a worktree of that commit
  (`scratch/at/<commit>`, scripts/at-commit.ts); `--patch` its own
  patched copy. A variant of readings alone loads the measured tree with
  its readings (a new pool, the same code); a variant with `--set` or a
  `--variant-patch` loads its own patched worktree
  (`scratch/at/measure-<commit>-set<n>-<pid>`, measure.ts `variantTree`).
  So the worker and its job modules run against other commits'
  `@efsim/engine` and `@efsim/logs` (round 71, the round-70-guard-registries
  report point 3: a call to round 70's `readingProblem` broke measures of
  older bases): a call to an engine or logs export added after the oldest
  commit a measure may name feature-detects it and keeps the old path, as
  the worker's `allAssumptions` and `readingProblem` checks do.
  So a job that needs two trees' code (the plain tree's replay, the
  variant's totals) is no job kind yet: it would need a worker that
  loads both trees' `@efsim/logs`, or two jobs and a step that joins
  their answers.
- **The job kinds** (scripts/measure-jobs/): the worker is a dispatcher;
  each kind (`MeasureJob.what`, context.ts `JOB_KINDS`) is a module:
  entry.ts (a log's snapshot entry and its describing extras, and its
  hit rows under `--hits`), placement.ts (the placed casts' signature),
  negative.ts (the negative control), identity.ts (identity.ts's hashes,
  the compiled data's too). A new kind adds its module, its `JOB_KINDS`
  and `JOB_FORMATS` entries and its WORKER_FILES line
  (tests/answer-cache.test.ts checks all three).
- **The answer cache's key** (packages/logs answercache.ts, its header):
  the code (every file under the tree's `packages/` and `schemas/`, its
  game data's gitlinks and versions, Node's version, `ANSWER_FORMAT`),
  the job (its kind and options, the kind's `JOB_FORMATS` entry, the
  fixture file's content) and the readings. A kept answer is passed on
  without a worker; one computed is kept (never an error), under the
  main checkout's `node_modules/.cache/efsim/measure-answers/`, shared by
  every worktree, file names hashed (no log named).
- **The format decision** (scripts/measure-format.ts's header): the
  key reads the formats, not the worker scripts' text, so a change to a
  WORKER_FILES script fails tests/answer-cache.test.ts until its blob is
  set (`node scripts/answer-cache.ts --worker-blob --write`) and decides:
  an answer computed differently bumps its kind's `JOB_FORMATS` entry
  (`ANSWER_FORMAT` only when every kind's is); a new describing extra, a
  comment or a type bumps nothing. `node scripts/identity.ts --base <ref>
  --worker` runs every kind at both trees' own workers: the evidence for
  "no bump".

## What a hold-out output may say

The standing rule (the lead, round 9, docs/friction-done/2026-11-23-round-9.md;
written here in round 13 so the next tool is checked against a list, not a
search): "which operators the moved hold-outs have tells what the hold-outs
contain; the field kinds stay". A tool that reads the hold-outs
(scripts/accuracy.ts `--compare`, measure's hold-out lines and kind tables,
snapshots:update's summary) may print:

- counts per group and direction (better, worse, mixed, other), and the
  scoreboard's aggregates;
- field kinds (verdict classes, totals keys, one-sided kinds) and their
  net changes, summed over the hold-outs;
- the means of a kinds table over the hold-outs;
- how many moved hold-outs have an operator, only where round 9's
  measure already prints it (counts, never which log);
- the replay's decision kinds' net changes over the moved hold-outs, per
  direction, and per `--split` part how many of the whole change's moved
  hold-outs it moves the same way (round 18; counts);
- how many hold-outs' replay records a move's identity check finds
  different (scripts/identity.ts, round 22: a count, never which log nor
  which part of the record);
- the SP the replay lacked at logged casts, summed over the hold-outs
  (measure's "Team SP" line from the snapshots' describing `sp short`
  keys: logs short, casts, SP; round 23), never per log;
- the replay-only damage by the owner's whiff verdict (landed, whiff,
  undecided), of the whiffs those the totals left out (totals-whiffs
  `left-out`, round 49), and the totals' damage-only leave-outs per
  reason (a reading's span, such as fight-opening `damage`, or the
  per-hit `whiff`): their means and counts over the hold-outs
  (measure's whiffLines and leftOutLines, round 40), never per log;
- the operators' signed bias on the hits they match (packages/logs
  bias.ts), as one aggregate over every hold-out operator-fight: their
  count, mean, mean |bias| and how many lie beyond ±2% (measure's
  biasLines from Shares.bias, a fight's operators summed without their
  ids, round 43), never per operator or per log; a hold-out's snapshot
  entry carries no `bias operator <id>` key (accuracy.ts
  isHoldoutOmittedKey);
- the scoreboard's aggregates per fight category (kit, stage: round 49),
  only when each part has at least 8 hold-out fights (accuracy.ts
  HOLDOUT_PART_MIN; else the hold-outs stay one row), the category decided
  from a fixture's stage and enemy only (fightcategory.ts) in the same
  snapshot code that reads every fixture; never a category split further
  or a hold-out's category alone.

A classification shown for the hold-outs (a category, a stage kind, a
game version) reads only what an import writes, the same for every
fixture: its stage, enemy, team and version, and the game data about
them. Never a field a debugging round adds to development logs only
(stageFactors, buildOverrides, pauses, openOffsets) nor anything read
from a log's hits: a rule over those puts every hold-out on one side
(round 50, the round-49-categories report point 3: stageFight's marks
were half such fields; fightcategory.ts CategoryFixture enforces the
inputs for the category).

measure's `--hits` landing moves (round 23) and `--plain-from`'s reuse
verdict name development logs or folders only: the hold-outs' hit rows
are never computed, and plain.json keeps their entries as the run's own
snapshot files do (never diffed or opened by eye).

A stable label per hold-out across runs ("hold-out #7") was proposed
(round 18, the replay-only report point 1) and not built: with `--with
<operator>` selecting the hold-outs measured, a label that persists
would say which hold-outs have which operator.

Never: a hold-out's id or file name, its team, an operator, weapon or gear
set per log, a split per kit or per mechanism class (the lead, 2026-11-25:
the classes are small enough to narrow a team), a hit, a time or a value
of one log. Attribution among the hold-outs stays patch-per-kit measures
on development logs, with the hold-outs' aggregates as the check. No new
split of a hold-out's change by cast, skill, operator or rule kind: the
moved hold-outs' replayed casts counted by cast kind and shift (round 20,
the break-placement report point 2) were built and removed (the lead): such
a split points a blind agent at which kind of rule to tune against the
hold-outs, hashed names or not. For the same reason a hold-out's snapshot
entry carries no operator's own matched / one-sided split (the `share own
… operator <id>` keys, written for the other groups only: scripts/accuracy.ts
`isHoldoutOmittedKey`, tests/holdout-blindness.test.ts).

A count of hold-outs selected by their team (an operator, a weapon or a
gear set: a kit's reach) is such a per-kit split too, with no
change in it (round 48, the round-46-measure report point 3: round 46's
first kit-only reach printed "70 of 129 logs whose team has one (22 of
them hold-outs)"). A reach measures every hold-out whatever its team and
never reads a hold-out's fixture for it (measure.ts `kitReachKeys`, for a
kit-only `--base` run and a kit `--variant-patch`; tests/holdout-blindness.test.ts
"no reach reads a hold-out's team"); measure's `--with <operator>` count of
the hold-outs it selects is round 9's exception above, no model for a new
one. `--enemy <id>` takes every hold-out whatever its enemy in the same way,
never reading a hold-out's enemy, and prints no count of the hold-outs by
the enemy fought (round 66, the lead's decision on the backlog-after-round-64
point 1: round 31's count told how many hold-outs face a boss; measure.ts
`enemyKeys`, tests/holdout-blindness.test.ts "no selection reads a hold-out's
enemy").

How a tool tells a hold-out (round 19, round 18's own report point 1): a
hold-out has two key forms, `holdout/…` (the snapshot files, measure's
logKeys) and `pending/…` (accuracy.ts allLogs and `pairKey`, its key
before 2026-11-16, so older refs pair), so a prefix test on allLogs' keys
names one. Every check goes through `isHoldoutKey(key, split)`
(scripts/accuracy.ts), with the snapshots' own split. tests/holdout-blindness.test.ts
runs every printing function of accuracy.ts and measure.ts on synthetic
snapshots whose hold-out moves (alone, beside a development log, new,
gone) and fails if its id appears anywhere; every exported function of the
two modules is listed there as a printer it runs or with why it prints no
log, so a new export is classified before it merges.
