# Round 131: is the credit what a team gains by an operator? (2026-12-25)

Task: a study over six teams, the DPS of all 15 parts of each with lists searched for them, then one effect off at a
time; no product code. Branch: worktree-agent-ad7380e7b2944f97b, base efcb95a4, tested at 491adb3d, merged. 3 h 38 min
to the first hand-back, searches running for nearly all of it.

## 1. One guided search doesn't find a team's list, and everyone who needs one builds the rest again

- **What happened:** the study needs the best list a team can have for 90 teams of one to four operators. One search
  from the list one operator larger was my first plan, and it would have given wrong answers: shares 5 to 8 points off
  in places, where the whole question was about differences of 3 to 10. So each part got three searches from different
  starts (17:42 to 18:43), and then a walk by neighbour-walk.ts (18:50 to 21:07, the effects' runs beside it).
  Counted over the 84 rows of parts smaller than the team in scripts/probes/planning/joining-round-131/ (some rows
  stand in two teams): the best of three is over 5% above the first search in 22, up to 2.9 times it; and the walk
  raised the best of three by over 1% in 46 and over 3% in 28, by 10% at most. No start is the right one: the best came
  49 times from "any list found so far, the missing operator added", 18 from "the larger team's", 17 from the plain list.
  The walk itself took glue: neighbour-walk.ts takes files, so each part's list and two scenarios are written out, the
  script spawned and its list read back. My first files were refused by the schema, which I saw only 7 minutes later,
  in a job's log (slot.ts writes such files with `scenarioDoc`, which I hadn't found).
