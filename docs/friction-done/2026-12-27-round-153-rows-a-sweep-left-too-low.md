# Friction: round 153, rows a sweep left too low (2026-12-27)

Task: who fits the slots beside Typhoeus: ten `efsim slot` sweeps and some thirty searches of their own. Branch
worktree-agent-afdc700361a98fc43, merged at 667fd904. Two points, the most costly first, held against main after round 155.

## 1. `efsim slot` stops searching a row that is over 10% behind, and some stand there only for want of that search

- **What happened:** Si in Arcane's slot ended 15.3% behind at 0.3 s: "behind Arcane". A search from the simple lists, by hand, brought
  7.4%: "can't tell". I gave ten rows such a search, about 20 minutes each, 3.2 hours in all. For nine of them the sweep hadn't (Si in
  Kay's and Arcane's slots for both players; Gilberta three times, Rossi and Ardelia once each). Si gained 3.7, 7.6, 4.9 and 8.9%; the
  other five 2.3, 0.5 and 0.2% and twice nothing. Then I put the better rows into the pages' tables with a script, for a finished
  sweep takes no new list: another `--lists` is another question, a new folder and every search again.
- **Cause:** packages/cli/src/slot.ts `slotTable` gives the passes `simple` and `walk` only to rows within `REACH` (0.1) of the operator
  as they are, judged after two searches from lists made for others. The report names the rows it left ("Searched twice, not four
  times"), not that a row 10 to 20% behind may be one of them.
- **Suggestion:** `--reach <percent>` (default 10), left out of `openFolder`'s question, so that the same command with `--reach 20` goes
  on in a finished folder: only the rows between get their two searches, and the table comes out whole. The line on the rows searched
  twice names that command for those 10 to 20% behind. The default stays: in the Kay team up to five rows a sweep stand there, an hour
  or more. Not tried.
- **Weight:** 2
- **Files:** packages/cli/src/slot.ts (REACH, slotTable, openFolder), packages/cli/src/commands/slot.ts, tests/slot.test.ts, docs/design/rules.md
- **Why it helps:** the wrong answer reads like the right one, a row "behind" with a small ±, and it stood on its way to a team page.

## 2. The minutes `slot` says are left were two to three and a half times too many for a whole roster

- **What happened:** six sweeps of 27 rows said 217 to 365 minutes left at their highest and took 80 to 106. I took a full sweep for one
  that can't end inside the 2 h limit, and planned the Perlica team's four with eleven stand-ins instead of 25. Those said 74 to 101
  at their highest and took 47 to 61.
- **Cause:** slot.ts `slotTable` counts all four passes for every row until the third begins, and only then the rows within `REACH`:
  the two dear ones were counted for 27 rows where one or two got them.
- **Suggestion:** from the first pass on count the third and fourth only for the rows within `REACH` of the operator as they are by now
  (the first row searched, so known from the start), and those without a list yet; and say "about", not "at most". Not tried.
- **Weight:** 1
- **Files:** packages/cli/src/slot.ts (slotTable, COST)
- **Why it helps:** the number decides what is swept at all.

## What round 155 already covers

- **A whole search from a list, or from nothing, with a luck** (the second point of my hand-back) needs no script any more: `efsim rules
  <scenario> [<rules>] --guided --luck <n> --player <p> --out <file>`. Tried on Si in Kay's slot without a list, `--luck 1`, one round: it
  searched and wrote its list, which `judge-lists.ts` reads like any rules file. Several lucks at once take a rules file; without
  one, a call for each. Only the best one's list is written, which is enough. Nothing left to do.
- **`slot` tells where a list deals more with another controlled**: I asked that by hand for the two teams with Si (nobody but Typhoeus).
  It wasn't in the slot I swept with.
- **`with-lock --each` names the time that decided, and how many lines have time**: three of my six batches ended `partial`, and I copied the
  lines left into a new file each time. `--from <n>` was there already; I didn't use it.

## What worked well

- `efsim slot`'s folder has every row's scenario, -zero companion and lists, so each search of its own began from a file that was there.
- `scripts/team-pages.ts` played only the changed cases: a list exchanged on a page cost seconds.
- `judge-lists.ts` showed the finalists under other players, which is how a list that only holds at exactly 0.3 s was seen.

## Outcome (round 157)

- 1 (`efsim slot` stops searching a row that is over 10% behind, and some stand there only for want of that search): done (92544fc7): `--reach <percent>`, not part of the folder's question, and the report names the command for the rows up to 20% behind. Used on 42 rows in the same round: five gained 3 to 6 points, all at 0.3 s, and no recommendation turned (rules.md "Who fits this slot").
- 2 (The minutes `slot` says are left were two to three and a half times too many for a whole roster): done (f4697166): the third and fourth search are counted for the rows close by now, and for the same share of those without a list yet; "about". The round's seven sweeps, of two to twelve rows each, said 0.9 to 1.9 times what they took.
