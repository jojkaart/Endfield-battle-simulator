# The rule driver's speed (2026-12-06)

Task: round 55's agent C. The job was to profile `efsim rules` on the two team rule files and `gear --rules`, then make the costliest part cheaper without changing any result (team-ab, smoke, identity and snapshots all unchanged). Branch: worktree-agent-ae527c94a6d7ed559, base 9f17737.

## 1. Premerge killed twice by the 2 h limit

- **What happened:**
  - The first two runs of `node scripts/premerge.ts` (background mode, 2 h limit) were both killed at the limit. Neither printed its pass/fail table.
  - Most of each run's time went to waiting in the test lock's queue behind other worktrees' premerges and suites. tests/replayrecord.test.ts timed out under the load and was then re-run (it passes alone in 122.6 s).
  - The third run reused the default suite already passed at the same clean tree, and it passed.
  - Cost: about four hours of wall clock for a change that was finished and proven before the first run, plus a Monitor re-arm and a `runstate.ts --rerun` after each kill.
- **Cause:**
  - The 2 h limit is the harness's, and it counts the queue's wait. Premerge's own estimate (15–20 min) does not.
  - Premerge cannot tell that it will not finish in time, so it is killed mid-suite and ends without its EFSIM-DONE line.
  - One test file of two minutes, beyond the "split at ~40 s" rule, makes a timeout re-run under load likely.
- **Suggestion:**
  - (a) Premerge keeps its own deadline: a `--budget <min>` option, defaulting to 110. When the remaining time is less than its estimate for the next step, it stops cleanly with `EFSIM-DONE premerge budget` and prints the rerun line. It records the steps and files that already passed, so the rerun skips them as it already does for a whole suite.
  - (b) At queue time, premerge prints the lock's estimated wait (`with-lock --status` already computes it). It warns when the wait plus its own estimate is over the budget.
  - (c) Split tests/replayrecord.test.ts, or move its slow tests to tests/slow/, per CLAUDE.md's 40 s rule.
- **Files:** scripts/premerge.ts, scripts/testlock.ts, tests/replayrecord.test.ts
- **Why it helps:** A killed premerge costs its whole elapsed time, and the next run starts at the back of the queue. A clean stop keeps the work done, and the agent knows at once why it stopped. The risk is small: the budget only ends a run early, never passes one.

## 2. No profiling tool: a CPU profile read by hand

- **What happened:**
  - The task was a profile, and the repository has none. `zmdlogs which "profile where a command spends its CPU time"` names only the lock and bench.
  - I ran `node --cpu-prof --cpu-prof-dir=scratch/prof/<name> packages/cli/src/main.ts rules …`, and the same for gear, a probe, and the base's copy under scratch/at/.
  - I wrote scratch/profsum.ts to read the .cpuprofile files. It prints self time by function, inclusive time by function, and `--children <fn> <depth>` (where a function's inclusive time goes). Getting it to read inclusive time without double-counting recursion (earliestStart → earliestStart) took several attempts.
  - Each before-and-after comparison meant two profiles, one under at-commit, each read by hand.
- **Cause:** A speed task needs a profile of one command, at this tree and at a base, read as inclusive time per function. Nothing in scripts/ does this, so each speed round rebuilds it in scratch/, and scratch/ goes with the worktree.
- **Suggestion:**
  - Add `node scripts/profile.ts [--at <ref>] [--top n] [--children <fn>[:depth]] -- <efsim args | script.ts args>`. It runs the command under `--cpu-prof` through with-lock `--kind single`, then prints self and inclusive tops and a function's children. Recursion should count once per stack.
  - `--against <ref>` should print both trees' inclusive seconds per function side by side.
  - Start from this worktree's scratch/profsum.ts: copy it before the worktree is removed.
  - Its line goes in CLAUDE.md's "Timing claims" bullet, beside bench.
- **Files:** scripts/profile.ts (new), scripts/usage.ts, tests/script-help.test.ts
- **Why it helps:** The next speed lead (a lazy `situationAt`, see point 4) starts from a profile in one command instead of an hour of tooling. Inclusive time per function, compared between two trees, also shows directly whether a change moved the cost or only moved it elsewhere.

## 3. An at-commit `--patch` copy blocks smoke

- **What happened:**
  - To time a variant, I made `node scripts/at-commit.ts HEAD --patch <diff>`. That patched the copy at scratch/at/08e6e16a0, the directory named by HEAD's hash.
  - Then `npm run smoke` on the same clean tree reached for HEAD's copy in that same directory and threw: `scratch/at/08e6e16a0 has local changes (an earlier --patch?): --remove it first` (scripts/at-commit.ts:59).
  - Smoke had sat in the lock queue before failing. I ran `at-commit.ts --remove`, then queued smoke again.
- **Cause:** at-commit names a copy by its commit alone. A patched copy and the plain copy of the same commit share one directory, and any tool that fixes its code through at-commit (smoke, verify-at) collides with an agent's own patched experiment.
- **Suggestion:** Name a patched copy by its commit and the patches' hash (`scratch/at/<hash>-p<patchhash>`), so the plain copy is never a patched one. `--remove` and the "exists at" checks should follow the same names.
- **Files:** scripts/at-commit.ts, scripts/smoke.ts, scripts/verify-at.ts
- **Why it helps:** Variant timing is the normal way to measure a speed idea (bench against an at-commit copy). With this change it can no longer fail a later smoke or verify-at after a queue wait.

## 4. The profile's next cost sat in a file no brief listed

- **What happened:**
  - After the round's changes, the profile's largest remaining shared cost was `situationAt` (packages/engine/src/timeline/situation.ts). It builds every predicate's whole Situation eagerly, through `skillAvailable` for the cues' buttons and through the predicates: about 15% of a run.
  - The brief gave me wake.ts, buttons.ts and rules.ts from timeline/. It gave timing.ts, casting.ts, drivers.ts, schedule.ts and state.ts as "may touch with a note". situation.ts was in neither list.
  - So the clearest next speed-up could only go into the roadmap as a lead, not be tried.
- **Cause:** The brief's files came from `lead-files.ts`, that is, from the files earlier commits for the same words changed. A speed task's files are the ones its profile names, and no profile existed when the brief was written. situation.ts sits in the big timeline family (docs/lead-families.json), so nothing flagged it as unheld.
- **Suggestion:**
  - A speed brief ships with the profile's top inclusive functions (point 2's tool, run at the base) and lists their files, at least as "may touch with a note".
  - Concretely for the next round: a lazy `situationAt` brief holds situation.ts, plus the readers of its fields (planning/predicates, timing.ts skillAvailable).
  - `lead-files.ts` could take `--profile <cpuprofile>` and print the source files of the top n inclusive functions.
