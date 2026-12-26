# Backlog after round 133 (2026-12-26)

Task: 16 points, 28 weighted, left of the 107 that stood in this folder. A point is here only if it still stands and
doing it saves clearly more than it costs, or keeps a wrong number from passing. The order is by worth: 1 to 9 are about
numbers that can be wrong or misread without a word, 10 to 16 about time. What was dropped, and why, stands in each
report's "Outcome (round 133)" in docs/friction-done/.

A branch that closes a point adds a line under it: "Closed by <branch>, <commit>: how".

## 1. `with-lock --at` leaves a scenario's zero-energy file behind

- **What happened:** `efsim rules scratch/…/liino.scenario.json …` under `with-lock --at HEAD` played the start with full
  energy alone; outside it the same command plays both starts and gives their mean. Nothing says so. `efsim slot` and
  `gear-loop` write such pairs into scratch/, so the next search of one runs into it.
- **Cause:** scripts/with-lock.ts `commandFiles` copies the git-ignored files a command names. The `-zero` file is found
  by its name (cli assume.ts `zeroCompanion`), so no command names it. Tracked scenarios are safe.
- **Suggestion:** a git-ignored `<x>.scenario.json` a command names brings the file `zeroCompanion` finds for it along.
- **Needs:** scripts/with-lock.ts, packages/cli/src/assume.ts, tests/testlock.test.ts
- **Weight:** 1
- **From:** docs/friction-done/2026-12-26-round-133-a-searches.md point 2

