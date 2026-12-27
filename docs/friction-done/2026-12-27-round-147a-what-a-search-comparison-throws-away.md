# Friction: round 147 A, what a comparison of searches throws away

Task: two steps at once in the guided search, measured by whole searches at both commits and taken out; three small points
on the gear loop and written lists, which went smoothly. Point 1's comparison was 92 searches, 17,500 s of CPU and some four hours
with the queue. Two points, both about `scripts/probes/planning/guided-ab.ts`.

## 1. A stage added at a search's end is compared by searching everything twice

- **What happened:** the new round came after the last one of the old search, so both sides played the same search up to
  there. In 37 of 40 pairs they ended the same to the last press. The base's 46 searches took 7,520 s, and each
  said only what the tree's own search had known before its last round. I saw it after the first 24 pairs, and ran both
  sides of the next 16 all the same, for the base's CPU seconds and because the rows don't have the list there.
- **Cause:** a row of guided-ab.ts keeps the final list, its fights and the whole CPU. It has the end of the quick search
  as well (`quick`, where a walk goes on from), but no other stage's.
- **Suggestion:** where a change only adds a stage at the end, the row also keeps the list and the CPU from before that stage,
  as it does for `quick`, and `--read` pairs a file with itself: before against after. One side to search, and the CPU
  the stage adds comes from the same run. The header says when it holds: nothing before the stage may differ, which one or two
  searches at the base check. Not tried.
- **Weight:** 2
- **Files:** scripts/probes/planning/guided-ab.ts, packages/cli/src/guided.ts (`GuidedResult`)
- **Why it helps:** over two fifths of the CPU of such a comparison, or twice the searches for the same time: 24 pairs decided nothing
  here. It doesn't help a change to what every round tries.

Closed by round 152, 63ec265b: `--before`, for a stage whose rounds the search marks (`GuidedRound.trial`).

## 2. A better list found by a comparison has no way out of its rows

- **What happened:** 40 searches from finished lists found eight better ones, one by 10.6%. `--read` compares the two sides and prints
  each one's gain, not which lists are worth keeping. It took three scratch scripts: one that writes the rows' lists and a
  `.forms` file per team, one for the pairs that ended apart, one that writes the kept lists with their numbers as the description.
  The first two were written while the searches ran; the third, and playing all 18 files twice (before and after the merge of
  main), came on top.
- **Cause:** the rows hold each final list, but guided-ab.ts only reads them for its table. The `.forms` files have to be made with
  the right player and today's list beside, and the team's `-stronger` one, which I added by hand for three.
- **Suggestion:** `guided-ab.ts --found <rows>… [--write <folder>]`: every different final list against the list it began with and that
  one's `-stronger`, by the row's player, on fresh seeds (200 took under a minute a team), with the example checks; a list that is
  better beyond twice its error is written to the folder through rules.ts `writeRuleList`, its description
  the "Found by …" sentence with the numbers. My scripts did this, but are scratch and go with the worktree.
- **Weight:** 1
- **Files:** scripts/probes/planning/guided-ab.ts, packages/cli/src/rules.ts (`writeRuleList`)
- **Why it helps:** roadmap step 6 searches the fast lists again with several lucks, which is this command's rows, and what
  it is after is exactly these lists.

Closed by round 152, 22ccd2e4: as suggested; the first of the 200 seeds is another one than any search's.

## Outcome (round 152)

- 1 (A stage added at a search's end is compared by searching everything twice): done (63ec265b): `guided-ab.ts --before`, one side searched
- 2 (A better list found by a comparison has no way out of its rows): done (22ccd2e4): `guided-ab.ts --found … [--write <folder>]`
