# Round 70 A: the unaided view's per-press questions (2026-12-19)

Task: friction round 70, agent A (base f8b1f3b, branch worktree-agent-a38be9adb65521c76), restarted after a container
change lost the first try. The work: round 69's chain questions and its stack probe as `zmdlogs unaided` options
(`--locks`, `--chain-pairs [--through-skill]`, `--against <ref>`, `--stack`, `--kit-buff`, `--trigger`); an
UnaidedPress's placement marks (placedBy, sharedKey, split); the logged teammate casts listed by skill; a FORCED
question row. No scoreboard number moved. The unaided mean stayed at −22.3%.

## 1. snapshots:update gave up after a 10 minute wait over a test file

- **What happened:** I queued `npm run snapshots:update` with tests/unaided-questions.test.ts not yet committed. It
  waited 10 minutes in the lock's queue, then ended: "the code changed since the run was queued
  (tests/unaided-questions.test.ts): commit or set the edits aside, then queue it again", `EFSIM-DONE snapshots fail`.
  I committed the file and queued again, which cost about 40 more minutes in the queue. Nothing the run computes
  reads that test file: the snapshots run executes the snapshot and pending-log suites, not tests/unaided-*.
- **Cause:** CLAUDE.md's snapshots paragraph says "a test file under tests/, not tests/helpers/, doesn't count", and I
  relied on it. That exemption, scripts/snapshots.ts `notMeasured`, applies only to `--from-measure`'s comparison.
  The plain run's watch (`codeKey` / `check` in snapshots.ts main) counts every tests/**/*.test.ts file.
- **Suggestion:** make the plain run's watch leave out a tests/**/*.test.ts file outside the suites the run executes,
  as `--from-measure` already does. Those suites are the snapshot tests and tests/slow/logs-pending-*. If the watch
  must keep counting them, correct CLAUDE.md's sentence to "with `--from-measure`, a test file … doesn't count", and
  have the refusal say when the only moved paths are test files.
- **Files:** scripts/snapshots.ts (codeKey's caller in main, notMeasured), CLAUDE.md (the lead's: docs/for-the-lead)
- **Why it helps:** committing a unit test while the final snapshots wait is the usual end-of-round move. Today it
  costs a whole queue.

## 2. Main moved during the final snapshots, so the snapshots and their queue ran twice

