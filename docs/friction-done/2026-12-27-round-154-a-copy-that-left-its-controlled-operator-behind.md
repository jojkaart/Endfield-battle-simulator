# Friction: round 154, a copy that left its controlled operator behind (2026-12-27)

Task: `efsim slot` over the three slots of Estella's team, `efsim gear-loop` for her team and Ink Melt, both pages rewritten. Branch
worktree-agent-a86207f67f14c085a, merged at c0cb9afa. Three points, the most costly first.

## 1. Nothing asks who should be controlled, nor whether a piece pays in the page's other teams

- **What happened:** the same list with Si controlled deals 7.7% more than with Estella (casual), more than any search or piece of gear
  gave that team. I asked it by chance, after the sweeps, so all six of them stand on the weaker choice: Laevatain's +8.7% in
  Arcane's slot is 1 to 2% with Si controlled, and the page had to say so in an extra sentence. In the same way `gear-loop` found Laevatain a set that
  is +2.4 to +4.1% in Ink Melt and −5 to −12% with any of the three operators who deal more in Wulfgard's place; Estella's gauntlets,
  +4%, bring nothing once Rossi or Last Rite is in her team. Both turned up only because I replayed the advice by hand.
- **Cause:** `efsim slot` keeps the scenario's controlled operator, and tries others only where the slot is the controlled one's
  (packages/cli/src/slot.ts, `chosenLater`). gearparts.ts takes the new gear apart for the one scenario it was given.
- **Suggestion:** two closing tables, no search. (a) `slot` ends with the row it began with and every row ahead of it or too close to tell,
  each under every controlled operator, and says where another one than the scenario's is better by more than the margin. Tried
  with what there is: `efsim rules <scenario> <list> --controlled-variant Si --controlled-variant Akekuri --controlled-variant Arcane
  --seeds 64` takes 6 s a row. Better still before the first search, for the given list alone. (b) `gear-loop --also <scenario>:<rules>`,
  repeatable: the pieces table once more in that team, for whoever of it wears the piece. Tried by hand only: `efsim rules
  <other scenario> --forms <file>:<cases>` with the `build:` lines the loop prints.
- **Weight:** 2
- **Files:** packages/cli/src/slot.ts (verdictLines, chosenLater), packages/cli/src/commands/slot.ts,
  packages/cli/src/gearparts.ts, packages/cli/src/commands/gear-loop.ts, docs/design/rules.md, docs/design/gear.md
- **Why it helps:** a sweep is over an hour of one thread; seconds before it say whether it asks about the right fight. And advice to farm is
  days of a player's time.

## 2. In a `.forms` file `= <case>` leaves the case's controlled operator and gear behind, without a word

- **What happened:** I wrote the case `list.si` (`= list`, `controlled: Si`) and seven gear cases `= list.si` with only their `build:`
  lines, the same for the fast list. All 14 played with Estella controlled and were compared with Si's row: the gauntlets came out at
  −3.3% instead of +4.1%. The fill took them; its printout said only that they had moved from my placeholders. I noticed because a run by hand had
  given +4.2% before, and filled again.
- **Cause:** `=` takes the list and only that, as docs/design/rules.md "Many lists in one file" says. That is right for a list
  in another team, and nobody reads it again who has just written `= list.si` with that case in mind.
- **Suggestion:** where the copied case has a `controlled:`, `without:` or `build:` of its own (or another `@scenario`) that the copy doesn't
  give, `efsim rules --forms` and team-pages.ts print one line to stderr: "list.si.gauntlets takes list.si's list, not its
  controlled: Si". A case that means it repeats the line with its own value, and is quiet. Tried as a scratch script over `parseForms`:
  the five pages' files as they are now have 264 cases and none would be named; Estella's as it was has the 14 and no other.
- **Weight:** 1
- **Files:** packages/cli/src/forms.ts (parseForms), packages/cli/src/commands/rules.ts, scripts/team-pages.ts, tests/forms.test.ts
- **Why it helps:** the numbers of a page are never typed by hand so that they can't be wrong. Here they were, with a sign that would have
  turned the advice.

## 3. `with-lock --each` has room for one slot sweep, and its message names the wrong time

- **What happened:** a sweep over the whole roster ran 63 to 91 minutes (3785 to 5466 s, five of them). Three calls of `--each` with a second
  sweep, or lines behind one, ended `partial`, each with a reason that looked wrong: "line 2 no longer fits in 110 min (line 2 expected ~13 min)",
  after 70 minutes. I wrote job files for the lines left, twice. The sweep's own line was no better a guide: "at most 76 min left", then
  144, 169 and 135, of a run that took 70 in all.
- **Cause:** lock-each.ts goes by the longer of the label's recorded median and this file's longest line so far, and prints the
  median, though the other one decided. The median itself is that of every `efsim slot` (jobLabel, scripts/lockqueue.ts), one operator asked again
  and the whole roster alike. slot.ts multiplies the mean of the searches done by all that could still come.
- **Suggestion:** the message prints the number that decided, "a line of this file took 70 min", and says before the first line how many
  of them fit. `slot` lines on whole rosters go into the docs as one a call and lane, about 75 min each. The label tells a sweep with
  `--with` from one without. None of it tried.
- **Weight:** 1
- **Files:** scripts/lock-each.ts, scripts/lockqueue.ts (jobLabel), tests/testlock-hold.test.ts, docs/design/rules.md
- **Why it helps:** whoever plans a round of sweeps sees at once that six of them are six calls, and not a lane that stands idle for the rest.

## What worked well

- `efsim slot --lists` and its taking up where it stopped; every operator's scenario and list kept in `--out`, ready for a search of its own.
- `gear-loop`'s last table, each piece alone, with the `build:` lines for a page's `.forms`: the farming tables are those lines.
- `team-pages`' printout after a fill, once more: every sentence to read again was in it.

## Outcome (round 155)

- 1 (Nothing asks who should be controlled, nor whether a piece pays in the page's other teams): done (ca379ce8): `slot` says it of the given list before its first search, and of the rows not behind at its end, as a line and not a table; `gear-loop --in <scenario>:<rules>` (`--also` is its second start). Asked again of Estella's team in fights of 60 s, the first line names Si, +7.9%.
- 2 (In a `.forms` file `= <case>` leaves the case's controlled operator and gear behind, without a word): done (1e82d048): refused, not noted, since the note would stand in the printout that was read past; another `@scenario` stays allowed: a list in another team is what `=` is for.
- 3 (`with-lock --each` has room for one slot sweep, and its message names the wrong time): done (9f2bcbf8): the time that decided, how many lines one lane has time for, `efsim slot --with` with a history of its own, a sentence in rules.md. `slot`'s own "at most n min left" is as it was.
