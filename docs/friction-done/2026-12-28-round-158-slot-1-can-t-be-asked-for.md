# Friction: round 158, slot 1 can't be asked for (2026-12-28)

Task: `efsim rules --guided --settle`, the roster by the owner's weapons, then who to control and who stands in slot 1 for six teams.
Branch worktree-agent-aa841411c65583b87, merged at 9edfc994. Three points, the most costly first.

Two points of [round 157's report](2026-12-28-round-157-a-sweep-can-t-be-gone-on-with.md) are done since: 1 in f21a2cf1 (the
roster's `notPlayed`), 3 in d8d33b59 (tests/slot-run.test.ts).

## 1. Nothing plays a list with somebody else in slot 1

- **What happened:** the controlled operator has `--controlled-variant` and a `.forms` line `controlled:`; slot 1 has neither. I
  wrote two scripts that write a scenario and its `-zero` companion for each of a team's sixteen pairs, and play or search a list on
  them (scratch/grid.ts, scratch/pairs.ts), and handed searches those files. The sentences on slot 1 I added to five team
  pages ("8 to 23% less" in Ink Melt, "4 to 25%" beside Estella) carry no comment: no `.forms` case can say them,
  so `team-pages` neither refreshes them nor says when they are old.
- **Cause:** the order of the team is only in the scenario file. The code that puts one operator first is inside
  packages/cli/src/settle.ts `caseOf`, out of reach of the other commands.
- **Suggestion:** `slot1Variant(data, scenario, also, operator)` beside rules.ts `controlledVariant`, used by settle.ts; `--slot1-variant
  <op>` on `efsim rules` (repeatable, crossed with `--controlled-variant`, `--guided` too, as the other variants are) and `slot1: <operator>` in a `.forms` case. Then the
  five pages' sentences become cases. An operator in slot 1 moves the others down a place and leaves their order. Not tried.
- **Weight:** 2
- **Files:** packages/cli/src/rules.ts (controlledVariant), packages/cli/src/commands/rules.ts, packages/cli/src/forms.ts, packages/cli/src/settle.ts, tests/rules-cli.test.ts, docs/design/rules.md
- **Why it helps:** the question is part of every new team since this round, and the answers would stay true on the pages.

## 2. Half of what `--settle` searches is slot 1, and it turned no answer

- **What happened:** twelve runs (six teams, both players) took 269 minutes of one thread, 10 to 38 each. 45 of their 93 quick
  searches were for somebody else in slot 1. None beat the same search's best pair in the given order by the margin: the largest gain was 5.5% ± 0.5 at 0.3 s,
  where 10% is asked (Akekuri in slot 1, Mimino's team), and with a whole search that pair ended 3.7% behind the page's list.
- **Cause:** settle.ts `differ` leaves out only an operator with whom nothing at all changes. One who changes a little gets the same
  six searches from the simple lists as one who decides the team (Laevatain in Ink Melt, where any other costs 8 to 23%). All six teams came in an order
  somebody had thought about; a new team may not, and there the stage is needed.
- **Suggestion:** measure a cheaper second stage: play the list just found for the controlled operator with each other in slot 1 (seconds),
  and search only those who lose less than some bound with it. The bound is what has to be measured: a list exaggerates the loss, for it was made for
  one order. Beside Estella at 0.3 s the page's list loses 15.3% with Si in slot 1, lists searched for each 4.0%; Akekuri controlled and in slot 1 in
  Mimino's team loses 12.7% with the page's list and 3.7% after a whole search. The logs of the twelve runs have the searched side of the comparison; the
  sixteen pairs of round 158's grid have it for every order. If no bound under about 20% keeps the right ones, leave it as it is and say so in rules.md.
- **Weight:** 3
- **Files:** packages/cli/src/settle.ts (differ, settle), tests/settle.test.ts, docs/design/rules.md
- **Why it helps:** up to 20 minutes a run, on a command each new team begins with.

## 3. Changing one operator's weapon is an edit of up to a dozen files by hand

- **What happened:** eleven builds changed; the commit has 20 files. 17 roster entries only name a file (`from`), and five of
  the eleven named a build file that a kit's own example and its snapshot use too: changing it there would have moved those, so I
  copied each build into the roster. Ardelia's one skill level was then in ten scenarios, `-zero` ones included, and in the prose
  of two descriptions. I did it with regular expressions over JSON (scratch/wield.ts); tests/examples.test.ts names an older copy only after the fact.
- **Cause:** a scenario holds whole copies of its team's builds, and nothing writes the copies again from the roster. `kit-edit.ts` edits one file, and a kit.
- **Suggestion:** `node scripts/roster.ts set <operator> weapon=<id>[:<levels>]` (gear pieces the same way): it
  writes the entry (a `from` that a kit example uses becomes a `build`), then every team scenario tests/examples.test.ts holds to the
  roster, its `-zero` too, and prints the descriptions that name the old weapon and the pages now behind. It refuses a weapon the owner doesn't have or somebody else
  wears, as tests/slot.test.ts does. The rule of which files count stays in one place that the test imports. Not tried.
- **Weight:** 2
- **Files:** scripts/roster.ts (new), examples/roster.json, tests/examples.test.ts, tests/slot.test.ts, packages/cli/src/slot.ts (readRoster), docs/design/rules.md
- **Why it helps:** the owner names weapons and gear one at a time, and each time the same copies have to follow.

## What worked well

- `rules <scenario>:<rules> <scenario>:<rules>` on fresh seeds: two teams or two orders paired in seconds, which decided every row.
- `with-lock --each --at HEAD`: the code could be mended (3542caf8) while the searches went on at the old one.
- `team-pages` lists the numbers whose words may no longer fit: Pogranichnik's change of sign was found by it.
- tests/examples.test.ts on the roster: no scenario kept an old weapon.

## Outcome (round 160)

- 1 (Nothing plays a list with somebody else in slot 1): done (568ad0b7, 6832f163): `--slot1-variant`, `slot1:` in a `.forms` case, and one function (rules.ts `putInSlot1`) that settle.ts uses too. The five pages' sentences are cases; one was wrong: beside Typhoeus Kay in slot 1 costs 5.1% for the casual player, by the order of combos lit together.
- 2 (Half of what `--settle` searches is slot 1, and it turned no answer): measured, no code (1fd7f799): all 45 searches against the first list's loss with the same operator in slot 1. Pairs a search shows close lose up to 16.4% with it, pairs far behind from 13.7%, so no bound tells them apart; from 17% it would save 6 of the 45, all in Ink Melt (rules.md "Who is controlled, and who is in slot 1").
- 3 (Changing one operator's weapon is an edit of up to a dozen files by hand): done (ec524f9c): `node scripts/roster.ts set <operator> weapon=<weapon> gear.<n>=<piece>`. No `:<levels>`: a test holds the levels to what the owner has, so they come from examples/owned-weapons.json. Ardelia's weapon and Si's armour set away and back left the tree unchanged.
