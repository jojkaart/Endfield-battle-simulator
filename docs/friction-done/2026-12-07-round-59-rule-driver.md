# The rule driver under the oldest-first order (2026-12-07)

Task: round 59 agent C (branch of worktree agent-a6215542e84e842bd, base 1ce3b19). Make the rule driver's `combo`
cue mean the combo the shared key fires next under `combo-queue` `queue`. Show the combo queue in `efsim diagnose`.
Drop checkRuleRun's false cut of Arcane's array. Report each team's sustained DPS before and after. The work was
simulation only: no log check moved.

## 1. team-ab has no paired error for a code change, so I built one in scratch

- **What happened:** the brief asked for each team's DPS before and after (team-ab, 32 seeds, both energies) and
  for a change kept only if no list gets worse. team-ab's table gives each side's mean and sd, and a % change per
  start. It gives no standard error of the paired difference and no objective across both starts.
  - My first version, a fresh reaction delay once a combo becomes next, read −0.2% to −1.3% on three teams. From
    the table I couldn't tell noise from loss: the sd over seeds is about 3–5%, and the pairing is what makes a
    0.5% change readable.
  - `efsim rules --compare <rules> --fresh 32` prints exactly the needed line ("fresh seeds 1001–1032: x% ± se",
    by start, the objective across starts). It compares two rules files on one tree, though, not two trees.
  - So I wrote scratch/team-seeds.ts (each seed's DPS for every team and both starts, at one tree) and
    scratch/paired.ts (the paired mean and se from two such files).
  - Each tree ran under `with-lock --at <ref>`: three trees, about 40 minutes with the queue's waits, plus the
    scripts' own writing.
  - The base's numbers came out equal to team-ab's, so team-ab already holds every per-seed number it would
    need.
- **Cause:** team-ab's seeds phase keeps only each side's mean and sd. The paired statistics live only in
  `efsim rules --compare`, which takes rules files, not refs.
- **Suggestion:**
  - team-ab's seeds phase keeps each seed's DPS per side.
  - Per team it prints `rules --compare`'s lines: the paired change ± se per start, and the objective across starts
    (the mean of full energy and from-zero per seed), with "a loss/gain beyond twice its standard error".
  - Share the formatting with packages/cli/src/commands/rules.ts's compare output, so both read alike.
  - `--variant` gets the same columns.
- **Files:** scripts/team-ab.ts, packages/cli/src/commands/rules.ts (the compare formatter, exported or moved to a
  shared module), tests/team-ab.test.ts.
- **Weight:** 2
- **Why it helps:** every rule-driver or kit change that touches the teams is judged by its paired error (round 57's
  and 59's docs/teams numbers all are). One team-ab run would answer it, instead of a scratch pair of scripts and
  three more locked runs. The cost is a few more lines per team in team-ab's table.

## 2. `with-lock --at` copies leave out the scratch script the command runs

- **What happened:** to run scratch/team-seeds.ts at the base and at HEAD, I queued
  `node scripts/with-lock.ts --at <ref> node scratch/team-seeds.ts …`.
  - The at-commit copy is made from the commit, and scratch/ is git-ignored, so the copy has no scratch/team-seeds.ts.
    The command would have failed when its turn came.
  - I found this only by reading the copy's directory after queueing. I then copied the script into
    scratch/at/lock-*/scratch/ by hand while the ticket waited, once per tree.
  - An absolute path to the worktree's script is no way round: its `@efsim/*` imports resolve to the worktree's
    packages, not the copy's, so it measures the wrong code silently.
  - `node scripts/at-commit.ts <ref> --run <script>` exists for exactly this, but it has no lock.
- **Cause:** with-lock's `--at` (at-commit.ts pinCopy) copies the commit only. Its help says relative paths are the
  copy's but not that a git-ignored script isn't there.
- **Suggestion:**
  - `with-lock --at <ref> --run <script> [-- args]` copies the named script, at queue time, into the copy's
    scratch/ (as at-commit `--run` does) and runs it there.
  - Or, without the flag: when the command names a `scratch/…` file that exists in the worktree and not in the copy,
    copy it at queue time and say so.
  - Either way, refuse at queue time a command whose script the copy lacks.
- **Files:** scripts/with-lock.ts, scripts/at-commit.ts (pinCopy or the `--run` copy step), tests/at-commit.test.ts.
- **Why it helps:** a scratch probe at two trees under the lock is the ordinary way to measure a simulation change.
  Today it fails late (after the queue's wait) or needs a hand copy into a directory that is removed after the run.

## 3. A change only to packages/engine/src/planning/ still pays the full log suites twice

- **What happened:** my branch changed only planning/ (policy.ts, policydiag.ts), the CLI's diagnose, an example's
  rules and tests. No log check reads the rule driver, and the brief required that it not move.
  - `npm run snapshots:update` still replayed every pending log: a 26-minute queue wait, then 410 s, ending
    "No log's verdicts moved" and no file changed.
  - premerge then ran the log suites again.
  - About 40 minutes of lock and an hour of wall time went to confirming what the import graph already says.
- **Cause:** snapshots:update and the suites can't tell that the log check's code is unchanged. Every packages/logs
  module imports `@efsim/engine`, which exports planning/ too, so file-level reach says "reached". measure's
  kit-reach shortcut (a kit-only change measures only its kits' logs) has no counterpart for code the replay
  never calls.
- **Suggestion:**
  - A function-level reach check from the log check's entry points (logcheck.ts checkLog, logBuffReplay): does any
    changed declaration lie on that call graph? scripts/test-inputs.ts `--related` already resolves names through
    the barrels.
  - When none does, snapshots:update copies the pending logs' entries (checked by identity.ts's hash of the replay
    records, about 4 min, or simply skipped with a line saying why) and runs only the examples' suites.
  - premerge's test:logs reuse rule takes the same "no log reach" answer.
  - The risk is a reach check that misses a dynamic call. identity's hash as the fallback keeps it honest.
- **Files:** scripts/snapshots.ts, scripts/premerge.ts, scripts/test-inputs.ts (a `--log-reach` answer),
  tests/snapshot-file.test.ts or a new reach test.
- **Weight:** 3
- **Why it helps:** rule-driver, planning, diagnose and team-doc rounds (57, 59, and every guided-search round) end
  with snapshots and premerge whose log half can't move. Cutting it saves a lock slot of 7+ minutes for every
  other agent too.

## 4. bash-guard refuses an excluding pathspec that names the verdict snapshot

- **What happened:** after snapshots:update I ran
  `git status --short -- . ':!fixtures/holdout' ':!tests/snapshots/log-verdicts-holdout.json'` to see which files
  changed while keeping the hold-out verdicts out.
  - The guard refused the whole call because it names the verdict file, although only to exclude it.
  - Its message suggests an excluding pathspec, but only `':!fixtures/holdout'`.
  - I re-ran with `':!tests/snapshots'`, which also hid the examples' snapshots I wanted to see. A second call
    listed those by name.
- **Cause:** scripts/bash-guard.ts matches the hold-out names anywhere in the command, except for a few allowed
  forms. An exclusion (`':!<path>'`) of the verdict file isn't one of them.
- **Suggestion:**
  - Allow the verdict file's name inside an excluding pathspec (`':!…'` or `':(exclude)…'`) on git's read
    commands, as `':!fixtures/holdout'` is allowed.
  - Or have the refusal name the safe form for that file: `-- . ':!fixtures/holdout' ':!tests/snapshots/log-verdicts-h*'`
    if a glob passes, else `':!tests/snapshots'` followed by a listing of the examples' snapshots.
- **Files:** scripts/bash-guard.ts, tests/edit-guard.test.ts (the guard's tests).
- **Why it helps:** checking a snapshots run's file changes is a step every round takes. One refused call is cheap,
  but the workaround hides the very snapshots a simulation round expects to move.

## What worked well

- `node scripts/split-tests.ts` split tests/policy-stepping.test.ts (41 s once the Kay team joined) into
  policy-checks in one command, the test count kept.
- `efsim rules --compare … --fresh 32` and its "objective across starts" line made each rules-file decision (the
  dropped guard, the bare-combo dead end) one locked run.
- `node scripts/tried.ts new <slug> --edits <file>` kept the dropped rules variant without touching the tree.
- `verify-at` showed the new delay test fails at the first version's code.
- smoke's "test files outside smoke name a declaration they changed" line listed exactly the files to run.
- docs/for-the-lead's edit block, checked by `edit.ts --dry-run`, went in on the merge as written.

## Outcome (round 60)

- 1 (team-ab has no paired error for a code change, so I built one in scratch): done (1e5ed9b): agent B: team-ab: the paired change ± se per start and across starts
- 2 (`with-lock --at` copies leave out the scratch script the command runs): done (31a3ae8): agent B: with-lock --at: the command's own files checked at queue time
- 3 (A change only to packages/engine/src/planning/ still pays the full log suites twice): done (4688f0c): agent C: snapshots, premerge: a change the pending logs' check doesn't read skips it
- 4 (bash-guard refuses an excluding pathspec that names the verdict snapshot): done (8d50c5f): agent C: bash-guard: an excluding pathspec may name the verdict file
