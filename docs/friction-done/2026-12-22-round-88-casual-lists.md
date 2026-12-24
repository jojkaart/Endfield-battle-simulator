# Round 88: ranking a slot under two players, and promoting the lists (2026-12-22)

Task: rank five operators as the fourth beside Si, Rossi and Akekuri with one search budget under `--player tight` and
`casual`, rewrite the team page, and promote round 85's lists. Branch worktree-agent-a4abdcee737df83e1, merged at
0f5d5f43. 15 guided searches finished, about 20 min of machine each, after a median wait of 22 min.

## 1. A list's casual value depends on how it is written, and the search optimises the writing

- **What happened:** the casual searches reported the round's largest gains (Gilberta's list +8.66% ± 0.89, confirmed on
  48 fresh seeds). Most of it was a second rule for a press the list already had. I noticed only because a last rule
  that could never matter (Rossi's battle skill at 200 SP, behind the same press at 100 SP) gained on every team.
  Three lists with every rule said twice then gained +13.9 to +17.5% (± 1.2 to 1.7) for the casual player and
  nothing beyond twice the error for the tight one. My casual picks up to then were thrown away for it, and
  every casual list was picked again by hand. The seed check, the example checks and the paired errors all passed.
- **Cause:** policy.ts `ruleDelayKeys` keys the reaction delay by the rule's text, so two rules for one press draw
  twice and the earlier draw presses. policyplayer.ts `cueClassOf` reads the class from the cue's words only, so a
  condition moved into `shows` costs no delay (worth +1.6 to +3.6%, ± 1.2, on the five teams). No test says that two
  wordings of one play are worth the same.
- **Suggestion:** for the round this gets:
  1. Draw by press, not by rule: the uniform draw keyed by (operator, button, how many times that press has become
     wanted), and each rule's delay the quantile of its own cue class at that shared draw. A rule said twice then
     presses at exactly the same frame. Not tried.
  2. A `shows` that isn't always true counts as a leaf of the cue, of the button's class.
  3. A test of invariance over the example lists: the same list with each rule said twice, with a condition moved
     between the cue and `shows`, and with a rule that can never fire added, plays the same presses. The first of the
     three is the test that would have caught this in round 71. docs/design/rules.md "What a second rule for one press
     buys (round 88)" has the lists and numbers to compare with.
- **Files:** packages/engine/src/planning/policy.ts, packages/engine/src/planning/policyplayer.ts,
  tests/policyplayer.test.ts, docs/design/rules.md
- **Weight:** 3
- **Why it helps:** casual gains can be believed again. A side gain: rewording a rule for the team page no longer
  draws new delays, so the comparison of two wordings has a smaller error. Cost: every casual and `logs` number moves
  (and `tight`'s a little, if its draw is keyed the same way: then the examples' and team-ab's numbers move too).

## 2. A search improves one list; what the other lists' searches found has to be carried over by hand

- **What happened:** the five tight searches, from the same list shape, kept a confirmed edit on two teams, a different
  one on each. Trying those edits on the other teams (three scratch scripts, four crossover runs) found more than the
  searches had: Akekuri's ultimate "below a 70% Stagger bar or with Rossi's combo lit", from Perlica's search, is in
  the final Mimino list. Dropping Akekuri's battle skill shows why one edit at a time isn't enough: on Gilberta's
  starting list it loses (−2.71% ± 1.32 on the search's 3 seeds, which dropped it there), and on the same list with the
  edit above it gains 5.9% (20 seeds). Without this step the ranking would have compared how lucky each search was.
- **Cause:** `--guided` proposes edits from the list's own fight only. With several lists it searches from each and
  pairs the final lists (compareGuided), but no edit goes from one to another. It joins two edits only when both passed.
- **Suggestion:** `efsim rules <scenario> <list> --guided --edits-from <other.rules.json>` (repeatable): the rule-by-rule
  difference between each other list and the one searched (the comparison `--out`'s ending already prints) becomes
  candidates of the first round, each alone and in pairs, a pair being tried even where one half is only neutral.
  `--rename <op>=<op>` swaps the slot's operator, and a rule of an operator the team lacks is left out. A slot sweep
  then ends with one more round per team, given the other teams' final lists. Not tried.
- **Files:** packages/cli/src/guided.ts, packages/cli/src/commands/rules.ts, packages/engine/src/planning/policyguide.ts,
  tests/rules-cli.test.ts
- **Weight:** 3
- **Why it helps:** it replaces cross.ts, cross2.ts and cross3.ts of this round's scratch folder, and makes "no
  candidate has a head start" a property of the command. The stage belongs in round 86's report point 1 (`efsim slot`).

## 3. Nearly half the searches that kept something weren't confirmed, and then nothing is left of them

- **What happened:** of 15 searches 3 kept nothing and 12 kept at least one edit. On the 48 fresh seeds 5 of those 12
  missed twice the error: −1.71% ± 0.76, −0.73% ± 0.48, −0.02% ± 0.44, +0.60% ± 0.78 and +0.64% ± 0.43. That is about
  1 h 40 min of search with no list at the end. Some of those paths' first edits may have been good; the
  verdict is on the last list only.
- **Cause:** an edit is kept when its gain is over twice its standard error, judged on 32 seeds that include the six it
  was chosen on, and a round tries 20 to 50 of them, for up to six rounds. With that many tries some pass by luck. The
  verification comes once, after the last round.
- **Suggestion:** measure two changes on the example teams with `guided-ab.ts --weak`, then keep what helps:
  1. The bar read on the seeds after the screening ones alone (the report's "fresh seeds" column has that mean), or a
     bar that rises with the number of edits tried in the round.
  2. When the final list isn't confirmed, the verification goes back along the path (`<out>.partial` has every
     round's list) and writes the longest prefix that is.
- **Files:** packages/cli/src/guided.ts, scripts/probes/planning/guided-ab.ts, tests/rules-cli.test.ts,
  docs/design/rules.md
- **Weight:** 3
- **Why it helps:** fewer rounds spent building on noise, and a search that found one good edit and two bad ones still
  gives the good one. Risk: a stricter bar finds small true gains later or not at all, which is why it is measured.

## 4. A chain of locked jobs dies at the 2 h limit, its places in the queue and its running search with it

- **What happened:** I queued the searches as four `with-lock --each` files. All four hit the background limit of 2 h
  after three to five finished lines. One search was killed 20 min into its run, and four more tickets lost waits of
  21 to 40 min (118 min together). Each time I wrote a new file with the lines left over, by hand. The last kill came with
  the round's end near, and the two Typhoeus teams' searches were cut.
- **Cause:** the limit counts the queue, and `--each` neither knows of it nor remembers what it finished. Each line of
  three workers waits for the line before it, so six searches of 20 min need well over two hours. premerge has the
  answer already (`--budget`, `partial`, exit 75, reuse of the passed steps); lock-each.ts doesn't.
- **Suggestion:** `with-lock --each` takes `--budget <min>` (110 by default, as premerge): it queues no further line whose
  estimated wait and run don't fit, lets the running one end, and ends `EFSIM-DONE <name> partial` with exit 75. The
  same command run again skips each line whose log ends `exit 0` for the same command at the same code (`--at`'s pinned
  commit), and says which. Not tried.
- **Files:** scripts/lock-each.ts, scripts/with-lock.ts, tests/testlock.test.ts, docs/design/tests.md
- **Weight:** 2
- **Why it helps:** "run it again" replaces a hand-made list of the rest, and no search is killed half way. Round 86's
  report point 4 (a yield) is the other half: this one is about the background limit, that one about fairness.

## 5. A refused edit is retried with a timer, never with the guard the list already has

- **What happened:** a rollout proposed "Akekuri's combo while SP below 200, before rule 2" on Gilberta's list: +3.04% ±
  0.62, refused because it cut Akekuri's own ultimate on 12 of 12 runs. The list's own rule for that press says "not
  during the ultimate"; the proposal left it out. The search retried it as "only 15 s / 17 s after Akekuri's ultimate", a
  timer nobody wants in a casual list. I tried it with the list's own guard by hand: nothing gained. The same gap cost
  Estella's casual search everything: +5.31% ± 0.61 confirmed, then refused because 18 of 96 runs cut the same ultimate.
- **Cause:** policydiag.ts `guardEdits` knows one guard, `since`. rolloutedits.ts writes a new rule for a press without
  looking at the conditions the list's other rules for that press share.
- **Suggestion:** (a) a proposed rule for a press the list has takes over the `not` conditions all its rules for that
  press share. (b) `guardEdits` first tries "not <the state being cut>" where the game shows it (KitBuff.visible:
  Akekuri's `zone_hold`), and the timer only where it doesn't.
- **Files:** packages/cli/src/rolloutedits.ts, packages/engine/src/planning/policydiag.ts, tests/policy-checks.test.ts,
  tests/rules-cli.test.ts
- **Weight:** 2
- **Why it helps:** the rounds go to edits that can be kept, and the kept ones are rules a person can follow.

## 6. Nothing keeps a search for a casual player from rules that player can't follow

- **What happened:** the brief wanted no timer in a casual list. Estella's casual search started from a list with timers and
  ended on one with a timer (complexity 112, "hardest cue: rank 7, a timer"). I read every candidate list by eye for
  timers and gauges, and wrote the timer-free variants by hand. One of those, the old list with its timer replaced by
  "Akekuri isn't in the ultimate any more", is the casual list now (+1.3% ± 0.4).
- **Cause:** `--penalty` prices complexity but excludes nothing, and the rank of a list's hardest cue is printed for a
  search and missing from `efsim rules --json`'s case rows, which carry `complexity` alone.
- **Suggestion:** `--max-cue-rank <n>` for `--guided` and `--search` (Learnability.hardestRank): no candidate with a harder
  cue, and a starting list over it is said, with the rules that break it. The profile could carry the default (`casual`:
  6, no timer). `hardestRank` goes in the case rows of `--json`.
- **Files:** packages/cli/src/guided.ts, packages/cli/src/rules.ts, packages/cli/src/commands/rules.ts,
  packages/engine/src/planning/policyplayer.ts, tests/rules-cli.test.ts
- **Weight:** 2
- **Why it helps:** a search for this player returns something this player can use.

## 7. The slot question took about fifteen scratch scripts again

- **What happened:** round 86's report point 1, a round later: a scenario pair for each of five operators, 75 starting
  lists from five templates, screens on 8 and 24 seeds, the crossovers, the finals under two players. Two needs that
  report doesn't name: a list's gain against its own team's base (`--json` pairs every case with the first one, here
  Mimino's, so choosing among Gilberta's lists compared two gains with wide errors), and both players in one table
  (two runs, joined by a script).
- **Cause:** as in that report. The pairing is fixed to the first case (rules.ts), though the rows carry the per-seed
  values that any other pairing needs.
- **Suggestion:** beside `efsim slot`: `efsim rules <cases…> --pair-with team` (each case against the first case of its own
  scenario; the first scenario's first case stays the reference of a second column), and `--player` repeatable, a column
  each.
- **Files:** packages/cli/src/rules.ts, packages/cli/src/commands/rules.ts, tests/rules-cli.test.ts
- **Weight:** 2
- **Why it helps:** the picks within a team get the small paired error, and the final table is one command's output.

## 8. The "Robustness" line compares runs with rolled crits against runs without

- **What happened:** for the Akekuri team it printed "delay 0 (a bot) 64,528; 0.3 s 90,753 (+40.64%); 0.6 s 61,228
  (−5.11%)": a bot 30% worse than a person. I spent a while looking for a list error before reading the code.
- **Cause:** packages/cli/src/rules.ts `evaluate` makes the middle runs through `seedRuns`, which sets the crit mode
  (`distributionCritMode`: rolled where the team has a crit trigger, seeded per run), and builds the other two jobs
  from the bare `scenario`: expected crits, so no crit-triggered layer. The bot is also one run, not a mean over seeds.
- **Suggestion:** all three through `seedRuns` (reaction 0, the given one, twice it), the same seeds, so the changes are
  paired. Under a `--player`, the 0.6 s figure is the plain player's: label it so or leave it out.
- **Files:** packages/cli/src/rules.ts, tests/rules-cli.test.ts
- **Why it helps:** it is the first line people read on how forgiving a list is, and wrong for every team with a crit
  trigger. A small fix; the printed numbers of such teams change.

## 9. `with-lock --at` doesn't see the files of a `<scenario>:<rules>` argument

- **What happened:** the first screen (75 cases) failed in both its lines after its turn came: its lists under scratch/
  weren't in the copy. Absolute paths worked, at the price of 400-character arguments in every log.
- **Cause:** with-lock.ts `commandFiles` takes each argument as one path. For a pair no such file exists, so it is
  passed over silently: nothing copied, nothing refused. Checked: the pair gives `copy: []`, the same two files as
  separate arguments give both.
- **Suggestion:** where an argument isn't an existing path and has a `:`, look at each side of it as a path (a `<ref>:<path>`
  one's left side isn't a file, so it changes nothing there).
- **Files:** scripts/with-lock.ts, tests/testlock.test.ts
- **Why it helps:** the check exists so that a missing input is found before the queue; the command round 84 added for
  slot questions goes past it.

## 10. A promoted example list broke another subsystem that had pinned it

- **What happened:** the new Akekuri list reads three cues the lean core refuses, and round 90 had landed with
  scripts/lean.ts playing the example's list. Three test files failed after my merge of main, just before the final premerge;
  the core now plays a copy of the old list (tests/helpers/rules/akekuri-plain.rules.json).
- **Cause:** CLAUDE.md says a list of a fixed shape is rule-lists.ts `fixedRules`, "never an example's list, which the
  searches keep improving", but nothing checks it, and the rule speaks of tests, not of scripts. Round 86's report point
  6 met the same in seven test files.
- **Suggestion:** a registry test over tests/ and scripts/: each file that names an examples/*.rules.json (or an example
  team it reads the list of) is entered as "any list" or "this list, because …", as tests/hit-log-readers.test.ts does for
  its field; and the lean core says in its census which example lists it refuses, by cue, so a promotion shows there
  instead of failing.
- **Files:** a new test in tests/ (registered in scripts/registry-checks.ts), scripts/lean.ts, tests/helpers/rule-lists.ts,
  docs/design/rules.md
- **Weight:** 2
- **Why it helps:** a promotion's reach is known before the merge. The lists change every search round.

## What worked well

- Paired gains with a standard error on common seeds, and seed ranges no search had used: ties read as ties, and the
  useless rule that led to point 1 stood out.
- `with-lock --each`: many searches from one call, with others' jobs in between, in spite of point 4.
- `<out>.unconfirmed` and the "Did not write" line saying why: no search was misread this time.
- The guided report's table of every edit tried, the losers too: point 2's reversal is readable in it.
- premerge stopping when main moved: the merge it asked for is what showed the lean core's break (point 10).
- `smoke --examples` and `lint:changed` after the promotion took minutes and named what read the lists.

## Outcome (round 110)

- 1 (A list's casual value depends on how it is written, and the search optimises the writing): closed: the player notices things, not rules (eb5e1300, 2894de75, 86bc9c17, 244ca1df); scripts/probes/player/wordings.ts checks it
- 2 (A search improves one list; what the other lists' searches found has to be carried over by hand): in the backlog (2026-12-24-backlog-after-round-110.md point 24, share 4)
- 3 (Nearly half the searches that kept something weren't confirmed, and then nothing is left of them): in the backlog (2026-12-24-backlog-after-round-110.md point 23, share 4)
- 4 (A chain of locked jobs dies at the 2 h limit, its places in the queue and its running search with it): done (f1b5def1, 73af51a7): agent A: `with-lock --each` ends `partial` before the 2 h limit and names the first line left; `--from <n>` goes on there
- 5 (A refused edit is retried with a timer, never with the guard the list already has): in the backlog (2026-12-24-backlog-after-round-110.md point 27, share 4)
- 6 (Nothing keeps a search for a casual player from rules that player can't follow): in the backlog (2026-12-24-backlog-after-round-110.md point 25, share 4)
- 7 (The slot question took about fifteen scratch scripts again): in the roadmap: "Next steps", "Who in this slot?" as one command
- 8 (The "Robustness" line compares runs with rolled crits against runs without): closed: fixed (3f7976e4)
- 9 (`with-lock --at` doesn't see the files of a `<scenario>:<rules>` argument): done (87423cbc): agent A: `--at` copies both files of a `<scenario>:<rules>` argument
- 10 (A promoted example list broke another subsystem that had pinned it): in the backlog (2026-12-24-backlog-after-round-110.md point 21, share 3)