- **Files:** scripts/lead-files.ts, docs/lead-families.json, docs/roadmap-details.md
- **Why it helps:** It stops a speed round from finding its best lead in a file it may not touch. The cost is one profile at brief time.

## 5. `gear` options read names and `none` differently from the other commands

- **What happened:**
  - `efsim gear … --keep Si` was refused. Only operator ids worked (chr_0036_jsspsi, chr_0021_whiten, chr_0032_lizhiyan), and I looked them up with `efsim find --operators`.
  - `--also none`, meant as "no other options", was read as a file path and failed with ENOENT.
  - Two failed runs, before a profile that itself takes minutes under the lock.
- **Cause:** packages/cli/src/commands/gear.ts parses these options itself, with no `operatorId` lookup and no keyword for "none", unlike the commands that take operator names.
- **Suggestion:** Resolve `--keep` through `operatorId` (@efsim/data), naming the candidates when a name is ambiguous. Refuse an `--also` path that does not exist with a usage line, not a raw ENOENT.
- **Files:** packages/cli/src/commands/gear.ts, tests/gear.test.ts
- **Why it helps:** A gear run is the costliest command an agent queues, so a refused option found after the queue wastes the most. The risk is nil.

## 6. Smoke failed on a timeout under load

- **What happened:** One `npm run smoke` failed because tests/kit-liino-log.test.ts hit its 60 s timeout at load 9.6. It passes alone, and the change did not touch it. I re-ran smoke after the queue.
- **Cause:** Premerge re-runs files that only timed out. Smoke does not, so a busy machine fails it on a timeout alone.
- **Suggestion:** Smoke re-runs a file whose only failures are timeouts, once and alone (the vitest-progress reporter already marks TIMEOUT), and counts it apart in its done line, as premerge does.
- **Files:** scripts/smoke.ts
- **Why it helps:** A smoke failure then means a behaviour change, which is what the step is for.

## What worked well

- **identity.ts:** `node scripts/identity.ts --base <ref>` proved sameness over every log in minutes, with the hold-outs as a count. Together with team-ab's "unchanged" and snapshots:update's "No log's verdicts moved", the proof needed no reasoning.
- **The reference stepping:** `stepping: "frames"` in playRules made every behaviour-preserving step checkable. The stepping test caught the press-on-the-read-state change at once.
- **bench and at-commit:** `npm run bench` with an at-commit copy gave CPU numbers that could be quoted (×2.6, ×1.5, ×2.4) without guessing at load.
- **Reuse of passed suites:** premerge's reuse of a suite passed at the same tree saved the third run.

## Outcome (round 56)

- 1 (Premerge killed twice by the 2 h limit): done (7126f60, 5ce0c90): premerge's one ticket and budget; the heavy files
  split (agent A).
- 2 (No profiling tool: a CPU profile read by hand): done (e2f89dd): scripts/profile.ts prints a command's CPU profile
  as self and inclusive time per function (agent A).
- 3 (An at-commit `--patch` copy blocks smoke): done (4a0f936): a patched copy gets its own directory,
  scratch/at/<hash>-p<patches' hash> (agent A).
- 4 (The profile's next cost sat in a file no brief listed): done (d2b89a7): `lead-files --profile` gives a speed
  lead's files from its profile (agent A).
- 5 (`gear` options read names and `none` differently from the other commands): done (095f678): `--keep` reads names
  through operatorId; `--also none` and a missing file refused with the usage; `--also` without `--rules` refused
  (agent C).
- 6 (Smoke failed on a timeout under load): done (dc334fd): smoke takes one ticket and re-runs a timed-out file
  (agent A).
