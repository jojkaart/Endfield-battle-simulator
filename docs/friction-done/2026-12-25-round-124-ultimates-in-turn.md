# Round 124: which gates hold real players' presses, and ultimates in turn (2026-12-25)

Task: find the engine rule behind the unaided simulation's deficit. Result: a
Lift's and a Knock Down's own Stagger and Liino's combo in Cosmovoice (part
1), ultimates one after the other in both engines, with the log placement that
goes with it (part 2). Branch: worktree-agent-a0b4333824734450b, base
67bacffc. Minutes are from the run's own record (10.7 h, 1,408 calls).

## 1. Whether two ultimates fit one after the other was worked out by hand, pair by pair

- **What happened:** the rule rests on one question, asked for some 20 pairs:
  is the log quiet long enough for both stops, given each caster's own hits?
  45 calls over about 1 h 45 min went into it, five scratch scripts and a
  probe, and two answers were wrong. Arcane has two ultimates (cinematics of
  41 and 50 frames); one chain was counted with the wrong one, and the lead
  weighed "three chains" that were one. A chain of three and an ultimate known
  only by its event were in no list at all.
- **Cause:** `zmdlogs placement --choices` gives the rule's verdict on one
  start it tried ("quiet no (1 hits inside)"), not the room there is. It
  prints neither the skill's stop nor its cinematic, pairs only what overlaps
  as placed, and leaves event-only ultimates out. `cli-ab --placement` has the
  same hole: a hitless ultimate's moved start (04d4) showed only in the full
  measure.
- **Suggestion:** `zmdlogs placement <fixture> --room`: every run of
  ultimates with less than their stops between them, each with its skill id,
  stop and cinematic, the earliest and latest start its own hits and its event
  allow, the quiet stretch around the run, and one verdict: the room less the
  stops, in frames. And hitless ultimates in the record `cli-ab --placement`
  compares.
- **Files:** packages/cli/src/commands/zmdlogs/placement.ts, packages/logs/src/logcasts.ts, packages/logs/src/placementwords.ts, packages/logs/src/views.ts, scripts/cli-ab.ts, scripts/probes/timing/ultimate-turns.ts
- **Weight:** 3
- **Why it helps:** 11 misplaced pairs, 182 event-only ultimates and 2ca3 are
  still open, and each starts with this table.

## 2. Three of six premerges failed, each after 18 to 26 minutes

- **What happened:** 68 minutes of premerges that ended red. The last one
  failed on tests/slow/search-beams.test.ts, which takes 24 s and had been
  broken since the rule's first commit, an hour and a half earlier.
- **Cause:** mine in part: `lint:changed` had named the file, in a line of 14
  slow files to "run before premerge" with no times, among them one of 9
  minutes. I ran none of them. In premerge the short files come last, after
  those 9 minutes, so a red one is known only at the end.
- **Suggestion:** (a) that line gives each file's usual seconds (premerge's
  own runs have them) and a command for those under 30 s together; five such
  files took 62 s in all. (b) smoke runs search-beams for a change under
  packages/engine/src/timeline/: the search's result depends on every timing
  rule. (c) premerge starts the logs suite with the short files a change
  reaches, if that doesn't cost the whole suite more than it saves: measure it.
- **Files:** scripts/lint-changed.ts, scripts/smoke.ts, scripts/premerge.ts, scripts/test-times.ts
- **Weight:** 3
- **Why it helps:** a timing rule breaks a few far tests nearly every time.

**Outcome (round 127):** done, f53ec183: `lint:changed` names smoke after a timing change until smoke has passed at that
code, smoke plays search-beams, and the slow files a change reaches are named with their seconds and one command.
premerge's order stays: short files first would end no premerge earlier, since its verdict comes at the end.

Carried on by round 132, 0fad5859: the commands still to run as the closing lines in place of the lists, smoke and then both
suites after a kit or the lean core too.

## 3. The unaided simulation doesn't say when the log's own placement breaks the rule it applies

- **What happened:** the mean got worse with a rule the logs support. The
  reason (in three fights the placement still puts two ultimates over each
  other, so the second waits where the placed log has it earlier) took a fight
  by fight comparison. I also gave two wrong reasons in texts the lead read:
  2ca3's loss was put down to a false ultimate, d9e5 named as a loser after
  the final code no longer lost there.
- **Cause:** a press held by the "show" gate counts like any other hold. The
  view knows both the press's logged start and the ultimate it falls into.
- **Suggestion:** a held ultimate whose logged start lies inside another's
  cinematic as placed is marked "the placement's own overlap", as `--locks`
  already sets the placement's roots apart, and `--all` gives the mean with
  and without those fights. `--against` names, for each of the fights that
  moved most, the gate whose holds changed.
- **Files:** packages/logs/src/unaided.ts, packages/logs/src/unaidedab.ts, packages/cli/src/commands/zmdlogs/unaided.ts
- **Weight:** 2
- **Why it helps:** the unaided mean judges engine rules; an error of the
  placement counted against a right rule can get it dropped.

