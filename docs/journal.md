# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 408 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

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

## 2026-12-21: Round 77: Rossi's Wolven Ambrage judged at frame 35; Crush against her battle skill

**Goal.** The owner, in game (2026-12-21): "Rossi's battle skill definitely
doesn't do Wolven Ambrage if used on a target without vulnerability." The
brief suspected the engine gave her the Ambrage from her own Lift (frame
35, before the jump at 37). Then the owner's question: is the
Endministrator's Crush worth pressing in the Si team at all?

**What the engine did.** Not that: the kit's jump (`jumps: [{at: 37, if:
{enemyVulnerable: 1}}]`) was judged at the cast (casting.ts castJumps),
before her Lift, and tests/kit-rossi.test.ts already pinned "no Ambrage on
an enemy without Vulnerable". The owner's team runs agreed: of 97 presses
(seeds 1001–1004) the one without Vulnerable had no Ambrage and the 96 with
it had theirs. The logs agree too: every logged Ambrage (33 in 16 Rossi
fights) matched one to one, no replay-only or log-only projectile, and
the casts on a clean enemy (six of 0c14's eight) without one.

**What was off, and the fix.** The data reads Vulnerable at frame 35
(CheckBuffStackNumAdvanced, before that frame's Lift), not at the cast: a
stack running out (or a teammate's arriving) in those 35 frames flips it.
A new trigger action `judgeJump` (events.ts) judges a kit jump again from
a delayed cast trigger, before that frame's landings; the cast's own
judgement stays the forecast its plans read. Rossi's kit:
`follow_attack_check` (delay 35). The test: a stack from her first Lift
(to frame 635) still up at a press at 630 gives no Ambrage now. A replayed
cast whose landing from the judged frame on the log pinned earlier has
passed the check (0c14 187.95 s: her Lift logged 3 frames before the
kit's 35 read its own stack as one from before, an unlogged tail cut,
tests/tail-cuts.test.ts): the cast's judgement stands there.

**Measured.** `npm run measure -- --base 17fc5628 --hits --unaided
--with-smoke --with-team-ab 17fc5628`: no log's verdicts moved, no
development log moved, the unaided runs the same (−25.6%), team-ab every
team's fight the same. The owner's team (owner gear, 32 seeds from 1001):
the example list 69,316 before and after; of the variants only Crush at 4
stacks before Rossi's battle skill moved (−8.45% → −7.62% ± 1.46), where
her presses meet a stack running out.

**Crush.** scripts/probes/planning/press-value.ts (new): one press alone on
the example's Rossi battle-skill states, 27 s, nothing else pressed: Rossi
122,459 with her Ambrage, 34,054 without; Crush 86,670 / 116,125 / 147,368
/ 179,586 at 1–4 stacks. Alone Crush at 4 beats her by ~57k; in the fight
each costs ~265k downstream (Rossi's battle skills 24.7 → 18.8 a fight, 4.6
of them on a clean enemy, combos 27.8 → 24.4, ultimates 8.1 → 6.9,
Mimino's combos 13.0 → 10.7). Rossi waiting for Vulnerable after it:
−8.37% ± 1.56. Crush then Mimino's combo (her explosion puts a stack back;
Crush doesn't open her window) when her icon is lit: +0.51% ± 0.83 at 4
stacks, +0.43% ± 0.61 at any, half a Crush a fight. The lead's round-76
set-up variants tie (+0.44% ± 1.38). No variant wins: the example list
stays; docs/teams/si-mimino-rossi-endmin.md has the tables.

**Decisions.** judgeJump re-judges a kit jump rather than moving its
decision off the cast: castJumps' forecast feeds the cast's plans,
windows and the search's paths, which a later decision would have broken.
The replay guard keeps log-pinned landings from reading as "before".

## 2026-12-20: Round 76: the SP share in the contribution report

**Goal.** The owner dropped round 75's next step, a counterfactual per
operator with its SP and energy grants to the others removed, as too
heavy, and asked for a cheaper estimate: each operator's skills' share
of the team's SP income, the passive and the controlled operator's
basic-attack SP credited to the whole team (the controlled operator is
a player's choice), its effect size shown; Mimino's 50 SP back on her
100-SP MOVE 1 is a discount on her own skill, not SP for the team.

**Done.** Engine contribution.ts `spIncomeOf` splits the SP the team
got (TimelineState.spGained, the casts' costs and the SP balance) into
the common pool (the regeneration the balance leaves, attack inputs, a
stage's grants), refunds (a `cast` trigger `by: self` whose every heard
skill costs SP, or an SP-costing skill's own hit SP: netted against the
cost) and each operator's skill SP by source. `spShareCredits` gives
each skill-SP operator its share of the income of the SP-funded damage
(the SP-costing skills' own landings) and takes the same total from the
credits on those landings in proportion (ContributionReport.spCredits,
signed, summing to 0). planning/policy.ts `controlledAttackSp`: each
operator controlled with nothing but basic attacks, its attacks' SP a
second. The CLI's `--contribution` prints split, SP share and credited
columns, the SP income lines and the controlled-operator effect
(RulesRecord.contribution.sp). The owner's gear is
examples/variants/si-mimino-rossi-endmin-owner-gear.scenario.json (its
unconfirmed readings in its description); a test holds it to the
example but for the gear. Docs: docs/design/rules.md "The SP share"
(the rule and a worked example), "Not credited", the roadmap, both team
pages, the README.

**Numbers** (32 seeds from 1001, 300 s). The Si team: income 13.06 SP/s
on the owner's gear, all of it the pool (regeneration 7.38, Si's attacks
5.68); Mimino's refunds 2.40 netted; nothing moves (the split stands:
Rossi 39.7%, Si 38.3%, Mimino 12.2%, the Endministrator 9.8%). The
controlled operator: the Endministrator 7.80, Rossi 7.35, Si 7.07,
Mimino 5.87 SP/s (−9.2% of the income against Si). The Typhoeus, Kay
team: income 14.71, the pool 79.2%, Kay's combo and ultimate 16.7%,
Liino's combo 4.2%; only 4.6% of the damage is SP-funded, so Kay +0.38
points, Liino −0.10, Arcane −0.19, Typhoeus −0.10.

**Decisions.** The pool's share stays where the split put it, and the
skill SP's share is taken from every credit on an SP-funded landing in
proportion (the hitter's base and its teammates' buffs alike: they all
needed the SP to happen), not from the hitter's credit alone. A trigger
on anyone's casts (Liino's Starry Boost) is income even on her own cast:
it is her combo's. Energy left out (not asked for).

**Open.** The SP-funded damage is the battle skills' own landings: what
they buy beyond that (Kay's bursts, inflictions, the ultimate energy of
a natural SP spend) isn't followed, so on the Typhoeus team the skill SP
moves under a point.

## 2026-12-20: Round 75: the contribution report

**Goal.** The owner, reading `efsim rules --by-kind` for the Si team
(Rossi 53% of the damage): "how much is this operator contributing to
the total damage?", their buffs and debuffs on others' hits credited,
and the "triggered" row filed under the skill that made those hits.

**Done.** Engine timeline/contribution.ts `contributionOf(ctx, state)`
splits every landing of a run among the operators who made it (the
hitter's base; each kit buff's and debuff's owner; a status's makers,
one share per stack; Stagger's dealers since the last break, by the
Stagger each dealt), per source; the credits sum to landedTotal, each
hitter's to its own landings' (tests/contribution.test.ts, on three
example teams and synthetic kits: one buff on a hit gets exactly what
the hit loses without it, and twice the value twice the credit).
`hitSource` files a hit no cast made under its trigger's skill kind,
talent, weapon or gear set, or its status; `--by-kind` reads it. `efsim
rules --contribution` (RulesRecord.contribution) prints both tables over
the seeds. The run keeps its records under TimelineScenario.attribution
(the landings' inputs, LandedHit.status, TimelineState.poiseDealt),
which nothing decides by: the total and byKind equal the plain run's.
The rules of credit: docs/design/rules.md "The contribution report".

**Decisions.** Across zones the damage above the base is split by each
zone's log share (the logarithmic mean Divisia split: exact, order-free,
a Shapley split of independent factors), within a zone by value (crit:
a two-way Shapley split of rate and crit DMG first; ATK by the ATK each
modifier adds). A status's base goes to its stacks' makers and the hit
that set it off, not to the trigger's stats alone: whether a burst or
reaction happens, and its level, is the stacks'. Fixed DMG (Si's
recorded burst) is its recorder's whole; passing the recorded hits'
credit on is a refinement left.

**Results** (32 seeds from 1001, own → credited): the Si team on the
owner's gear Rossi 53.2 → 39.7%, Si 35.3 → 38.3%, Mimino 3.5 → 12.2%,
the Endministrator 8.0 → 9.8%; the Typhoeus team Typhoeus 73.6 →
36.2%, Liino 5.1 → 24.9%, Arcane 5.0 → 20.1%, Kay 16.4 → 18.8%
(docs/teams/si-mimino-rossi-endmin.md, typhoeus-arcane-liino-kay.md
"Who contributes what").

**Left.** The SP and energy a teammate gives, Link and combo windows
are in no hit's modifiers: a counterfactual (each operator's grants to
the others removed, on the same seeds), designed in rules.md "Not
credited", not built.

## 2026-12-20: Round 74 agent B: the unaided simulation's Stagger shortfall

**Goal.** Why the unaided simulation's Stagger falls short: Hard 11's three fights (c6d8 −81.8%, 8bca −80.1%, c627
−85.1%) never left the boss's ×0.1 break phase, and "Staggered" was the census's largest key (+12.20 M; the simulation
never Staggered in 12 of its 74 fights where the log did). How much is the cascade of dropped and held presses, how
much a Stagger rule?

**What was done.**
- A probe, scripts/probes/stagger/unaided-poise.ts: per fight, the kit Stagger the check's replay and the unaided
  run land up to the log's first break, by class, and the log's bar drops no kit Stagger explains. Over the 12 fights
  the simulation never broke: bars 5780, the check's kit 3685, the simulation's 3275: 410 of the 2505 short is the
  cascade, 2095 unlisted drops, 1800 of them Hard 11's (four drops of exactly 150 a fight inside the phase).
- Rule 1, an interrupted weakness deals Stagger: a boss skill's SetWeaknessAction creates, when interrupted, a buff
  whose DamageAction deals `poise_value` (Hard 11 100, ×1.5 in the phase; Rodin 20; Si boss 15, 20; babyents 10).
  EnemyData.weaknessPoise (stageRules.ts loadWeaknessPoise), an enemy action `interrupt` (resources.ts
  interruptPoise), placed by the unaided run at the log's bar drops it explains (stage.ts loggedInterrupts).
- Rule 2, Hard 11's calm state: State_Normal_hdg010's PoiseDamageTakenScalar formulaItem 4 × 0.2 outside the phase
  (EnemyBreakPhase.calmPoiseTaken), which the logs' Stagger before the phase shows; only where the scenario plays
  the phase, so the log check's replay is untouched.

**Results** (`npm run measure -- --base 63499072 --unaided`): no log's verdict moved; the unaided 97 fights' mean
−26.2 → −25.6% (|·| 26.5 → 25.7%): c6d8 −81.8 → −32.7%, 8bca −80.1 → −39.4%, c627 unchanged (74 Stagger short: its
cascade), d774 +9.0 → +1.8%, 1a77 −22.2 → −16.2%; worse 7e19 −19.3 → −35.5% (a break hold now pushes Chen Qianyu's
final ultimate hit past the log's end: the Rodin's phase-move refill the simulation lacks) and 8056 −35.1 → −42.6%
(offset undone: the base broke the Si boss inside her revival's burst, where the log didn't).

**Decisions.** The interrupts are the log's (frame, count), not the AI's: when a boss is interrupted is the player's
and the AI's, which no data gives; a simulation without the actions deals none. The calm factor is gated on a played
phase, as the enrage is (stagerules.ts enrageCast), so the check's replay keeps ×1.

**Still open.** Si's combo slashes' Stagger (about 30 a combo in the bars, none in the kit; agent D's kit), Tower 15's
Hammer Bear drops of 24–31, the interrupt's exact frame, the Rodin's refill. docs/open-problems.md, the unaided
section's point 1.
