# Friction: round 151, seeds that were not the ones asked for (2026-12-27)

Task: every list behind a team page searched again, two slots swept over the whole roster, five pages filled. Branch
worktree-agent-a862de1f9facaab07, merged at 3a8caf1d. Three points, the most costly first.

## 1. A long job that ended well reads as STOPPED

- **What happened:** three times `node scripts/runstate.ts wait <file> <job>` said something other than "done" about a job that
  was fine.
  - `efsim slot` runs 70 to 90 minutes and prints no EFSIM-DONE line: STOPPED, "a job that prints no done line, or one
    that died". I read the log's end each time to see which.
  - `premerge --only test,logs` ends `EFSIM-DONE premerge-only pass`. I waited for `premerge`: STOPPED too, with that very
    line quoted as the last one.
  - Once, while another job was starting, `wait` itself ended with "SyntaxError: Unexpected end of JSON input" at `runOf`.
- **Cause:** `slot` takes no lock, so neither with-lock nor viewlock.ts writes a line for it. premerge.ts names its job by its
  options, and `doneLineOf` wants the whole name. For the crash: `runOf` parses every file in scratch/runs/, the one asked for or
  not, and `startRun` and `endRun` write theirs in place, so a reader can meet an empty one. That is read from the code and
  the stack; I didn't make it happen again.
- **Suggestion:** `slot` ends `EFSIM-DONE slot pass|fail`, `gear-loop` the same if it has none. Where the asked job has no line but
  the file's writer is gone and its last line is another job's done line, `wait` answers by that line and names it. The two
  writers go through a file beside it and a rename. None of it tried.
- **Weight:** 1
- **Files:** scripts/runstate.ts (startRun, endRun, waitDone), packages/cli/src/commands/slot.ts, tests/runstate.test.ts
- **Why it helps:** a sub-agent waits this way for every long job. An answer that is wrong for the good ones will be believed for
  a bad one some day.

## 2. `efsim rules` takes `--seed` and `@seeds` without a word, and plays seeds 1001 on

- **What happened:** I had to choose between two forms of Ink Melt's new list and asked for fresh seeds with `--forms … --seeds
  192 --seed 2900001`. The table played seeds 1001 to 1192, the common ones. Its second line says so; I saw that only after the
  runs for all three players. The page's own seeds bore the choice out later, so no wrong number came of it.
- **Cause:** the option for it is `--first-seed`. `--seed` is a fight option (commands/shared.ts `withBattleOptions`) that `rules`
  takes and that changes nothing in this table: tried for this report with `--seed 7` and without, the same DPS to the last
  digit. "never read …, so it did nothing" doesn't come, since the option is read. An `@seeds` line of a forms file
  isn't taken here either. That is documented (`--help`, rules.md "Many lists in one file"), but the output doesn't say it.
- **Suggestion:** `rules` refuses `--seed` in one line that names `--first-seed`, unless there is a table of its that it changes
  (I tried `--forms` and saw the same seeds in a plain comparison of two lists; the 60 s reference and `--guided` I didn't
  try). With `--forms` and a file that has `@seeds`, a line on stderr says that the table's seeds are the command's.
- **Weight:** 1
- **Files:** packages/cli/src/commands/rules.ts, packages/cli/src/forms.ts, tests/rules-cli.test.ts
- **Why it helps:** "on seeds nothing was chosen on" is what every number of a team page rests on. Here one gets the chosen ones and
  the output looks right.

## 3. Searching a list again with other lucks needs a probe and scripts of one's own

- **What happened:** rules.md says that a finished list is searched again with several lucks. `efsim rules --guided` has no option
  for that, so all 114 searches went through scripts/probes/planning/guided-ab.ts, a comparison tool: a folder of starts
  for each case and player, a jobs file, and rows instead of lists. Putting the ends together, each once, on fresh seeds, against today's
  list and with the example checks, was a scratch script of 95 lines, the ladder under a chosen one another of 32. And
  `rules` doesn't open `55d69f6b:examples/ink-melt.rules.json` (ENOENT), though a `.forms` file does, so I wrote the earlier list to a
  file first.
- **Cause:** `GuidedOptions.luck` is there, only the command doesn't pass it on. `<ref>:` paths are read by `simulate`, `repair`
  and the forms, each at its own place.
- **Suggestion:** `rules --guided --luck <n>[,<n>…]`: one search for each, then the lists found paired with the input on the verify
  seeds, as `--guided` does with several lists (searchstarts.ts, `compareGuided`), and `--out` for the best one. And
  `<ref>:<path>` for `rules`' lists through the reader the forms have. Not tried.
- **Weight:** 2
- **Files:** packages/cli/src/commands/rules.ts, packages/cli/src/searchstarts.ts, packages/cli/src/guided.ts,
  tests/rule-searches.test.ts
- **Why it helps:** the next round that searches the lists again starts with one command a list, and
  the choice of the winner is where a mistake in the seeds would hide.

## What worked well

- `efsim slot --lists`: it hands every operator the others' lists, and so found Ink Melt's own team a better one that six
  searches from its own list had missed.
- `team-pages`' printout after a fill: which numbers moved, which rows changed places, which gaps are too small to rank. Every
  sentence I had to rewrite was in it.
- `with-lock --each --lanes 3` for the searches, and `slot` going on where it was stopped.

## Outcome (round 155)

- 1 (A long job that ended well reads as STOPPED): done (be5a772e): `wait` answers by another job's done line where the file's writer ended with it, but not where a recorded run died after it; `slot` and `rules --guided` end with a done line on stderr; run records are written beside and renamed. `gear-loop` runs under with-lock, which prints one, so it has none of its own.
- 2 (`efsim rules` takes `--seed` and `@seeds` without a word, and plays seeds 1001 on): done (aa639c7a): `rules` has no `--seed` any more, so the parser refuses it and names `--first-seed`; a file's `@seeds` are said not to be the table's. Beyond the report: an option a command never read ends the run with 1, where it was a line on stderr and 0.
- 3 (Searching a list again with other lucks needs a probe and scripts of one's own): done (a54d1521): `rules --guided --luck 0,1,2`, a whole search each, for a quick one from a finished list mostly finds nothing; `<ref>:<path>` for every command that takes a rules file.
