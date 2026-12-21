# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 412 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

## 2026-12-21: Round 84 A: test run records, lint's callers, scan tests' code, the guard, small tools

Goal: friction round 84's agent A, eleven weighted points of the round-73, 74, 75 and 81 reports (branch
worktree-agent-ade29cf05fdcdf8fa, base bc557a4d). Tooling only: nothing under packages/ or docs/design changed. All
points still held at the base and all are done.

- **The suites' run records** (round-73-b-runs-records 1): runstate.ts `RUNS_DIR` is a folder in the temporary
  directory under vitest, so a premerge no longer leaves `done-line-test.json` or `bench.json` in the checkout's
  scratch/runs/, nor writes over a real job's record. The report suggested vitest.shared.ts; that file is an input of
  every test file and of the pending logs' check, so changing it would have run both suites and snapshots' pending step
  again on every branch. runstate.ts reads the `VITEST` variable instead, which vitest sets in its workers and a job a
  test spawns inherits.
- **lint:changed's named tests** (round-73-a-lint-guard 1, round-73-c-records-docs-checks 1): test-inputs.ts
  `callersOf` adds the test files naming an exported caller of a changed function, one hop. On the report's own commit
  (1b9cc64a, `latestTimes`) it names tests/premerge.test.ts. Two limits came from running it over the last 40 code
  commits: a function with more than 8 callers is a hub, and a caller more than 8 test files name is left out (without
  the second, a change to `runActions` named 74 files through `advance`). `--related` prints them as "by callers". The
  line says what becomes of each file: "running 2 as the changed sources' own tests (…), 1 more within the 30 s
  budget", in place of "running 0".
- **A new `// scans:` header** (round-73-a-lint-guard 2) runs the registry's own tests, as an edit of
  registry-checks.ts does.
- **Scratch citations** (round-73-c-records-docs-checks 2): the words "scratch script" in a table row's first cell, a
  question, are no citation; docs/design/data.md's two rows were the only false notes. Every other prose form counts as
  before.
- **Code without comments** (round-73-b-runs-records 3): tests/helpers/code-text.ts `codeText` / `codeLines`, by the
  parser's tokens; the seven scan tests with a comment regex of their own use it. A helper of tests/ rather than of
  test-inputs.ts, which would have joined those tests' input keys with all it imports.
- **The guard** (round-74-a-teammates 3) leaves redirections out of a zmdlogs view's arguments wherever they stand:
  `2>/dev/null` had left a `2`, read as a fixture's name.
- **The --help test** (round-74-d-si-rossi 4, round-81-b-compiled-kits 2) takes any line comparing `process.argv[1]`
  with `import.meta.url` as an entry guard, and its message quotes scratch-template.ts's.
- **smoke --examples** (round-75-contribution 2) ends with `EFSIM-DONE smoke pass|fail`. The line alone, no run
  record: lint:changed and measure play the examples while a queued smoke waits, and doneJob would have written over
  its record.
- **The next round's number** (round-75-contribution 1): `node scripts/journal.ts round`, over every branch's and
  worktree's entries and the branches' recent commit subjects, so a round still running counts; `new` prints it too.
  The report's optional clash check isn't built: agents of one round share its number, so a check couldn't tell them
  from a clash.
- **"Closed by"** (round-73-b-runs-records 2): docs/friction/README.md step 4 leaves the line to the paperwork in an
  improvement round.

Seen and left: `test-inputs.ts --related` takes about 47 s of CPU for two scripts' files at the base too (its header
says about 15 s for the related set).

CLAUDE.md lines: [docs/for-the-lead/round-84-a.md](for-the-lead/round-84-a.md).

## 2026-12-21: Round 81 C: work not done (the rule searches' staged screen)

**Goal.** The owner wants the simulator much faster; round 81 goes after
work the engine needn't do. Agent C's part, the lead's suspicion 4:
whole fights played more than once (the example checks' counterfactual
re-plays, and every search candidate played in full on every seed), on
`efsim rules --guided` and `gear-loop` with the Si team.

