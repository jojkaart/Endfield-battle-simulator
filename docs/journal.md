# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 419 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

## 2026-12-22: Round 86: Akekuri's team as the example, and who takes Mimino's slot

**Goal** (the owner, 2026-12-21): "consider the Si, Mimino, Rossi, Endmin
team replaced with Si, Mimino, Rossi, Akekuri team from now on. Also, run
a sweep to see if Mimino is the best option for her slot in the team."

**Done.**
- Akekuri's gear: the owner confirmed the Frontiers set and full upgrades,
  the pieces not; "most likely" datafield.cc's set, now worn in place of
  the placeholder (−0.46% ± 0.86 on the same list: noise).
- The reference: five guided searches at a larger budget (each operator in
  slot 1, two starting lists) kept nothing over round 80's list; Si,
  Akekuri or Rossi first tie, Mimino first no better. Akekuri's battle
  skill rule dropped (+0.39% ± 0.52), her ultimate's rule moved above
  Rossi's (the same play).
- The sweep: 26 candidates in Mimino's slot, three to four starting lists
  each (8 seeds), one search at round 80's budget, 32 seeds from 1001; the
  top five at the reference's budget, 48 seeds from 2001, tight and casual.
- The team promoted to examples/, the Endministrator's three files to
  examples/variants/ with the tests that pin that team; Gilberta's team
  kept as examples/variants/si-gilberta-rossi-akekuri.*; page
  docs/teams/si-mimino-rossi-akekuri.md.

**Result.** Mimino isn't the best: Gilberta +25.91% ± 0.73 (casual +10.88%
± 0.96 on her plain list; in Mimino's own gear +17 to +25%, casual +9.6%),
Arcane +8.50% ± 0.73 (casual +7.69%), Pogranichnik +8.91%, Perlica +7.28%,
Liino +4.31% (these three about 0 played casually); the Endministrator ties
Mimino (+0.15% ± 1.04). Mimino's battle skill takes a net 50 SP 15 times a
fight from Rossi, and Rossi's own Lifts keep the Vulnerable her Ambrage
needs (37.4 of 38.4 battle skills with Gilberta). The new example team is
+11.5% over the Endministrator's (casual +10.3%).

**Decisions.** The candidates' lists were found under the tight player: for
Gilberta the longer the search, the worse the casual player did (+10.9,
+9.1, +7.8%), so the page gives the owner the plain list first. The sweep
ran on one tree (932a3b8d with the gear); main was merged after it, and the
rows the old example checks had touched (Mimino first, Pogranichnik's long
list) were played again there.

**Problems.**
- Ardelia's ultimate threw ("13 landings of 11 planned"): a jump during a
  hold skips too little (docs/open-problems.md, "A jump under a running
  hold skips too little"). An engine fix moves logs, so it is left; her row
  was played in a copy with that throw off.
- The lock's queue: up to 65 min of wait per ticket. Resumable batch
  scripts that read their inputs when their turn comes kept the waits to
  one per phase, but one held the main lane 24 min past its estimate and
  was stopped for the lead's premerge.

**Left.** The owner's gear for Gilberta and `efsim gear-loop` on that team;
lists searched under the casual player for the top two; the controlled
operator on the new team.

## 2026-12-22: Friction round 84: the paperwork

Goal: round 84's paperwork (docs/friction/README.md step 5), from main at d1a7307e, after its four branches (base
bc557a4d) had merged.

