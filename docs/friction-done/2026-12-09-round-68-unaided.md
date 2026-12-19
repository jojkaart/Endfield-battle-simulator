# Round 68 A: the unaided simulation and its log rules (2026-12-09)

Task: friction round 68, agent A (base 72f4768, branch worktree-agent-a6c3c48ca6fba17dd). Make the unaided
simulation share the log check's pre-fight press, forced window and enemy-only opener. Add one source of a
fixture's clock holds (`logClockHolds`) and later switch it to B's `TimelineScenario.clockHolds`. Add
`UnaidedPress.openerClass`, `zmdlogs unaided --windows <op>`, the forced teammate count, and a comma list for
`--operator`. Points 7–9 are the items I carried at hand-back.

## 1. A premerge failed after a full suite run on a check lint:changed didn't run

- **What happened:** I registered a new source scan (tests/clock-holds.test.ts, later renamed
  tests/log-clock-holds.test.ts) in scripts/registry-checks.ts REGISTRY_CHECKS. lint:changed passed. Premerge
  then failed on tests/engine-assumptions.test.ts "are checked by lint:changed when a registry changes, by these
  tests' names". That test holds an exact `toEqual` list of the scans a packages/logs/src change runs, and the
  list didn't name the new one. The failure came after a 35 min premerge, its queue included. The one-line fix
  then needed another snapshots:update and premerge.
- **Cause:** for a tests/ change, lint:changed runs only `engine-assumptions -t "index every kit assumption"`.
  For a change to scripts/registry-checks.ts it runs none of the tests that pin REGISTRY_CHECKS' contents
  (engine-assumptions' exact list, test-inputs' arrayContaining list). Also, the exact list makes every new scan
  an edit in a test the scan's author has no reason to open. D's `// scans:` header lines (round 68) remove the
  registry edit but not this list.
- **Suggestion:**
  - (a) Turn the exact `toEqual` at tests/engine-assumptions.test.ts:114 into `expect.arrayContaining` of the
    scans that test is about. The test's point is that a log source runs the source-scan tests and never the
    registries' tests.
  - (b) When scripts/registry-checks.ts changes, have lint:changed run the test files that name `registryChecks`
    (`rg -l registryChecks tests`: engine-assumptions, test-inputs). This can be one more REGISTRY_CHECKS entry,
    with files `["scripts/registry-checks.ts"]`.
- **Files:** tests/engine-assumptions.test.ts, scripts/registry-checks.ts, scripts/lint-changed.ts
- **Why it helps:** a new scanner's author learns about the list in seconds, not after a premerge. With (a) they
  never need to edit it.

## 2. Premerge's journal step failed at 0 s, but premerge still ran both suites