Closed by round 135, 962a5e7d: `commandFiles` (bench --at's too) takes the companion of every git-ignored scenario it
copies, one a JSON file names included.

## 2. A gear candidates file drops an operator it doesn't know

- **What happened:** the file matches operators by id. One said "Si"; the search ran without that loadout, said nothing,
  and its result was read as "it had the loadout and didn't want it".
- **Suggestion:** gear.ts `gearCandidates` takes names as well as ids (`operatorId`) and refuses, by name, an operator who
  isn't on the team. Pieces the game doesn't have are refused already.
- **Needs:** packages/cli/src/gear.ts, tests/gear.test.ts
- **Weight:** 1
- **From:** docs/friction-done/2026-12-23-round-104-ultimates-together.md point 3

Closed by round 135, 3a9b3269: as suggested, with rules.ts `teamOperator`, which reads names as every rules option does.

## 3. An enemy's buffs that the engine doesn't read are invisible

- **What happened:** Hard 11's boss takes a fifth of the Stagger before its phase. `efsim gamedata enemy` showed nothing of
  it; it was found by hand over four buffs. Stage params without a reader are printed as NOT READ, an enemy's own buffs
  aren't.
- **Suggestion:** `gamedata enemy` follows the enemy's born buffs and passive skills to the buffs they create and prints
  each attribute modifier with the stageRules.ts loader that reads it, or NOT READ. No general `gamedata attribute`: the
  other report that asked for one (how a gear line stores its value) was one question.
- **Needs:** packages/cli/src/enemyview.ts, packages/data/src/stageRules.ts, tests/gamedata.test.ts
- **Weight:** 2
- **Why it helps:** a factor missed there is in every simulation against that boss.
- **From:** docs/friction-done/2026-12-24-backlog-after-round-110.md point 35 (the enemy's side)

Closed by round 135, 64b19c26: `gamedata enemy` lists the attribute and damage modifiers of the buffs an enemy has from
birth, its passive skills' and those they create, each with its loader or NOT READ, and names what isn't fetched. On the
enemies the development logs and the examples fight, no attribute modifier it can see is unread; of the damage modifiers
Hard 31's number shield is (docs/open-problems.md has it). What it can't see: nine of their templates have no skills
fetched (aghornb, agscorp, lbshamman, agdisk, lbtough2, lbroshan, ruanyi, hstiger2, inklion), and five of the enemies are
born with buffs that aren't, Tower 15's klbear (17 logs) among them; the globs are in docs/roadmap-details.md "New content
and game versions".

## 4. How much of a search's result is luck, and one command for its proof

- **What happened:** after a change that was neutral on average (−0.05 ± 0.26% over 16 lists), single rows moved by up to
  5%. slot's "can't tell" (`MARGIN`, 5%) comes from 20 rows, each searched once. And the proof itself, six `efsim slot`
  questions, the lists known for each, the mean over all rows, was put together by hand and played three times.
- **Cause:** a search's seeds are fixed, so the same search always ends the same way; slot-shortfall.ts compares one folder
  with another and knows no question.
- **Suggestion:** (a) `slot-shortfall.ts --all <folder>` has the six questions and their known lists, prints the commands
  for `with-lock --each`, and from the finished folders the table and its mean. (b) A field of GuidedOptions, no CLI
  option, that moves all of a search's own seeds; guided-ab.ts sets it with `--luck k`. Then MARGIN is set from the spread:
  k = 3 over the lists where a walk finds something is about three hours of one thread, once.
- **Needs:** scripts/probes/planning/slot-shortfall.ts, scripts/probes/planning/guided-ab.ts, packages/cli/src/guided.ts,
  packages/cli/src/rolloutedits.ts, packages/cli/src/slot.ts, docs/design/rules.md
- **Weight:** 4
- **Why it helps:** "is this operator better here?" is a question of that spread.
- **From:** docs/friction-done/2026-12-26-round-133-a-searches.md points 1, 3

## 5. "No change beyond the noise" doesn't say what the gear search could have missed

- **What happened:** the ascent decided on seeds chosen when a fight took a second, so no gain under 4% could ever be taken.
  The report said "no change", which reads as "nothing better exists". The loop's first whole run then missed a known
  setup by six points, with every unit test passing.
- **Suggestion:** (a) the ascent's report gives, per operator, the smallest gain its seeds could have told from the noise.
  (b) A probe that starts the loop from a team's older gear and plays both ends on fresh seeds against the known better
  one (examples/variants/ has `*-new-gear`), run once a round that changes the gear search.
- **Needs:** packages/cli/src/gearrules.ts, scripts/probes/planning/guided-ab.ts, tests/rule-searches.test.ts
- **Weight:** 3
- **From:** docs/friction-done/2026-12-23-round-104-ultimates-together.md points 1, 2

## 6. A filled team page counts as today's while its words describe the list before

- **What happened:** a searched list replaced Ink Melt's fast one. The fill wrote the new numbers and a new head, and the
  paragraph went on describing the old rules; it named ten numbers and no list. Rows out of order were found by reading
  the whole page. Two conditions the changed rule had made worthless stayed in Gilberta's list.
- **Suggestion:** after its numbers the fill prints (a) each `file:` case whose list differs from the one at the head's old
  commit, with the changed rules; (b) neighbouring rows whose order by their last marked number has turned (tried: four
  pairs over four pages, three of them right); (c) the lists, not the ablations, that lost over 1%, under "search again?".
- **Needs:** scripts/team-pages.ts, tests/team-pages.test.ts
- **Weight:** 2
- **Why it helps:** a wrong instruction to a player is worse than a stale number.
- **From:** docs/friction-done/2026-12-25-round-130-team-pages.md point 1, docs/friction-done/2026-12-25-round-130-team-pages.md
  point 2 (the turned rows), docs/friction-done/2026-12-25-round-130-team-pages.md point 3 (the lists to search again)

Closed by round 135, ad1247ed: after its numbers a fill prints the lists of a file that are others than at the commit of the
page's last fill, by rule; neighbouring rows that have changed places; and the lists that are the same and lost over 1%.

## 7. An owner's build stands in many files, and nothing holds the copies together

- **What happened:** "every 5-star weapon at full dupes" was 13 scenario files, the roster, three pages and a snapshot, and
  a script to find them all. A copy that is missed is a team compared with another weapon.
- **Suggestion:** a test: a build in examples/ and examples/variants/ that differs from the roster's says why, by name. No
  new form of scenario file; that would be a schema and its readers for a correction now and then.
- **Needs:** tests/examples.test.ts, examples/roster.json
- **Weight:** 1
- **From:** docs/friction-done/2026-12-25-round-126-lists-and-pages.md point 6

Closed by round 135, 677c8b97: tests/examples.test.ts compares each team scenario's builds (those with a rule list, and
variants/) with the roster's; only gear differs, and `OTHER_GEAR` says why. It found one copy that is wrong, the roster's
own Arcane (full artifice, so INT mode; the owner's is 3/0/3 on the accessories, WILL): reported to the lead, not changed.

## 8. Three reports whose numbers are of something else than their line says

- **What happened:** (a) `with-lock --history 72` reads the last 500 lines, 43 h of them, and says 72 h. (b)
  lean-instructions.ts prints a fight's count and under it functions counted over all five fights: 5.5% was read as over a
  quarter, and a round was planned for it. (c) The modifier census names a stage factor by its text, which three places
  word differently: two of a stage fight's three largest rows were one factor.
- **Suggestion:** (a) `historyStatus` reads the whole file, the estimates keep the 500. (b) The functions per fight, with
  their share. (c) `censusKey` gives a stage factor one name.
- **Needs:** scripts/testlock.ts, tests/testlock.test.ts, scripts/probes/speed/lean-instructions.ts,
  scripts/probes/unaided/modifier-census.ts, tests/unaided-census.test.ts
- **Weight:** 2
- **From:** docs/friction-done/2026-12-25-round-133-test-inputs-and-lanes.md point 3,
  docs/friction-done/2026-12-23-round-107-lean-contribution.md point 4,
  docs/friction-done/2026-12-24-backlog-after-round-110.md point 32

Closed by round 140 A, 44e24b92: all three as suggested (`--history` reads the whole file; functions a fight, with
their share; one key for a stage's factor).

## 9. A fast player's list is tuned to one delay, and the report doesn't show it

- **What happened:** precise lists that led at 0.3 s fell behind at 0.45 s, found only when somebody asked. `rules --guided
  --reaction 0.2,0.3,0.4,0.5` judges at each since round 133; one delay is still the default.
- **Suggestion:** the last lines of a guided search for a player with one delay play the list against its start at 0.2, 0.3
  and 0.45 s as well.
- **Needs:** packages/cli/src/guided.ts, tests/rule-searches.test.ts
- **Weight:** 1
- **From:** docs/friction-done/2026-12-25-round-126-lists-and-pages.md point 5 (the last lines at other delays)

Closed by round 135, fe5dcbcd: `rules --guided` at one delay plays the confirmation's comparison at 0.2, 0.3 and 0.45 s too
(those of them it wasn't searched at) and prints a line each; it decides nothing.

## 10. "These lists at these commits" is a script written again each round

- **What happened:** rounds 98, 106 and 129 each built it: every example list for both players at two commits; which commit
  cost one list 4%. team-ab plays five lists for the precise player against one base.
- **Suggestion:** team-ab takes lists, `<scenario>:<rules>[:<player>]…`, and several bases: a row a list, a column a commit,
  the paired change ± se against the first, both starts. `--lists all` is every list of examples/ and variants/ with the
  players tests/policy-checks.test.ts holds it to.
- **Needs:** scripts/team-ab.ts, tests/team-ab.test.ts, docs/design/tests.md
- **Weight:** 2
- **From:** docs/friction-done/2026-12-23-round-106-combo-press.md point 1,
  docs/friction-done/2026-12-25-round-129-kit-and-engine-change.md point 3

Closed by round 140 A, 87e67c5a: `team-ab −-base` is repeatable and `--list <scenario>:<rules>` (or `all`) takes given
lists, each played at every commit.

## 11. No test that the placement expects a hit where the engine lands it

- **What happened:** every press of one skill was placed 10 frames off, and no suite said so. Since round 128 projectiles
  fly, so a kit's landing frames change more often.
- **Suggestion:** a test plays each kit's skills alone and compares each hit's frame with logcasts.ts `landingFrames` plus
  `loggedDelay`. Best before the lean core takes over the log check, which will need the same frames.
- **Needs:** tests/placement-paths.test.ts
- **Weight:** 2
- **From:** docs/friction-done/2026-12-24-backlog-after-round-110.md point 31

## 12. The unaided simulation counts the placement's own errors against a right rule

- **What happened:** the mean got worse with a rule the logs support. In three fights the placement still laid two
  ultimates over each other, so the simulation's second one waits where the placed log has it earlier.
- **Suggestion:** a held ultimate whose logged start lies inside another's cinematic as placed is marked "the placement's
  own overlap", and `--all` gives the mean with and without those fights.
- **Needs:** packages/logs/src/unaided.ts, packages/logs/src/unaidedab.ts, packages/cli/src/commands/zmdlogs/unaided.ts,
  tests/unaided.test.ts
- **Weight:** 2
- **Why it helps:** the unaided mean judges engine rules.
- **From:** docs/friction-done/2026-12-25-round-124-ultimates-in-turn.md point 3

## 13. Sentences the documents lack

One commit of docs. Each cost its report an hour or more, or a wrong conclusion:

- docs/design/rules.md "The team pages' numbers": lists and pages start once no open round changes the engine, the core or
  the owner's builds; then the ladder over the pages' lists (`rules --guided --rounds 0`), a new search where a list lost
  over 1%, the fill, the words. A new layout is checked by rendering the page with and without its comments (cmarkgfm in
  a virtual environment outside the repository).
- docs/review.md, the faults: every argument of every call in the new code, dropped or swapped for another of its type,
  before any fault one thinks up; the test file under some 15 s first.
- docs/design/tests.md "The waiting rule": the next step's work goes into a copy (`node scripts/at-commit.ts HEAD`) while a
  suite reads the tree.
- docs/design/assumptions.md, its head: a count of presses for or against a reading comes with how often the ordinary case
  is pressed. A reading became the default without it once (round 49).

- **Needs:** docs/design/rules.md, docs/review.md, docs/design/tests.md, docs/design/assumptions.md
- **Weight:** 1
- **From:** docs/friction-done/2026-12-25-round-126-lists-and-pages.md point 3 (the order),
  docs/friction-done/2026-12-25-round-125-slot.md point 4 (how to list the faults),
  docs/friction-done/2026-12-23-round-106-combo-press.md point 5,
  docs/friction-done/2026-12-24-backlog-after-round-110.md point 28,
  docs/friction-done/2026-12-25-round-130-team-pages.md point 5

Closed by round 135, b6f0f26c (rules.md, review.md, tests.md) and f158920d (assumptions.md): the four sentences stand there.

## 14. `efsim slot` forgets what it ranked and what it cost

- **What happened:** going on from a folder ranks every start again: 74 s for four rows, 9 min for a whole roster, and it
  was needed twice for each small change of which list a row plays. What a row's searches took is printed nowhere; the
  minutes in four documents are reckoned.
- **Suggestion:** each search writes what it began with, as given and with its guards, and its seconds
  (`GuidedResult.secondsTaken`); a folder that has them ranks nothing, and the table ends with the sum. The minutes stand
  in slot's usage alone.
- **Needs:** packages/cli/src/slot.ts, packages/cli/src/commands/slot.ts, tests/slot.test.ts, docs/design/rules.md
- **Weight:** 2
- **Why it helps:** the roadmap's next step runs it on the pages' slots.
- **From:** docs/friction-done/2026-12-25-round-125-slot.md point 2,
  docs/friction-done/2026-12-26-round-133-a-searches.md point 5

Closed by round 135, 56dff7fc: each list found has a record beside it (`.search.json`: what the search began with,
its seconds and code; what the lists deal is played again), so going on ranks no start twice; the report says what the searches took, by row. The
minutes stand in `efsim slot`'s usage alone.

## 15. A command's own lines have no test

- **What happened:** `efsim rules --guided` without a rules file crashed on a fight the core can't play, and only the review
  found it. The functions under it had tests, the lines that join them none.
- **Cause:** calling a command from a test takes a made-up context, which three test files each write by hand.
- **Suggestion:** tests/helpers/command.ts `runCommand(command, argv)`: parsed with the command's own options, the real
  `need`; the three files move to it.
- **Needs:** tests/helpers/command.ts (new), tests/forms.test.ts, tests/slot.test.ts, tests/fixture-view.test.ts,
  tests/searchstarts.test.ts
- **Weight:** 1
- **From:** docs/friction-done/2026-12-26-round-133-a-searches.md point 4

## 16. `friction.ts size` counts closed points as open

- **What happened:** three of six points in a brief had long been done. Their reports said so in a "Closed by" line, which
  `size` doesn't read: 107 points before this round's paperwork, some 60 of them done.
- **Suggestion:** `size` counts points with a closing line apart and leaves them out of the weights; one closed "but for" or
  "in part" stays open; `--split` says what closed a point it is given.
- **Needs:** scripts/friction.ts, tests/friction.test.ts
- **Weight:** 1
- **From:** docs/friction-done/2026-12-25-round-133-test-inputs-and-lanes.md point 1 (the count)

## Parked

Nothing is carried as parked any more. The old list stands in [the backlog after round
84](../friction-done/2026-12-22-backlog-after-round-84.md) under "Parked", and none of this round's reports brings one of
its points back. Whoever meets one again writes it as a point of their own.

## Declined

Suggestions declined for good, with why: a later round doesn't rebuild them.

- **A moved hold-out's change split by cast, skill, operator or rule kind** (declined (blindness), round 20;
  docs/friction-done/2026-11-27-break-placement.md point 2): a hold-out's output is aggregates only, no split by
  mechanism and no stable label for a hold-out, hashed or not, since either points an agent at which rule to tune
  against the hold-outs (docs/design/tests.md "What a hold-out output may say"). A placement rule's hold-out loss is
  traced on development logs (`cli-ab.ts <ref> --placement`, `zmdlogs decisions --all`), with the hold-outs' aggregates
  as the check.

## Needs an accuracy or search task (not friction work)

Not carried: the list in [the backlog after round 84](../friction-done/2026-12-22-backlog-after-round-84.md) is almost all
about how a log is replayed and placed, which the lean core's fifth stage builds anew. docs/roadmap-details.md "The
lean core takes over the log check" names it as reading for that stage, and "Engine and kit leads" has its entries on the
engine itself.

## Outcome (round 140)

- 1 (`with-lock --at` leaves a scenario's zero-energy file behind): done by round 135, 962a5e7d: the line under the point says how
- 2 (A gear candidates file drops an operator it doesn't know): done by round 135, 3a9b3269: the line under the point says how
- 3 (An enemy's buffs that the engine doesn't read are invisible): done by round 135, 64b19c26: the line under the point says how
- 4 (How much of a search's result is luck, and one command for its proof): left to round 141, which measures it now: in no backlog any more
- 5 ("No change beyond the noise" doesn't say what the gear search could have missed): the smallest gain the seeds could have told carried (2026-12-26-backlog-after-round-140.md point 1); the probe that starts the loop from a team's older gear dropped: it was for a round that changes the gear search, none is planned, and examples/variants/ has the `*-new-gear` lists for whoever starts one
- 6 (A filled team page counts as today's while its words describe the list before): done by round 135, ad1247ed: the line under the point says how
- 7 (An owner's build stands in many files, and nothing holds the copies together): done by round 135, 677c8b97: the line under the point says how
- 8 (Three reports whose numbers are of something else than their line says): done by agent A, 44e24b92 and f6af487c: the line under the point says how
- 9 (A fast player's list is tuned to one delay, and the report doesn't show it): done by round 135, fe5dcbcd: the line under the point says how
- 10 ("These lists at these commits" is a script written again each round): done by agent A, 87e67c5a: the line under the point says how
- 11 (No test that the placement expects a hit where the engine lands it): carried: it waits for round 138's decision (2026-12-26-backlog-after-round-140.md, "Waiting for round 138's decision")
- 12 (The unaided simulation counts the placement's own errors against a right rule): carried: it waits for round 138's decision (2026-12-26-backlog-after-round-140.md, "Waiting for round 138's decision")
- 13 (Sentences the documents lack): done by round 135, b6f0f26c and f158920d: the line under the point says how
- 14 (`efsim slot` forgets what it ranked and what it cost): done by round 135, 56dff7fc: the line under the point says how
- 15 (A command's own lines have no test): dropped: one crash in a round, found by the review it had; the lines have a test now, and the made-up context is one line in each of three files
- 16 (`friction.ts size` counts closed points as open): done by the paperwork, 7423dec4: a closed point is named apart and has no weight, `--split` refuses it with its closing line; one closed "but for" or "in part", or with something "still open", counts on
