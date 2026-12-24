# Round 90: the lean core's foundation (2026-12-22)

Task: stage 1 of the lean core's migration (packages/lean: the kit compiler,
the Rust core, the comparison, the tests of the principles, the map for
stage 2); branch worktree-agent-afd2a2559839e02d3, merged at 6e6df5f1. The
preparation agent and stage 2's three agents come next. Points 1 to 4 are
theirs to have solved before the three start; what
docs/design/lean-core.md "Stage 2's map" already gives the preparation is
only named here. A suggestion says when it was tried; the others weren't.

## 1. Whole fights hide mistakes, and the small fights came late

- **What happened:** the core was equal to the engine over whole 300 s
  fights of the example team and about 100 builds, and still had mistakes
  only a small made-up fight showed: a fight shorter than a minute reported
  no damage for its first minute (player.rs). The helper for such fights
  (tests/helpers/lean-rules.ts `play`, `press`) was written after the rules,
  late in the round. It has no way to play a rule list:
  `play` takes presses, `press` an opener with `rules: []`. So the player's
  rules have no small test, and the rest was found by the final reviewer's
  900 random rule lists on both engines, a script that isn't in the
  repository.
- **Cause:** a made-up operator needs a GameData, skills, a kit and a
  scenario that both engines take; nothing built one, and the example team
  was the easy proof. Only one of the five example teams plays on the core.
