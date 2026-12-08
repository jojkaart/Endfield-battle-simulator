## 2026-12-08: Round 66 agent C: kept damage sides, unaided hits, test diagnostics

Goal: friction round 66's agent C (base 62742bc, beside agents A, B, D and E): the log views, kept records and the
test-time tools, six points.

Done:
- `clock --kit-buff owner:id --by-damage` and `kit-lanes` read a kept record (`--kept-from <ref>`, `--fresh`): measure's
  records job keeps `damageSides` per development log (damageclock.ts damageSidesRecord: every effective kit buff's
  windows per team operator in frames, each read pair's hits with their sides and cast, as tuples, 60–110 KB a fight,
  ~0.2 s beside a 3–5 s check); keptDamage rebuilds the windows and sides, and the views print byte for byte what the
  replay prints (tests/clockview.test.ts on 9a80, listing-gaps on d7fb; measured-records on 40d9). A describing record:
  no format bump, the worker blob set (the backlog-after-round-64 point 2, the round-64-log-views-friction point 1).
- Doc comments on a kit window's three ends (KitWindow: `end` is the expiry, else the first sample without it, a
  use-up at the press) and on a landing's cast frame (BuffReplay.hits: `stateAt(…).casts[landing.cast].frame`), and on
  hitexport's LayerWindow (that report's point 4).
- `zmdlogs unaided <fixture> --hits [--operator] [--from s --to s]`: per logged hit the check's landing (its
  landingCheckValue) and the unaided simulation's nearest one of the same skill and hit, the zones and modifiers only
  one side has, then a tally of the modifiers by side (unaided.ts unaidedHitRows / unaidedHitLines; the
  round-65-unaided-friction point 4).
- `EFSIM_TEST_DIAG=<file>` makes the progress reporter append each file's diagnostic (collect, setup, prepare, tests,
  test count, worker, heap); `test-times --diag <file> [--against <other>]` tabulates it and proves a move's test count
  (the round-65-test-time-friction point 5). Its first bench showed vitest 5's workerId is one per file, not per
  process: the workers' balance groups by the slot (concurrencyId) within each vitest run (`run`, the reporter's pid).
- Fixture-packed shards (that report's point 6): tried and dropped, docs/tried/2026-12-08-fixture-packed-shards.diff.
  Three single-worker vitest processes, the files naming one development log packed together (extra first replays
  100 → 52 of 86 fixtures; 47 still in more than one list: a file names 2.6 fixtures on average, 6339 is named by 25
  files). One paired bench in one exclusive ticket: wall 595.4 → 585.2 s, CPU 1885 → 1840 s (×0.98), 3785 tests in
  347 files both sides (`test-times --diag --against`): inside one pair's noise, for a second way to run the suite.
- Already so: the round-64-log-views-friction point 3 (tests/onesided.test.ts split, round 65 C's eca5f7e).

Checks: identity against 62742bc the same (0 of 100 development replay records, hold-outs 0 of 29, a count; the
compiled data the same); a measure of 9a80 and d7fb with the record kept every line the same.

Decisions: the record stores frames, not ms (rounded ms moved hits across a window's edge), and the windows of every
effective kit buff rather than only the pairs the log reads, so `--kit-buff` takes any buff. The kit-lanes lock count
counts the logs without the buff's holder too (a slight overcount, said in the code).

Problems: the first record was 224 KB a fight as objects; tuples and a cast table brought it to 60–110 KB. The test
lock's queue was 70–80 min behind three premerges for each locked run.
