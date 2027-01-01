# Friction reports

Reports by agents on what in the code design, the repository, the docs or the
tools made their task harder than it should have been, and how to fix it.
They feed periodic improvement rounds (the owner, 2026-11-16).
What they taught that holds for other projects too: [docs/lessons-learned.md](../lessons-learned.md).

## The process

1. **When a sub-agent finishes a task**, the lead resumes it once more and
   asks for a friction report (the request below). The agent writes one file
   here, `docs/friction/YYYY-MM-DD-<slug>.md`, and commits it on its branch;
   the lead merges it with the rest of the branch.
2. **When about five reports are here**, the lead launches one sub-agent to
   read them all, work out the common causes, and implement the improvements
   (architecture, docs, tools, process). It moves each report it handled to
   [docs/friction-done/](../friction-done/README.md), adding a line per point
   saying what was done (or why not), leaves the round's summary there as a
   file of its own (step 5 lists every file the paperwork writes), and
   writes its own journal entry. This folder only holds what still needs
   doing. More than about 15 numbered points (the reports' and the
   backlog's, the lead's own themes counted too) are two rounds: `node
   scripts/friction.ts size` counts them (`--files`: each point's Files
   line, with a `!` line under it where a path isn't there, a package is
   named alone, or a name of its parenthesis lives in another file, with
   the file that declares it: round 62, the round-60-lock-team-ab-rules
   report point 2, a scenario reader put in packages/data; `node
   scripts/lead-files.ts --files-line "<line>"` checks one), and the lead
   checks each flag before a brief copies the line, then splits them by the reports' **Files:** lines (`node
   scripts/lead-files.ts --split`), one agent each, every agent's carried
   points going into the new backlog after the merges (step 5) (round
   34, round 33's own report point 1: seven reports and a backlog ran one
   agent's context out after its eleventh commit; round 35, the
   round-34-friction report point 1: four reports of nineteen points did
   too, so the rule counts points, not reports). A point that adds a
   TimelineState field or an engine record (its Files line names
   packages/engine/src/timeline/, model.ts or state.ts) counts as two:
   its STATE_KEY rule, identity, smoke, team-ab and a test per reader
   are a point's work of their own (`friction.ts size` weighs it so;
   round 50, the round-48-views-and-records report point 5: an agent
   with one such point among nine was summarized after the eighth). Its
   brief lists the files the record passes through on its way to the view,
   whole or as "may touch with a note": `node scripts/lead-files.ts
   --record state[:<field>]` (a TimelineState field) or `--record
   probe[:<field>]` (a ReplayProbe field) prints them (round 52, the
   round-50-views-records report point 1: two such points were carried
   after reading the code, their files given to nobody). The brief pastes
   that output as its file list, not the report's Files line, so the
   record's writers are in it too: with a field, `--record` names the
   files that write it first (round 62, the round-60-records-paperwork
   report point 1: a brief named landing.ts as where a window opens, and
   actions.ts runActions writes comboWindow). The same holds for a field
   of any record several files share, a ticket, a run state or a kept
   record: the brief names where it is written beside where it is read
   (round 68, the round-66-lock report point 3: a Ticket field's brief
   named measure.ts ticketAnswers and coveringPeers, its readers, and the
   field was written at measure.ts's runLockedAsync call): `--record
   ticket[:<field>]` for the test lock's Ticket (the jobs whose
   runLockedAsync or holdLock calls make one, a field's assignments under
   scripts/), `--record kept[:<kind>]` for a kept record, and for another
   record a grep of where it is made (its object literals, its
   constructor's calls). A brief that lets an agent add a field names the
   record and pastes its `--record` output as "may touch with a note"; a
   field of a sub-record other records hold (a ChainStep in
   TimelineState.chainNext) takes both `--record type:<Name>` (its
   declaration, the records holding it, every file naming it, where a
   field-by-field copy names its type) and its holder's `--record
   state:<field>` (round 70, the round-69-cast-locks report point 4:
   ChainStep.windowEnd needed state.ts and clock.ts shiftOperator's copy,
   which would have dropped it at every clock shift, and the brief named
   statekey.ts alone; tests/chain-shift.test.ts now holds that copy to
   every field). The paperwork (carry, every
   agent's outcomes, the summary, the journal, the roadmap, the final
   snapshots and premerge) is a fresh agent's, launched once the round's
   branches have merged, with no points of its own (step 5; round 64, the
   round-62-guards-paperwork report point 1: the paperwork agent of round
   62, eight points two lighter than the others', ran its context out right
   before the paperwork, which reads every other agent's work; rounds 42
   and 44 had tried a lighter share). One agent takes at most 12 weighted
   points: `node scripts/friction.ts size --split <agent>=<report
   words>.<n>,… [--split …]` prints each agent's
   weighted total, the points no agent takes, and refuses a split over the
   ceiling (a theme several reports name joins its points with `+`, weighed
   once; round 54, the round-52-views-records report point 4: about 15
   weighted points with three engine records ran an agent's context out
   after its third). A point whose suggestion is a search, a new rule, or
   anything to be measured on examples or logs carries its author's
   estimate as a `- **Weight:** n` line, which `size` reads over the
   engine rule (round 58, the round-56-cli-paperwork report point 2:
   `repair --reorder` weighed 1, like a help line, and took half an
   agent's share). Every agent of a round commits each point's work as soon
   as its tests pass, before starting the next, so a summarized context
   picks up between commits. Where a point's edit is two commits (another
   agent's file in a commit of its own), the one that stays valid alone
   goes first, an importer repointed to where a name already lives, the
   removal after (round 71, the round-70-tests-reach report point 1: a
   commit dropped exports another file still imported until the next
   commit; the bash guard now refuses that order). A brief that lets one
   agent edit a function another agent of the round moves (a split, a
   module move) says "hold it back as a docs/tried diff unless the move
   has landed", and the editing agent first runs `node
   scripts/runstate.ts --touching <file>:<function>`: it names each other
   worktree's branch that moved, deleted or edited that declaration, and
   main's move since the branch's merge base (round 72, the
   round-71-unaided-views report point 5: an edit to measure.ts keptWork,
   which agent A was moving to measure-queue.ts, came back as a merge
   conflict of its whole block). A CLI command module two agents may add
   options to (one holds it, another may touch it: `--split
   B=~<file>`; or it is on every brief's may-touch line) is printed by
   `--split` as "SHARED CLI module": both briefs name each agent's new
   option names, since a view's options are its module's own (round 70,
   the round-70-unaided-variants report point 3: A and B both added
   `--against` to `zmdlogs unaided`, and the merge changed one agent's
   documented usage after its premerge). Every brief, a one-off task's
   too, names the round's number beside its base commit: `node
   scripts/journal.ts round` prints the last one in use, over every
   branch's entries and commits (round 84, the round-75-contribution
   report point 1: a brief without a number, and a second "round 74" in
   12 files). Each theme the lead's brief adds beyond the reports names its
   episode in one line (a journal file, a commit, a command that failed),
   or goes in as a report of the lead's own (round 23, round 22's own
   report point 3: a theme without one was built as a guess). A brief that
   names an accuracy lead checks it first: `node scripts/lead-status.ts
   <id@time | words>…` says whether docs/open-problems.md marks it fixed,
   open, or both (round 23, the placement-cases report point 1). Before
   building a point, the round runs its quoted command at the round's base
   (development logs only; one fixture where it takes `--all`): a point
   that doesn't reproduce is closed as "already so" with the command's
   output in its outcome (round 28, round 27's own report point 2: ten
   minutes to find a `--kind MISSED` "printed nothing" already worked).
3. Accuracy rules still apply to improvement rounds: tests stay green,
   snapshots only move with a reason, `node scripts/premerge.ts` before merging.
   A round may add a snapshot key that only describes (round 16, round 15's
   own report point 2: `share operator <id>`) when `npm run
   snapshots:update` prints "keys added only in n log(s)" and "No log's
   verdicts moved", and docs/accuracy.md's existing numbers stay the same;
   the round's summary names the keys added. A new kind of describing key
   goes into scripts/accuracy.ts `isDescribingKey` (round 17: `other-hit
   operator <id>`, `stage`), so `direction` leaves it out and a hold-out's
   moved key is printed by its kind, never its operator.
4. **The backlog stays short** (round 6): a branch outside an improvement
   round that closes a backlog point adds one line under it in the same
   branch: "Closed by <branch>, <commit>: how". An improvement round's
   agent adds the same line under each point it closed or found done, in a
   report or the backlog (settled in round 133: its rounds' paperwork
   comes late, and until then a closed point looked open); its commit
   names the point too, from which the paperwork's outcomes are drafted.
   Nothing else of a report is edited. A point carried
   through two rounds without a new report hitting it moves to the
   backlog's "Parked" list (one line: title, where its full text is); a
   new report that hits it again brings it back, its text from there.
5. **The paperwork, in this order** (round 11), by a fresh agent the lead
   launches once every branch of the round has merged into main (round 64,
   the round-62-guards-paperwork report point 1). Each branch of the
   round still writes its own journal entry, before its final
   snapshots:update and premerge (premerge's preflight refuses a branch
   without one); the paperwork agent writes the round's (round 68, the
   backlog-after-round-66 point 3: an agent read "no paperwork" as its
   own entry too, and premerge failed after its snapshots run). Its brief is short: the
   reports the round processed, each branch with its letter (for
   `--agents`), what each agent carried (its hand-back's per-point "done
   (commits)" or "carried (what is left)") and the round's base commit; its
   worktree starts from main after the merges. The new backlog first,
   `node scripts/friction.ts carry <backlog.md> <n,…> --title "Backlog
   after improvement round <n> (<date>)" --start <k> --label "<name>,"`
   written to the new backlog's file (its title and a Task placeholder
   line that `summary --backlog` replaces with its draft, round 70, the
   round-68-paperwork report point 3; the points carried into it, renumbered, their **From:**
   lines extended; on stderr each carried From entry `outcomes` would
   misread, a report path under docs/friction/ or a parenthesis that reads
   as history, which is fixed in the new backlog before outcomes runs,
   round 62; `outcomes --backlog` prints the same flags over every point
   of the new backlog, the hand-written ones too, and reads a From
   parenthesis to its balancing `)`, a sub-part's "(a)" inside it, round
   68; `--lists [--park <n,…>] [--drop <text>]…` also prints
   its Parked section with the newly parked points on top and its
   accuracy list without the closed or dropped entries, round 17; an
   accuracy entry whose case a test pins names that test, so its fix
   updates it in the same branch, round 24;
   `--unpark <words>` (repeatable) drops a parked entry a new report
   brought back and prints its full text on stderr, for the new point or
   accuracy entry, round 20; `none`
   for the points when every one is closed or parked; `--from-add
   <n>="<file> point k (…)"` adds a source to the carried point n's From
   line, a report that hit it again, and `--close-part "<entry
   words>"="Closed in part by <branch>, <commit>: …"` appends that sentence
   to an accuracy entry, round 27), then the new points
   with their **From:** lines in one of two forms: a point done but one
   part, "point n (the part carried)", which the outcomes fill as "done but
   …"; a point nothing of which was done, its parts in several places,
   "point n (carried whole: <words>)" or "(the rest: <where>)", which they
   fill as "carried (<backlog> point k; <words>)" (round 27); then
   `node scripts/friction.ts outcomes <report.md…> --round <n> --backlog
   <new backlog.md> --commits <base>..HEAD`, each report's "Outcome (round
   n)" skeleton (a line per numbered point) with the carried ones filled in
   ("carried (<file> point k)"), so no outcome names a backlog number that
   later shifts, and the points the round's commits name filled with "done
   (<hashes>): " (round 30, round 29's own report point 3): a commit message
   names a report by its slug, "the round-31-arcane report point 2" (a
   round's own report also "round 29's own report point 1"), or its file.
   Each done point's text comes as a first draft, its commits' subjects
   after the agent whose merge brought them (`--agents <branch>=<letter>,…`
   names a `Merge branch '<branch>'` merge's agent; "Merge round 60 A: …"
   names itself; the checked-out branch's own commits are its own), and
   `node scripts/friction.ts summary <report.md…> --commits <base>..HEAD
   --agents … [--backlog <new backlog.md>]` drafts the whole summary: its
   "Reports read", every point as "the <slug> point n: <title>" to group
   into the common causes, "What changed" from the same rows, a "How
   behaviour was checked" line per agent and, with `--backlog`, the new
   backlog's "Task:" paragraph (an agent a line) and "What's
   left"; `outcomes` ends on stderr with the drafts' tally by kind, for
   "Reports read"'s counts (round 68, the round-66-paperwork report point
   4): edit both, they are no outcome yet (round 60, the
   round-58-splitting-and-smoke report point 1; round 66, the
   round-64-paperwork report point 5). The edited outcomes printout goes
   back with `node scripts/friction.ts outcomes --apply <edited file>`:
   each section appended to its report, all or nothing (it refuses a
   report that already has the round's outcome, a path outside
   docs/friction/ and a line still a draft, "- n (title):" with nothing
   after), then the edited text's tally (round 70, the round-68-paperwork
   report point 2: a scratch script per round). A branch's journal commit
   is drafted under no point a code commit names, even where it also
   changed docs/open-problems.md or a design doc (round 70, the
   round-68-paperwork report point 1).

   `summary` fills each agent's **final checks** with the premerge suites and
   the full snapshots:update recorded at its commits. What no record has, the
   brief carries, one line each, copied from the hand-back: its last
   snapshots:update's verdict line ("No log's verdicts moved") and any
   identity or team-ab verdict, and the lead's `npm run merge -- --tests` result ("n
   of n files", or "not run"), which `summary --merge-tests "<text>"` puts
   in (round 68, the round-66-paperwork report point 3: the draft's merge
   tests line was a placeholder nothing filled). The summary's "How behaviour was checked" is then a
   copy of what the agents ran (round 66, the round-64-paperwork report
   point 1: it had been pieced together from journals and reports). So the
   lead's round brief's "Hand back" section asks every agent for that line:
   "Final checks: snapshots:update <its verdict line>; premerge <pass or
   fail, its time>; identity <its verdict, or not run>".

   **The files the paperwork writes**, and no others (round 66, the
   round-64-paperwork report point 3: a brief asked for a
   docs/friction-done/README.md entry, which no round has ever written):
   - the new backlog, `docs/friction/YYYY-MM-DD-backlog-after-round-<n>.md`;
   - each processed report's "Outcome (round n)" section, appended, and the
     reports moved to docs/friction-done/ (the old backlog among them);
   - the round's summary, `docs/friction-done/YYYY-MM-DD-round-<n>.md`;
   - its journal entry, and the rebuilt docs/journal.md and index;
   - docs/roadmap.md's friction line.

   docs/friction-done/README.md is never edited: the summaries are found by
   their names. The move's commit also points the roadmap's friction line at
   the new backlog, since the move breaks its link to the old one, so each
   commit passes check-links: `node scripts/friction.ts move-links
   <report.md…>` lists every link the move breaks, before the `git mv`
   (round 66, the round-64-paperwork report point 2). The journal entry
   records the final snapshots:update; the final premerge runs at the
   commit that holds the entry, so its result goes in the hand-back (the
   lead may quote it in the merge), never in the journal (round 66, the
   round-64-paperwork report point 4).
