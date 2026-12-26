# Round 135: numbers that are wrong without a word (2026-12-26)

Task: eight points of the backlog after round 133, the review's nine findings, two wrong builds put right with their
lists, timelines and pages. Branch: worktree-agent-a451196b0b774d49d, base 4ddd6291, tested at 064af111, merged. 1 h 45 min
from the first call to the hand-back, about 35 of them the two builds' searches and fills.

Seven points, 9 weighted, in the order of worth. The common thread: a report is right for what it played, and what it
didn't play it doesn't say.

## 1. A search guards the list it is given and not the one it finds, and with the dearer of two guards

- **What happened:** two of this round's searches for the two teams (arcane-precise, estella-2) ended "Did not write": in
  the final list Akekuri's combo cut Akekuri's ultimate short in 3 of 96 and 1 of 96 runs, the last edit having dropped the
  guard. The ladder's top is then the input list, not the better final. For the Estella team I wrote the guard back by hand into the refused list: 44,230 DPS for the casual
  player against the input's 42,273, no cut in 96 runs, at complexity 48 against 47. Its plain version (46) is now the example.
- **Cause:** (a) `guardEdits` is asked for the input (guided.ts `repairInput`) and for a candidate that fails on its few
  runs, not for the final list after the verify runs, which are the first to see a cut in 1 of 96. (b) Its one guard is
  "only 12 s after the ultimate", a `since` cue of rank 7: it took arcane-precise from complexity 51 to 71, and the ladder
  later dropped it at −0.00%. "Not while Akekuri is in the ultimate" (`not buff zone_hold`) costs 3 points, and it is
  what the lists written by hand use.
- **Suggestion:** guardEdits offers, before the `since`, the condition that the state the press cuts isn't up, where a
  buff of the kit says so (the cut names it: `CutUltimate.buff`). A final list refused by the checks is guarded as an
  input is, confirmed, and then written and laddered.
- **Files:** packages/engine/src/planning/policydiag.ts (guardEdits), packages/cli/src/guided.ts (repairInput),
  tests/rule-searches.test.ts
- **Weight:** 2
- **Why it helps:** every team with Akekuri meets this, and the refused list was the best one both times.

Closed by round 140 A, e0b8f69b: a final list the verify seeds see cut is guarded, then confirmed. The first guard is
a state the game shows (`visibleBuffs`), not any buff cut: the longest one here, squad_atk, no rule may read.

## 2. The ladder calls a version "the one to play" without its checks

- **What happened:** the Estella ladder's rung for fast reactions cuts an ultimate short in 4 of 96 fights at 0.3 s, in 23 at
  0.45 s and in 65 for the casual player. The ladder's table has DPS and complexity only. I found it with a script of
  my own (scratch/checks.ts), which I ran on some 20 lists this round.
- **Cause:** ladder.ts judges a rung by what it deals; the example checks are played for the final list alone. DPS holds what a
  cut costs, so the rung may still be right, but a page then tells a player a rule that ends an ultimate.
- **Suggestion:** a column "cuts" in the ladder's table, n of the runs (the core already says it for a run asked with
  `checked`), and the same for `rules <a> <b>…`, whose "checks" column is a pass or fail of ten runs at one delay.
- **Files:** packages/cli/src/ladder.ts, packages/cli/src/ruleruns.ts, packages/cli/src/commands/rules.ts,
  tests/rule-searches.test.ts
- **Weight:** 1
- **Why it helps:** it is the question before a rung goes into examples/, asked each time by hand.

Closed by round 140 A, e0b8f69b: a rung is held to the verify seeds' checks beside the three runs it had already, so
no column for it; `rules <a> <b>` is as it was.

## 3. The roster's own copy was the wrong one, and nothing in the file says who confirmed what