## 4. Numbers written into the docs go stale within the same round

- **What happened:** the fights' errors in assumptions.md and the journal were
  written before the final measure and corrected after it (a commit of its
  own). Two team pages quote their 60 s timelines' totals by hand; Estella's
  "from zero" had been wrong since an earlier change (2,998,299, the snapshot
  said 3,031,491), and nothing noticed.
- **Cause:** those totals are in tests/snapshots/examples.json, and no check
  compares the pages with it.
- **Suggestion:** `node scripts/check-links.ts` (or a test) compares a page's
  "The 60 s timelines in the scenario files (… full, … from zero)" with the
  snapshot; three pages carry the sentence today (Ink Melt, Estella,
  Typhoeus-Perlica). Better still, snapshots:update writes the two numbers, as
  it does the README's tables.
- **Files:** scripts/check-links.ts, scripts/snapshots.ts, docs/teams/ink-melt.md, docs/teams/estella-si-akekuri-arcane.md, docs/teams/typhoeus-arcane-liino-perlica.md
- **Weight:** 1
- **Why it helps:** the owner reads these pages.

Closed by round 130 for the pages: scripts/team-pages.ts writes the totals from the snapshot, and its `--check` compares them.

## 5. A timing change can't be committed until `--expect` guesses the right words

- **What happened:** the example totals move with every timing rule, and their
  snapshot follows at the round's end, so lint:changed fails on them until
  then. `--expect "moved from its snapshot"`, the failure's own message, isn't
  matched; `--expect "example scenarios against their snapshot"`, the test's
  title, is. One more run of about 2 minutes each time, twice this round.
- **Cause:** the words are matched against the failing test's line, not its
  message; the help says "a test or an example whose line holds the words".
- **Suggestion:** match the message too, and where only moved example totals
  fail while packages/engine/src/timeline/ changed, print the exact command
  to run.
- **Files:** scripts/lint-changed.ts
- **Weight:** 1
- **Why it helps:** every engine rule meets it at its first commit.

**Outcome (round 127):** done, bcff6b7a: `--expect` reads a failure's title, and its message with the file before it
(`<file>: <words>`; words alone would excuse every stopped example); 6b95fc41: a moved example or kit snapshot says the
command that writes it.

## 6. The answer cache's key doesn't see a data file fetched later

- **What happened:** part 1 added globs to packages/data/tables.json. A
  session hook fetched the files a while after, so the same code compiled
  other game data before and after. The lead asked for this point. I read it
  from the code; I didn't see a wrong answer come of it.
- **Cause:** packages/logs/src/answercache.ts `keyOf` hashes the tree's files
  and the data submodules' commits. The compiled data's own cache
  (packages/data/src/cache.ts) also reads which files are there. An answer
  kept while a listed file was missing is reused once it has arrived.
- **Suggestion:** the key takes a count or hash of the listed files not on
  disk, or measure refuses to keep answers while a listed glob isn't fetched
  and says so.
- **Files:** packages/logs/src/answercache.ts, packages/data/src/cache.ts, scripts/fetch-data.ts
- **Weight:** 1
- **Why it helps:** a wrong kept answer would look like a change that does
  nothing.

**Outcome (round 127):** done, aa1c9e6d. It did come back wrong: an answer kept while 52 listed files were missing had
the same key as with them, and was taken again after the fetch. The keys of kept answers and of test passes now hold which
listed globs aren't fetched, and a side's data line names them.

## What worked well

- `measure --unaided --with-team-ab` in one ticket: hold-outs, unaided mean
  and the lists' table from one run at pinned code.
- `node scripts/lean.ts random` with made-up kits: 353 fights equal in both
  engines after the rule, for one short call.
- `at-commit --run` with a scratch script: it showed in one call that the red
  search test came from the rule and not from the search.
- The lead's reviews: the table with "can't tell" and "fits, if" in it, and
  the question behind it, are what brought the wrong chains to light.

## Outcome (round 133)

- 1 (Whether two ultimates fit one after the other was worked out by hand, pair by pair): dropped: how a log's ultimates are placed, no simulation reads it; the open pairs stand in docs/open-problems.md
- 2 (Three of six premerges failed, each after 18 to 26 minutes): done by round 127, f53ec183, and round 132, 0fad5859
- 3 (The unaided simulation doesn't say when the log's own placement breaks the rule it applies): carried (2026-12-26-backlog-after-round-133.md point 12)
- 4 (Numbers written into the docs go stale within the same round): done by round 130: the pages' numbers are written by script; the roadmap names no DPS since this round
- 5 (A timing change can't be committed until `--expect` guesses the right words): done by round 127, bcff6b7a and 6b95fc41
- 6 (The answer cache's key doesn't see a data file fetched later): done by round 127, aa1c9e6d