- **Cause:** `searchFrom` (packages/cli/src/slot.ts) is one search from one list, and the walk is inside the `main` of a
  probe. `efsim slot` ranks many starts but searches from the best one only; the roadmap says its answers lean on the
  list it starts from (hand forms beat its lists by 5 to 6% in Wulfgard's slot).
- **Suggestion:** (a) the walk becomes a function of packages/cli (fights, list, player, minutes → list), the probe its
  command line. (b) `bestList(data, fights, starts, play)` beside `searchFrom`: one search from the best start of each
  kind, then the walk on the best. (c) `efsim slot` and team-parts.ts use it. The kinds are team-parts.ts `startsFor` and
  `plainLists`. This is also what is left of the round-126-lists-and-pages report point 4 ((b), several starts in one
  walk).
  Before (c) becomes slot's default, play one slot both ways: does the order of its candidates change?
- **Files:** packages/cli/src/slot.ts, packages/cli/src/guided.ts, scripts/probes/planning/neighbour-walk.ts, scripts/probes/planning/team-parts.ts, tests/slot.test.ts
- **Weight:** 4
- **Why it helps:** every comparison of teams rests on "as good a list for each", and a gap under 5% is within what one
  search misses. Cost: three searches and a walk are several times one search, so slot needs an option for the quick
  answer.

Closed by round 133, 09fa2648 and fe1a5aff: the walk is `GuidedOptions.walk`, the starts are cli searchstarts.ts, and
`efsim slot`, `rules --guided` and team-parts.ts use both (docs/design/rules.md "Where a search begins"). No option for a
quick answer in slot: who is over 10% behind gets two searches, the others four.

## 2. A table's data under scripts/probes/ makes every test file run again

- **What happened:** the branch changes docs and probes alone, and its premerge ran 417 of 426 and 18 of 22 test files,
  780 s, 411 of them tests/slow/lean-mutations.test.ts. `node scripts/test-inputs.ts --changed 04eb7d6c 491adb3d` (main
  as merged, the tested commit) names all 448 test files, each for the 13 committed .json and .txt files of
  scripts/probes/planning/joining-round-131/.
- **Cause:** two rules of the keys. (a) scripts/test-inputs.ts `sharedLines` takes every file under packages/, tests/
  and scripts/ that is no .ts or .md as an input of every test. The log check's key leaves scripts/probes/ out
  (`notReadByLogCheck`), the others don't. (b) Without that, 93 of the 432 .test.ts files still run again, 19 lean
  ones with lean-mutations among them, for `folder scripts`: they come to the CLI's commands, where viewlock.ts,
  commands/zmdlogs/unaided.ts and commands/repair.ts name one script in pieces (`join(ROOT, "scripts",
  "testlock.ts")`), which `foldersOf` takes for the folder, and which.ts, which does list the folder.
- **Suggestion:** (a) a data file under scripts/probes/ counts only for a test whose closure names it or a folder it is
  in (guided-ab.ts and rollout-draws.ts name `scripts/probes/planning/weak` in a string). (b) A string "scripts" whose
  next argument in the same `join` ends in .ts is that one file, as "docs/x.md" is since round 132. which.ts's use then
  is the last that holds the lean tests: it is no input of a test that never asks `which`, so its folder counts for
  tests/which.test.ts alone, by a line that says so. Tried for (a) alone, with `inputKeys`' `sharedOut` on the two
  commits, no file changed: 432 → 93 files. (b) isn't tried; I read it off the closures. A test that holds it: a commit
  adding a .json under scripts/probes/ and a row to its README reaches no tests/lean-*.test.ts.
- **Files:** scripts/test-inputs.ts, packages/cli/src/which.ts, packages/cli/src/viewlock.ts, packages/cli/src/commands/repair.ts, packages/cli/src/commands/zmdlogs/unaided.ts, tests/test-inputs.test.ts
- **Weight:** 2
- **Why it helps:** any probe added runs those 93 today, and with a data file all of them. Risk: a test that builds such
  a path from pieces keeps an old pass; hence (a) asks for a folder it is in, not the file's whole name alone.

Closed by round 133: between the two commits 72 test files run again, 185 s of file time, instead of all 448, none of the
lean core's. A probe's data counts for a test that reaches its topic or names its place, the three CLI modules name their
one script whole, and the lean tests take their fights from scripts/lean-fights.ts, which reaches no CLI. which.ts still
reads scripts/ whole, and the tests of the CLI with it: no line exempts it.

## 3. A list with names and a list with ids are the same type

- **What happened:** team-parts.ts kept its lists as the files write them, with names ("Akekuri"), and gave them on to
  slot.ts `carried`, which looks for ids. It typechecked, the first search ran, and the job died at the first smaller
  part: "rules[3].when.all[0]: Akekuri isn't an operator of the team". Both jobs stopped, fixed and started again
  within a minute, because it was the first part and because `resolveRuleList` checks. `carried` itself hadn't
  complained: it left the removed operator's rules in.
- **Cause:** `resolveRuleList` takes a `RuleList` and gives a `RuleList`; which functions want ids stands only in
  comments. It has happened before: `readRules` was written for it (round 26, its doc comment: playRules threw "Liino
  has no battle skill" on names as written).
- **Suggestion:** `ResolvedRuleList`, a `RuleList` with a type-only mark, returned by `resolveRuleList` and `readRules`
  and asked for by `carried`, `searchFrom`, `guidedSearch` and `SearchRuns.play`; `ruleListText` takes it and writes
  names. The word `resolveRuleList` stands on 69 lines of packages/*/src and scripts/, so do it in one commit, the
  typecheck naming the places.
- **Files:** packages/engine/src/planning/policy.ts, packages/cli/src/rules.ts, packages/cli/src/slot.ts, packages/cli/src/guided.ts, packages/cli/src/ruleruns.ts
- **Weight:** 2
- **Why it helps:** the mistake fails while typing instead of in a job, and in `carried` it could go unseen where the
  list isn't resolved afterwards. A list read back from JSON has no mark, so it has to be resolved, which is right.

Closed by round 133, 44bf7528: `ResolvedRuleList`, as suggested.

## 4. Nothing says how much of a study's data to keep

- **What happened:** I committed every list of every search and both outputs, 448 KB. The lead asked for what the tables
  need alone; joining.ts then needed a way to go on without the lists it doesn't choose (`--trim`), and the proof that
  its table still comes out the same is two more plays of all six teams, over 10 minutes, the second past the
  foreground limit. 192 KB are left.
- **Cause:** scripts/probes/README.md says where a script goes and when. For its data there is only the habit of a
  folder beside it, and CLAUDE.md's line on rule lists behind a table of the docs (examples/variants/), which doesn't
  fit 90 lists nobody will play.
- **Suggestion:** a paragraph in scripts/probes/README.md: data is kept where making it again takes longer than about
  ten minutes; what the script reads to make the table (the chosen lists, of the others their numbers) and one output a
  table; the script that writes it writes that form from the start; the journal names the commit the numbers are of.
- **Files:** scripts/probes/README.md
- **Why it helps:** the next study writes its data once in the right form.

Closed by round 133: the paragraph is in scripts/probes/README.md.

## What worked well

- `efsim slot`'s parts (`inSlot`, `carried`, `searchFrom`) and `SearchRuns`: a team less an operator and its list were
  a few calls, and the first searches ran two minutes after the first file was read.
- Changing the kits in memory and playing them on the lean core: 48 seeds a start, one effect off, no copy of the tree.
- Scripts that write each result as it is found: three stops and restarts lost at most the search under way.
- The brief's order (measure, then a rule only if the numbers ask for one, hand back before code) and the owner's
  settled points in it: no rule was built that would have been taken out again.

## Outcome (round 133)

- 1 (One guided search doesn't find a team's list, and everyone who needs one builds the rest again): done by round 133, 09fa2648 and fe1a5aff
- 2 (A table's data under scripts/probes/ makes every test file run again): done by round 133, 783e7e2e, f576ff67 and 74171ebe
- 3 (A list with names and a list with ids are the same type): done by round 133, 44bf7528
- 4 (Nothing says how much of a study's data to keep): done by round 133, 2b3e1599