- **What happened:** main hadn't moved when I queued the final snapshots:update, and preflight would have passed.
  During the run's 40 minute wait plus 5 minutes of work, another branch merged into main. The next `premerge
  --preflight` then said "main has 5 commit(s) changing code or snapshots that this branch lacks". I merged main,
  ran snapshots:update again (38 minutes of queue), then premerge (about 50 minutes of queue). The first snapshots
  run was wasted.
- **Cause:** snapshots:update stops for main only with `--stop-if-main-moved`, which is opt-in. CLAUDE.md names it
  but no brief does. Without it, a branch's final snapshots run doesn't count once main moves, yet it still holds a
  lock slot to the end.
- **Suggestion:** turn `--stop-if-main-moved` on by default in a worktree, for snapshots:update and for premerge.
  Keep `--no-stop-if-main-moved` for the lead's own runs on main. The `partial` exit already says "merge main, run
  it again".
- **Files:** scripts/snapshots.ts (STOP_ENV), scripts/premerge.ts, scripts/test-inputs.ts (stopForMain)
- **Why it helps:** a run that can't count gives up its slot as soon as main moves, not 45 minutes later.

## 3. The main checkout's bash guard judges a new view option with main's code

- **What happened:** after adding `--locks` to `zmdlogs unaided`, I ran `npm run -s efsim -- zmdlogs unaided --all
  --kept-from f8b1f3b --locks` in the foreground. That is a view over kept records: no replay and no lock. The guard
  refused it as a locking `--all` view and named the background form. I ran it in background mode and waited on it.
  The same happened with each new option until the merge.
- **Cause:** the PreToolUse hook is the main checkout's scripts/bash-guard.ts. It decides whether a view would replay
  through viewlock.ts `viewLockKind`, using main's copy of the view's options. Main's copy doesn't know a branch's new
  option, so the guard can't see that the view reads only kept records. CLAUDE.md says a guard edit reaches the hook
  only from its merge, but this was no guard edit: it was an ordinary new option of a view.
- **Suggestion:** when the hook judges a zmdlogs view, have it read the view's options from the worktree the command
  runs in, the cwd's checkout: its packages/cli/src/commands/zmdlogs/<view>.ts and viewlock.ts. The bash-guard rules
  themselves stay main's. Failing that, a refused view could print "the worktree's view may differ: `node
  scripts/bash-guard.ts --check-file` tries it", so the agent learns the answer in one call. Not tried: it needs the
  hook's code path.
- **Files:** scripts/bash-guard.ts, packages/cli/src/viewlock.ts
- **Why it helps:** a view author can test the view's cheap forms in the foreground before the merge, which is when
  they are being written.

## 4. A barrel's `export *` dropped a new export over a name clash

- **What happened:** I named a new unaided.ts export `placementWords`. packages/logs/src/resourcesview.ts already
  exports a `placementWords`, and packages/logs/src/index.ts re-exports both modules with `export *`. The new test
  imported it from `@efsim/logs` and failed with a TypeError: the barrel had dropped my export without a word. It
  cost a round of debugging before I renamed it pressPlacementWords.
- **Cause:** two `export *` lines exporting the same name make that name ambiguous, and it is left out of the
  barrel. Neither the changed-files typecheck in `npm run lint:changed` nor ESLint flagged it before the test ran.
- **Suggestion:** add a test, or a lint:changed step, that imports every packages/*/src/index.ts barrel and checks
  that each module's exports reach it, naming any name two of its modules share. Alternatively, have lint:changed
  typecheck the package's barrel whenever a module it re-exports changes; check first whether tsc's TS2308 covers
  this case.
- **Files:** tests/barrel-exports.test.ts (a new file), scripts/lint-changed.ts
- **Why it helps:** the clash is named at the export's commit, not found later through a runtime TypeError in some
  other file's test.

## 5. Many of `--locks`' placement roots may be the right choice

- **What happened:** with the placement marks in (point 4 of the brief), `--locks` at d4e436ed puts 200 of the 778
  roots (81 s) on presses the placement chose among a shared key's skills or opened beside a running cast. The
  largest is Zhuang Fangyi attack3 → attack4: 39 roots, 28.2 s. The log's gap there is 3 frames and the
  simulation's 26. Many of those choices are the placement's `window` rule picking the only skill whose window fits,
  which is often what the game did. The view therefore words the count as "perhaps the placement's, not the
  engine's". It can't say which part is placement error.
- **Cause:** UnaidedPress.placedBy records the rule that chose a skill, not whether another candidate would have
  started sooner in the simulation.
- **Suggestion:** for each placement-marked root, play the shared key's other candidates from the same state (the
  `atPress` hook gives it) and record whether one of them starts within LOCK_ON_TIME. Split `--locks`' placement
  count into "another candidate fits" and "none fits". Only the first group is a placement lead.
- **Files:** packages/logs/src/unaidedlocks.ts, packages/logs/src/unaided.ts
- **Weight:** 2
- **Why it helps:** the next unaided round can tell a placement error from an engine lock among those 200 roots
  without a scratch script.

## 6. unaided-stack.ts's `--consumer` and `--element` are still a probe

- **What happened:** `--stack` and `--kit-buff` moved into the view. unaided-stack.ts's `--consumer <skill>`,
  `--hit <key>` and `--element` did not: they need the simulation's landings per hit, which the view's per-press rows
  don't carry. The probe is now a thin caller of unaidedStateRows plus its own landings loop.
- **Cause:** the view's rows are per press. A consumer question reads a stack at a hit's landing, not at a press.
- **Suggestion:** add `zmdlogs unaided <fixture> --stack <owner:stack> --at-hits <key regex>`, one row per landing on
  both sides, from unaidedRun with landings kept. Then retire the probe's last options.
- **Files:** packages/logs/src/unaidedstate.ts, packages/cli/src/commands/zmdlogs/unaided.ts,
  scripts/probes/kits/unaided-stack.ts, scripts/probes/README.md
- **Why it helps:** one view answers both "what was the stack at the press" and "what did the consuming hit read".

## What worked well

- The brief's file list and its "not mine" list were exact, and nothing I needed sat in another agent's files.
- `keptUnaided` with `--kept-from` made every whole-log question a few seconds with no lock, once the lead's base
  measure had refilled the cache after the container change.
- `runstate.ts wait … --limit 9.5` made the long queues painless to sit through. `--where` after the restart said
  exactly where I was: the merge committed and lint:changed cut off.
- scripts/edit.ts edit files carried every TypeScript edit with backticks without a single damaged line.

## Outcome (round 71)

- 1 (snapshots:update gave up after a 10 minute wait over a test file): done (95986d6c): agent A: snapshots:update's plain run's watch leaves out test files it doesn't run.
- 2 (Main moved during the final snapshots, so the snapshots and their queue ran twice): done (22d5e03a): agent A: premerge and snapshots:update stop for main by default in a worktree.
- 3 (The main checkout's bash guard judges a new view option with main's code): done (5579ce13): agent B: the bash guard judges a zmdlogs view with the CLI of the command's checkout.
- 4 (A barrel's `export *` dropped a new export over a name clash): done (e8e41cdd): agent B: a test names a barrel's `export *` clash at run time.
- 5 (Many of `--locks`' placement roots may be the right choice): done (75f19d87, d4bbc138): agent C: `zmdlogs unaided --locks` splits a shared key's roots by whether another candidate would start on time; the otherFits replay test in a file of its own.
- 6 (unaided-stack.ts's `--consumer` and `--element` are still a probe): done (3594c470): agent C: `zmdlogs unaided --stack … --at-hits <regex>` and `--element`, the stack probe's last options as the view's.