- **What happened:** after my third merge of main (D's round), `npm run journal` was due. `premerge --preflight`
  said "nothing to fix first", and snapshots:update passed. Premerge then failed: its first line was
  "journal FAILED in 0 s (docs/journal.md out of date)". It still ran test (670 s) and logs (720 s) to the end,
  about 24 min after a long lock queue, and reported `all FAIL`. A rebuild, a commit and a second premerge
  followed (104 s, all reused). The same thing had happened at the first merge of main: a conflict in
  docs/journal.md that `npm run journal` fixes.
- **Cause:** premerge skips the suites when typecheck or lint fails, but not when the journal check fails.
  `--preflight` doesn't run `node scripts/journal.ts --check` at all. It checks that a journal entry exists, not
  that docs/journal.md matches the entries. A merge of main that adds another agent's entry always leaves
  docs/journal.md stale, with no conflict when the two entries are on different lines.
- **Suggestion:**
  - (a) Have `premerge --preflight` (and so snapshots:update's preflight) run the journal check and name
    `npm run journal`.
  - (b) Treat a failed journal step like a failed typecheck: skip the suites, so the run stops in seconds.
  - Optionally (c): `npm run merge`'s worktree counterpart, or a note in premerge's "main has n commits" line:
    "after `git merge main`, run `npm run journal`".
- **Files:** scripts/premerge.ts
- **Why it helps:** a docs-only staleness costs seconds instead of a suite run in the shared lock. Three of my
  four premerge or snapshots runs at the end were reruns after merges of main.

## 3. Two agents created the same new test file name

- **What happened:** B (the engine field) and I (the logs-side source) each added `tests/clock-holds.test.ts`
  for the two halves of the round-67-world-hold point. My merge of main hit an add/add conflict. I had to split
  the file back into two, rename mine to tests/log-clock-holds.test.ts, and move the registry entry, the
  engine-assumptions list, my journal entry and the for-the-lead block to the new name.
- **Cause:** the brief split one report point (the logs' holds and the scenario field) between two agents, and
  the natural name for both tests was the point's own name. Nothing tells an agent that another live worktree
  has already added a file with that name. `node scripts/runstate.ts --touching` lists other branches' changed
  files, but nobody runs it when creating a test.
- **Suggestion:**
  - lint:changed: for each test file this branch adds, check the other live worktrees' branches (the list
    `runstate.ts --touching` builds) and warn on an added file with the same path: "tests/x.test.ts is also
    added by <worktree>: name yours after your module".
  - A brief that splits one point between two agents names each side's test file.
- **Files:** scripts/lint-changed.ts, scripts/runstate.ts
- **Why it helps:** the clash shows up when the file is born, not at the last merge, when every rename touches
  committed docs.

## 4. `git commit -F scratch/msg.txt` committed a stale message twice

- **What happened:** I sent the Write call for a new scratch/msg.txt and the `git commit -F scratch/msg.txt`
  call in the same batch, as the docs suggest. The Write was refused ("File has not been read yet") because the
  file existed from before a summary. The commit still went through with the previous commit's message. This
  happened twice (ede5e87, then 3b2694b) and cost an amend each time; with a push in between it would have been
  worse.
- **Cause:** the commit guard checks paths and lint, not the message. A message identical to an earlier
  commit's is almost always a stale file.
- **Suggestion:** in the bash guard's commit check (where it reads scratch/lint-changed.json), refuse
  `git commit -F <file>` when the file's first line equals HEAD's subject (`git log -1 --format=%s`), or when
  the file is older than HEAD's commit time, naming the cause ("the message file is the last commit's: was its
  Write refused?"). `--amend` is exempt. Not tried: it is a guard change, and the form should be checked with
  `node scripts/bash-guard.ts --check-file` when built.
- **Files:** scripts/bash-guard.ts
- **Why it helps:** a refused Write in a batch no longer turns into a wrong commit message.

## 5. Every before/after unaided number waited about 30 min in the lock for a 5 min job

- **What happened:** for each point that could move the unaided simulation, I needed
  `zmdlogs unaided --all --json` at two commits: point 1, then the clockHolds switch. I ran each as
  `node scripts/with-lock.ts --name … --at HEAD npm run -s efsim -- zmdlogs unaided --all --json --fresh`, then
  compared with a scratch summarizer (scratch/r68/summ.ts: mean, mean |·|, moved fights, held combos, Liino's
  mean). Each run queued 14–32 min behind other worktrees' premerges for about 5 min of work, about 1.5 h of
  waiting in all.
- **Cause:** the view takes the long lock as a job. C's `npm run measure -- --unaided --base <ref>` (merged
  during this round) now keeps both sides' runs in the answer cache and prints each side's mean. So the
  comparison has a home, but measure's unaided lines have no moved-fights count and no per-gate combo count.
- **Suggestion:**
  - Give `unaidedMeasureLines` the moved fights (count and the largest few, development logs only) and the
    held-or-dropped combo count per side, which is what summ.ts printed.
  - Say in the `zmdlogs unaided` usage that a before/after is `measure --unaided --base <ref>`.
- **Files:** scripts/measure.ts, packages/cli/src/commands/zmdlogs/unaided.ts
- **Why it helps:** one cached measure replaces two queued view runs and a scratch script.

## 6. Engine flag to record window events in a simulation (carried)

- **What happened:** `--windows <op>` (point 4) needed the simulation's own window history. The engine records
  window events (drivers.ts withWindowEvent) only when `ctx.replayed`, and `replayed` also turns off the icon
  queue (windowsAhead). So unaidedRun rebuilds the history from the states it happens to see (`observe`: the
  initial state, after forcing, before and after each press). A refresh that is overwritten before the next
  observed state is lost.
- **Cause:** one context flag means both "this is the log check" and "record window events".
- **Suggestion:** add a separate TimelineScenario or ReplayProbe field (e.g. `recordWindows: true`) that
  withWindowEvent reads beside `ctx.replayed`. unaidedRun sets it under `watch` and takes the history from
  TimelineState's window events, as BuffReplay.windowHistory does. This adds a state field (windowEvents in a
  simulation), so it needs its STATE_KEY rule (or a confirmation that it is already left out), identity, smoke
  and team-ab.
- **Files:** packages/engine/src/timeline/drivers.ts, packages/engine/src/timeline/state.ts,
  packages/engine/src/timeline/context.ts, packages/logs/src/unaided.ts
- **Weight:** 2
- **Why it helps:** `--windows` shows every opening and refresh. It also lets any simulation view (diagnose,
  rules) explain a shut window the same way the log views do.

