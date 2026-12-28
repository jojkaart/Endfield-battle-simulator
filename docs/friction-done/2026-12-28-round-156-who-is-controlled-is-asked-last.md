# Friction: round 156, who is controlled is asked last (2026-12-28)

Task: Rossi and Last Rite beside Estella and Si: a new team, better lists for three others, gear, which one to play. Branch
worktree-agent-adbfdd80505960806, merged at 3e63665f. Two points, the most costly first.

## 1. A search holds the controlled operator and slot 1, and asking about them afterwards, with the list it found, says too little

- **What happened:** the first six searches for the new team had Estella controlled, in two slot orders (108 minutes of CPU). Then
  Last Rite controlled proved 4 to 7% better, and I searched again. In the Last Rite and Arcane team the same: round 154's list, with
  another operator controlled, showed +2%, which looked like nothing. Two more searches with Estella controlled (29 minutes) came before
  the ones with Last Rite controlled and Arcane in slot 1, which ended 10% (casual) and 8% (0.3 s) ahead of Estella controlled. Round
  154 had published the weaker choice. I wrote three scripts for the orders and the variants' scenario files.
- **Cause:** `efsim rules --controlled-variant` plays a given list, and a list is made for the operator it was searched with. With
  `--guided` it scores one list by the mean over the variants, which is another question. packages/cli/src/searchstarts.ts
  `searchFromEach` has the right shape (a quick search from each, paired on fresh seeds, the whole search from the best), but only over
  lists, on one scenario. No option changes the slot order.
- **Suggestion:** `efsim rules <scenario> --guided --settle`: before the search, a quick one from the simple lists for each operator
  controlled and each in slot 1, their ends paired on fresh seeds; then the whole search for the best, the others within the
  player's margin named. Tried by hand on that team, casual, from the simple lists with `--rounds 1` (six calls, 143 to 164 s each, 16
  minutes in all):

  | In slot 1 | Estella controlled | Last Rite | Si |
  |---|---|---|---|
  | Last Rite (round 154's) | 56,179 | 58,413 | 58,367 |
  | Arcane | 57,177 | **60,324** | 58,859 |

  It names the pair that hours of searches ended with. The same six from round 154's list (`--rounds 4`, a minute each) found no edit
  worth keeping in any and showed 57,090 to 59,723, the same pair ahead: the simple lists show more of the gap (7.4% against
  4.6%). One team and one player; a second team belongs to the work. All four operators in both places are 16 calls, 40 minutes: first who
  is controlled in the given order, then slot 1 for the best, is 7, or 10 where two are level at first, as Last Rite and Si were.
- **Weight:** 3
- **Files:** packages/cli/src/searchstarts.ts (searchFromEach, simpleStarts), packages/cli/src/commands/rules.ts, packages/cli/src/rules.ts
  (controlledVariant), tests/rule-searches.test.ts, docs/design/rules.md
- **Why it helps:** it is the first question of every new team, and the wrong answer isn't seen: the list looks finished. `efsim slot`
  asks it of finished lists too (its step 6), so its rows can stand low for the same reason; whether the quick search belongs there as
  well is for later, it would add minutes a row.

## 2. A changed example list runs 84 test files again that read other examples

- **What happened:** the branch changed 14 files under examples/, docs and three probe lists, no code. Its premerge ran 199 of 430
  files of `test` and 9 of 24 of `logs`: 14 minutes after a wait of 27.
- **Cause:** scripts/test-inputs.ts `foldersOf` adds the whole examples/ folder to a test's key as soon as a file of its closure names one
  example ("An example names others: its builds"). `--changed 970b450a 3e63665f --why`: 222 files differ, 144 of them by examples/ alone.
- **Suggestion:** an example named whole counts as that file, the files its JSON names (followed on), and its -zero companion;
  the folder stays for a closure that lists it or builds a path in it. Counted with a script over that same change, the 20 with a
  registered scan left out: of 124, 40 have such a listing or a path in pieces, 84 name their files, and none of the 84 names one this
  branch changed. In my premerge those 84 took 436 of 1,889 s of test files, 326 of them three files of `logs` (payoffs-chains,
  search-loop-cli, search-loop-cli-sync).
  That alone doesn't shorten `logs`, whose longest file, lean-mutations, takes 552 s: it plays one example's scenario with a fixed list,
  but reaches packages/cli/src/rules.ts, where `exampleTeams` and `exampleLists` list the folder. A second step: those two in a module of
  their own, and the paths without an ending (rule-lists.ts, lean-fights.ts `TEAM`) written whole. Only counted, not built.
- **Weight:** 2
- **Files:** scripts/test-inputs.ts (foldersOf, inputKeys), tests/test-inputs.test.ts, packages/cli/src/rules.ts (exampleTeams, exampleLists), tests/helpers/rule-lists.ts, scripts/lean-fights.ts (TEAM)
- **Why it helps:** a round that only finds better lists changes nothing else, and these rounds are the usual ones now. The risk is an old
  pass kept: a path put together from pieces that the text doesn't show must fall back to the folder, with a test for each such form.

## What worked well

- `rules --guided --luck 0,1,2` and `with-lock --each --lanes 2`: some thirty searches ran without a script of mine, and `--from` was
  one number.
- `gear-loop --in <scenario>:<rules>` answered "does the piece help in the other team" in the same run.
- The .forms cases: what to farm in four teams was a file of lines, first tried in scratch/, then the page's own.

## Outcome (round 160)

- 1 (A search holds the controlled operator and slot 1, and asking about them afterwards, with the list it found, says too little): done by round 158 (5779c985, 0e864a95): `efsim rules --guided --settle` (settle.ts), 4 to 10 quick searches and then the whole one, asked for six teams.
- 2 (A changed example list runs 84 test files again that read other examples): done by round 158 (a7df08d4, 45dd4caa): an example named whole counts as that file and those it names, and `exampleTeams` and `exampleLists` have a module of their own.