**Done.**
- A census first: scripts/probes/speed/search-census.ts runs the
  searches with every batch of runs reported (rulespool.ts
  `observeBatches`: kind, runs, checked runs, CPU over every thread) and
  each round's candidates per seed (GuidedOptions.census). The screen was
  57.5% of the Si example's guided search (28.6% of one that keeps an
  edit, 16% of gear-loop's CPU); after 3 of its 6 seeds 27 of 36, 25 of
  45 and 10 of 34 candidates were below zero by over two standard errors,
  none of which the full screen sent on. checkRuleRun costs 0.89 of a
  plain run but is played only for the kept list's checks (passed
  candidates 3.8%, the verify runs, the example checks). A candidate's
  run is the current list's up to a median 4.6% of the fight (mean 23.6%):
  a fork from the current list's run would save at most a quarter of a
  candidate's run, not built. docs/design/rules.md "The search's staged
  seeds (round 81)" has the tables.
- guided.ts screens every candidate on 3 seeds first (`--screen-first`)
  and plays only those not below the bar (DROP_Z 2) on the other three;
  a survivor's numbers are the one-stage screen's. gear-loop reuses a
  search on a gear and list it has searched (deterministic), and plays
  the start once when the loop changed nothing.
- guided-ab.ts takes `--rules <team>=<file>`: every example list is at its
  optimum, so a search change kept nothing on them.

