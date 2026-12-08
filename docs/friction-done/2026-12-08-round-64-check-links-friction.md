# Round 64: check-links, lead-files and friction.ts (2026-12-08)

Task: friction round 64's agent D. Six points: the paperwork goes to a fresh agent, the outcome and summary drafts
leave paperwork commits out, a for-the-lead block's new citations are checked, friction.ts's subcommands answer
`--help`, lead-files gets a map from kinds of rule to their homes, and open-problems' quoted item names are checked.
Branch of worktree agent-abccad66493e77399, base d91f283.

## 1. A two-function edit to scripts/usage.ts reran both suites in full

- **What happened:** for point 4 I added `printSubcommandHelp` and two helpers to scripts/usage.ts. Only script entry
  points and tests/script-help.test.ts call them. Every other change of the branch was in scripts/ or docs. Still,
  premerge reran the whole default suite and the whole logs suite: logs-pending-1 to -4 took 214 + 252 + 377 + 190 s,
  and the full logs run about 830 s, behind the lock. `node scripts/test-inputs.ts --related scripts/usage.ts …`
  said "352 of 352 test files reach scripts/usage.ts". `--changed d91f283 HEAD --why` gives every test file the
  reason "closure scripts/usage.ts", tests/slow/logs-pending-*.test.ts included. I found no static import of
  usage.ts from packages/, tests/setup-shared-data.ts or tests/helpers/ (a grep for `usage.ts"` there finds none),
  so I couldn't tell whether a real chain exists or the closure over-approximates. Putting the helper in a new
  module, or in friction.ts, would probably have let premerge reuse the suites' passes.
- **Cause:** test-inputs gives a reason ("closure <file>") but not the path that brings the file into a test's
  closure. A file every script imports, like usage.ts, then looks like an input of every test. An agent can't see
  that until premerge has already queued the full suites.
- **Suggestion:** add `node scripts/test-inputs.ts --chain <test file> <source file>`: the shortest import path
  from the test, or from the setup file, to the source, one file per line. If the closure reaches usage.ts only
  because it treats the scripts/ folder as a whole, key it by imports instead. In either case, have `--related`
  print one line when a changed file reaches every test file ("reaches all 352: the whole suite reruns; chain:
  …"), so the agent can put the code elsewhere before committing.
- **Files:** scripts/test-inputs.ts (keyReach, the closure), tests/test-inputs.test.ts
- **Why it helps:** a shared helper gets a cheap home before its commit, and a scripts-only branch doesn't spend
  about 15 min of the lock on the logs suite. It costs one graph query.

## 2. Running a subcommand with `--help` can act: journal.ts wrote an entry, runstate.ts recorded a run

- **What happened:** before writing the script-help test I checked that each subcommand answers `--help`.
  `node scripts/journal.ts new --help` wrote docs/journal/2026-12-08-12-help.md. My first version of the test spawned
  every header subcommand, and `runstate.ts start --help` wrote scratch/runs/--help.json, a run named "--help". I
  deleted both by hand. The test now spawns only scripts whose entry calls `printSubcommandHelp`.
  runstate.ts (agent B's file this round) sits in an exemption list (`SUBCOMMANDS_UNANSWERED`) with the reason.
- **Cause:** printHelp read only `argv[2]`, so `<sub> --help` reached the subcommand's own parser. Several
  subcommands take free text (journal's title, runstate's job note), and `--help` passes as an ordinary value.
- **Suggestion:** runstate.ts calls `printSubcommandHelp(process.argv.slice(2), import.meta.url)` at its entry.
  Then delete its line in tests/script-help.test.ts SUBCOMMANDS_UNANSWERED, so the test spawns every script whose
  header names subcommands.
- **Files:** scripts/runstate.ts, tests/script-help.test.ts
- **Why it helps:** `<sub> --help` is how an agent learns a subcommand. A run that records a fake job can mislead
  `runstate.ts --rerun` after a restart.

## 3. docs/lead-families.json's JSON format is load-bearing but written down nowhere

- **What happened:** to add point 5's `kinds` map I first had to check that the file is exactly
  `JSON.stringify(data, null, 2)` plus a newline. lead-files.ts withFamilyMembers (run by split-module.ts) rewrites
  the whole file that way. Hand-formatted entries, such as one-line `words` arrays, would be reflowed by the next
  module split, and the diff would land in a commit that has nothing to do with them. I wrote the new entries
  through a scratch script that writes with JSON.stringify.
- **Cause:** the file is data that a tool rewrites whole, and only reading withFamilyMembers tells you so. Neither
  the file's `about` text nor tests/lead-files.test.ts says it.
- **Suggestion:** tests/lead-files.test.ts checks that the file equals `JSON.stringify(JSON.parse(text), null, 2) +
  "\n"`, failing with "write it with JSON.stringify(…, null, 2): split-module.ts rewrites it so". Also add one
  clause to the file's `about` text.
- **Files:** tests/lead-files.test.ts, docs/lead-families.json
- **Why it helps:** the next agent to add kinds or families writes the file in the shape it keeps, and no split's
  commit carries an unrelated reformat.

## What worked well

- `node scripts/edit.ts <file>` blocks for every multi-line change, and `--dry-run` on the for-the-lead file,
  confirmed the three CLAUDE.md blocks applied before the hand-back.
- Point 3's new check ran on my own for-the-lead blocks right away: the citations in them resolved, and the check
  was quiet without any extra step.
- `npm run snapshots:update` on a scripts-only branch: every group "unchanged" and "No log's verdicts moved." in one
  run.
- Each point's commit message naming its report point made the hand-back's per-point list a copy of
  `git log --oneline`.

## Outcome (round 66)

- 1 (A two-function edit to scripts/usage.ts reran both suites in full): done (0faf7c0) but cutting setup-worktree.ts's static import of usage.ts (carried: 2026-12-08-backlog-after-round-66.md point 1): agent B: `test-inputs.ts --chain <test> <source>` prints the shortest import path, and `--related` names a changed file every test reaches with its chain (vitest.shared.ts → scripts/setup-worktree.ts → scripts/usage.ts: a real import, not the folder taken whole)
- 2 (Running a subcommand with `--help` can act: journal.ts wrote an entry, runstate.ts recorded a run): done (a2a4270): agent A: every runstate.ts subcommand answers `--help`, so `start --help` records no run
- 3 (docs/lead-families.json's JSON format is load-bearing but written down nowhere): done (9052a3c): agent E: lead-families.json's JSON.stringify shape written down and tested
