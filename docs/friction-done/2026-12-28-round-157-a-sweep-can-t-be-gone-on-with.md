# Friction: round 157, a sweep can't be gone on with (2026-12-28)

Task: `efsim slot --reach`, three other friction points, and deeper searches on three team pages. Branch
worktree-agent-af9a5500efaab05c4, merged at 61003a8b. Three points, the most costly first.

## 1. `efsim slot` still searches the seven operators the owner doesn't play

- **What happened:** the owner said today that they use no male operator. docs/roadmap-details.md "The owner's weapons" now has the
  seven names and "no sweep spends a search on them". The command knows nothing of it: the next sweep takes them again. Of round 153's six
  sweeps beside Typhoeus the seven were 115 of 523 minutes; of my 42 rows they were 8, and both rows that moved into "can't tell" were
  theirs.
- **Cause:** packages/cli/src/commands/slot.ts takes everybody in examples/roster.json who isn't in the team as a candidate; the only way
  to leave someone out is to name all the others with `--with`. A preference that lives in prose is one each brief must repeat.
- **Suggestion:** a mark in roster.json (`"plays": false`, with the owner's date as `confirmed` has it) that leaves the operator out of
  the default candidates, one line in the report naming who was left out, and `--with` still taking them. The incumbent stays whoever it
  is (Wulfgard in Ink Melt). Not tried.
- **Weight:** 1
- **Files:** examples/roster.json, packages/cli/src/slot.ts (readRoster, Owned), packages/cli/src/commands/slot.ts, tests/slot.test.ts, docs/design/rules.md
- **Why it helps:** about a fifth of every sweep, and no recommendation of a team the owner won't play.

## 2. A finished sweep can only be gone on with while every file it was asked with is still the same

- **What happened:** `--reach 20` was made to go on in finished folders, and I could use it on none of the nine by the command as it is
  written on the pages' files. In four a list it was handed has been replaced since, by what the sweep itself found (asked.json against all rules files of
  examples/ and scripts/probes/), and for the others I would have had to find out which five files were given, in which order. I read the
  question from asked.json with a script of 25 lines and called `slotTable`. A second script marked the rows not worth a search as done.
  Since then Last Rite's weapon changed in the roster, and all nine folders are refused, eight of them for that one row of 27 (in Ink
  Melt's, Si's build in the team is another too): a sweep is 75 to 153 minutes.
- **Cause:** slot.ts `openFolder` compares the whole question as one text: the lists, the candidates and every roster build. asked.json
  holds all that is needed to go on, but only the comparison reads it.
- **Suggestion:** `efsim slot --go-on <folder> [--reach <n>] [--with <op>]…`: the question from asked.json, `--with` the rows to go on with. Where
  a roster build differs, that operator's own files alone are dropped and searched again, and the report says so. The others' lists
  stay right: a list found for another row is only a start for theirs. A changed team, player or kit is still another question. The
  report should say when the incumbent's list on the page is no longer the one compared with. Not tried.
- **Weight:** 2
- **Files:** packages/cli/src/slot.ts (openFolder, slotTable, SlotQuestion), packages/cli/src/commands/slot.ts, tests/slot.test.ts, docs/design/rules.md
- **Why it helps:** builds change one at a time as the owner names them, and each change now costs every sweep whole or leaves an old row
  on a page. The sweeps lie in scratch/, which goes with its worktree, so this helps only where the folder is kept.

## 3. tests/slot.test.ts takes 53 s alone and 68 to 73 s under load, over the 40 s a file may take

- **What happened:** lint:changed runs it after each change of slot.ts, about eight times in my first part, and premerge names it as over the limit.
- **Cause:** 42 tests in one file, most of them a whole `slotTable` with the searches stood in for, 2 to 4 s each; none is slow by itself. I
  added two of them.
- **Suggestion:** `node scripts/split-tests.ts` the tests of `describe("the run")` that are about an ultimate cut short and about who is
  controlled into a file of their own. Before that, a profile of one test: I didn't look at what the 2 to 4 s are when no search is played.
  The file is in smoke's list (scripts/smoke.ts), the new one belongs there too.
- **Weight:** 1
- **Files:** tests/slot.test.ts, scripts/smoke.ts
- **Why it helps:** half a minute at each check of the file that these rounds change most.

## What worked well

- `with-lock --each --lanes 1` with `--from`: seven sweeps and four searches in four calls, `partial` twice, nothing lost.
- `slot`'s line on another controlled (round 155) named Laevatain in Mimino's slot by itself.
- `team-pages --check`: seconds to know that no page needed filling.
- premerge's reuse: 210 of 430 test files left to run after the first merge of main, 49 after the second, which was docs alone.

## Outcome (round 160)

- 1 (`efsim slot` still searches the seven operators the owner doesn't play): done by round 158 (f21a2cf1): `notPlayed` in examples/roster.json; the report names who was left out.
- 2 (A finished sweep can only be gone on with while every file it was asked with is still the same): done (c0840b50): `efsim slot --go-on <folder> [--reach <n>]`. Tried on a copy of this round's casual sweep of Kay's slot with Last Rite's new weapon: her two searches, 8 min instead of the sweep's 75. With the whole roster of today 12 of the 26 have another weapon; the four of them the owner doesn't play are left out. Without `--with` (the reach says who gets more searches) and without a word on whether the page still has the list compared with: asked.json doesn't say which file it came from, and `team-pages --check` watches the pages.
- 3 (tests/slot.test.ts takes 53 s alone and 68 to 73 s under load, over the 40 s a file may take): done by round 158 (d8d33b59): the runs are in tests/slot-run.test.ts.
