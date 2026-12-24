# Round 92: the lean core prepared for stage 2 (2026-12-22)

Task: stage 2's preparation (docs/design/lean-core.md "Stage 2's map"): the
seams, the player's tests, two refusals, crit mode `expected`, the ceilings,
then round 91's hit-stops ported; branch worktree-agent-a8b090efc08a3a080,
merged at f5541ac2. Points 1 to 4 concern the three agents of stage 2 while
they work; the most costly come first. A suggestion says when it was tried;
the others weren't.

## 1. A rule can have a test that passes without it, and nothing says so

- **What happened:** the review broke 15 rules of the Rust core one at a
  time. Five survived, and three of those mattered. One had a test whose
  title was the rule ("never comes to a jump among the frames another one
  skips"): its second press would have waited anyway, so it passed with the
  rule deleted. I had written that test and not seen it fail.
- **Cause:** tests/slow/lean-mutations.test.ts changes the entries of the
  compiled fight, not the core's code. A rule that no entry stands for (an
  order, a frame a hold starts from, a filter in schedule.rs) is held only
  by what the author thought to try, and trying means editing Rust, running
  the tests and putting the text back by hand.
- **Suggestion:** a script that takes a file of the core, one line of it and
  the line to put there, runs tests/lean-rules.test.ts and
  tests/lean-player.test.ts, says which tests failed and always restores the
  file; several in one edits file. Tried as a scratch script for nine
  changes (three of the review's rules, six of the hit-stops'): 30 to 60 s
  each, most of it cargo's build, and every one was noticed in the end. It
  should work on a copy (scripts/at-commit.ts), since mine wrote into the
  tree and would have left a broken rule there had it been killed. Then "To
  add a feature" step 4 can ask for its output in the hand-back.
- **Files:** scripts/lean.ts, docs/design/lean-core.md
- **Weight:** 2
- **Why it helps:** stage 2 adds about 120 features, each with a rule's test;
  the reviewer otherwise does this search by hand for each set.

## 2. The map's tables and sizes come from scripts that weren't kept

- **What happened:** the map gives a count for each of about 100 features,
  which kits need which sets, and a table of sizes. I kept them current with
  two scratch scripts: one with every row of the three tables in it, filled
  from the census, naming features that no row has and listing the kits by
  the sets they need; one that counts lines, kinds and state fields. They go
  with the worktree. The first also deleted two hand-written rows (the
  enemies') when I ran it again; the diff showed it.
- **Cause:** tests/lean-principles.test.ts counts the same three sizes, but
  they show only when a ceiling is broken. The counts in the map are prose
  that nothing checks: `event heal` stood at 1 while 6 kits needed it.
- **Suggestion:** (a) `lean.ts sizes`: the three numbers against their
  ceilings and the three largest files, through the test's own functions,
  moved to tests/helpers/lean.ts or the script. (b) `census --sets`: reads
  the feature words in the map's three tables (the text in backticks in a
  row's first cell) and says which counts are out of date, which features no
  row has, which rows no kit needs any more, and the kits by the sets they
  need. It should only report: the rows are written by hand.
- **Files:** scripts/lean.ts, tests/lean-principles.test.ts,
  tests/helpers/lean.ts, docs/design/lean-core.md
- **Weight:** 2
- **Why it helps:** each hand-back of stage 2 has to give its sizes and its
  feature rows, three agents take features out of the same tables, and the
  lead merges them.

## 3. "Plays" was asked in a setting that made it easier

- **What happened:** three numbers of the map were too kind, and none
  through a wrong rule. The census tried each kit alone, so five weapons
  that wait for a teammate's heal seemed to play (75 kits, really 70). The
  other builds tried only weapons the team's operators can wear, so 26 of 71
  weapons and sets that play were never compared. And every fight was against
  one enemy, though the example team is refused against 145 of 451. The
  review found the last two; the first showed only when I tested that the
  builds cover what the census says plays.
- **Cause:** the compiler leaves out what nobody can set off, which is right
  for a fight, but it makes "compiles without a refusal" depend on the
  company a kit is tried in. The numbers were quoted without that setting.
- **Suggestion:** two are fixed (the census puts each kit into the example
  team; tests/slow/lean-builds.test.ts checks its own coverage). Left: (a)
  `census --enemies`, the team against every enemy, by what is refused; tried
  as a scratch script of 20 lines, a few seconds. (b) A second team in the
  census once another example team plays, a kit counting as playing only in
  both. (c) In the map's text, each count beside the setting it was taken in.
- **Files:** scripts/lean.ts, docs/design/lean-core.md
- **Weight:** 1
- **Why it helps:** the same trap waits for each set: a new event has
  customers that stay hidden until somebody in the team makes it.

## 4. The random fights that find the most are rewritten each time

- **What happened:** round 90's reviewer wrote 900 random rule lists, round
  92's 876 random fights (1 to 4 operators, weapons, sets, enemies, both crit
  modes), and I ran 1000 more lists twice, by cutting the test file up with
  sed into a scratch script. The random fights found this round's one wrong
  result (a Stagger bar at exactly 20%). Only the 60 lists are in the
  repository, on one team, their count a constant in the test.
- **Cause:** the maker of random lists is inside
  tests/slow/lean-random-lists.test.ts, where only vitest reaches it, and
  the maker of random teams was the reviewer's own.