- **Suggestion:** (a) stage 2's agents write a rule's small test with the
  rule, before its kits' fights: `play({ a: { skills, buffs, triggers } },
  presses)` in tests/lean-rules.test.ts is about ten lines a rule. (b) The
  preparation gives the helper a third function, or `press` an option, that
  plays a rule list on both engines, and keeps the random lists as a slow
  test with a fixed seed (both are on the map; the helper is what they need
  first).
- **Files:** tests/helpers/lean-rules.ts, tests/lean-rules.test.ts, tests/slow/lean-comparison.test.ts, packages/lean/core/src/player.rs
- **Weight:** 2
- **Why it helps:** a small fight names the rule that is wrong, a whole one
  only the first landing that differs. Until a set's first operator plays,
  small fights are the only proof most of its rules have.

## 2. Three agents would edit the same lists, constants and sentences

- **What happened:** at the end I looked for what three branches must all
  touch. The map names `act`, triggers.ts, `zones()` and the ceilings. It
  doesn't name these:
  - `CEILINGS` leaves 39 lines, 2 kinds and 4 state fields, so each agent's
    first feature needs it raised;
  - compiler/gaps.ts `DESCRIBING` and compiler/checks.ts `READINGS`, several
    entries a line;
  - tests/slow/lean-mutations.test.ts `BUILDS` and `UNSEEN`;
  - comparison.ts `engineWords` and `coreWords`, a pair each new part of the
    state joins (stacks, a trigger's cooldown, who is controlled);
  - scripts/lean.ts and the played teams of tests/lean-comparison.test.ts;
  - lean-core.md's numbers (3361 lines, 64 of 145 kits, 121 features) and
    its table of the core's files.
- **Cause:** each is one list for the whole core, which is right for one
  agent; the map was drawn by features and rule files, not by what the tests
  and the document share.
- **Suggestion:** the preparation puts each list at one entry a line, sorted,
  and splits the mutation test's lists by set (point 3). The briefs say:
  nobody edits the document's numbers or `CEILINGS`; each hand-back gives its
  sizes and its feature rows, and the lead writes them once a merge.
- **Files:** packages/lean/src/compiler/gaps.ts, packages/lean/src/compiler/checks.ts, packages/lean/src/comparison.ts, tests/lean-principles.test.ts, tests/slow/lean-mutations.test.ts, tests/lean-comparison.test.ts, docs/design/lean-core.md
- **Why it helps:** merges without conflicts in files nobody's feature is
  about, and no ceiling raised three times by habit.

## 3. Finding the fight that shows a table entry is a search, and each new feature needs one

- **What happened:** the mutation test changes every kind of entry of the
  compiled fight and wants another fight. Finding which builds show which
  entry took several rounds of scratch scripts over all builds, ending with
  four (Rossi controlled, in Frontiers, in Bonekrusha, in Eternal Xiranite)
  and ten lines of `UNSEEN` with a reason. With 8 tries an entry, some that
  do matter read as unseen; 25 were needed, and the test takes 87 s, over
  the 40 s at which a test file gets split. A rule list's entries aren't
  changed at all.
- **Cause:** the test plays only 300 s fights of one team, where most values
  of a field don't matter; each feature of stage 2 brings places these
  fights can't show.
- **Suggestion:** change the entries of the made-up kits' fights
  (tests/lean-rules.test.ts) too: each is a few hundred frames and was
  written so that its rule matters. A place counts as seen if any fight shows
  it, small ones first, the example team only for what is left. Then a test
  file per set, each with its own list. Whether the small fights cover most
  places has to be measured.
- **Files:** tests/slow/lean-mutations.test.ts, tests/helpers/lean-rules.ts, tests/helpers/lean.ts, tests/lean-rules.test.ts
- **Weight:** 2
- **Why it helps:** a feature's own small test then also proves its entries
  count, with no search for a build; the time stays flat as kits come in.

## 4. The census can't say which kits a set of features would let play

- **What happened:** dividing 121 features into three sets of equal work, and
  finding each set's first kits, needed "which kits lack only these?".
  `node scripts/lean.ts census` prints features with their kits as text. I
  parsed it with a scratch script (tried: that is where the map's sets and
  "25 of the 31 operators need all three" come from), which broke on weapon
  names with a colon ("Opus: The Living", "Type 42: Solemn Phalanx"). Piped
  into `head`, the command dies with an EPIPE stack trace.
- **Cause:** the census was written to be read, not asked.
- **Suggestion:** `census --json` (a record a kit: its name, what it lacks)
  and `census --with <feature>,…`: the kits that would play if these were
  supported, and for each other feature the kits it alone would then free.
  Each map row names its features by the census's own words, so an agent can
  paste its set.
- **Files:** scripts/lean.ts, docs/design/lean-core.md
- **Why it helps:** each of the three agents asks "what next?" after every
  feature; the answer is the order of their work.

## 5. A difference names the landing, not the rule

- **What happened:** `lean.ts match` prints the first landings that differ
  and the end state. The cause is usually earlier: a buff's end off by a
  frame shows seconds later as a crit or a damage. I looked for causes with
  scratch scripts that compared the states at many frames of a fight.
- **Cause:** the comparison was built as a check. `compareAt` takes frames,
  but nothing looks for the first frame.
- **Suggestion:** when a fight differs, `match` finds the first frame whose
  state differs by halving between the last equal frame and the first
  differing one (a state once different mostly stays so; say when it
  doesn't), and prints that state's differences with the presses and
  landings of the second before it. A pitfall for whoever extends the
  comparison: a thing whose time is over but which one side hasn't cleared
  yet (an infliction, Vulnerable) is no difference; both sides are asked
  what is so *now*.
- **Files:** scripts/lean.ts, packages/lean/src/comparison.ts
- **Weight:** 2
- **Why it helps:** each of stage 2's 121 features goes through this, and so
  does porting what round 91 changed.

## 6. The settled rules' reasons are in five places, and two statements are out of date

- **What happened:** the table "Settled rules" took reading landing.ts's
  comments, combat-mechanics.md, assumptions.md, tests and journal entries
  against each other. Two texts of docs/combat-mechanics.md contradict the
  engine's default readings:
  - §7.5: "casting the combo closes it" (the window); `combo-window-press` is
    `kept`: it runs on;
  - §3.3: the Combustion snapshot holds "ATK, attribute bonus, DMG bonus, Amp
    and Arts Intensity", marked settled, and again "Combustion's whole-side
    snapshot" in the part on snapshots; `combustion-snapshot-zones` is `atk`.
- **Cause:** a changed default updates the assumption's evidence; nothing
  ties the prose that states the same rule to it. Round 87's report (points 1
  and 3) named the same cause for landings.
- **Suggestion:** correct the three sentences, each naming its assumption.
  Then a check: a sentence in combat-mechanics.md that names an assumption
  writes its reading (`combo-window-press: kept`), and the doc test compares
  it with the registry's default.
- **Files:** docs/combat-mechanics.md, scripts/check-links.ts, packages/engine/src/assumptions.ts
- **Weight:** 2
- **Why it helps:** stage 2's agents write rules afresh from these documents;
  a rule written from §7.5 as it stands would be wrong.

## 7. The compiler's refusals cover what it takes apart, not what it forgets to

- **What happened:** kits are taken apart field by field, the rest refused by
  name (`gaps.rest`). The rule list wasn't: `filler` was never read, so a
  list saying "dive" played as if it didn't. Whole fights didn't show it; the
  final reviewer did.
- **Cause:** the pattern is a habit; nothing says where it is missing. A
  second hole of the same kind: a field taken out as `_name` is called
  harmless without a word why.
- **Suggestion:** a test that adds a field nobody knows to every object of a
  kit, a scenario and a rule list, one at a time, and wants a refusal naming
  it (the walk is `leavesOf` / `withLeaf` in tests/helpers/lean.ts, there for
  the compiled fight). What is ignored on purpose is `DESCRIBING` or a `_`
  name with its reason beside it.
- **Files:** tests/lean-border.test.ts, tests/helpers/lean.ts, packages/lean/src/compiler/gaps.ts
- **Weight:** 1
- **Why it helps:** "refuses by name" is what lets three agents add kits
  without checking that nothing was dropped silently.

## 8. No command compares the core's speed with another commit's

- **What happened:** the same code read 12.9 and 19.4 ms a rule run an hour
  apart, by the machine's load. Only two builds in one process, taking turns,
  gave a usable answer. `lean.ts speed` measures one build. For each question
  (kept sums, statistics, bit masks) I kept two .wasm files and ran a scratch
  script that loads both, checks that their answers are the same, plays them
  alternately and prints the median of the pairs' ratios.
- **Cause:** `npm run bench` compares processes, each with the engine's
  loading and compiling of kits around it, against which a few percent of the
  core disappear.
- **Suggestion:** `lean.ts speed --against <ref>`: the core of that commit
  built from its own files (at-commit's copy; build.ts keeps builds by the
  files' hash), then the two in turns on this tree's compiled fight, with
  bench-noise.ts's "decided". Where the border differs the old core refuses
  the fight; then each side compiles with its own compiler. The alternating
  half was tried as the scratch script.
- **Files:** scripts/lean.ts, packages/lean/src/build.ts, scripts/bench-noise.ts
- **Weight:** 2
- **Why it helps:** set B puts a condition into `zones()`, the hottest loop,
  and the map tells it to measure.

## 9. Traps for stage 2 that no test holds

- **What happened:** things I met, left out or saw in the engine, which an
  agent will find as a puzzling difference:
  - Round 91's hit-stops of melee operators: once they are in the engine,
    tests/lean-comparison.test.ts fails until the core has them.
  - From now on an engine rule changed by any round, where the example team
    meets it, fails the comparison in that round's branch, whose agent may
    never have opened packages/lean.
  - A new test file that loads the core calls `builtCore()` at its top level:
    the first build takes about 35 s, which otherwise counts in the first
    test's time limit.
  - rustfmt sorts the `mod` lines of lib.rs inside a group; the blank lines
    between groups are the layers a test checks.
  - A place where an optional field or a flag has one answer in every
    supported fight fails tests/lean-principles.test.ts: a feature and its
    first kit go in together.
- **Cause:** the core and the engine are two copies of the rules until stage
  5; the rest is written only in the code it concerns.
- **Suggestion:** the first two in every engine round's brief ("a changed
  engine rule goes into packages/lean too, where the core has it"), the last
  three in lean-core.md "What there is" under a short "To add a feature": the
  enum's variant, the compiler, a small test, the first kit, the mutation
  list, the census.
- **Files:** docs/design/lean-core.md, docs/review.md
- **Why it helps:** each cost me a failed run or more; the second will hit
  people who don't expect it.

## 10. A premerge with three minutes of tests waited 50 minutes

- **What happened:** after the final review's fixes, reuse left 70 of 392
  test files and 2 of 19 slow ones, about three minutes. It queued as a
  premerge and waited some 50 min behind rule searches, one of them 38 min
  past its estimate, while a premerge an hour older had passed. Meanwhile the
  tree must stay as it is.
- **Cause:** a premerge queues as a short job, beside a long one, only when
  expected at two minutes or less (premerge.ts `SHORT_HOLD_MS`), while other
  short jobs may take ten.
- **Suggestion:** raise `SHORT_HOLD_MS` to about five minutes, if playing the
  history's arrivals under it shows no longer waits for the others
  (lockqueue.ts `replayArrivals` plays them for `with-lock --history
  --what-if`, so far under another lane rule).
- **Files:** scripts/premerge.ts, scripts/lockqueue.ts
- **Weight:** 1
- **Why it helps:** three agents whose merges into main touch little but the
  core will have many such premerges.

## What worked well

- **The two reviews.** The plan's review cut the design before there was code
  to defend; the final one found what whole fights can't show.
- **Equal, landing by landing.** An exact target made every mistake visible
  at once; the engine's rule runs gave thousands of cases for free.
- **Rust's exhaustive matches**: a new variant names every place that must
  know it, and clippy's limits kept functions short without discussion.
- **One description of the border**, with serde naming the field where a
  mismatch sits.
- **Principles as tests**: the "used by a kept kit" test finds code nothing
  needs, which reading the code doesn't show.

## Outcome (round 110)

- 1 (Whole fights hide mistakes, and the small fights came late): closed: done (215d7995)
- 2 (Three agents would edit the same lists, constants and sentences): closed: the lists have an entry a line, the sizes are one agent's (a4d6f8ed)
- 3 (Finding the fight that shows a table entry is a search, and each new feature needs one): closed: done (215d7995)
- 4 (The census can't say which kits a set of features would let play): closed: done (215d7995), and `census --with`
- 5 (A difference names the landing, not the rule): closed: done (215d7995)
- 6 (The settled rules' reasons are in five places, and two statements are out of date): closed: done (1fa14b9c)
- 7 (The compiler's refusals cover what it takes apart, not what it forgets to): closed: done (215d7995)
- 8 (No command compares the core's speed with another commit's): closed: done (62019102, 6fefb9f3)
- 9 (Traps for stage 2 that no test holds): closed: done (1fa14b9c)
- 10 (A premerge with three minutes of tests waited 50 minutes): in the backlog (2026-12-24-backlog-after-round-110.md point 34, share 6)
