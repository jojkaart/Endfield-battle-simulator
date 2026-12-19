# Round 68, agent P: the paperwork (2026-12-09)

Task: round 68's paperwork after its five agents had merged (the new backlog, the outcomes of ten processed
reports, the round summary, the reports' move, the journal entry, the roadmap's friction line, the final
snapshots:update and premerge), on branch worktree-agent-ac8eb13200578fdc1 from main 5c53130.

## 1. The drafts credit a journal commit that also changes docs/open-problems.md

- **What happened:** `friction.ts outcomes --commits 72f4768..HEAD --agents …` drafted agent A's two journal
  commits, 9078f79 ("Round 68 A: the journal entry, open-problems' unaided numbers, CLAUDE.md proposals": the
  journal, docs/journal.md, docs/for-the-lead/round-68-a.md, docs/open-problems.md) and 8b6aa55 ("… the journal
  entry and open-problems on the clockHolds switch": the journal and docs/open-problems.md), under four points:
  the round-67-world-hold points 1 and 2, the round-67-combo-windows point 1 and the round-67-teammates point 2.
  Each such draft got the journal subject joined after the code commit's ("…; Round 68 A: the journal entry,
  open-problems' unaided numbers, CLAUDE.md proposals"). `summary` listed both under agent A in "What changed",
  and `summary --backlog` put them in A's line of the Task paragraph draft. I took them out by hand in five places.
  `git show --stat` on each commit was the only way to tell why.
- **Cause:** isPaperwork (scripts/friction.ts) treats a commit as paperwork only when it changes nothing but
  docs/for-the-lead/, the journal, the roadmap or docs/friction*/. The rule "one of those and design docs alone,
  of a point a code commit names" leaves out a design doc beside them, but not docs/open-problems.md. A branch's
  journal commit often updates open-problems.md too: CLAUDE.md asks every round to keep it current.
- **Suggestion:** in isPaperwork's second rule (a point a code commit already names), count every docs/*.md file
  outside docs/design/ as paperwork too: open-problems.md, accuracy-plan.md, in-game-tests.md and the like.
  Better still, leave out of a point any commit that changes no file outside docs/ when a commit that changes
  code names the same point. Add a test case shaped like 9078f79: the journal, docs/journal.md,
  docs/for-the-lead/ and docs/open-problems.md, with a code commit naming the same point.
- **Files:** scripts/friction.ts, tests/friction.test.ts.
- **Why it helps:** every branch's final journal commit names the points it closed, so this recurs each round.
  Round 66's P removed the same kind of commit by hand (round 66's paperwork report point 2). The fix closed only
  the shape that round met.

## 2. The edited outcomes are appended to ten reports by a scratch script

- **What happened:** `outcomes` prints one stdout blob: a `docs/friction/<report>.md:` line, then that report's
  "## Outcome (round n)" section, for each of the ten reports. The drafts were edited in place (45
  `edit.ts` blocks, one per point). The ten sections then had to be appended, each to its own report, before the
  `git mv`. I wrote scratch/append-outcomes.ts to split the blob on the path lines and append each part. Round
  66's P did the same step by hand or with its own script.
- **Cause:** the README's step 5 says to draft, edit and append, but no command does the last step. The blob's
  format is friction.ts's own, so only friction.ts knows how to parse it back.
- **Suggestion:** add `friction.ts outcomes --apply <edited outcomes file>`. It would read the same format,
  refuse a report that already has an "Outcome (round n)" section and a report path not under docs/friction/,
  and append each section to its report. It would print the reports it wrote and the tally of the edited text
  (done, done in part, carried, still to fill). A line still ending in ": " (an unfilled draft) would stop it
  before any file is written. Name it in the README's step 5 between `outcomes` and `move-links`.
- **Files:** scripts/friction.ts, tests/friction.test.ts, docs/friction/README.md.
- **Why it helps:** it saves one scratch script per round, guards against appending twice after a summarized
  context, and catches an unfilled draft before the move.

## 3. `summary --backlog` drafts the backlog's Task paragraph, but needs the backlog file to exist first

- **What happened:** `summary --backlog <new backlog>` drafts the new backlog's Task paragraph and its "What's
  left". But the backlog has to exist before `summary` runs, and `carry … none --lists` prints only the Parked,
  Declined and accuracy sections, with no title. So I first wrote a placeholder file (a title line, "Task:
  (draft)", then carry's output), ran `summary`, and replaced the placeholder with the edited draft. The draft
  itself joins every commit subject an agent's merge brought, journal commits included (point 1). A's line was
  about 110 words of subjects.
- **Cause:** carry writes the backlog's lists, summary drafts its header, and nothing puts the two together. The
  README's order (carry, then outcomes, then summary) leaves the header for last, while summary reads the
  backlog file.
- **Suggestion:** `carry --title "<backlog title>"` prints the `# Backlog after improvement round <n> (<date>)`
  line and a `Task:` placeholder line above the lists, and summary's Task draft replaces that placeholder line
  when found. Also, in backlogTaskDraft, drop the subjects of commits isPaperwork leaves out (point 1).
- **Files:** scripts/friction.ts, tests/friction.test.ts, docs/friction/README.md.
- **Why it helps:** it removes a hand-made placeholder file from the paperwork's steps and shortens the draft
  that gets edited.

## What worked well

- `outcomes`' tally ("45 done, 0 in part, 0 carried, 0 to fill") and `summary --merge-tests` filled what round
  66's P wrote by hand. `move-links` named the roadmap's link before the move, so check-links passed at the
  move's commit.
- The brief's per-agent point lists with commit hashes made checking each draft quick. `carry none --lists`
  carried the parked list, the Declined section and the accuracy list without edits.
- The bash guard refused a commit whose scratch/msg.txt still held the previous commit's message. That cost one
  retry and kept a wrong message out of the history.
- `runstate.ts wait … --limit 9.5` in the foreground covered both snapshots:update and premerge. Neither needed a
  second call.

## Outcome (round 70)

- 1 (The drafts credit a journal commit that also changes docs/open-problems.md): done (b9df748b): agent F: friction.ts isDocsOnly: a commit of docs alone is left out of a point a code commit names.
- 2 (The edited outcomes are appended to ten reports by a scratch script): done (b9df748b): agent F: `friction.ts outcomes --apply <edited printout>`, all or nothing (this outcome went in by it).
- 3 (`summary --backlog` drafts the backlog's Task paragraph, but needs the backlog file to exist first): done (b9df748b): agent F: `carry --title` writes the title and a Task placeholder, which `summary --backlog` replaces with its draft.
