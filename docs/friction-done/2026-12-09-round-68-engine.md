# Round 68 B: readings by value, a scenario's clock holds, test helpers (2026-12-09)

Task: agent B of friction round 68 (branch `worktree-agent-ad0685181712fb87c`, base 72f4768): numeric
readings, TimelineScenario `clockHolds`, tests/helpers/state.ts cloneState, playRotation `teammates: "off"`,
the game-data cache's comment trace, `--by skill` on the gates order lines and combo-order.ts, and
teammate-steps.ts `--rows` / `--from`. Afterwards, the held-back measure part of the numeric readings
(edf2f90).

## 1. A restart's pruned premerge ticket goes to the back of the queue

- **What happened:** the final premerge (scratch/premerge-1.log) waited 35 min in the test lock's queue
  behind two other worktrees' premerges and was one place from the front when the container restarted. The
  ticket was pruned (testlock.ts: "Tickets of dead processes (or of an earlier boot: a container restart)
  are pruned by whoever reads the queue"). The run printed "stopped while waiting for the test lock after
  35 min: nothing ran under it". Main had moved meanwhile, so the rerun needed a merge of main first, then
  queued from the back again: another 8 min of waiting and 22 min of suites. The 35 min wait was lost
  entirely. Earlier the same day a restart had killed the first combined measure the same way.
- **Cause:** a ticket only records its pid and boot, so after a restart nothing tells a new ticket from the
  same worktree and job apart from a new request. runstate.ts `--rerun` prints the command line again, but
  the queue has already forgotten where the old run stood.
- **Suggestion:** when a ticket is pruned because of an earlier boot (not a process that exited by
  itself), testlock.ts keeps a small record of it: worktree, job kind and its `queued` time. A new ticket
  from the same worktree and job kind, queued within about 20 min of the new boot, takes the old ticket's
  `queued` time, and so its place, and says so on its first line ("takes the place of the ticket a restart
  pruned, queued 35 min ago"). `--status` shows the record until it is claimed or expires. This was not
  tried on a scratch copy: the queue's ordering lives in scripts/lockqueue.ts, which a test can drive with
  `EFSIM_TEST_LOCK_FILE`.
- **Files:** scripts/testlock.ts, scripts/lockqueue.ts, scripts/runstate.ts (`--rerun`'s line names the
  kept place), tests/testlock.test.ts
- **Weight:** 2
- **Why it helps:** a restart already costs the run itself. Losing the queue position too doubles a
  premerge's wall time on a busy afternoon (three worktrees in the queue). Risk: two runs of one job from
  one worktree would race for the kept place. Only the first claimant takes it, and a worktree runs one
  premerge at a time anyway.

## 2. Five copies of "is this a reading", two of them in another agent's files

- **What happened:** numeric readings (`teammate-pause=6.5s`) needed every check of a reading's name to
  accept a value in a range. The checks were five separate copies of `reading in a.readings`:
  - timeline/context.ts checkReadings;
  - packages/cli/src/assume.ts parseAssume;
  - scripts/measure.ts readingsProblem;
  - scripts/measure-worker.ts's `--assume` check;
  - assumptions.ts itself.

  measure.ts and measure-worker.ts were agent C's that round. So the feature went out half done: the
  simulation and the CLI took `6.5s`, and `npm run measure -- --assume teammate-pause=6.5s` refused it
  before queueing. That half went back as a held-back diff (docs/tried/, then `tried.ts new --edits`
  failed once with "block matches 2 times" until the block took more context). The lead merged the round,
  and a second premerge cycle applied the diff (edf2f90). The worker copy also carries its own fallback
  for trees before round 68.
- **Cause:** the registry exports the data (`allAssumptions`), and each consumer re-derives the rule. The
  error texts differ too: "no reading", "no such reading", "has no reading".
- **Suggestion:** have assumptions.ts export one `readingProblem(known, id, reading): string | null`
  (unknown id, or a reading outside both the names and the numeric range, with the `readingsText` list).
  The four callers return or throw its text with their own prefix. measure-worker.ts keeps its
  feature-detect only for `readingProblem` (`typeof engine.readingProblem === "function"`, else the named
  readings), so an older tree still measures. A later reading format (a list, a per-class value) is then
  one function's change, with no held-back diff.
- **Files:** packages/engine/src/assumptions.ts, packages/engine/src/timeline/context.ts,
  packages/cli/src/assume.ts, scripts/measure.ts, scripts/measure-worker.ts, tests/engine-assumptions.test.ts
- **Why it helps:** a registry change stops being a cross-agent change. Risk: measure-worker.ts is a
  WORKER_FILES module, so it needs a blob update. No format bump is due: the answers are computed the same.

## 3. No list of which kits put something on the world's clock

- **What happened:** the first `clocks: "world"` test of clockHolds used Laevatain's battle skill and
  passed vacuously: nothing of that state runs on the world's clock alone, so holdWorld changed nothing
  and the "equal to the manual hold" assertion compared two unheld states. I noticed only on adding a
  "differs from no hold" assertion. Finding a kit with a world-timed buff (Antal) took a search through
  kit files. `efsim kit-census` lists the triggers' cooldowns by clock but not the buffs, statuses or
  entities by clock, and `zmdlogs which` names only log views for the question.
- **Cause:** which clock a kit timer runs on is per kit buff and per status, and nothing summarizes it
  across kits.
- **Suggestion:** a `kit-census` section "timers by clock": per operator, its kit buffs, stacks and
  entities on the world's clock, on the owner's and on the enemy's. tests/helpers/state.ts's docs could
  then say "a clock test asserts the hold changed something (a world-clock kit: kit-census's timers by
  clock)".
- **Files:** packages/cli/src/commands/kit-census.ts, tests/helpers/state.ts (its doc comment)
- **Why it helps:** clock and hold tests pick a kit that exercises the clock they test, so they can't pass
  vacuously. Small.

## What worked well

- `node scripts/runstate.ts --where` after each summary and restart: the branch, the runs and their
  EFSIM-DONE lines in one call. It showed straight away that the premerge had died in the queue and not in
  a suite.
- `npm run measure -- --base <ref> --with-smoke --with-team-ab <ref> --with-identity <ref>
  --with-rule-runs <ref>`: the whole behaviour-preserving proof in one ticket, followed by
  `snapshots:update --from-measure` in 16 s.
- `node scripts/premerge.ts --preflight` caught that main had moved after the restart, before a 40-minute
  queue rather than after it.
- `node scripts/tried.ts adopt` closed the held-back diff and its README entry in one step.
  tests/answer-cache.test.ts said exactly what to decide for the worker change (blob, no bump).

## Outcome (round 70)

- 1 (A restart's pruned premerge ticket goes to the back of the queue): done (6cae9f8a): agent D: a restart's pruned ticket leaves its place, which the same job queued again from the worktree within 30 min of the boot takes (testlock.ts claimPlace; `with-lock --status` lists the places).
- 2 (Five copies of "is this a reading", two of them in another agent's files): done (3b5c03d8): agent E: assumptions.ts readingProblem is the one "is this a reading" check; the other copies call it.
- 3 (No list of which kits put something on the world's clock): done (79d0042d): agent E: `efsim kit-census` lists each operator's timers by clock.