## 7. teammatesteps' forced run makes no pre-fight press (carried)

- **What happened:** point 1 made unaidedRun call replayrun.ts `withCastBeforeLog` for BuffReplay.beforeLog's
  casts (Liino's Vocalist Stance in ten development fights, Xaihi's battle skill in three). teammatesteps.ts's
  forced run (the teammate model's count, now printed beside the unaided teammate line) still starts those
  fights without them. Its windows and buffs therefore differ from the unaided run's and the check's for the
  first seconds. I left it, because adding the press moves round 67 B's fitted teammate count.
- **Cause:** teammatesteps builds its own run from the replay's presses and was written before the shared
  helper existed.
- **Suggestion:** call `withCastBeforeLog` for each `replay.replay.beforeLog` cast in teammateSteps' run before
  its first press, as unaidedRun does. Measure the change with
  `node scripts/probes/teammates/teammate-steps.ts` under the lock, before and after (per operator, the model's
  steps against the log's), and update docs/open-problems.md's teammate numbers.
- **Files:** packages/logs/src/teammatesteps.ts, tests/teammate-steps.test.ts
- **Weight:** 2
- **Why it helps:** the three runs (check, unaided, forced teammates) start from the same state, so their
  teammate counts are comparable.

## 8. The log-clock-holds registry entry as a `// scans:` header (carried)

- **What happened:** my source scan ("a fixture's pauses have one reader") is a hand-written REGISTRY_CHECKS
  entry with a `names` filter. D's round 68 header mechanism (`// scans: packages/engine/src/, …` among a test
  file's first comment lines; registry-checks.ts headerScans) landed on main after I had registered it, so the
  entry still sits in the shared list.
- **Suggestion:** replace the entry with a header line in tests/log-clock-holds.test.ts:
  `// scans: packages/engine/src/, packages/logs/src/, packages/data/src/, packages/cli/src/`. A header entry
  covers the whole file, about 10 s, two of its four tests replaying 2ca3, so the `names` filter goes. Then
  drop it from the registry list in tests/engine-assumptions.test.ts, unless point 1 (a) has made that list
  arrayContaining.
- **Files:** tests/log-clock-holds.test.ts, scripts/registry-checks.ts, tests/engine-assumptions.test.ts
- **Why it helps:** the shared registry shrinks to the scans that need a name filter, and the example follows
  the new convention.

## What worked well

- `node scripts/identity.ts --base <ref>` proved points 1 and 2 behaviour-preserving for the log check in about
  6 min, with hold-outs as a count.
- `node scripts/edit.ts` with `@@<`/`@@=`/`@@>` blocks resolved the CLI module's three conflict regions with C's
  `--kept-from` work in one exact step.
- `node scripts/runstate.ts --where` after the container restart showed in one call which run had been lost
  (snapshots) and which had finished.
- premerge's reuse made the final rerun 104 s (302 of 354 test files and every logs file reused).

## Outcome (round 70)

- 1 (A premerge failed after a full suite run on a check lint:changed didn't run): done (70c7db24): agent E: lint:changed runs the source-scan registry's checks by their headers and folders, the registry's own tests among them.
- 2 (Premerge's journal step failed at 0 s, but premerge still ran both suites): done (a72719a6): agent D: a failing journal check skips the suites, and `--preflight` asks the journal first.
- 3 (Two agents created the same new test file name): done (2fd8b20b, 98eafa1b): agent D: runstate.ts sameNewTests names a test file this branch adds that another live worktree's branch adds too, and lint:changed prints it as a note.
- 4 (`git commit -F scratch/msg.txt` committed a stale message twice): done (1cb87b9f): agent E: the bash guard refuses a stale message file (as the round-68-tests-reach report point 3).
- 5 (Every before/after unaided number waited about 30 min in the lock for a 5 min job): done (f7fd2741, 76b09280): agent C: `measure --unaided` compares per fight and operator, per variant and per split part; an unaided-only run queues as a short job estimated from its work.
- 6 (Engine flag to record window events in a simulation (carried)): done (bf56e4ae): agent B: TimelineScenario.recordWindows; `zmdlogs unaided --windows` reads the simulation's own openings.
- 7 (teammatesteps' forced run makes no pre-fight press (carried)): done (b7357e39, e2971f42): agent B: the forced run makes BuffReplay.beforeLog's casts (Liino's steps +334% → −46% of the logged count, all operators +3.2% → +0.7%); withCastBeforeLog keeps one chain per teammate, which had been doubled in 13 fights since round 67.
- 8 (The log-clock-holds registry entry as a `// scans:` header (carried)): done (70c7db24): agent E: tests/log-clock-holds.test.ts registers by its header.
