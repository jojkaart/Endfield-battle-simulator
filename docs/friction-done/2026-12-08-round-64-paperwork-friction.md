# Round 64 friction, agent E: the paperwork (2026-12-08)

Task: friction round 64's paperwork, the first round in which a fresh agent did it after the four branches had merged
(docs/friction/README.md step 5). The work was the carry, the outcomes, the summary, the reports' move, the journal and
roadmap, then the final snapshots:update and premerge. Branch worktree-agent-a3e7fe8fa23022605, base 81f32e6. The
whole job took about an hour, two thirds of it waiting on the lock. Nothing in it went wrong; the points below are
what cost reading or re-checking.

## 1. "How behaviour was checked" had to be pieced together from four places

- **What happened:** the summary's "How behaviour was checked" section says, per agent, that its snapshots:update
  left the verdicts unchanged and its premerge passed. The brief gave each agent's done and carried points, but not
  how it checked them. So I read:
  - A's and C's journal entries;
  - grep hits on "identity", "premerge" and "snapshots" in all four round-64 reports.

  B and D wrote no journal entries, so their checks came only from their reports' "What worked well". The section
  ended up citing "B's, C's and D's reports" in general terms, not a run's result.
- **Cause:** an agent's hand-back has no fixed field for its final checks. Step 5 lists what the brief contains (the
  reports, the branches with letters, what each carried, the base) but not the checks, and no tool asks for them.
- **Suggestion:** two changes.
  - docs/friction/README.md step 5: the brief also carries each agent's final checks, one line each (its
    snapshots:update line, its premerge result and time, any identity verdict).
  - The lead's hand-back request (step 1's request, or the round brief's "Hand back" section) asks each agent for
    that line.

  `friction.ts summary` could print a "How behaviour was checked" skeleton with a line per `--agents` letter for the
  paperwork agent to fill in.
- **Files:** docs/friction/README.md (step 5's brief contents, the request), scripts/friction.ts (summary's skeleton),
  tests/friction.test.ts
- **Why it helps:** the section becomes a copy of what the agents already ran, not a search through their reports.
  It also states who checked what when an agent wrote no journal entry.

## 2. The reports' move breaks the roadmap's link, so steps 3 and 4 can't be separate commits

- **What happened:** I committed the new backlog first. Then I git mv'd the eight reports and ran check-links, which
  failed: docs/roadmap.md's friction line links docs/friction/2026-12-08-backlog-after-round-62.md, and that file had
  just moved. Step 5's order puts the roadmap last, and the brief asks for a commit per step. I folded the roadmap's
  friction line into the move commit so that every commit passes check-links. Round 62's paperwork must have met the
  same thing (the roadmap always links the open backlog).
- **Cause:** the old backlog always moves in the same round that the roadmap stops linking it. The README lists the
  roadmap as its own later step.
- **Suggestion:** two changes.
  - Step 5 says the move commit also updates the roadmap's friction line to the new backlog, since the move breaks
    the old link.
  - `friction.ts outcomes` (or a `move` subcommand) prints the doc links that point at the reports about to move,
    found with check-links' resolver, before any git mv.
- **Files:** docs/friction/README.md (step 5), scripts/friction.ts, scripts/check-links.ts (its resolver, read only)
- **Why it helps:** a step's commit passes the checks the first time, and the paperwork agent isn't left wondering
  whether merging two steps breaks "a commit per step".

## 3. The brief named a docs/friction-done/README.md entry that doesn't exist

- **What happened:** the brief's step 3 asked for "docs/friction-done/README.md's entry". The README holds only a
  paragraph explaining the folder, and its only commit is abddb8b. No round has ever added an entry. I checked its
  git log to make sure I wasn't missing a convention, left it alone, and said so in the hand-back.
- **Cause:** the README's step 2 says a round "leaves a summary there", which reads as if something is added to the
  folder's index. Nothing in step 5 says which files the paperwork writes.
- **Suggestion:** step 5 ends with the list of files the paperwork writes: the new backlog, the moved reports'
  outcomes, the summary, the journal entry and its rebuilds, and the roadmap line. It adds that the friction-done
  README is never edited and the summaries are found by name. The lead's brief template copies that list.
- **Files:** docs/friction/README.md (step 5), docs/friction-done/README.md (one sentence: no per-round entries)
- **Why it helps:** the brief can't ask for an output that doesn't exist, and the paperwork agent doesn't spend time
  on a history check.

## 4. The journal can't record the final premerge it promises

