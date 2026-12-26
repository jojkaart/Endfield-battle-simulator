## 2026-12-26: Round 146: combos pressed without an icon are the log's dating

**Goal:** the logs press combos when our rules say their icon is out. Is a rule wrong, or the press dated wrong? A
simulation presses only a lit icon, so a wrong rule would cost every team combos.

**Answer:** the dating. No rule changed, no number of a team moves. 100 of 1458 presses have no lit icon:

- 51 have their opener logged just after the press: the log writes both at one moment.
- 35 come after a trigger that fell inside our cooldown. The cooldown ends where the game's does, a sharp edge, unless a
  teammate's stop lies around the combo's previous press; then that press was made up to 1.5 s before we place it.
- 8 come after the icon's 6 s, six of them by at most 0.2 s.
- 6 have nothing near, on six operators; four known, two unexplained.

The table and what stays possible: [open problems](../open-problems.md) "Time gates" 17.

**Done:** scripts/probes/timing/shut-icons.ts lists and groups the presses; cooldown-ends.ts prints the share of triggers
pressed by their time from our cooldown's end. The game's files say nothing new about the icon: one 6 s setting in native
code, and nothing that holds its clock.

**Decisions:** no reading and no patch, as data and logs point to no other rule. The lean core shuts these icons
rightly; for a watched log it needs the icon handed to it, as the old replay opens it.

**Limits:** a grace of a tenth or two at the cooldown's end can't be told from our own error there. Tower 25, fights read
per target and icons that only an enemy's attack lights are left out.