6. **CLAUDE.md is the lead's** (round 15, round 14's own report point 4):
   no agent's message authorizes a sub-agent to edit it, so a round that
   builds a view or changes a rule CLAUDE.md should name proposes the
   lines in its summary's "For the lead" section, quoted as they would
   read and with the paragraph they go in, and the lead (or the owner)
   applies them on merge. Since round 58 (the round-56-engine-records
   report point 2: a move CLAUDE.md cited failed its branch's doc-links
   test) the branch also writes them as a file,
   `docs/for-the-lead/<slug>.md` (scripts/edit.ts blocks in fences:
   [its README](../for-the-lead/README.md)): `node scripts/check-links.ts`
   reports a stale CLAUDE.md citation such a block replaces as "proposed
   for the lead", not a failure (`--propose <slug>` writes the block),
   `npm run merge` names the file, and the lead applies it with `node
   scripts/edit.ts` and `git rm`s it in the merge.

## What a report contains

A report must be complete on its own: someone who reads only it understands
each problem, the suggested fix and why it helps, without the agent's
transcript.

```markdown
# <task in a few words> (YYYY-MM-DD)

Task: one or two sentences on what the agent was asked to do, and its branch.

## 1. <problem in a few words>

- **What happened:** the concrete episode (what the agent tried, what went
  wrong, how much time or how many attempts it cost), with file paths,
  function names, commands, error messages.
- **Cause:** the structural reason (design, layout, missing tool, stale or
  scattered docs, slow feedback, ...), not just the symptom.
- **Suggestion:** the change, specific enough to implement (where, what). One
  resting on a claim about the game data ("these parts carry flag X") quotes
  its census, `efsim gamedata find <type> --count <field>`, and the counts.
  One asking to store or export a log field quotes how it differs from what
  the fixture has already (`efsim zmdlogs raw <fixture> --lanes` and its
  counts; round 56: round 54 added a lanes field the listing already held).
- **Files:** the files the suggestion touches (round 13: a lead splitting a
  round beside another agent sorts the points by this line).
- **Weight:** (only where the point is larger than a usual one: a search, a
  new rule, anything to be measured on examples or logs) your estimate in
  points, a whole number; `friction.ts size` counts it (round 58).
- **Why it helps:** what it saves future agents, and any risk or cost.

## 2. ...

## What worked well

Short: things that made the task easy and should be kept.
```