- **What happened:** the test of point 7 found the copies that differ. Which one is right it can't say: examples/roster.json
  took Arcane from the one team whose artifice was full, so by the roster eight right scenarios were the exceptions. The
  answer was in a journal entry of 2026-11-15. The wrong copy had stood behind a page's "Arcane is behind Mimino for
  both players" and one Ink Melt answer: −2.8% became +9.3%, −7.0% became +14.5%.
- **Cause:** an entry of the roster is `{"from": <file>, "note": …}`. An owner's fact, a placeholder and an assumption
  look the same.
- **Suggestion:** a field `confirmed` (the date and the journal entry) for a build the owner named, and `efsim slot`'s "What to
  know of a build" says "not confirmed by the owner" for the rest. Half an hour of reading the journal for 26 operators;
  no new command. The same line for a page's head can wait.
- **Files:** examples/roster.json, packages/cli/src/slot.ts (readRoster), tests/examples.test.ts, tests/slot.test.ts
- **Weight:** 1
- **Why it helps:** a build moved that row by twelve points, more than any search of this round.

## 4. After a changed mode a search from the old list ends too low, and says "confirmed"

- **What happened:** Arcane's list for fast reactions was made for INT mode. Searched on from itself with the right build it
  ended at 92,009 (plain) or 92,578; `efsim slot`, which starts from the team's lists too, found 95,753. The lead's
  message sent me there; the search's own report had +15.4% ± 0.7, "confirmed", and nothing to doubt.
- **Cause:** a guided search walks from the list it is given. That its gain is measured against a list made for another build
  isn't something it can know, and the docs say it nowhere.
- **Suggestion:** a sentence in docs/design/rules.md where a changed build is handled: "a changed mode, weapon or set asks for
  `efsim slot --slot <op> --with <op>` with the old lists as `--lists`, not for a longer search". Only that; backlog point 4
  (how much of a search is luck) is the larger question.
- **Files:** docs/design/rules.md
- **Weight:** 1
- **Why it helps:** 4% of a team, and the wrong way looks like success.

## 5. A page is filled whole each time, so I filled two pages twice

- **What happened:** a fill of si-mimino-rossi-akekuri plays 137 rows, 12 and 15 min beside other jobs. The first was
  for Arcane's two lists; when `slot` had found a better one, all of it was played again for one row. The Estella page
  was played again whole because its 60 s totals come from tests/snapshots/examples.json, which I had not updated yet: the
  fill wrote the old totals into the page and said nothing.
- **Cause:** team-pages.ts knows what a page is made of only as a whole (lists, builds, kits, core: one hash each). And
  `total60` reads the snapshot without asking whether it is of the scenario beside it.
- **Suggestion:** (a) the fill keeps each case's answers under node_modules/.cache, keyed by the list, the scenario, the player, the
  seeds and the code of `core` and `kits` as the head has them, and plays what has none. (b) A 60 s marker whose
  scenario no longer plays to the snapshot's total is refused with the command that updates it. (c) A list that is new since
  the last fill prints "new", not git's "has no examples/…" (my own code, two lines).
- **Files:** scripts/team-pages.ts, tests/team-pages.test.ts
- **Weight:** 2
- **Why it helps:** a page is filled after every change of a list it names, and mostly one or two rows change.

## 6. The way from a found list to an example is five steps, two of them scripts of mine

- **What happened:** for seven lists I took a rung's file, corrected `$schema`, replaced the description (scratch/adopt.ts), and
  checked it (scratch/checks.ts). `--out` writes `../schemas/…` wherever it writes, which is wrong in examples/variants/, and a second search
  puts its "Found by …" behind the first one's in the description, scratch paths and all. The timelines were a sixth step:
  timeline-from-list.ts wrote 3,322,297 for a rotation that no longer played, and `efsim repair` of the old one keeps
  3,473,994 by leaving one press out. Neither tool names the other.
