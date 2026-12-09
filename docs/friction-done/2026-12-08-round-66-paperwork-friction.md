# Round 66, agent P: the paperwork (2026-12-08)

Task: friction round 66's paperwork agent (docs/friction/README.md step 5), on main at 174b7ec after the five agents'
merges, base 62742bc. The work: the backlog after round 66, the outcomes of nine processed reports, the round summary,
the move to docs/friction-done/, the journal entry, the roadmap's friction line, and the final snapshots:update and
premerge. Commits 3975932, 12ba253, 8a49858 and e30596d. The whole run took about an hour, most of it reading and
editing drafts. Step 5's new tools (`summary`'s whole draft, `move-links`, `runstate wait`) worked.

## 1. `outcomes` cuts a From parenthesis at its first inner `)`

- **What happened:** two of the new backlog's From lines named a sub-part by its letter, as the reports do:
  "point 1 (the part carried: (a), the friction README's line …)" and "point 3 (the part carried: option (c), a test
  registering itself …)". `friction.ts outcomes` drafted them as "done (fea4598) but the part carried: (a (carried:
  …)" and "… option (c (carried: …)". I reworded both From lines without inner parentheses ("its part a", "its option
  c") and ran outcomes again. It cost one extra outcomes run and a reread of every drafted line, looking for other
  cuts.
- **Cause:** scripts/friction.ts `carriedFrom` (the loop over a backlog's From lines, about line 169) matches a
  number and its parenthesis with `/(\d+)(?:\s*\(([^)]*)\))?|\([^)]*\)/g`. `[^)]*` stops at the first `)`, so a
  nested parenthesis ends the part early. `fromFlags`, the stderr check that `carry` runs, doesn't flag this shape.
  It also runs only on the points `carry` carries, not on the new points the paperwork writes by hand, which is
  where these were.
- **Suggestion:**
  - Match a balanced parenthesis: scan for the matching `)` by depth instead of using `[^)]*`. The same fix applies to
    the skipped `\([^)]*\)` branch.
  - Until then, have `fromFlags` flag a From parenthesis that holds a `(`.
  - Add `node scripts/friction.ts check-from <backlog.md>`: fromFlags over every point of a finished backlog, the
    hand-written ones included, so it runs before outcomes. Or have `outcomes --backlog` print the flags itself.
  - A test: a From entry "point 1 (the part carried: (a), x)" yields the part "the part carried: (a), x".
- **Files:** scripts/friction.ts (carriedFrom's regex, fromFlags, the outcomes entry), tests/friction.test.ts
- **Why it helps:** reports name sub-parts as (a), (b) and (c) all the time, so the next carried part will hit this.
  A cut part gives an outcome line that reads wrong but looks like a draft, so it can pass unnoticed.

## 2. The drafts credit a branch's journal commit and its merge of main to a point

- **What happened:** `outcomes` and `summary` both listed two extra commits under the round-65-speed report point 3:
  587a97d ("Round 66 D: Speed, round 66 in rules.md; the journal; CLAUDE.md proposals") and 0a412e8 ("Merge main into
  round 66 D (agents A, B and E's merges)"). Both drafts also listed 587a97d under the round-65-unaided point 2. Each
  outcome's draft text grew by those subjects, and I checked both commits with `git show --stat` to decide.
- **Cause:**
  - `isPaperwork` (about line 261) counts a commit as paperwork only when every file it changed is under
    PAPERWORK_PATH (docs/for-the-lead/, the journal, the roadmap, docs/friction*/). D's commit also added a section to
    docs/design/rules.md, so it counts as work.
  - A `Merge main into …` commit on an agent's branch has a message that names points (its body quotes the merged
    branches), and commitRowsNaming reads every message in the range. The `--agents` merge handling treats a merge
    of main as naming nobody, but its message's point mentions are still counted.
- **Suggestion:**
  - In commitRowsNaming, skip every merge commit (two parents) when collecting point mentions. A merge's work is in
    its parents' commits, which are already in the range.
  - Count a commit as paperwork when its files are PAPERWORK_PATH plus docs/design/ only, and the point already has a
    code commit. Docs-only commits stay listed where they are the point's only work, as today.
  - Tests: a merge-of-main commit naming a point adds no row; a journal plus design-doc commit beside a code commit
    is left out.
- **Files:** scripts/friction.ts (commitRowsNaming, isPaperwork, PAPERWORK_PATH), tests/friction.test.ts
- **Why it helps:** the drafts list a point's work commits only. Today the paperwork agent has to check each odd
  commit's files by hand, and the summary's "What changed" has to be hand-pruned the same way.

## 3. `summary` leaves "The lead's merge tests" as a placeholder nobody fills

- **What happened:** the "How behaviour was checked" draft ends with "- The lead's merge tests: (n of n files)"
  (summaryDraft, about line 458). The brief didn't give that number, and the paperwork agent has no record of it, so
  I deleted the line. The summary therefore says nothing about the merge tests, though the lead did run them.
- **Cause:** the README's step 5 lists the agents' final checks for the brief to carry, but not the lead's merge-tests
  result. The draft asks for a number that nothing in the paperwork's inputs holds.
- **Suggestion:** pick one of these:
  - add a line to step 5's brief contents: "the lead's `npm run merge -- --tests` result (n of n files, or not run)",
    and have the summary fill it from a `--merge-tests "<text>"` option;
  - or have summaryDraft read the last `EFSIM-DONE merge-tests` result from runstate's records, if a merge-tests run
    in this checkout is recorded;
  - or drop the line from the draft when nothing supplies it.
- **Files:** scripts/friction.ts (summaryDraft), docs/friction/README.md (step 5's brief contents)
- **Why it helps:** the summary's checks section is complete without the paperwork agent guessing or quietly dropping
  a line.

## 4. The backlog's header and the summary's counts are written by hand from the same rows

- **What happened:** the new backlog's opening paragraph sums up what each of the five agents did. The summary's
  "Reports read" paragraph counts the points by outcome kind ("37 done, five in part, one already so …"). I wrote both
  by hand from the outcomes. My first count said 39 done, which made the total 47 of 45, and I had to recount.
- **Cause:** `outcomes` prints the skeleton without a tally. `carry` prints no header. `summary` has the per-agent
  rows but doesn't give a one-line digest per agent that the backlog's header could reuse.
- **Suggestion:**
  - `outcomes` ends with a stderr tally by kind: done, done but (part carried), carried, and blank (to fill: already
    so, dropped, docs).
  - `summary --backlog` drafts the backlog's "Task:" paragraph: one line per agent built from its "What changed"
    subjects, for the paperwork to shorten.
- **Files:** scripts/friction.ts (the outcomes entry, summaryDraft)
- **Why it helps:** saves about ten minutes per round, and removes a count that is easy to get wrong.

## What worked well

- `friction.ts summary`'s whole draft: the "Common causes" list as "the <slug> point n: <title>" made grouping all 45
  points a sorting job, and "What changed" needed only wording.
- `friction.ts move-links` named the one link the move breaks before the `git mv`, so the move's commit passed
  check-links the first time.
- `runstate.ts wait … --limit 9.5` gave a sub-agent a reliable way to wait for snapshots:update and premerge. Both
  ended inside one call each, reusing earlier passes.
- `premerge --preflight` and snapshots:update's built-in preflight confirmed the tree was ready before anything
  queued.

## Outcome (round 68)

- 1 (`outcomes` cuts a From parenthesis at its first inner `)`): done (85f28d5): agent E: `outcomes` reads a From parenthesis to its balancing `)`, and `outcomes --backlog` prints the From flags over every point of the new backlog.
- 2 (The drafts credit a branch's journal commit and its merge of main to a point): done (51b8379): agent E: a merge names no point, and a journal commit with design docs alone is left out of a point a code commit names (a journal commit that also changes docs/open-problems.md is still credited: round 68's 9078f79 and 8b6aa55, taken out of these outcomes by hand).
- 3 (`summary` leaves "The lead's merge tests" as a placeholder nobody fills): done (a8da3e6): agent E: `summary --merge-tests "<text>"` puts the brief's merge tests line in; without it the line is left out.
- 4 (The backlog's header and the summary's counts are written by hand from the same rows): done (482dd9c): agent E: `outcomes` ends with the drafts' tally by kind, and `summary --backlog` drafts the new backlog's Task paragraph.
