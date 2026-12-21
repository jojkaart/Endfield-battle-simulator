# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 403 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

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

## 2026-12-20: Round 74 agent D: Si and Rossi in the unaided simulation

Goal: split the unaided simulation's error on the owner's new team's operators (Si 46 fights −22.7%, Rossi 16
−29.0%, Mimino 3 −4.7% at 63499072) into the simulation's own timing upstream and a kit or window rule of theirs.

Found (docs/open-problems.md "The unaided simulation of the logs" item 7, and the Mimino section's last bullet): no
kit change. Si's combo loses count (35 of 162 dropped) and value (−13.5% a combo); her windows open on teammates'
consumed Cryst or Heat, and every shut window has a teammate's event as its check opener, the same event later in the
simulation (15 of 36) or absent there (21). Her Artful Intent burst is a record of the team's damage, so it follows
the team's deficit. Rossi's 24 ultimates are all on time; their loss is value (her combo_crit after dropped sequences,
the Stagger). The icon queue is the largest single part: under `combo-queue=free` the 54 fights' mean −23.3% →
−16.6% (Si +6.8 points, Rossi +10.0); of the three's 17 queue drops, 4 are an icon opened inside its cooldown in the
check too (test 128), 4 Rossi's sequence 2 (test 136), the rest icons only the simulation lit. Ruled out: their crit
rates (z −0.90, +0.79), Si's combo count (the final hit's scale 6.456 against 6.425).

One placement lead left open: Si's Initial Stroke event matched to her next battle skill (6a02, c779, f4d7), so the
check forces a Final Stroke the unaided run drops (no Inksoul). Not fixed: castassembly.ts is shared, the check's
own error small, the unaided gain three presses. Two probes kept: scripts/probes/unaided/late-openers.ts and
scripts/probes/placement/cast-event-lags.ts.

## 2026-12-20: Round 74 agent C: Typhoeus's unaided deficit, Signs not locks

Goal: decide which of Typhoeus's cast-lock holds in the unaided simulation are roots and of which kind, and how much
of her −30.3% (22 fights at 63499072, the check's bias −0.1%) follows from them against her dropped combos and her
hover's end; fix a lock or chain rule with a mechanism.

Done (diagnosis, no rule change):

- `zmdlogs unaided --locks`: 526 holds (232 s), 200 roots of 46 s of their own; the largest kinds the placement's pick
  inside her floating shots' shared key (85, 14 s), a chain step 1–3 frames before its window (74, 5 s) and the same
  step again (9, 12 s; the dash of in-game test 133). `--chain-pairs` over every operator's kept pairs: the early side
  is no window off by a constant (Arcane, Perlica, Chen show it too).
- Bounds, the unaided view only (both kept in docs/tried/): no cast lock of hers −30.3 → −30.8% (fights swing both
  ways); her combo window forced at each logged combo −30.3 → −24.5%; combo-queue `free` −30.3 → −25.0% (test 131).
- By skill and hit (scripts/probes/unaided/skill-counts.ts, new): the check 84.80 M against 58.11 M, her Power Shots'
  Nature bursts 372 against 283 and 21.7 M of the gap: a dropped combo converts no Signs into Hunting Arrows, her
  next hovers shoot plain shots. The matched hits' −11.4% a hit is point 1's Stagger and buff cascade.
- Her idle hover's end (57 frames after a shot) fits the logs: every logged floating gap over 42 frames has a
  teammate's ultimate or combo between; the ended-hover refusals are 1–2-frame ties with drift behind them.

Decisions: no lock or chain rule: nothing in the data or the logs' gaps gives one, and the no-lock bound shows the
holds don't make her deficit. Her deficit is the combo windows (8 of 18 dropped combos at the check's own forced
windows: a Sign neither side shows) and the queue (test 131), recorded in docs/open-problems.md's unaided points 2
and 5.

Dead ends: a tolerance for presses 1–3 frames before a chain window (a log-only fudge, and not hers alone).

## 2026-12-20: Round 74 agent A: the teammate model

Goal: accuracy round 74, agent A (base 63499072): fix the known model
error "Laevatain's teammate chain doubled after her ultimate takes
control", then split the teammates' remaining damage deficit in the
unaided simulation (−6.0%: 8738 steps, 27.04 M against 8497, 28.78 M)
into step count, the steps' value and the forced run's free time.

Done:

- The fix: teammates.ts `controlChange` (drivers.ts applyAt's swap,
  casting.ts's takesControl cast) drops both the left and the taken
  operator's pending `auto` before the left one's fresh start.
  tests/teammate-invariants.test.ts KNOWN_DOUBLED is empty. Moved: the
  examples antal-focus 805451.705 → 688333.851 (−14.5%) and
  gilberta-gravity-field 470714.634 → 418083.053 (−11.2%), Laevatain's
  second chain gone; team-ab: every default team's fight the same (no
  team has Laevatain); measure --unaided: no log's verdict moved, the 97
  fights' mean −26.2% → −26.2% (c627, 79cc, bb80, d469 by 0.1 point).