- **What happened:** the journal entry's "Checks" line should give the final snapshots:update and premerge results.
  But premerge has to pass at the final commit, and the journal is part of that commit. I wrote the snapshots result
  and "premerge runs at the commit of this entry", committed, then ran premerge (1712 s). Round 62's paperwork
  journal says "premerge passed (1669 s)", which can only be true if it was written before or after the run it
  names.
- **Cause:** step 5's order (journal, then the final snapshots and premerge) and the rule that premerge passes at
  the hand-back commit can't both hold for the premerge line.
- **Suggestion:** step 5 says the journal records the final snapshots:update and leaves premerge to the hand-back,
  which the lead quotes in the merge commit if wanted. The README's journal guidance (CLAUDE.md "Journal and
  roadmap") needs no change.
- **Files:** docs/friction/README.md (step 5)
- **Why it helps:** the paperwork agent doesn't make a second commit after premerge, and the journal never claims a
  run that hadn't happened yet.

## 5. The common causes are hand-written from all of the round's points

- **What happened:** `friction.ts summary` drafted "What changed" almost ready to paste. The "Reports read" block,
  the "What's left" list and the "Common causes" grouping were by hand. For the grouping I re-read the titles of the
  34 points across eight files (`grep '^## '`) and sorted them into five themes with their point references.
- **Cause:** summary drafts from commits only. The report titles and the new backlog's From lines are machine-readable
  but not used.
- **Suggestion:** `friction.ts summary` also prints:
  - the "Reports read" list from its arguments;
  - "What's left" from `--backlog <new backlog.md>` (each point's title and the From entries naming this round's
    reports);
  - a flat list of every point as "<slug> point n: <title>", to group into causes.

  The grouping stays the agent's judgement.
- **Files:** scripts/friction.ts (summary), tests/friction.test.ts
- **Why it helps:** the summary's mechanical half comes drafted, like "What changed". The agent spends its reading on
  the causes.

## 6. A Monitor expired during the final premerge

- **What happened:** the final premerge waited about 30 min (1712 s run, plus the queue). The Monitor I armed on
  `EFSIM-DONE premerge` hit its 30 min limit with no event, and I re-armed it after checking the log. This is the
  same as round 64 agent B's report (docs/friction/2026-12-08-round-64-lint-premerge-friction.md, the Monitor point),
  so it is listed only as another case.
- **Cause:** Monitor's ceiling is 30 min, and a premerge plus a lock wait is longer.
- **Suggestion:** as in B's report. For the paperwork in particular, step 5 could say that waiting on the
  background Bash task's own completion notice is enough for snapshots and premerge, with no Monitor.
- **Files:** docs/friction/README.md (step 5), docs/design/tests.md (the waiting rule)
- **Why it helps:** one wait per locked job instead of a re-arm.

## What worked well

- `friction.ts outcomes --agents` drafted every one of the 34 outcome lines correctly: paperwork commits left out,
  the two part-carried points written as "done (…) but … (carried: …)" from the new backlog's From parentheses.
  Only the wording needed editing.
- `friction.ts carry --lists` gave the carried point, the parked list, the Declined section and the accuracy list in
  one file to start the backlog from, and its From flags stayed silent.
- The brief's per-agent lists (done with commits, carried with what is left) meant no agent's work needed to be
  read for the outcomes.
- `premerge --preflight` passed in seconds before the long runs. snapshots:update and premerge reused earlier passes
  (145 of 337 test files), which kept the final checks to about 40 min.
- scripts/edit.ts's `<<<<<<< end` blocks appended eight outcome sections in one call.

## Outcome (round 66)

- 1 ("How behaviour was checked" had to be pieced together from four places): done (8ce9920, 23a63ed): agent E: the brief carries each agent's final checks line, and `friction.ts summary` drafts "How behaviour was checked" per agent
- 2 (The reports' move breaks the roadmap's link, so steps 3 and 4 can't be separate commits): done (8ce9920, 23a63ed): agent E: `friction.ts move-links <report.md…>` lists the links the move breaks, fixed in the move's commit
- 3 (The brief named a docs/friction-done/README.md entry that doesn't exist): done (23a63ed): agent E: the friction README lists the files the paperwork writes, and says docs/friction-done/README.md is never edited
- 4 (The journal can't record the final premerge it promises): done (23a63ed): agent E: the journal records the final snapshots:update; the final premerge's result goes in the hand-back
- 5 (The common causes are hand-written from all of the round's points): done (8ce9920): agent E: `friction.ts summary` drafts the whole summary, every point as "the <slug> point n: <title>" to group
- 6 (A Monitor expired during the final premerge): done (a2a4270): agent A: `runstate.ts wait`, called again on exit 75
