# Round 84's paperwork (2026-12-22)

Task: friction round 84's paperwork (docs/friction/README.md step 5): the backlog, the outcomes of nineteen files, the
summary, the journal entry and the roadmap line. Branch worktree-agent-acf7a12f9623aa391, from d1a7307e, commit
51de9ee9.

## 1. A round that leaves many points untaken has its new backlog written by hand

- **What happened:** 25 of the round's 69 points were not taken, all of them in reports, none in the old backlog.
  `friction.ts carry` copies points out of a backlog only, so it gave the new backlog its lists and nothing else. I
  wrote the 20 points by hand (about 375 lines): each report's text shortened, its **Files:** turned into **Needs:**,
  its weight copied, its **From:** line typed. It was the largest single piece of the paperwork.
- **Cause:** carry was built for the usual case, a backlog's leftovers. A report's point carried whole has the same
  parts, under other field names.
- **Suggestion:** `friction.ts carry … --from-report "<report>:<n,…>"` (repeatable; several joined by `+` for one new
  point, as `size --split` joins them). It prints each point renumbered after the carried ones, its text as it is,
  **Files:** written as **Needs:**, **Weight:** kept, or `pointWeight`'s value written out where the report has none, and
  `- **From:** docs/friction-done/<report> point n.`. For joined points it prints both texts under the first title, to
  merge by hand. Without numbers, `--from-report <report> --commits <base>..HEAD` takes the points no commit of the range
  names, which `outcomes` already works out ("to fill"). Not tried: a new option.
- **Files:** scripts/friction.ts, tests/friction.test.ts, docs/friction/README.md
- **Weight:** 2
- **Why it helps:** the hand work left is the judgement: does the point still hold, and which points are one. A point's
  text also reaches the next agent whole, not as my summary of it. Risk: longer backlogs, since nothing shortens the
  copied text.

## 2. Nothing records which points the lead left out, or why

- **What happened:** the brief gave two numbers, 44 taken and 25 left, "mostly because they touch engine files round 83
  was changing", and asked me to check each unnamed point in the code. I read all 25 and grepped for each one's fix.
  One was done before the round began (the round-75-contribution point 5: round 76 had committed the scenario). At least
  six are docs or CLAUDE.md lines (the round-79-state-sharing points 1 and 4, the round-81-a-buffs-per-hit points 1 and
  4, the round-81-b-compiled-kits point 4, the round-81-c-search-speed point 3), so round 83's engine files don't
  explain them; I couldn't tell a decision from an oversight.
- **Cause:** the round's split is made with `friction.ts size --split`, which already prints "the points no agent
  takes", but the output stays in the lead's session. A point left out is never checked against the code when the
  split is made.
- **Suggestion:** the lead keeps the split's command and its "no agent takes" list, a reason a group, in a file the
  paperwork reads: `friction.ts size … --split … --record <round>` writes docs/friction/round-<n>-split.md, which the
  paperwork folds into the summary and removes. README step 2 names it beside the split. A smaller form, with no code:
  the brief pastes that list with its reasons.
- **Files:** scripts/friction.ts, tests/friction.test.ts, docs/friction/README.md
- **Why it helps:** the paperwork checks 25 points against a reason instead of guessing one, and the lead sees docs-only
  points left out while there is still an agent to give them to.

## 3. The final-checks line was missing again, though the tools hold most of it

- **What happened:** README step 5 says the brief carries each agent's final checks. It had none, as in round 73, and
  the worktrees were gone. I looked through four journal entries, four reports, the merge commits and the lead's scratch
  folder before I found premerge's own step records, which have the suites' results by commit. I then wrote in the
  summary and the journal that whether agent C ran snapshots:update "isn't recorded". It is:
  efsim-snapshot-runs.jsonl names a worktree per completed run, and it has no run of any of the round's four worktrees.
  I found that only while writing this report.
- **Cause:** the line depends on the lead copying it from a hand-back. `friction.ts summary` prints a placeholder to
  fill, although it is given each agent's branch (`--agents`) and the records are in the git folder:
  efsim-premerge-steps.jsonl (step, files, time, commit, ok) and efsim-snapshot-runs.jsonl (worktree, time).