- **Cause:** rules.ts writes a fixed schema path; a description is a sentence for people and a record of the search in one field.
- **Suggestion:** the schema path is written for the folder of `--out`; the search's sentence replaces the last one of its kind;
  `timeline-from-list.ts` prints the repaired total beside its own where the scenario's rotation doesn't play, and writes the better.
- **Files:** packages/cli/src/rules.ts (the list's writer), packages/cli/src/guided.ts,
  scripts/probes/planning/timeline-from-list.ts, tests/rules-cli.test.ts
- **Weight:** 1
- **Why it helps:** every search that is kept ends in these steps.

## 7. One test plays every variant list and is near its limit

- **What happened:** tests/policy-checks.test.ts "a variant's list passes them too" plays 32 lists in one test: 24 s alone, over its
  60 s with four single-thread jobs beside it, which read as a failure until I ran it alone. This round added two lists.
- **Cause:** one `it` over the whole folder.
- **Suggestion:** `it.each` by file: the names of the failing lists then come from the title, and the limit is a list's own. No
  split of the file is needed.
- **Files:** tests/policy-checks.test.ts
- **Weight:** 1
- **Why it helps:** a timeout there blocks a premerge, and each new team adds to it.

## Closed already

- **A report that mixes the numbers of two codes** (`efsim slot`'s record): closed by ea9baf07, lists in the record, no numbers.
- **A page compared with the commit its head names, not the one that brought it**: closed by bef0d3f5.
- **A scenario's `-zero` file left behind, or another one at the commit**: closed by 962a5e7d and 04246072.
- **An owner's build in many files**: closed by 677c8b97; what is left of it is point 3.

## What went well

- The backlog's points were short, named their files and still stood: eight in half an hour.
- The review found what my tests held in place: one test pinned the wrong commit, and another changed `code` in a record
  but not what the code would say. A test of "what another code said" has to change the answer, not the label.
- `scripts/faults.ts` showed one test of mine that noticed nothing, before the review.

## Worth keeping from scratch/

Of this worktree; copy it before the worktree goes, or let point 2 replace it:

- **scratch/checks.ts** `<scenario> <rules>…`: per list the example checks for the tight and the casual player, and over
  48 seeds of both starts the DPS and the fights with a cut ultimate at 0.3 s, at 0.45 s and for the casual player. It is
  what point 2 asks for; until then it could be scripts/probes/planning/list-cuts.ts.
- **scratch/adopt.ts** `<found list> <example> <words file>`: only until point 6.
- **Lists:** all that count are committed. scratch/r135/arcane-casual.rules.json (complexity 44, about 1% over the
  committed plain one of 40) isn't, for the ladder's price speaks against it.

## Outcome (round 140)

- 1 (A search guards the list it is given and not the one it finds, and with the dearer of two guards): done by agent A, e0b8f69b: the line under the point says how
- 2 (The ladder calls a version "the one to play" without its checks): done by agent A, e0b8f69b: the line under the point says how
- 3 (The roster's own copy was the wrong one, and nothing in the file says who confirmed what): carried (2026-12-26-backlog-after-round-140.md point 2)
- 4 (After a changed mode a search from the old list ends too low, and says "confirmed"): done by agent B, 5a01b9da: the sentence stands in docs/design/rules.md
- 5 (A page is filled whole each time, so I filled two pages twice): done by agent B, ea5f8974: a fill plays only cases whose inputs are new (Typhoeus-Perlica's page 5 min 12 s, then 2 s), a 60 s total is played and not read from a snapshot, a new list is called new. The key is all code of packages/, not only core and kits
- 6 (The way from a found list to an example is five steps, two of them scripts of mine): done in part by agent B, f184f4b5: the timelines, by `efsim repair`; the schema path and the "Found by" sentence carried (2026-12-26-backlog-after-round-140.md point 5)
- 7 (One test plays every variant list and is near its limit): dropped: a file that only timed out is run again alone with a 300 s limit by premerge, smoke and lint:changed, so it blocks nothing. Whoever adds the next team there can make it `it.each`
