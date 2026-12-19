# Round 70 B: the unaided run's stage factors, variants, refusal reasons and window events (2026-12-19)

Task: agent B of friction round 70, restarted from f8b1f3b after the owner's pause. Five points on the unaided
simulation: the fixture's stage factors as a scenario input, `zmdlogs unaided --against <id>=<r> | --against-patch |
--against-edits | --against-set`, the failed part of an unavailable press, `TimelineScenario.recordWindows`, and the
forced teammate run's pre-fight press. Then a merge of the session branch (A's view work). Branch
worktree-agent-a427f6f8686131607.

## 1. A bug in a shared replay function doubled every teammate's chain for three rounds, and nothing caught it

- **What happened:** after point 5 (teammatesteps' forced run makes the pre-fight press through replayrun.ts
  withCastBeforeLog), the teammate-steps probe showed Arcane's model steps ×2 in 13 fights (1d91: 38 → 73 against
  38 logged). There were zero-length steps and chains restarting at the same frame. A scratch script
  (scratch/b/prefight.ts) printed `init(ctx).scheduled` before and after withCastBeforeLog. Each teammate had its
  `opening` auto at 0 and also an `again` auto that the pre-fight run had made. The unaided run has called
  withCastBeforeLog since round 67, so its teammates had run two chains in every fight with a pre-fight press since
  then. The fix: the pre-fight run starts without the autos, and the merge keeps the state's own (e2971f42). It moved
  the 94 fights' mean −24.9 → −25.3%. Finding it cost about an hour and a 12 min locked probe run (50 min of queue).
- **Cause:** withCastBeforeLog merges the pre-fight run's scheduled entries back by object identity
  (`!st.scheduled.includes(x)`). A pending entry that the run took and scheduled again is a new object, so it counts
  as new. No invariant says a teammate has at most one pending `auto`. The log check has no teammate attacks, so
  identity, the snapshots and the pending logs never see the bug. Only a simulation does, and no test counts a
  simulation's pending autos per teammate.
- **Suggestion:**
  - A test helper (tests/helpers/state.ts `pendingAutos(st)`) and a test in tests/teammate-steps.test.ts or a new
    tests/teammate-invariants.test.ts that plays a few unaided runs and every example. At every press's state it
    asserts at most one pending `auto` per operator (`scheduled.filter(x => x.kind === "auto")` grouped by
    operator).
  - Alternatively, a cheap check in teammates.ts teammateAttack, behind a test-only flag: the scheduled list holds
    no other `auto` of the same operator when it schedules the next one.
  - withCastBeforeLog's doc comment names the identity rule, so the next merge-by-identity in replayrun.ts reads it.
- **Files:** packages/engine/src/timeline/teammates.ts (teammateAttack), packages/logs/src/replayrun.ts
  (withCastBeforeLog), tests/helpers/state.ts, tests/teammate-steps.test.ts.
- **Weight:** 2
- **Why it helps:** the unaided run is now the scoreboard for simulations (its mean error is quoted every round), and
  a doubled teammate inflates exactly the teammate share the teammate-model rounds tune. A bug that only a
  simulation shows needs its own invariant, because the log-side checks are blind to it by construction.

## 2. test-inputs' log reach matched a local declaration through a barrel name

- **What happened:** for point 1, packages/logs/src/stage.ts imported `ELEMENTS` from `@efsim/engine`. smoke then
  failed tests/test-inputs.test.ts "finds no reach for a change to planning/…": logReach said
  `closure packages/engine/src/planning/policy.ts`. policy.ts has a non-exported `const ELEMENTS` of its own (its
  line 157). Dropping the import from stage.ts removed the reach (5f1df1a2). lint:changed's reach line had listed
  policy.ts beside the other files, but nothing flagged it. The failure showed only in smoke, inside a 79-min
  measure ticket, and the test reads `treeAt("HEAD")`, so a fix shows only once committed.
- **Cause:** the closure resolves a barrel import name by name. My evidence suggests it matches a declaration by
  identifier even when it isn't exported (I didn't read the resolver to the line).
- **Suggestion:**
  - In test-inputs.ts, resolve a name through a barrel only to exported declarations (an `export` keyword or an
    `export { … }` list), and add a test with a local const sharing an exported name.
  - lint:changed prints a FAIL line when the branch's log reach names a planning/ file. tests/test-inputs.test.ts
    asserts that planning/ never reaches the check, so the reach list itself proves the failure.
- **Files:** scripts/test-inputs.ts (logReach's name resolution), scripts/lint-changed.ts, tests/test-inputs.test.ts.
- **Why it helps:** a false reach makes snapshots:update and premerge run the pending logs for nothing. Here it
  also failed a test, in a ticket queued behind an hour of other work.

## 3. Two agents added the same option name to one view in parallel

- **What happened:** my brief gave me A's packages/cli/src/commands/zmdlogs/unaided.ts as "may touch with a note"
  for `--against <id>=<r>` and its siblings. A added `--against <ref>` (the runs measure kept at a commit) to the
  same view. The session branch's merge conflicted there. I resolved it with one option (`againstOf`: a value with
  `=` is a reading, a value without one is a commit, both at once refused). Only the coordinator's merge task
  caught the clash. Both briefs were written from the reports' Files lines, which name the file but not the option.
- **Cause:** a view's options are its module's own (Command.subcommands), so two agents can add options to one
  view, and nothing compares the names until the merge.
- **Suggestion:** when `lead-files --split` assigns one CLI module to two agents (one holds it, one may touch it),
  it prints "SHARED CLI module: name each agent's new option names in both briefs". The friction README's brief
  checklist says the same.
- **Files:** scripts/lead-files.ts (`--split`'s shared-file line), docs/friction/README.md.
- **Why it helps:** an option name is part of the view's interface. A clash resolved at the merge changes one
  agent's documented usage (and its for-the-lead block) after its premerge has passed.

## 4. A whole-set unaided number after a change that moves a few fights

- **What happened:** the withCastBeforeLog fix moved 13 fights' unaided runs. To quote the 94 fights' mean, I ran
  `zmdlogs unaided <13 ids> --fresh --json` in two batches of seven and six (ten or fewer stays outside the lock).
  A scratch script (scratch/b/means.ts) then swapped those runs into the kept base runs. `measure --unaided` would
  replay all 100 (169 s of workers) behind the lock's queue (about 60 min that day).
- **Cause:** `zmdlogs unaided --kept-from <ref>` reads a commit's kept runs and leaves out the rest. Nothing reads
  the kept runs for the fights a change doesn't reach and replays the few it does.
- **Suggestion:** `zmdlogs unaided --all --kept-from <ref> --replay <ids…>`: the named fights replayed at this
  code, the rest from <ref>'s kept runs, and the mean over all. It is valid only when the change can't reach the
  others; the line says so ("the rest as at <ref>").
- **Files:** packages/cli/src/commands/zmdlogs/unaided.ts, packages/logs/src/unaided.ts (keptUnaided).
- **Why it helps:** a whole-set number in a minute and no lock, for the common case of a change whose reach is a
  known set of fights.

## 5. The teammate-steps probe has no before/after comparison

- **What happened:** to see what the forced run's pre-fight press changed, I diffed two probe outputs with `diff`.
  For which fights moved, I wrote scratch/b/tsdiff.ts over the `--rows` JSONL files. Each probe run is about 12 min
  under the lock.
- **Cause:** the probe prints one run's table; its `--against <id>=<r>` compares readings, not two codes' kept rows.
- **Suggestion:** `--compare <before.jsonl>` on scripts/probes/teammates/teammate-steps.ts: with `--rows` of the
  current run, the per-operator table before → after, and the fights and operators whose model steps or free
  frames moved.
- **Files:** scripts/probes/teammates/teammate-steps.ts.
- **Why it helps:** a teammate-model or pre-fight change is judged by which fights moved. That is a JSON join every
  agent writes again.

## 6. The scratch template calls devFixtures' entries fixtures

- **What happened:** `const [fx] = devFixtures({ ids: [id] })` passed a DevFixture to logBuffReplay and failed in
  versions.ts namesVersion ("Cannot read properties of undefined (reading 'dataVersion')").
- **Cause:** scripts/scratch-template.ts says "`devFixtures()` (every verified and pending development log as a
  fixture …)". It returns `{ file, id, short, dir, fx }`.
- **Suggestion:** have the template say "each a DevFixture: its `.fx` is the LogFixture", with a one-line example.
- **Files:** scripts/scratch-template.ts.
- **Why it helps:** a minute each time, and an error that points at the data versions, not the call.

## What worked well

- `measure -- --base <ref> --with-smoke --with-team-ab <ref> --with-identity <ref> --with-rule-runs <ref>` gave the
  whole proof of a behaviour-preserving engine change in one ticket.
- `runstate --where` after the container restart named the lost runs and the code they had been queued at.
- at-commit's `pinCopy` made `--against-patch/-edits/-set` a few lines: the variant runs in a copy and the plain
  side stays in-process.
- The kept unaided runs at the round's base (the lead's round-start measure) gave every "before" number without a
  replay.

## Outcome (round 71)

- 1 (A bug in a shared replay function doubled every teammate's chain for three rounds, and nothing caught it): done (aaa6f0f7, 932b47e2): agent C: tests/teammate-invariants.test.ts holds one pending teammate attack per operator over every example and two unaided runs; withCastBeforeLog's comment names its merge-by-identity rule. The test found a live engine error, Laevatain's teammate attack doubled after her ultimate takes control (antal-focus, gilberta-gravity-field), pinned as KNOWN_DOUBLED: its fix moves example totals, so it is an accuracy item (docs/open-problems.md "Known model errors found by round 71"), not a backlog point.
- 2 (test-inputs' log reach matched a local declaration through a barrel name): done (cedc0239): agent B: test-inputs follows a barrel's `export *` only to a module that exports the name.
- 3 (Two agents added the same option name to one view in parallel): done (e482be9f): agent E: `lead-files --split` prints a CLI module two agents may add options to as a SHARED CLI module, and docs/friction/README.md has both briefs name each agent's new options.
- 4 (A whole-set unaided number after a change that moves a few fights): done (d28c31d5): agent C: `zmdlogs unaided --kept-from <ref> --replay <ids>` gives a whole-set number with only the moved fights replayed.
- 5 (The teammate-steps probe has no before/after comparison): done (131d0159): agent C: the teammate-steps probe's `--compare <before.jsonl>` prints two runs before → after.
- 6 (The scratch template calls devFixtures' entries fixtures): done (1eeda574): agent C: the scratch template calls devFixtures' entries DevFixtures, their `.fx` the fixture.