- **Suggestion:** `summary --agents` fills each agent's "How behaviour was checked" line from those two files: the
  premerge steps at the commits of `git rev-list --first-parent <base>..<branch>`, and the snapshot runs of the branch's
  worktree (branch `worktree-agent-x`, worktree `agent-x`), "no completed snapshots:update" where there are none. The
  brief's line is then needed only for identity and team-ab. I tried the premerge half with a scratch script over the
  round's four branches: it gave every agent's result, D's failed run at 87664ef3 and its pass at d6f1ba4d included.
- **Files:** scripts/friction.ts, scripts/premerge.ts (readStepRuns), scripts/snapshots.ts (its runs file),
  tests/friction.test.ts, docs/friction/README.md
- **Why it helps:** the summary quotes what ran, with no step to forget. It needs the branches to exist, which the
  cleanup already keeps. Until it is built, the summary's sentence about agent C should read "no completed run
  recorded".

## 4. The accuracy list is carried from round to round and never checked against the code

- **What happened:** four entries of the list described work already built: the Si boss's revival (round 47,
  44c69e39), one rule for what a jump skips and a cut tail's own actions (round 55, 9eb6dd1f and b7b3a4d0), and a
  screening stage for the rule search (round 81, 3f8b1d43). The first three had been carried as open for about thirty
  rounds. I noticed them only because CLAUDE.md names `skippedBy`, `whiffFrom` and the revival; I did not check the
  other entries systematically.
- **Cause:** step 4 asks a branch outside an improvement round to add "Closed by" to a backlog point it closes. An
  accuracy round works from docs/open-problems.md and never opens the backlog, so the same problem has two lists and
  only one is kept.
- **Suggestion:** move the list's live entries to docs/open-problems.md, where accuracy rounds look, and leave one link
  in the backlog; a later accuracy point found by a friction round goes straight there. If the list stays, `friction.ts
  carry --lists` could name each entry whose proposed identifier now exists in the code (`skippedBy(` and `whiffFrom`
  are both quoted in theirs), "built since? read it". Neither tried; the move needs a reading of the 35 entries
  against open-problems.
- **Files:** docs/open-problems.md, docs/friction/2026-12-22-backlog-after-round-84.md, docs/friction/README.md,
  scripts/friction.ts
- **Weight:** 2
- **Why it helps:** no accuracy brief is built on something finished, and the backlog loses about 200 of its 742 lines.

## 5. `carry --unpark` asks for a hand fix where there is nothing to fix

- **What happened:** `--unpark "Status and Stagger modifiers identified"` removed the right entry and printed "the intro
  "Round 5's points (full text in …" names no "points …" list holding 3: fix its numbers by hand". That intro names no
  numbers at all, so there was nothing to fix. I compared the two backlogs to be sure.
- **Cause:** scripts/friction.ts warns whenever it can't renumber the paragraph's intro, without telling an intro that
  lists its points' numbers ("Points 2, 3, 4 of …") from one that lists none ("Round 5's points (…)").
- **Suggestion:** warn only where the intro holds a list of point numbers that includes the removed one in a shape the
  rewrite can't edit; an intro with no such list is left alone, silently.
- **Files:** scripts/friction.ts, tests/friction.test.ts
- **Why it helps:** a warning that means something each time it is printed. Small.

## What worked well

- `friction.ts outcomes --commits … --agents …` found all 44 done points with their commits and agents, because every
  commit of the round named its report point. The 25 "to fill" were exactly the untaken ones.
- `outcomes --apply` and `move-links`: nineteen files handled in two calls, one link to fix.
- `size --split` checked the next round's split in one call.
- The agents' journal entries gave their decisions ("not in heap.ts as proposed: …"), which the outcomes needed and the
  commit subjects don't have.

## Outcome (round 110)

- 1 (A round that leaves many points untaken has its new backlog written by hand): closed: round 110's triage has a reason for each point it closes
- 2 (Nothing records which points the lead left out, or why): closed: round 110's triage has a reason for each point it closes
- 3 (The final-checks line was missing again, though the tools hold most of it): in the backlog (2026-12-24-backlog-after-round-110.md point 17, share 2)
- 4 (The accuracy list is carried from round to round and never checked against the code): in the backlog (2026-12-24-backlog-after-round-110.md point 29, share 5)
- 5 (`carry --unpark` asks for a hand fix where there is nothing to fix): closed: a wording; once (hit by one report, and a fix costs more)
