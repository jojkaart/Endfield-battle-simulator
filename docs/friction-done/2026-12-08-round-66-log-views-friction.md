# Round 66, agent C: the log views, kept records and the test-time tools (2026-12-08)

Task: friction round 66's agent C, base 62742bc, branch worktree-agent-a28096c818d289018. Six points:
- `clock --kit-buff --by-damage` and `kit-lanes` read a kept `damageSides` record (`--kept-from`);
- doc comments on KitWindow, BuffReplay.hits and LayerWindow;
- `zmdlogs unaided --hits`;
- `EFSIM_TEST_DIAG` and `test-times --diag`;
- fixture-packed shards (tried, kept in docs/tried);
- one point closed as already so.

The code took about three hours. The locked runs took about three more, mostly queueing: identity, the bench, snapshots:update and premerge.

## 1. An exclusive bench held the main lock for 18 minutes without running, behind a "short" measure that ran 18 minutes

- **What happened:** I queued the point-5 bench at 19:54 (`npm run bench -- --lock -n 1 --names plain,packed --at
  worktree "…" --at worktree "…"`, in the Bash tool's background mode, 2 h limit).
  - The bench log said "the test lock's turn came after 78 min" at about 21:12.
  - `node scripts/with-lock.ts --status` then showed my ticket "holding for 14 min (expected ~7 min), overdue". No
    vitest process was running (`ps`).
  - The bench is exclusive, so it waited for the side lane to empty. The side lane held another agent's `measure.ts
    --base 62742bc --with-smoke --with-team-ab 62742bc --with-identity 62742bc --with-rule-runs 62742bc`. Its ticket
    said "short … expected ~8 min"; the history (`with-lock --history 4`) records it as running 18 min.
  - With the 2 h limit coming at 21:54, I queued a second, duplicate bench as a fallback. It sat in the queue for 23
    min, inflating everyone's estimates, until I stopped it.
  - The first bench ended at 21:50, four minutes before the limit would have killed it with nothing recorded.
- **Cause:** two causes.
  - measure.ts takes a `kind: "short"` ticket with measure's own estimate (`queueEstimate("short", …)`;
    `runLockedAsync(queued, { kind: "short", … })` near the end of main), even when `--with-smoke`, `--with-team-ab`,
    `--with-identity` or `--with-rule-runs` add their own runs to the same ticket.
  - An exclusive ticket whose turn has come but which waits for the side lane shows as "holding". Neither `--status`
    nor the bench log says it is waiting, or on whom.
- **Suggestion:**
  - measure.ts: a run with any `--with-*` job queues as `kind: "job"`, or keeps the side lane but has an estimate that
    adds each `--with-*` job's recorded median (smoke, team-ab, identity, rule-runs).
  - testlock.ts holdLock: for an exclusive holder still waiting on the side lane, print one stderr line, "turn came;
    waiting for the side lane: <holder> (expected ~n min, running m min)", repeated with the heartbeat. `--status`
    then shows it as "waiting for the side lane" instead of "holding".
- **Files:** scripts/measure.ts (the ticket's kind and estimate), scripts/testlock.ts (holdLock's exclusive wait and
  its status line), tests/testlock.test.ts
- **Why it helps:** the queue estimates (78 min, then the unannounced 18) are what an agent sizes its 2 h background
  limit against. A wrong estimate risks a killed run, and the duplicate ticket a worried agent queues costs everyone
  behind it.

## 2. A kept record has no stated unit or size budget: the first one was 224 KB a fight, and rounded ms moved hits across window edges

- **What happened:** for point 1 I built `damageclock.ts damageSidesRecord`.
  - The first version stored objects with ms windows: about 224 KB a fight, against the 2–20 KB of the other kept
    records.
  - Rounding the ms to keep it small then moved a few hits across a window's edge. The kept `clock --by-damage`
    output differed from the replayed one, and the byte-for-byte comparison (scratch/ds.ts) caught it.
  - The fix stores frames (`appliedAt` for a start) and rebuilds ms as `f * 1000 / FPS`, as tuples with a cast index
    table: 60–110 KB a fight.
  - It took three versions and about 40 minutes. I also briefly reverted an edit to hitexport.ts kitWindowsRecords
    that had changed an existing record's shape.
- **Cause:** the rules for a new kept record (CLAUDE.md, docs/design/tests.md "kept records") cover the format bumps
  and WORKER_FILES. They don't say what a record should hold: windows in frames, the replay's own exact numbers and
  not rounded ones, any size limit. No tool prints a record kind's size per log either.
- **Suggestion:**
  - docs/design/tests.md, the kept-records paragraph: one sentence: "a record holds frames (a window's `appliedAt`,
    not its ms) and the replay's exact values, tuples where it repeats; check its size per log with …".
  - A size line in scripts/measured-records.ts: `node scripts/measured-records.ts --sizes [ids…]` printing each
    record kind's JSON bytes per log from the answer cache, with no replay. This is a new option, so not tried.
- **Files:** docs/design/tests.md, scripts/measured-records.ts
- **Why it helps:** the next record kind starts from the shape that works, and its cost to the answer cache and to
  every `--kept-from` read is visible before it is merged.

## 3. `TestModule.diagnostic().workerId` is one per file in vitest 5, and the fake in the test hid it

- **What happened:** point 4's first commit (cb18030) grouped `test-times --diag`'s workers by `workerId`. My doc
  comment called it "one per worker process".
  - The unit test faked `diagnostic()` with workerId 1 and 2, so it passed.
  - Only the bench's real diag files showed the error: the plain default suite listed "347 worker process(es)"
    (workerId 1 to 347). The three packed processes were one "worker" each, since each restarts at 1.
  - `concurrencyId` is the slot: 128, 99 and 120 files on slots 1–3.
  - Fixed in 02c3b27: group by the slot within each vitest run, with `run` = the reporter's pid.
- **Cause:** the test builds the diagnostic by hand from what the field names suggest. No test runs the reporter in a
  real vitest child, so no real diagnostic reaches an assertion.
- **Suggestion:** one test in tests/vitest-progress.test.ts that writes two trivial test files to a temp dir and runs
  `npx vitest run --maxWorkers=2 --reporter=<the reporter>` there with EFSIM_TEST_DIAG set (a few seconds). It
  asserts the lines' `slot` values are within 1–2, one `run` per process, and the test counts. Not tried as a test;
  the bench's two diag files are the evidence above.
- **Files:** tests/vitest-progress.test.ts
- **Why it helps:** the reporter reads vitest internals that change between major versions. A real run catches a
  field whose meaning moved before a review's table is wrong.

## 4. A comment-only change to an interface's members names its tests in lint:changed and test-inputs

- **What happened:** point 2 changed only doc comments on KitWindow's and BuffReplay's members.
  - `npm run lint:changed` then named 18 test files "naming a declaration the changed scripts and packages changed".
    It ran 8 and listed 10 as "not run here, run before premerge": tests/slow/check-crits-cases, gates-view,
    status-pairing-check, decisions and others.
  - I tried it: `test-inputs.ts changedNames` over e1fa8fe's files returns `[ 'KitWindow' ]` and `[ 'BuffReplay' ]`.
    hitexport.ts returns `[]`, because LayerWindow's JSDoc is leading trivia and getText leaves it out, while a
    member's comment sits inside the declaration's text.
- **Cause:** test-inputs.ts `declarations` keys a declaration by `s.getText(src)`, which keeps the comments inside it.
- **Suggestion:** compare declarations with comments stripped: `ts.createPrinter({ removeComments: true })
  .printNode(ts.EmitHint.Unspecified, s, src)` instead of `s.getText(src)` for the compared text (refs as now).
  - Tried in a scratch script: over e1fa8fe, 0 of 28 statements of replayrecord.ts and 0 of 43 of buffreplay.ts
    differ that way; over e3f4983's real change to damageclock.ts, 24 of 30 do.
  - Agent E's round-66 report point 2 is the same cost on the log-reach side: a comment reaching the pending logs'
    check.
- **Files:** scripts/test-inputs.ts (declarations), tests/test-inputs.test.ts
- **Why it helps:** a doc-only pass over a record's fields stops sending the agent to run tens of seconds of named
  tests that read no changed code.

## What worked well

- The kept-records machinery: RECORD_VIEWS, measured.ts RECORD_MODULES, `replaysLeft` for a view's `replays`, and
  `answer-cache.ts --worker-blob --write`. A new describing record and two views on it took one commit, with the
  answer-cache test saying exactly which step was missing.
- `npm run bench -- --lock --at worktree "…" --at worktree "…"` fixed both sides' code at queue time, so I kept working
  through the 78-minute wait. `test-times --diag --against` (this round's own tool) gave point 5's test-count proof in
  one command.
- `node scripts/identity.ts --base <ref>`: one short run answered "no number moved" for every log before the final
  snapshots:update.
- scripts/edit.ts and the Write tool for every multi-line edit: no guard refusal after the first hour.

## Outcome (round 68)

- 1 (An exclusive bench held the main lock for 18 minutes without running, behind a "short" measure that ran 18 minutes): done (d9431a3): agent C: a measure with `--with-*` jobs queues as a long job, their recorded runs in its estimate (the holdLock half was round 66's 1e29c1b).
- 2 (A kept record has no stated unit or size budget: the first one was 224 KB a fight, and rounded ms moved hits across window edges): done (7dd579d): agent C: a kept record's unit and size budget are written in docs/design/tests.md, and `measured-records.ts --sizes` prints each kind's.
- 3 (`TestModule.diagnostic().workerId` is one per file in vitest 5, and the fake in the test hid it): done (6566237): agent D: vitest-progress's diag lines are tested in a real vitest child, not a fake.
- 4 (A comment-only change to an interface's members names its tests in lint:changed and test-inputs): done (935675c): agent D: test-inputs.ts compares a declaration's code without its comments.