- **The new backlog**, docs/friction/2026-12-22-backlog-after-round-84.md. Round 84 read 69 points (rounds 73 to 81;
  round 73's backlog had none): the commits and the four journal entries name 44, all done whole. Each of the other 25
  was checked in the code at d1a7307e: one was done before the round (the owner's gear scenario, committed by round 76),
  24 still hold and are carried as 20 points, where several reports ask for one text (the speed rules, two doc
  comments, two lines for the lead).
- **Brought back from the parked list**: round 5's "Status and Stagger modifiers identified by their `source` text",
  which round 75's contribution report hit again. Nothing newly parked: every carried point is a first carry.
- **The accuracy list had stale entries**: the Si boss's revival was modelled in round 47 (44c69e39) and is dropped;
  the staged rule search (round 81), a cut tail's own actions and one rule for what a jump skips (both round 55) now say
  what was built and what is left. Nothing in the paperwork checks that list against the code; an accuracy round that
  works on an entry should close it there.
- **The outcomes, the summary** (docs/friction-done/2026-12-22-round-84.md) and the move of the nineteen files to
  docs/friction-done/; the roadmap's friction line points at the new backlog.
- **Problem**: the brief had no final-checks lines, as in round 73, and the agents' worktrees were gone. The suites'
  results per commit are in premerge's step records (efsim-premerge-steps.jsonl beside the test lock, in the git
  folder), which filled the summary; whether agent C ran snapshots:update is in no record.
- **The next round** has 56 points (80 weighted): the backlog and the reports of rounds 82, 83, 84 (A
  to D) and 87. That is two rounds of up to four agents: the tools first (guard and lint, the lock and test-inputs, the
  rules tools, small views and docs), then the engine, the log replay and kits, once nothing else is changing them.

Documentation only: no code changed and no snapshots:update was needed.

## 2026-12-21: Round 85: rollouts from the rule lists' own fights

**Goal** (the owner): "The tree search could find the rotations that
improve the DPS and then the system could try to match what rules could
produce that result or close to it." The tree search and the guided rule
search had never talked to each other, and round 81 had found every
example list at the guided search's own optimum.

**Done.**
- Engine planning/rollout.ts: a rule list's fight forked at its own
  decisions (policy.ts playRules goes on from a PolicyFork), another
  decision made there, the list playing on; planning/ruleproposals.ts reads
  the deviations for guards, new rules, sequences and drops. The probe
  scripts/probes/planning/rollouts.ts collects, reports, explains, plays
  whole improved fights and searches; cli rolloutedits.ts is the source of
  candidates for a search.
- Stage 1, the headroom: whole fights in which the better decision is made
  at every moment, each picked on futures the fight never plays: +16.5% ±
  2.6 on the Akekuri team, +8.8% ± 3.4 on the Kay team. The beam's best 8 s
  wins its stretch and loses twice as much by the next minute; six sevenths
  of a hindsight pick's gain at 60 s is the seed's future.
- Stage 2, the rules: from the committed Akekuri list (932a3b8d) the guided
  search keeps nothing (385 s of CPU), rollout edits alone +5.3% ± 0.8 (544
  s); on the Endministrator's team +4.95% ± 0.7, on Kay's nothing. Both
  Si teams' lists pressed Rossi's ultimate the moment the gauge filled; it
  belongs after Rossi's second combo, whose crit buff it reads.
- Stage 3, in the guided search (`--rollouts stuck|every|none`, default
  `stuck`: in the round after one that kept nothing). guided-ab over three
  teams' example and weakened lists: +5.8%, +6.7% and +3.8% on three of six
  where the search without them had stopped, the other three the same, for
  2.7 times the CPU. At the command's defaults: the Akekuri team +11.2% ±
  0.8, the Endministrator's +9.8% ± 0.8, Estella's +4.7% ± 0.3 on fresh
  seeds, all passing the example checks; the lists are
  examples/variants/<team>-rollouts.rules.json, the examples unchanged.
- docs/design/rules.md "Rollouts from the list's own fight (round 85)" has
  the tables.

**Decisions.** The gear is the variant files' as committed at 932a3b8d
(round 86 changes Akekuri's). The condition of an edit is judged over many
moments with one future each: never picked per moment, it can't see the
future. A candidate is judged by whole fights, not by rollouts: the paired
noise of 300 s stops growing while an edit's gain adds up.

**Problems.**
- The precise player's best list is worse for a casual one (−2.1% ± 1.0):
  a Lift is over before they see it. Searched under `--player casual` the
  rollouts find another edit (Akekuri's ultimate no longer waiting for
  Rossi's: +3.6% ± 0.9 casual, −2.2% ± 0.8 tight).
- First-order estimates mislead: two edits in three lose when played, a
  battle skill on the shared SP pool the worst (−38%).
- The example checks refused most of the found lists until round 84 C's
  fix came with the merge (false cuts of Rossi's `ult_crit_damage`); the
  `since` guards they had asked for would have cost all of the gain.
- An engine error, found and not followed: an Ardelia ultimate lands 13 of
  its 11 planned hits ("…|sheep|323: 13 landings of 11 planned",
  moments.ts hitsMoments; `simulate` replays it): the Ink Melt example
  from zero energy, seed 5001, Ardelia's ultimate pressed at frame 3784. A
  rule run that meets it fails, and the guided search drops such a
  candidate in silence. A rollout no longer works out moments.

**Left.** A round of rollouts is the search's dearest part (about 150 s of
CPU): round 87's lean core would make it nearly free, and `every` round and
three-cue conditions affordable. The new lists were searched for the 0.3 s
player; the owner's own list wants `--player casual` (the Akekuri one gains
+2.4% ± 0.9 there, the casual search's own +3.6% ± 0.9). The headroom left
after the found lists wasn't measured. Ink Melt's and the Perlica team's
searches weren't run with rollouts.

## 2026-12-21: Round 87: a lean core, prototyped

**Goal.** The owner believes per-hit work can fall by one or two orders of
magnitude; rounds 79, 81 and 83 measured the engine's suspects one by one
and found no single part to blame. Build the smallest prototype that says
what a lean core costs per landing on the same fight, giving the same hits.
Midway the owner proposed a compiler for the kits that keeps the kit file
format: the prototype's compiler was reported on as its own result.

**Done.** prototypes/lean-core/ (a measurement, imported by nothing):
- A kit compiler: a team's TimelineContext to flat tables, by asking the
  engine's own evaluate, test, eventMatches and skillCosts once; a feature
  it lacks is refused with its kit, trigger and field.
- The kernel: one 40 KB block changed in place. On Si, Mimino, Rossi and
  Akekuri (300 s) every landing and the end state match the engine's over
  32 seeds (worst relative difference 8e-16), and over 96 builds of other
  weapons, gear sets and controlled operators it was never fitted to.
- The rule driver: the same presses at the same frames and the same report,
  32 seeds from both starts. Snapshots and a search's branches. The kernel
  in Rust, native and as WASM, the same to the bit.
- The locked bench: 77.8 → 1.22 µs of CPU a landing for the press schedule
  (÷64), 137 → 2.15 µs for the whole rule run (÷64), 47 to 68 KB → 0.1 to
  0.2 KB allocated; Rust 0.52 µs, WASM 0.77. A snapshot 0.9 µs, a search's
  branch ÷71.
- docs/design/timeline.md "A lean core, prototyped (round 87)": the table,
  what the gain is made of, the compiler, forking, a migration's size and
  order, what it would cost to keep.

**Decisions.** Go for simulations (rules runs, the gear loop, searches); the
log check keeps today's engine, which stays the reference the lean core is
proven against. Tables rather than generated JavaScript: specialised code
for a hit's triggers and conditions gained a tenth at most. TypeScript
first: the design gives the gain, Rust adds little.

**Problems.** Several cores made by one module in a process run at half
speed (V8 shares their feedback): one core that loads any team's tables, or
a module instance each. The bench waited over an hour behind other rounds'
tickets; the matching and profiling ran outside the lock.

## 2026-12-21: Round 84 C: the example checks' false cuts, team cases for efsim rules, the guided search's and rule-runs' proofs

**Goal.** Friction round 84, agent C: nine points of the round-80-slot-swap, round-81-c-search-speed,
round-78-b-rule-run-speed and round-81-a-buffs-per-hit reports, in the rule tools.

**Done.**
- Checks (slot-swap 3). On the owner-gear Si team 11 of 32 runs (seeds 1001–1032) "cut" Rossi's ult_crit_damage, 13
  presses 155–260 frames after her ultimate: all 13 were the check's error, none a real cut. Its run without the press
  stopped at the first later press that needed it (the combo its hit lit, her combo's second stage) and called that a
  hit lost; such a press is left out alone now. A buff the pressed skill spends by design (`spentByPress`: Da Pan's,
  Avywenna's, and by the same shapes Zhuang Fangyi's, Mi Fu's, Camille's) is no cut. Akekuri's unguarded combo is
  still caught (3 of 8 runs). The owner's grey combo icon during Rossi's ultimate is the channel, which the engine
  refuses too: none of 290 combos within her ultimate's 311 frames starts before 155.
- The guided search guards an input list's own cuts before round 1 (slot-swap 4, guided.ts `repairInput`), whatever
  they cost, and names what the final list still fails.
- `efsim rules <scenario>:<rules> <scenario>:<rules>…` pairs lists on different teams, and `rules` takes `--player`
  (slot-swap 1); scripts/probes/teams/slot-swap.ts is gone (the same numbers to the last digit).
- guided-ab (search-speed 1, 2): a weakened list per example team (`--weak`), whose known edit each side should keep;
  each side's CPU and runs.
- The guide record counts a buff's application by its value (rule-run-speed 3): the same digest under both steppings,
  and the same directed edits on the five example teams.
- rule-runs: the CPU of play, checks and guide apart (rule-run-speed 4), the play's µs per landing (buffs-per-hit 3, new
  `PolicyRun.landings`: 379 µs over the five lists, both starts, 2 seeds, under load), and the part a difference is in;
  measure `--with-rule-runs` runs it with `--check --guide` (rule-run-speed 1).

**Decisions.** The guards of a failing input list are kept at a loss: a list that fails the checks is refused in the
end anyway, so the search should start from one that passes. The `--out` gate stays at three example runs a side beside
the verify runs: the noise that flipped it was the false cut. `--with-rule-runs` takes both flags always, not by the
files a change touches: a rule about files would be the thing to forget.

**Found, for a later round.** 47 of those 290 combos start on frame 155 itself, the frame her channel ends: the combo
was lit during the ultimate, its reaction delay ran out behind the greyed icon, and the simulated player presses at once
when the icon comes back. A player holding the key does too; one who watches for it needs their delay again.

**Dead ends.** A weakening written by operator name changes nothing in a resolved list (ids): six trial weak lists
came back unchanged after an hour in the queue. CPU ratios of `rule-runs --base` moved ±20% between runs under this
round's load, the second side as often slower as faster: the digests are exact, the CPU needs a quiet machine.

## 2026-12-21: Round 84 D: the unaided simulation's questions from kept runs

**Goal.** Friction round 84, agent D: nine points of the round-74 reports
(a-teammates 1, 2, 4; b-stagger 1, 3; c-typhoeus-signs 2, 3; d-si-rossi 1,
2), tools for the next accuracy round's question: why the unaided
simulation of the logs comes out about 25% low.

**Done** (one commit a point; options of `efsim zmdlogs unaided` but for
the last two):
- `--by-hit`: the gap split exactly in count, value and the check's own
  error, per operator and per skill and hit. Every UnaidedRun carries its
  hits (UnaidedRun.byHit, unaidedbyhit.ts: a frame and a value a landing),
  so kept runs answer in seconds. scripts/probes/unaided/skill-counts.ts
  is gone.
- A queue-held press says what the check has of the same icon at the same
  press (UnaidedPress.ahead, gatesview.ts checkIcon).
- `--stagger`: the Stagger bar per press against the log's, and each
  side's spans of Staggered landings (a replay a fight).
- After `--against…`: the landings only one run has, those pushed past
  the fight's end marked.
- `--windows <op>|all --summary`: a shut window's opener late, another
  first, an earlier one or none (UnaidedPress.simOpener), from kept runs;
  scripts/probes/unaided/late-openers.ts is gone.
- `--chain-pairs --offsets`: presses by their frames from the window's
  first, per operator and step.
- step-value.ts `--pace --runs --consistency --by-length --operator`, and
  modifier-census.ts `--from --operator`, from rows files; the teammate
  tables hold the model's steps with a hit against the log's
  (landedSteps).

**Decisions.** What a question reads is computed in the run and kept, not
joined later: the check's icon class and the simulation's openers cost
nothing where the replay is at hand. Every unaided run now records its
window events. The kept run grew to a median 32 KB a fight (largest 78,
budget 100). No format bump: a run kept before says it carries no hits.

**Seen on the way** (docs/open-problems.md, the unaided section, "The gap
split"): −26.8% = count −13.9%, value −10.9%, the check's own −2.1%;
Rossi's combo sequence 2 lands late in 39 of 43 casts (7 of 53 in the
check), Tangtang's riot_spout2 172 → 36. The census keys a Hard 11 fight's
×0.1 as "stage factor" on the check's side and "break phase …" on the
simulation's, two large keys that cancel (c6d8 −0.91 M and +0.16 M):
not fixed, no point asked it.

**Checks.** measure --base bc557a4d --unaided: no log's verdicts moved, no
unaided total moved (97 fights, −25.6%).

## 2026-12-21: Round 84 B: speed measurements that say their noise, and the lock's copies

**Goal.** Friction round 84's agent B: the speed rounds' tools (bench,
profile, the speed probes), with-lock's copies and queue, and the merge
script; nine points from the reports of rounds 74 and 78–81.

**Done.**

- **The process measured** (round-78-c-per-landing-core 1,
  round-79-state-sharing 3): bench, profile, cli-ab, team-ab, tried,
  with-lock, at-commit, unaided-at and measure-gate start their commands
  with the CLI's 64 MB young generation (scripts/young-generation.ts
  `youngGenerationEnv`, through NODE_OPTIONS), an older commit's copy too.
  The helper is a script of its own, not in packages/data heap.ts as
  proposed: there it would have changed the key of every log's replay.
- **`profile.ts --alloc` of a rules command** (round-78-c-per-landing-core
  2) runs it with `--workers 1`: the pool's threads die before writing
  their heap profile. Fewer heap profiles than threads is said.
- **bench's noise** (round-78-c-per-landing-core 4, round-78-a-replay-speed
  1, round-79-state-sharing 2): each pair's CPU ratio, the mean's 95%
  interval, `decided` or `UNDECIDED` with about how many pairs would decide
  (scripts/bench-noise.ts), and what else used the CPU, under `--lock` too.
- **profile's done line** and `--read` printing only the table asked for
  (round-78-c-per-landing-core 5).
- **`bench --at`** copies a command's git-ignored files into its copy and
  refuses one the commit lacks (round-78-b-rule-run-speed 2), as with-lock
  does; a file `--patch` adds now counts as there in both.
- **`with-lock --at`** brings back what the command wrote under scratch/ or
  at a path it names (round-81-c-search-speed 4, round-74-d-si-rossi 3),
  never over a tracked file or one that isn't what was copied in.
- **`with-lock --each <file>`** (round-80-slot-swap 5): a ticket and a log a
  line, one of them waiting at a time.
- **merge** (round-81-b-compiled-kits 3) keeps both sides of a Markdown file
  where each only added lines; `npm run merge -- --resolve` for a plain git
  merge. Round 81's two merges of main, made again, left nothing by hand.
- **scripts/probes/speed/hook.ts** (round-81-a-buffs-per-hit 2,
  round-81-b-compiled-kits 1): what spreads.ts, buff-scans.ts and
  kit-walk.ts each copied; their censuses print the same counts.
  `repeat-bound.ts --fn <file>:<function>` bounds a function's cost with no
  probe to write.

**Decisions.**

- The noise rule is a paired t interval, not the reports' "distance from 1
  against each side's spread": a spread never shrinks with more runs, so
  that rule could not say what would decide.
- The other processes' CPU is /proc/stat's busy time less the runs' own,
  not a load average: a command with workers raises its own load.
- repeat-bound.ts refuses a function that writes its module's ring or
  cache; the check reads the function's own text only.

**Problems.** None left open. The docs/design/rules.md half of the
round-79-state-sharing report (its points 1 and 4) is not in this list.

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

CLAUDE.md lines: applied by the lead at the merge.

## 2026-12-21: Round 83: allocations per landing

**Goal.** Round 79's sampled heap profile put about 80 KB on each landing of
the Si team's `rules` run; the owner asked what that is. Verify it, attribute
it, bound it, cut the largest sources.

**Done.**
- scripts/probes/speed/alloc-census.ts: the bytes from V8's GC accounting
  (GCProfiler, with --trace-gc-nvp beside it) per phase and landing, by
  innermost function (`--functions`, the heap's used size at each wrapped
  call, nothing sampled), by line (`--lines`), and the CPU a GB of garbage
  costs (`--bound-garbage`).
- The number is real: 3793 MB by GCProfiler, 3814 by the tracer, 3770 by
  the sampler, over 47,660 landings, 79.6 KB each (22,299 of them the
  checks' replays). c77c: 345 KB a landing, the log check's own work most
  of it. About a thousand small objects a landing, no big one: closure
  contexts made at every call of a function holding a capturing arrow, lists
  built to be read once, and HeapNumbers (17.5% of the bytes: double fields
  read megamorphically, ActiveBuff.expiresAt's Infinity among them).
- The bound: 0.50 s of CPU a GB, so the run's 3.4 GB were 17% of its CPU.
- Cuts, each exact (identity "same", the rule runs' digests unchanged):
  castSkill's teammate flag, lazy buff lists, closures out of eventMatches,
  runTriggers, applies, kitSkill, expireStatus, nextDue, nextChangeAfter and
  the buffs.ts scans, one buffDueOf per buff list, and in the log check
  countedInstances, buffFile, buffSkillType, teamStackCaps and logModifiers.
  Si run 79.6 → 62.4 KB a landing (32 seeds: 74.5 → 57.5), c77c 345 → 279
  KB; CPU, 32 seeds 53.3 → 47.3 s (×0.89), c77c 18.8 → 17.8 s (×0.94); the
  numbers and the bench in docs/design/timeline.md "Allocations per landing
  (round 83)".

**Decisions.** The HeapNumbers (about 0.5 GB, 2.7% of the CPU at the bound)
were left: a sentinel for an endless expiry or fixed shapes for every buff
and modifier is a shape change across the engine for under 3%. GC tuning is
no lever (a larger young generation: CPU ×1.01).

**Problems.** The machine's load (13 to 22 under the lock, other worktrees'
unlocked jobs) made the GC pause shares and the bench noisy; the CPU medians
are quoted with their load.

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