Only real friction the agent hit, ordered by cost; a task with none says so
in one line. A suggested command or guard form is tried before it goes in
(run on a scratch copy; a guard form through `node scripts/bash-guard.ts
--check-file <file>`), and the point says so (round 66, the
round-64-lint-premerge report point 6: a report's suggested git form would
have left a staged file out of its commit). No player names, account IDs or private data. Every numbered
point has its **Files:** line (a backlog's points: **Needs:**): `node
scripts/friction.ts check <report.md>` lists those without one, and
tests/friction.test.ts holds every open report here to it (round 14).

## The request (for the lead to send)

> Before you finish: write a friction report as `docs/friction/YYYY-MM-DD-<slug>.md`
> on your branch and commit it (format: docs/friction/README.md on main; in
> short, per problem: what happened, cause, suggestion, why it helps, complete
> enough that reading the report alone is enough; a **Files:** line per point
> names the files its suggestion touches). Cover structural problems
> in the code design, repository, docs or tools that slowed you down or caused
> mistakes, and how to make future agents' work easier. Only real friction you
> hit, most costly first; then a short "what worked well". Before suggesting
> a view or a command, ask `npm run -s efsim -- zmdlogs which "<your
> question>"` (the views' usage, docs/design/data.md's questions and every
> script's --help): it may exist already. A command or guard form you
> suggest, try first (on a scratch copy; a guard form with `node
> scripts/bash-guard.ts --check-file <file>`), and say so.
