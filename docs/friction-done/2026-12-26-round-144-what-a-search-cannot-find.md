# Round 144: what a search can't find (2026-12-26)

Task: the Typhoeus teams' rule lists and gear searched again. Branch: worktree-agent-a6a1a8045ae11b6b0, base f7dbfea6,
merged at 747d4e05.

Two points, by what they cost.

## 1. The guided search stops 1 to 2.5% short of lists that two small changes by hand lead to

- **What happened:** six searches from the finished fast lists (26 minutes) found nothing beside Kay and +1.9% beside
  Perlica, eight from nothing ended 2 to 8% short. Forms by hand, then four more searches (20 minutes
  and 43 in the queue), gave +2.5 and +2.9%. I took the new order of the rules for the reason and wrote so into the docs. It
  is not: another order alone gives 0.0% ± 0.2.
- **Cause**, taken apart in scripts/probes/planning/found-round-144/ (128 seeds, a minute each):
  - **No edit takes a movement apart.** "Liino's ultimate, then Kay's" has to become two rules, Kay's on her icon while Liino
    sings. ruleedits.ts `listEdits` can put two ultimates together, not the way back; ruleproposals.ts `nearbyEdits` moves
    a rule, changes a condition or adds a press. The split gives +1.1% ± 0.2 at once and costs 8 points of complexity, so at
    `COMPLEXITY_PRICE` (0.2% a point) it would be refused alone as well; the searches after it gained the rest.
  - **Two changes that lose alone are never tried together.** Beside Perlica, from where the search stopped: Typhoeus's
    ultimate by Liino's song instead of Electrification −0.5%, Liino's ultimate without waiting −4.9%, both +0.7% ± 0.2.
    guided.ts merges only edits that each gain something.
- **Suggestion:**
  1. an edit "taken apart": for a rule of two presses or more, its last one a rule of its own right after it, on its own icon (or the
     rule's condition, for a battle skill) while a visible state lasts that the press before gives (policy.ts
     `visibleBuffs`); it is judged with one "plainer" edit beside it too, so that the points can come back;
  2. in the last round's walk, pairs of two losing edits: one that changes an ultimate's condition with one that
     changes another ultimate's, a few hundred on few seeds, screened as the walk screens its thousand.
  Neither tried. The two .forms files are the test: from the old lists the search should reach `split` and `T-song-L-at-once`.
  Then guided-ab.ts over the other teams' fast lists, for one search is mostly chance; without a gain there, leave it out again.
- **Files:** packages/engine/src/planning/ruleedits.ts, packages/engine/src/planning/ruleproposals.ts,
  packages/cli/src/guided.ts, tests/rule-searches.test.ts
- **Weight:** 4
- **Why it helps:** it comes before the other fast lists are searched again (roadmap step 7); by hand it takes someone who
  knows the team. The risk is time: pairs lengthen each walk.
- **Closed by round 147 A**: built, measured and taken out. It reaches `T-song-L-at-once` with every luck, `split` with none, and
  gives +0.11 ± 0.07% over 40 searches from other teams' lists for 24% more CPU
  ([diff](../tried/2026-12-27-guided-two-steps.diff)).

## 2. The gear loop ends with a whole loadout, and "which piece should I farm?" is work by hand

- **What happened:** the owner's question was which single changes pay. `gear-loop` answered in two minutes with six pieces
  changed at once, +4.6%. The table took a script that wrote 50-odd scenario files and another that paired them.
  It turned the advice round: Arcane's three new pieces do no more than one of them, and one of Typhoeus's
  two is worth nothing alone.
- **Cause:** the shortlists give each set build as played on 6 to 16 seeds, without an error, and nothing takes the end
  loadout apart. That a `.forms` file takes `build:` lines, which does it without a scenario file, is one row of a table in
  docs/design/rules.md; docs/design/gear.md doesn't mention it, and I found it when the files were written.
- **Suggestion:** after its last line `gear-loop` plays the end loadout taken apart: each operator's change alone, and each
  changed piece alone, paired with the given gear on fresh seeds with the ±, and prints them as a table and as `.forms` cases
  (`build: Typhoeus.gear.0.id=…`) for a page. With the ± there, the backlog's point 1 (what the seeds could have
  missed) has its number. The `.forms` cases were tried, they are on both Typhoeus pages; the printing wasn't.
- **Files:** packages/cli/src/gearloop.ts, docs/design/gear.md, tests/rule-searches.test.ts
- **Weight:** 2
- **Why it helps:** Estella's team and Ink Melt get the same question next (roadmap step 6). About 12 cases of 128 seeds, one
  to two minutes.

Closed by round 147 A: `gear-loop` ends with the loadout taken apart, a table and `.forms` cases (packages/cli/src/gearparts.ts).

## What worked well

- `rules --forms`: any thought about a list has its paired answer in a minute, without a lock. It is also how the wrong
  reason in point 1 came out, after I had written it down; it should have been asked before.
- `guided-ab.ts --out`: a row as each search ends, so stopped batches lost nothing.
- The page fill naming each changed rule: the old words were easy to find.

## Outcome (round 152)

- 1 (The guided search stops 1 to 2.5% short of lists that two small changes by hand lead to): dropped by round 147 A: built, measured and taken out, the numbers under it
- 2 (The gear loop ends with a whole loadout, and "which piece should I farm?" is work by hand): done by round 147 A (packages/cli/src/gearparts.ts)
