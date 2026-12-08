# Round 60 agent B: the lock, team-ab and rules lists (2026-12-07)

Task: agent B of friction round 60 (base b4e3b2b). Close the round-57-teams report points 1, 2, 5 and 6, the
round-59-combo-windows report point 2, the round-59-rule-driver report points 1 and 2 and the round-59-cooldowns
report point 5: rules lists compared in one table, the searches' output in the examples' form, fixed-shape rules
lists for tests, a scenario read at a commit, team-ab in one ticket with paired errors, and with-lock `--at` checking
the command's files.

## 1. team-ab pairs two trees by parsing `efsim rules`' prose, so a base before this round gets no paired rows

- **What happened:** team-ab runs `efsim rules` at each tree as a CLI and reads its numbers from the text
  (parseRules: regexes over "Sustained DPS after the opener …"). For the paired error it needs each seed's DPS, which
  the text never printed. I added `rules --per-seed` (one more prose line) and team-ab reads it, but a `--base` older
  than this round's merge has no such option. team-ab now checks the base tree's source for the option's name and
  leaves the paired rows out there, so the first rounds after this one see no paired rows against a pre-round-60 base.
- **Cause:** `efsim rules` has no structured output. Every caller that compares runs (team-ab, the old scratch
  scorers) scrapes its report, and each new number is a new line and a new regex, which old trees lack.
- **Suggestion:** `efsim rules --json`: one JSON line with the run's numbers (each seed's sustained DPS, the bot and
  0.6 s runs, the 60 s reference, the shares, the fired counts). team-ab reads it where the tree has it and falls back
  to parseRules. rulesTable could print the same records with `--json`.
- **Files:** packages/cli/src/rules.ts (rulesCommand's result as a record), packages/cli/src/commands/rules.ts,
  scripts/team-ab.ts (parseRules beside a JSON reader), tests/team-ab.test.ts.
- **Why it helps:** the next number a team comparison needs is a field, not a regex, and a later base can still be
  read.

## 2. The point's Files line named a scenario reader in packages/data that lives in packages/cli

- **What happened:** the round-57-teams report point 6 and my brief put "the scenario reader's path resolution" in
  packages/data. It is packages/cli/src/simulate.ts readScenario, with readBuild in packages/cli/src/commands.ts. A
  few minutes of searching, and commands.ts (nobody's) had to be judged before touching it (I didn't need to).
- **Cause:** a report's Files line is the author's guess, and the brief copies it without a check.
- **Suggestion:** `node scripts/lead-files.ts --split` could flag a Files line naming a package directory alone
  ("packages/data (…)") with the files that declare the words after it (here: readScenario), as it does for leads.
- **Files:** scripts/lead-files.ts, tests/lead-files.test.ts.
- **Why it helps:** a brief's file list matches where the code is, so the split between agents holds.

## 3. A command can't say "at least n arguments"

- **What happened:** `efsim rules` with several lists needed two or more positionals; CommandContext.need(n) checks an
  exact count, so the command now calls `need(2)` only when fewer are given.
- **Cause:** need(n) in packages/cli/src/cli.ts is `args.length !== n`.
- **Suggestion:** `need(n, { atLeast: true })` (its error "takes at least n arguments").
- **Files:** packages/cli/src/command.ts, packages/cli/src/cli.ts.
- **Why it helps:** small; the next variadic command doesn't hand-roll the check.

## 4. A locked script's queue path has no test seam

- **What happened:** team-ab's one-ticket change and with-lock's queue-time refusal live in `locked()` / `main()`,
  which call runLockedAsync directly. I unit-tested the decision (ticketPlan, commandFiles) and checked the rest with a
  real run (a team-ab ticket, a refused with-lock), which waits on the shared queue.
- **Cause:** the lock call isn't injectable; EFSIM_NO_TEST_LOCK skips the lock but then the locked path doesn't run.
- **Suggestion:** an `EFSIM_TEST_LOCK_FILE` pointing at a temporary lock (testlock.ts already reads it) used by a test
  that runs team-ab's `locked()` with a fake CLI tree, checking the tickets it takes.
- **Files:** scripts/team-ab.ts (locked's spawn of itself as a parameter), tests/team-ab.test.ts, tests/testlock-hold.test.ts.
- **Why it helps:** the lock's ticket shape (one or two, which kind) is what the report points complain about, and
  today it's checked only by waiting in the queue.

## What worked well

- scripts/edit.ts blocks for every multi-line change: no failed edits, and the for-the-lead file is the same format.
- `node scripts/test-inputs.ts --related` named the six test files to run first; the whole related set was not needed.
- `efsim rules --format` turned out to reproduce three of the four example files byte for byte, which made the
  writer's test a plain equality on the Kay file.
- `npm run lint:changed` caught a no-useless-assignment before commit.

## Outcome (round 62)

- 1 (team-ab pairs two trees by parsing `efsim rules`' prose, so a base before this round gets no paired rows): done (0158dc5): agent B: rules --json: the report as a record; team-ab reads it where a tree has it
- 2 (The point's Files line named a scenario reader in packages/data that lives in packages/cli): done (3bb1968): agent D: lead-files: check a report's Files line against the checkout
- 3 (A command can't say "at least n arguments"): done (4739d68): agent B: CLI: need(n, { atLeast: true }) for a command taking n or more arguments
- 4 (A locked script's queue path has no test seam): done (8e71d8f): agent B: team-ab: the queue path's lock, snapshot and stdout as a parameter (LockedDeps)