- The split (docs/open-problems.md "The unaided simulation of the
  logs" point 6, round 74): the forced run is −5.8% too, so the
  unaided run's own free time is about nothing in all. Its parts, new
  probe scripts/probes/teammates/step-value.ts from teammate-steps.ts's
  rows: count +1.7%, mix +3.5%, hits a step −4.3% (287 steps cut by the
  operator's own press a median 6 frames after they start), value a hit
  −6.8%, of which the matched hits' −4.8% is the team's cascade
  (modifier-census.ts `--teammates`, new: the forced run's teammate
  landings against the logged teammate hits; Staggered +0.33 M).
- Tried and dropped: shorter start delays with a longer pause
  (docs/tried/2026-12-20-teammate-start-short.diff): every 2–8 s free
  stretch overfilled.

Decisions: no teammate-model change for the deficit. The logs'
teammates attack in some free stretches and not at all in others
(about 3 in 10 after an own skill, 3 in 4 at the fight's start), each
operator the same way across fights (Tangtang over the model's count in
none of 9 fights, Rossi under in 5 of 8): a mechanism no data file read
so far gives (Json/AIConfig/AIGlobalSetting.json, not fetched, holds
only global timers), so no per-operator fit.

Dead ends: the chain's pace (step to step within 1–2 frames of the
logs'); the stretch-length shape is a deterministic model's compromise
(no stretch under 2 s filled, 4–8 s overfilled by 19%).

## 2026-12-20: Friction round 73: the paperwork

Goal: friction round 73's paperwork (docs/friction/README.md step 5), after the three agents' branches merged into
main (9e983351, the CLAUDE.md proposals applied in ecddac18). Base of the round: fbc28f03.

- **The new backlog**, docs/friction/2026-12-20-backlog-after-round-73.md: no numbered point. All 12 of the round's
  points (round 72's four reports and its backlog's one) were done; `friction.ts carry … none --lists` carried the
  parked list, the Declined section and the accuracy list unchanged, no report having brought a parked entry back.
- **The old backlog's point 1** got its "Closed by" line here (agent B's 0dc650a3 and 62905396: merge's saved test
  list at scratch/merge/saved-tests.json), since the round's agents don't edit the reports.
- **The outcomes**: `friction.ts outcomes --agents` drafted all 12 as done; each line edited to say what was built,
  and two decisions named: test-times' premerge records before the label fix count only as whole runs, which drops
  premerge's own narrowed runs of that time too (A), and tests/policy-checks.test.ts stays whole at a 26.4 s median
  (C). Applied with `outcomes --apply`, the five reports moved to docs/friction-done/.
- **The summary**, docs/friction-done/2026-12-20-round-73.md, and the roadmap's friction line pointing at the new
  backlog.
- **Problem**: the brief carried no final-checks line per agent, and the agents' worktrees were gone, so the
  summary's "How behaviour was checked" is pieced together from their journals and round-73 reports (A's and C's
  premerge reuse counts, B's preflight line), which the README's step 5 says it shouldn't be. No snapshots:update ran
  here: a docs-only change, and every agent's check said none was due.

## 2026-12-20: Friction round 73 A: test timeouts, the tree a test reads, test-times labels, lint:changed --paths

Goal: agent A of friction round 73 (base fbc28f03): the round-72-lint-guard
report points 1–3 and the round-72-rules-tools report point 1. A tooling
round: no log, unaided number or example total should move.

- **A test's own timeout** (lint-guard point 1): vitest's per-test argument
  wins over `--testTimeout`, so the timeout re-runs timed such a test out
  again. tests/helpers/timeout.ts `testTimeout(ms)` takes the longer of `ms`
  and EFSIM_TEST_TIMEOUT; premerge's, smoke's and lint:changed's re-runs and
  the progress reporter's printed re-run command take scripts/vitest-progress.ts
  RERUN_ARGS (a 300 s test and hook timeout: a hook's was still 10 s) and
  RERUN_ENV. The 21 explicit timeouts in 13 test files go through it (B's
  tests/testlock-hold.test.ts and C's tests/rules-cli.test.ts in commits of
  their own), and tests/test-timeout.test.ts (`// scans: tests/`) holds every
  test, describe and hook to it. An env variable, not the configs: the
  vitest configs are in every test's closure (test-inputs.ts ALWAYS), so an
  edit there would reach the pending logs' check. Checked end to end: a test
  of 1.5 s at testTimeout(1000) failed and passed on vitestWithRerun's re-run.
- **The tree a test reads** (point 2): tests/test-inputs.test.ts "the log
  check's reach" says which tree a test reads; its tests of the real tree's
  properties read `onDisk()` (treeWithDisk, once), the rule tests on a fixed
  tree keep `head`; docs/design/tests.md "A test of the real tree".
- **test-times labels** (point 3): test-times.ts premergeRecords: before
  LABELS_CLEAN_SINCE (main's merge of round 72, 2026-12-19 20:45 UTC) a
  `premerge` record counts only as a whole run (90% of the suite's largest
  file count): the records file holds snapshots.ts's 3- and 4-file pairs
  labelled premerge up to that day. Premerge's own narrowed runs of that time
  go with them; since, every premerge record counts.
- **lint:changed --paths** (rules-tools point 1): the checks of those changed
  files alone, a pass added to the last pass record (scopedRecord), and the
  guard's refusal names it. Checked: beside an untracked test file with a
  type error, a scoped run over four files passed and kept the record's
  other entries. The report's second idea (per-step results naming the files
  behind a failing test) isn't built: --paths covers the case with less.

For the lead: docs/for-the-lead/round-73-a-lint-guard.md (two CLAUDE.md
lines: the re-runs' timeout and `--paths`).
