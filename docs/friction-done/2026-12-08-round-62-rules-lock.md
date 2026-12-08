# Rules lists, team-ab and the lock (2026-12-08)

Task: friction round 62 agent B (branch `worktree-agent-a198f958875102895`, base 75a0885): nine points on
`efsim rules` (reading and scenario variants, `--json`, the guided search's diff and confirmation), team-ab
(reading the rules record, a queue seam), the CLI's argument counts, with-lock `--at` folders and the single
jobs' side lane, all behaviour-preserving.

## 1. identity replays every log for a change no replay reads

- **What happened:** my change touched only packages/cli/src/rules.ts, guided.ts, commands/rules.ts, command.ts,
  cli.ts, scripts/team-ab.ts, with-lock.ts and testlock.ts. None of them is read by the log check. Still,
  `node scripts/identity.ts --base 75a0885` queued as a short job, waited 25 min in the lock queue behind two
  other agents' identity runs, then replayed and hashed all 131 logs at both trees. The result was "0 of 100
  development log(s) differ; hold-outs: 0 of 29 differ". That answer was certain before it queued:
  `node scripts/test-inputs.ts --log-reach` already says whether a change reaches the pending logs' check.
  - In the same queue, my team-ab waited 16 min. The identity ahead of it (another agent's) was estimated at
    ~4 min and ran 14. Part of that load was identity runs like mine, which could not have found anything.
- **Cause:** identity.ts takes `--data` / `--replay` from the caller and never asks whether the change can reach
  either. An agent asked to "confirm behaviour-preserving" runs the full form by habit (CLAUDE.md's "a quicker
  first check of any behaviour-preserving move").
- **Suggestion:** before it queues, identity.ts runs test-inputs' log-reach for `--base..worktree`. Then:
  - When no changed file reaches the replay, it prints "the replay can't move: <n> changed files, none reached by
    the log check (test-inputs --log-reach)" and hashes only the compiled data. That takes seconds, outside the
    lock.
  - When no changed file reaches packages/data either, it says "nothing hashed can move" and ends
    `EFSIM-DONE identity same`.
  - `--full` keeps today's behaviour.
- **Files:** scripts/identity.ts, scripts/test-inputs.ts (exporting its log-reach as a function, if it isn't one),
  tests/identity.test.ts.
- **Why it helps:** a CLI, script or docs round stops spending 4–15 min of lock time (plus the wait) per agent on a
  check that cannot differ, and the queue behind it shortens for everyone. The risk is a reach rule that misses a
  file; `--full` and the premerge snapshots still catch that.

## 2. team-ab's default run skips the code path a team-ab change touches

- **What happened:** I changed how team-ab reads each side's rules result. A tree that has rules.ts
  `RULES_RECORD_KIND` is read through `--json`, an older one through the prose of `--per-seed`. A plain
  `node scripts/team-ab.ts --base 75a0885` would have exercised neither path: the identity phase said every team
  "unchanged" and skipped the 32-seed runs, which are the only part that parses the rules output. I knew to pass
  `--force`, which cost another full run in the queue. An agent who didn't know would have reported "team numbers
  unchanged" without the new reader ever running.
- **Cause:** the identity short-cut assumes the measuring code is the same on both sides. That fails exactly when
  the change is to team-ab itself, or to the rules command whose output it parses (scripts/team-ab.ts,
  packages/cli/src/rules.ts, rulespool.ts, commands/rules.ts).
- **Suggestion:** in scripts/team-ab.ts `main`, before the `!moved.length && !values.force` exit (around line
  390), check whether any of those files differs between `--base` and the tree. If one does, print "team-ab's own
  reader changed (<files>): the seed runs check it" and run the seeds for one team (the shortest,
  SHORT_SEED_TEAMS) as if `--force` were given for it. Then the reader is checked on both forms without forcing
  all four teams.
- **Files:** scripts/team-ab.ts, tests/team-ab.test.ts.
- **Why it helps:** a change to the measuring tool gets measured by default. One short team's seeds cost about
  a minute, against four teams' worth with `--force`.

## 3. The journal requirement surfaces only at premerge

- **What happened:** the first `node scripts/premerge.ts` failed at its first step: "the branch changes code, kits
  or examples but adds no journal entry". It cost a minute and a restart. Neither my brief nor `npm run
  lint:changed`, which ran on every commit, mentioned it.
- **Cause:** the journal check lives only in premerge. lint:changed is the check an agent runs on each commit, and
  it doesn't carry it.
- **Suggestion:** lint:changed prints a one-line note, not a failure, when the branch changes code against main
  and adds no docs/journal/ file: "no journal entry yet: npm run journal:new -- \"Title\" before premerge".
- **Files:** scripts/lint-changed.ts.
- **Why it helps:** the reminder arrives during the work, when the agent can write the entry alongside the last
  commit, not after queueing premerge. The cost is one git diff name check.

## What worked well

- packages/cli/src/rulespool.ts `runRulesJobs` took a case grid of lists × scenarios × readings without change.
  Point 1 was mostly building cases and pairing them, not plumbing.
- premerge's reuse ran 73 of 334 test files and none of the logs suite, and passed in 3 min.
- `node scripts/edit.ts --dry-run` on the docs/for-the-lead blocks confirmed before handback that all four applied
  to CLAUDE.md.
- The bash guard's refusals (one heredoc, one inline script with a backtick) named the safe form, and the retry
  took seconds.

## Outcome (round 64)

- 1 (identity replays every log for a change no replay reads): done (b0e8cd4): agent A: identity hashes only what a change can move, the log reach first
- 2 (team-ab's default run skips the code path a team-ab change touches): done (3ccee46): agent A: team-ab runs one team's seeds when its own reader changed
- 3 (The journal requirement surfaces only at premerge): done (ad11e02): agent B: lint:changed notes a branch that changes code and adds no journal entry