- **Suggestion:** `lean.ts random --count n --from seed [--teams]`: a random
  list, with `--teams` also random operators, gear, enemy and crit mode among
  what compiles, and the seed of each that differs. The test then calls the
  same function for its 60.
- **Files:** scripts/lean.ts, tests/slow/lean-random-lists.test.ts,
  tests/helpers/lean.ts
- **Weight:** 2
- **Why it helps:** each set can run a thousand before its hand-back, on the
  features it just added, and a reviewer starts from there.

## 5. An engine round and a lean round changed one rule side by side

- **What happened:** round 91 changed the hit-stops while the lean core's
  files were mine. It refused them by name and played the comparison tests on
  kits without them (`fightWithoutHitStops`, words in test names, one line on
  the mutation test's list). At the merge eight files conflicted, four of
  them tests I had restructured, and the right answer was to take my side of
  eleven named paths and port on top. Two others had merged cleanly and
  still had to be put back: a clean merge there would have left tests that
  play less than their titles say.
- **Cause:** "both cores in the same round" (CLAUDE.md) assumes one agent
  holds both. With two, the switch-off is spread over six files under tests/.
- **Suggestion:** what worked, as a rule in lean-core.md's "Until stage 5"
  paragraph: the engine round adds only the refusal and one switch in
  scripts/lean.ts `readFight`, which every comparison reads, so that turning
  it on again is one deletion; the lean agent ports early on a throwaway
  branch that merges the other's, and keeps the port as one commit. My trial,
  made hours before the merge, then applied without a conflict and was equal
  at the first run.
- **Files:** docs/design/lean-core.md, scripts/lean.ts
- **Weight:** 1
- **Why it helps:** `combo-window-cooldown` moves to `shut` during stage 2,
  and round 95 changes cooldowns, both while three agents hold the core.

## 6. `speed --against` rarely decides, and advises an option it lacks

- **What happened:** before the port it gave ×0.97 (×0.95–×0.99); the final
  runs were undecided (×0.93–×1.02) at a load of 5, pairs from ×0.63 to
  ×1.40. Its advice was "a quieter machine (--lock)", but `lean.ts` has no
  `--lock`. Until the port it also compared runs, though a changed rule gives
  the same seeds other fights (6% fewer landings with the hit-stops), which
  would have read as a gain. It compares landings now.
- **Cause:** the words come from scripts/bench-noise.ts, written for `npm run
  bench`. One pair is 16 fights, about 0.2 s, short against what the other
  worktrees do to the machine.
- **Suggestion:** a `--pairs <n>` option, and the advice as a parameter of
  `verdictWords`: here "more pairs (--pairs), or under with-lock". Whether
  more pairs decide it at this load is to be tried first.
- **Files:** scripts/lean.ts, scripts/bench-noise.ts
- **Weight:** 1
- **Why it helps:** set B adds a condition to the hottest loop, where the map
  asks for a measurement.

## 7. Deleting a whole line with edit.ts leaves an empty one

- **What happened:** taking an option out of scripts/lean.ts with four
  blocks of an empty new text left four blank lines, one inside the header
  comment that `--help` prints. Neither lint nor the typecheck says a word,
  and I committed them; I found them two hours later while reading the file
  for something else.
- **Cause:** a block replaces a substring, and the old text ends before its
  line's newline. The header says "empty: the old text is deleted", which for
  whole lines reads as if the lines go.
- **Suggestion:** where the new text is empty and the old text covers whole
  lines (a line's start before it, a newline after), take the newline too; a
  part of a line stays as now. `--reverse` then needs to know it, or refuses
  such a block.
- **Files:** scripts/edit.ts, tests/edit-guard.test.ts
- **Weight:** 1
- **Why it helps:** every agent deletes lines this way, since CLAUDE.md sends
  them to edit.ts.

## What worked well

- **The code review by a fresh agent**: the one wrong result, the rules
  without a test and the sets that couldn't have committed alone were all
  invisible from inside the round.
- **Made-up kits both engines play** (`play`, `press`, `follow`): about ten
  lines a rule, and the engine is the expected answer.
- **Trying the port early** on a throwaway branch: it showed what the plan
  had missed (a hit whose launch nobody knows) while there was time to ask.
- **Refusals by name**: the merge with new kit fields failed with the words
  of what was missing, never with a wrong number.
- **`runstate.ts wait`** and premerge's reuse: the final premerge took 16 min
  and passed the first time.

## Outcome (round 110)

- 1 (A rule can have a test that passes without it, and nothing says so): closed: `lean.ts break` (6667c011)
- 2 (The map's tables and sizes come from scripts that weren't kept): closed: `lean.ts sizes` and the census (42c936e3)
- 3 ("Plays" was asked in a setting that made it easier): waits for stage 3 step 5, the last refusals (2026-12-24-backlog-after-round-110.md, "Waiting")
- 4 (The random fights that find the most are rewritten each time): closed: `lean.ts random` (af052cf5)
- 5 (An engine round and a lean round changed one rule side by side): closed: that round is over; CLAUDE.md now puts a changed rule into both in one round
- 6 (`speed --against` rarely decides, and advises an option it lacks): in the backlog (2026-12-24-backlog-after-round-110.md point 5, share 1)
- 7 (Deleting a whole line with edit.ts leaves an empty one): in the backlog (2026-12-24-backlog-after-round-110.md point 13, share 2)