**Proof and numbers.** guided-ab, the stage off against on (screen 6,
confirm 24, max 32 seeds): the five example lists and four lists one rule
worse, the same final list on all nine, runs 7,032 → 5,910. Bench (one
exclusive ticket, at 17c275af and the tree): `rules --guided` on the Si
example CPU 295.6 → 225.5 s (×0.76, wall 93.9 → 75.8 s), from the list
without Rossi's combo rule 719.3 → 623.8 s (×0.87); `gear-loop --rounds
2` 1,728.6 → 1,801.1 s (one run each: noise; about 3% of its runs saved).
No engine change: µs per landing, the plain `efsim rules` runs and the
log replay are the base's.

**Dropped.** The confirm seeds staged the same way after twice the screen
seeds: no candidate sent on was below the bar there (0 of 13),
docs/tried/2026-12-21-guided-confirm-first.diff.

**Left.** gear-loop's CPU is its gear ascent (46–54%: gearrules.ts, not
this round's file; its marginal values and loadouts, few of them below
the bar) and its final comparisons (the runner-ups are within twice
their standard error by construction). A fork of the current list's run
at a candidate's first differing press is the one bit-exact saving left
in the guided search (about a fifth of its CPU), at the price of the rule
driver's state kept at every decision.

## 2026-12-21: Round 82: the enemy's attacks in simulations

**Goal** (the owner): "add enemy attacks so those combos light". A rules
run's enemy attacked no one, so round 80's slot ranking scored Ember,
Catcher, Purrchena and Snowshine with their attack-lit combos dark.

**Done.**
- EnemyData.attacks (packages/data enemyAttacks.ts): an enemy's attack
  skills from its SkillData (each DamageAction's frame from the skill's
  start and its element; Rhodagn ten skills, two of them Heat) and its
  rhythm from the logs. The logs record no enemy action; what attacks set
  off (Ember's listed ATK talent runs, Ember's and Purrchena's combos,
  Snowshine's and Catcher's bashes, Purrchena's blocks, Fluorite's
  Unpredictable) merged within 1 s gives 6.4 attack moments a minute pooled
  over 04d4, 7e19, 99fb and 2fd9 (04d4 6.8, Rhodagn's 7e19 6.6), a lower
  bound; the gap after a skill's last hit is set per enemy to that rate
  (Rhodagn 8.5 s, the Centurion 6.5 s). Charges every 75 s (04d4's Catcher
  combos 74.5 s apart; Rhodagn's interrupted charges one per 84 s, a lower
  bound). Every operator is attacked (04d4's blocks and bashes with Ember
  controlled). scripts/probes/enemy/attack-evidence.ts.
- An EnemyActionSpec `typical` (timeline/enemyattacks.ts): drawn by the
  seed alone, so every list on a seed meets the same attacks; one of each
  kind scheduled at a time (advance.ts schedules the next as one acts).
  rulesFight and the CLI's seedJobs add them unless the scenario times its
  own; engine assumption `enemy-attacks` (`typical`; `none` the old
  engine), simulation-only.
- The attacks are taken, never dodged: the logs agree where they can
  (each of Ember's 8 combos in 04d4 comes 1.8–2.7 s after a hit she took);
  whether a perfect dodge lights them is test 53 (a note added). Being hit
  changes nothing of the player's.
- Snowshine's combo needs her HP below 60%, which a dodging player never
  reaches (the owner): kit assumption `snowshine-combo-hp`, default
  `never` (the old interim trigger is `any-attack`); the snowshine-counter
  example no longer presses it.
- The rule driver's cues `attack` (an attack lands within `within`
  seconds, seen by its wind-up: no earlier than its skill's start, the
  SkillData lead; rank 3, player class `windup`, the Stagger class's fit)
  and `rhythm` (expected by the enemy's rhythm; rank 5, class `timer`),
  in the search's pool where a team kit reads an attack.

**Numbers.** measure --base 434e7538: no log's verdicts moved. team-ab:
all five example teams +0.00% (none reads an attack or charge; Rossi and
Da Pan only have a hit named "charge"). The slot ranking's re-runs (32
seeds from 1001, each list searched with round 80's budget; the reference
70,277 and Akekuri +12.01% as round 80): Ember −12.68 → −10.40%, Purrchena
−15.30 → −13.80%, Catcher −12.14 → −13.77% (her combo on charges adds
0.3%), Snowshine −15.34 → −15.34%, Fluorite −15.83 → −15.80%, Antal −13.85
→ −13.85%; the top five unchanged. Raising Snowshine's or Catcher's shield
on the `attack` cue lands the bash but costs Rossi's SP (−17.22% and
−18.30% with the rule); the searches drop or keep it accordingly.

**Problems.** The guided search, the gear loop and the diagnosis play
their jobs through diagnose.ts seedJobs, not rulesFight: the first Ember
search pressed her combo 0 times. Adding the attacks in playRules instead
broke the run checks (policydiag.ts checkRuleRun replays the job's own
scenario: "its combo trigger hasn't happened"); seedJobs puts them in the
job's scenario, which both read.

## 2026-12-21: Round 81 B: compiled kits measured, not built

**Goal.** Speed round 81, the lead's suspicion 3: the kits are interpreted
(each trigger, condition and value walks the kit's data every time it runs), so
a compile step where kits load could cut the work per hit. Measure first; stop
under about 10%.

**Done.** scripts/probes/speed/kit-walk.ts: a loader hook wraps the
interpreter's functions (expr.ts test, evaluate; decide, skillValue,
evalContext; eventMatches, causeMatches, triggersOn; the kit facts derived
again per call: allActions, valueKeys, kitSkill, timingOf, hasComboTrigger)
and counts their calls per landing, or makes every outermost call k more
times and reads the CPU it adds. About 60 calls a landing, mostly leaves and
lookups; 2.51 M outermost calls cost 0.25 s of the 4-seed Si rules run (about
9.5 s: at most 2.6%, 5.1 µs a landing) and 1.12 M cost 0.22 s of `zmdlogs
totals c77c` (17 s: 1.3%), the leaf reads a compiled kit still does
included. The profile agrees. The rule cues were compiled in round 78 and
earliestStart's conditions are 0.02 s. Numbers: docs/design/timeline.md
"Compiled kits (round 81)".

**Decision.** No compile step: its whole bound is under the round's 3% bar
for a change on its target, so the bit-exactness question never came up. The
re-derived kit facts (hasComboTrigger's scan with an evalContext per trigger,
33.7 k calls in the run; kitSkill's `find`, 9.5 a landing; earliestStart's and
startsBy's `ends` scan) are the cheapest leftovers, inside that bound.

## 2026-12-21: Round 81 A: buffs per hit measured, under the bar

Goal: the speed brief's suspicions 1 and 2 (every landing scans every buff;
the modifier totals are recomputed per hit though they change only with the
buffs), measured first, built only above a 10% bound.

Done: scripts/probes/speed/buff-scans.ts, a loader hook (round 79's spreads.ts
pattern) that counts per damage computation the buffs listed, active and
reaching, and that changed the damage, and how often the totals' inputs repeat
the last computation's; `--bound` makes the scans and totals ten more times and
reads the added CPU. Base 17c275af, under the lock: the Si team's 4-seed rules
run 23.4 buffs listed, 11.9 reaching, 4.8 changing the damage, 44.5% of the
totals repeats, the four parts whole 0.55 s of 11.23 s (4.9%, 11.6 µs a
landing of 236 µs); c77c 71.4 listed, 49.4 reaching, 5.0 changing, 14% repeats,
0.43 s of 17.08 s (2.5%). The numbers in docs/design/damage.md "Buffs per hit
(round 81)".

Decision: the suspicions hold as counts but not as CPU: removing the avoidable
half saves at most 2–3% of a rule run, 1–1.5% of a log replay; nothing built
(the brief's stop rule). The owner's later relaxation (small floating-point
drift allowed) doesn't change it: the bound is on the work, not on its order.

## 2026-12-21: Round 80: who takes the Endministrator's slot in the Si team

**Goal.** The owner: "there's other operators Endmin can be swapped with who will give significant boosts for both
Rossi and Si." Which of the owner's operators in the Endministrator's slot of the owner-gear Si, Mimino, Rossi team
gives the most damage.

**Done.** 26 candidates (every kit the owner has), each on its example build (4★ and 5★ at P5, 6★ at P0, Gilberta
P2, the owner's 2026-12-21 roster), placeholder gear (the build's own; the logs' most common loadout for the five
builds without gear or with T3), a starting list (the example's with the candidate's ultimate when ready, combo when
lit, battle skill from 200 SP) and one guided search each, the same budget for all and for the current list (4 rounds
of 14 edits, 4 screen and 16 confirm seeds, both starts). The final lists against the current team on seeds from 1001,
the top five on 48 from 2001 and under the casual player, the top three's contribution reports. Write-up:
docs/teams/si-mimino-rossi-endmin.md "Who could take the Endministrator's slot (round 80)"; the top three's
scenarios and lists in examples/variants/si-mimino-rossi-{akekuri,perlica,arcane}.*; the pairing probe
scripts/probes/teams/slot-swap.ts.

**Result.** Akekuri +12.01% ± 0.82 (32 seeds), +11.77% ± 0.80 (48 from 2001), casual +10.44% ± 0.94: her SP (combo on
Stagger, ultimate flares: +17% of the team's income) buys Rossi five more battle skills (seed 1: 30 against 25), and Thermite Cutter's
team ATK per skill SP is 5.6% of the team's damage. Perlica, Arcane and Pogranichnik +2–3% (a tie), Da Pan ties the
Endministrator, the other 21 lose 2–35%. Each of the top three raises both Rossi's and Si's own damage.

**Decisions.** Akekuri's list guards her combo outside her ultimate by hand: the search's list pressed it inside her
ultimate (+13.63%), which the example checks refuse (squad_atk, zone_hold cut). Laevatain was also played without her
ultimate (it keeps her controlled to the end: no swap back in the rule driver). Alesh's search's final list failed the
example checks, so his input list stayed.

**Gaps, named for the lead.** `efsim rules` has no `--player` (the casual numbers came through the probe, which
builds the rules jobs itself) and pairs lists only on one scenario (another team's list can't be compared: the
probe). On the owner-gear scenario the example checks flag Rossi's combo and battle skill as cutting ult_crit_damage
in about a third of runs at seeds 1001+, the current list included (11 of 32). The checks flag Da Pan's combo
spending Prep Ingredients and Avywenna's battle skill pulling back her Thunderlance EX, both by design. The
simulated enemy attacks no one, so the combos of Ember, Snowshine, Catcher and Purrchena never light. Every list's
robustness line has the bot (no delay) 25–35% below the 0.3 s player (not followed).

## 2026-12-21: Round 79: state sharing measured, not redesigned

**Goal.** The owner's speed redesign: keep TimelineState persistent but stop
paying a full copy per change (transient steps, grouped sub-records or
persistent maps), chosen by measurement. Round 78's three agents had named
the state's per-step spreads (34–36 keys, triggerState's per firing) and GC
as the wall left. Base 17c275af.

**Done.** A census first, as the brief asked: scripts/probes/speed/spreads.ts
(a loader hook counts every object spread of packages/engine/src and
packages/logs/src per site; `--maps` the state's hidden classes; `--double
<min keys> --repeat k` makes each such spread k more times and reads the CPU
it adds). The 4-seed Si rules run: 1.47 M spreads, 302 k of a TimelineState,
341 k of 26 keys or more; c77c's `zmdlogs totals`: 0.79 M, 121 k, 134 k. A
spread of a 34-key object takes 0.2–0.7 µs in a microbenchmark, several
times a 10-key one, so the state's spreads are the dear kind, but there are
few of them: under the lock, every spread of 26 keys or more costs 2.1% of
the rules run's CPU and 1.3% of c77c's, every spread at all at most 3.4% and
1.9%. The state's hidden classes: 9 in the rules run, one 93% of its spreads
(12 in c77c, 93%): its readers are near monomorphic already. The tables and
the designs' bound are docs/design/timeline.md "State sharing (round 79)".

**Decision.** No design kept: each can win at most what the copies cost, for a
change through 142 spread sites and the logs' readers. The cheapest stand-in,
an eager literal of every field at the five hottest state sites, benched
within the noise (the 32-seed Si rules run CPU 58.73 → 58.07 s; c77c 18.14 →
17.78 s over six pairs, one earlier bench's ×0.90 noise):
docs/tried/2026-12-21-state-copy-literal.diff. No engine code changed, so
identity, rule-runs and measure have nothing to prove; the probe, the docs
and the tried diff are the commit.

**What's left.** Both profiles are flat (no function above 6% self; GC 6.8%
of the rules run and 7.2% of c77c with the 64 MB young generation): about
50 µs of CPU per landing (landHit 37% of the rules run inclusive, its
triggers and actions a third of that), earliestStart 20%, checkRuleRun 29%,
start-up 16%. The levers are work not done, not cheaper copies.

**Dead end.** Microbenchmarks of V8's object clone by size were unstable
(the same size 0.03–0.5 µs by what the site had seen before; one run showed
an edge between 25 and 26 keys, the next didn't): the in-place doubling is
the number to read, not a microbenchmark.

## 2026-12-21: Round 78 C: the per-landing core's caches and the young generation

**Goal.** The speed round's agent C: the shared per-landing core (landHit,
runTriggers / runActions, situationAt, buffModifiers, computeDamage), from
allocation and line profiles of a rule run and of `zmdlogs totals c77c`,
every change behaviour-preserving to the last digit.

**Done.** Engine: context.ts `enemyHpAt` reads a sorted copy kept per
scenario list by binary search (it sorted a copy per call: 1.3% of c77c);
damage.ts computeDamage sums its zones in one pass (`zoneTotals`, the same
order of additions and products); actions.ts addBuff looks for the owner's
last cast only for a skill the owner can cast (`castableSkill`), and
runTriggers / eventMatches allocate nothing per trigger asked (`NO_STACKS`,
a module-level `has`); situation.ts situationAt reads its buff parts from
`buffPartsOf`'s last eight answers (half of a log replay's situations were
at a frame and buffs list asked before) and buffs.ts buffModifiers keeps
its last eight answers too (a third of its calls repeated one). Both are
rings of plain entries keyed by the buffs list (never changed in place),
operator, frame and context or cast: a WeakMap by list made an insert for
every new list, and the ring measured ×0.97 against it on c77c. Then the
largest single cost: GC was 14–18% of a log's replay and 7–8% of a rule
run, the default 16 MB semi-spaces scavenging the live states again and
again. packages/data heap.ts `SEMI_SPACE_MB` (64) goes to the CLI
(package.json's `efsim` script, main.ts's shebang), the test forks
(vitest configs' `execArgv`) and every replaying or rule-playing worker
(`WORKER_RESOURCE_LIMITS`: measure's, the rule pool's, the hits workers');
tests/young-generation.test.ts keeps the places in step. A flag set at run
time (v8.setFlagsFromString) reaches only isolates made later, so it is a
command-line flag and a worker's resourceLimits, never a call.

**Numbers** (unlocked benches, load 6–8 on 4 cores; `to quote` lines in
the hand-back): `zmdlogs totals c77c` base → head wall 58.5 → 42.7 s, CPU
65.1 → 51.6 s (×0.79; the engine changes alone ×0.97 and ×0.97 for the
ring, the young generation ×0.82 of the rest); the 32-seed Si-Mimino-
Rossi-Endmin `efsim rules` CPU 28.6 → 27.2 s (×0.95); four replay-heavy
test files CPU ×0.76 from the young generation. 128 and 256 MB semi-spaces
measured the same as 64 within the noise. Identity against 17fc5628:
same (every development log and hold-out, the compiled data); rule-runs
digests the same.

**Left.** What remains in the per-landing core is flat: runTriggers 3.6%
of c77c (its triggerState spread per firing a third of that: a persistent
triggerState has 53 readers), landHit 3.1% (its landing record's
conditional spreads), situationAt 1.7%, buffModifiers 2.4% with its
uncached body, computeDamage and computeHit under 1% each. The c77c
profile's large costs are the replay's own (resources.ts `sig` 12%,
replayrecord.ts `sample` 10%, agent A's) and GC; the state records'
per-step spreads (34–36 keys, triggerState about 63) are what the young
generation now absorbs.

## 2026-12-21: Round 78 B: the rule run path's speed

**Goal.** The owner asked for a much faster simulator; round 78 optimises
the TypeScript. Agent B's part: the rule run path (`efsim rules`, `rules
--guided`, gear-loop): checkRuleRun, the rule driver (policy.ts), timing.ts's
gates and advance.ts as the driver calls them. Every change the same
numbers to the last digit.

**Done.**
- checkRuleRun (policydiag.ts) cost twice the play it checks (the lead's
  profile: 30% of a rules run against playRules' 25%). Its own replay loop
  is simulate's (init, apply each press, advance to the end), so `replays`
  now reads that loop's end state instead of running simulate again; a
  press's counterfactual with the press is the replay itself (the state
  before the first press past the 2 s horizon, advanced there); the run
  without the press is played only where some buff of the ultimate isn't
  live with it. The checks' CPU ×0.33–0.36 (scratch probe, the Si team's
  seeds 1001–1008 and an Estella list without its guard, 1–8, both
  starts); the verdicts the same.
- The rule-runs probe takes `--check` (checkRuleRun's verdicts in each
  digest), `--guide` (the run through guideRules, its record in the
  digest) and `--rules <file>` (another list for one team): the checks and
  the guided search's analysis had no digest of their own. Every example
  list, both starts, 3 seeds, `--check --guide`, and the unguarded Estella
  list's 8 seeds `--check`: the same as at 17fc5628.
- policy.ts compileCue: each cue's test built once per cue object (the
  kind dispatch was a chain of `in` checks at every read; the guided
  search's analysis reads about 45 cues at every frame). Guided runs' CPU
  9.50 → 9.17 s (×0.965).
- guided.ts: candidates are played without guide records (guideRules'
  analysis costs ×1.20 a run's CPU: bench, rule-runs `--guide` against
  plain); only the current list's are read, so the list a round keeps gets
  them by playing its runs again with them (withGuides, which checks each
  run's sustained DPS). The search's output the same but its run count and
  time.

**Numbers** (`npm run bench -- -n 2 --lock` at 17fc5628 and 8e46415f): `efsim
rules` on the Si team's example (32 seeds and their checks, the 0.6 s and
bot runs) CPU 29.08 → 23.50 s (×0.81); a small guided search (the Si list
without Rossi's combo rule, `--guided --rounds 2 --edits 6 --random 2
--screen-seeds 4 --confirm-seeds 8 --check-seeds 0 --verify-seeds 0`, one
round kept) CPU 209.2 → 141.3 s (×0.68), wall 119 → 55 s. Proof: `npm run
measure -- --base 17fc5628 --with-smoke --with-team-ab 17fc5628
--with-identity 17fc5628 --with-rule-runs 17fc5628` (identity same,
team-ab unchanged, rule-runs every list the same, smoke passed); rule-runs
`--base 17fc5628 --all --zero --seeds 3 --check --guide` every list the
same (CPU 59.7 → 43.6 s); the guided search's output the same (cli-ab).

**Dropped** (docs/tried/): sharing the run without a press between the 2 s
check and readAfter (2026-12-21-check-run-chain-sharing.diff: 15.05 →
15.67 s, noise; readAfter runs on few presses); copying the guide's cue
answers over frames the driver didn't visit
(2026-12-21-guide-quiet-frames.diff: 8.83 → 8.88 s; the driver visits most
frames, a basic attack pressed makes the next frame a visit). Found on the
way: the guide record differs between the `frames` and `events` steppings
at the base already, in its buff givers' counts alone (the frames
stepping's states are new objects every frame, so guideRules' `seen` set
counts a buff applied the frame before twice); the cue bits agree.

**What's left.** A rule run's play is the timeline's own work: in a 4-seed
Si profile of playRules, advance (stateAt) 50% and applyNow 17.5%, landHit
alone a third of the play; the driver's own judgements (startsNow and
gatesFrom, nextChangeAfter, comboIcon, buttonSkill, its loop) about a
quarter, spread over functions rounds 55, 57 and 65 already cut, none above
10%. checkRuleRun is now about one simulation (its replay, which `replays`
needs) and a fifth more (the runs without a press).

## 2026-12-21: Round 78 A: the log replay path faster

Goal: a faster log replay (`zmdlogs totals`, measure, the suites' replays) with every number the same, base 17fc5628. Proof: `node scripts/identity.ts --base 17fc5628 --full` "same" (0 of 103 development logs, 0 of 30 hold-outs, data the same) at the final commit.

What was done, by profile (`node scripts/profile.ts --no-lock -- zmdlogs totals c77c`):

- resources.ts rebaseCooldowns: the rate buffs compared by identity per operator, not a JSON signature per operator per buff change; the rated list kept per buff list (a WeakMap: state buff lists are never changed in place), an unchanged list returning at once.
- replayrecord.ts sample: one pass for the live buffs, indexed by owner and id for the decided kit ids only; a sample where the buff list and every buff's activity are the same as the last one returns at once; open records reused where their expiry didn't move.
- timing.ts startsBy (agent B's file, its own commit): whether earliestStart's frame is by a limit, without searching past it. replayedSkill, inferredPress and the unlogged step ask it; a refused press's words are made when read.
- Resumable replays: cutTails' reruns (12 of c77c's 20 replays, 32 of d572's 40) start from a snapshot of the run without the cut, taken every 8 cast steps, at the last one before the first step that differs (replayrun.ts resumePoint; the recorder and the landing watch save their state too). A rerun only resumes when the casts differ in cutAt/whiffs alone and the run's inputs, crit mode and holds are the same objects.
- onesided.ts logIndex appended in place (3.5 GB of quadratic allocation on c77c); holds.ts Bellman-Ford by index; holdinputs.ts heldTicks returns before building a buff's key and frames unless it ticks by the frame.

Numbers (bench, base → head): c77c `zmdlogs totals` CPU 60.96 → 19.03 s (×0.31); d572 36.54 → 22.55 s (×0.62); measure's replay seconds over the 103 development logs 581 → 431 s (`zmdlogs list --costs`, both under load). c77c's allocation 15.4 → 9.3 GB.

What is left: of c77c's 16.8 s sampled, replayOnce's casts (castSkill, runTriggers, advanceHeld: the engine's per-frame work, B's and C's files) and GC (about 13%); sample is 1.3 s. The second replayKitBuffs pass (reaction levels) repeats the whole cutTails sequence; sharing it across passes needs the pass's inputs proven equal and was left.

Dead ends: none dropped. The last pair (77eade61, a refused press's lazy words and startsBy for the unlogged step; 1f10f60a, heldTicks' early return) benched ×0.98 CPU on c77c under load, below the round's 3% bar, though the profile put makeCast at 4.17 → 2.95 s: kept, the lead's call.
