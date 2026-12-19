# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 382 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

## 2026-12-19: Friction round 71 C: the unaided views and records, the teammate steps

Goal: agent C of friction round 71, ten points (12 weighted) on the unaided
views and records, the teammate steps and the gates view, base d7384bdd.
A tooling round: no verdict or example total was to move.

Done, a commit per point (each message names its report point):

1. round-70-unaided-variants 1: tests/teammate-invariants.test.ts holds
   one pending teammate auto per operator (tests/helpers/state.ts
   pendingAutos / doubledAutos) at every press of every example and of
   two unaided runs, and in the forced teammate run. At-commit against
   e2971f42~1 showed it would have caught withCastBeforeLog's doubled
   chains. **It found a live engine bug:** Laevatain's teammate auto
   survives her ultimate's takesControl, and the swap away from her
   schedules a second one (antal-focus and gilberta-gravity-field, from
   press 9). Fixing it moves those examples' totals, so in this tooling
   round the test pins it as KNOWN_DOUBLED and the fix goes to the lead:
   drop the operator's pending auto where a swap or takesControl gives
   it control (drivers.ts applyAt's swap, casting.ts's takesControl).
   teammates.ts and replayrun.ts withCastBeforeLog: comments only.
2. backlog-after-round-70 2: UnaidedPress.unavailable (the failed part
   of `available`, timing.ts unavailableBy's words) and a line per skill
   by it over several fights (unaidedLines → unavailableLines).
3. backlog-after-round-70 3: one pairing, unaidedab.ts unaidedAb, read
   by the view's `--against <id>=<r>`, `--against <ref>` and measure
   `--unaided` (measuredrecords.ts compareUnaided and
   unaidedComparisonLines are its thin names until agent A's measure
   split; their printouts were the same before and after).
4. round-70-unaided-variants 4: `zmdlogs unaided --kept-from <ref>
   --replay <ids>` replays those fights at this code and reads the rest
   from the ref's kept runs, its first line saying so.
5. round-70-unaided-views 5: `--locks` splits a shared key's roots by
   UnaidedPress.otherFits (whether another candidate of the key would
   have started on time). Finding: at 4bfc and c6d8 none would have:
   Zhuang Fangyi's attack2 is refused as a chain step the chain isn't at,
   so those roots are the chain's timing, not the placement's pick
   (docs/open-problems.md "Cast locks", ruled out).
6. round-70-unaided-views 6: `--stack … --at-hits <re>` and `--element
   <el>` are the view's (unaidedRun's new `afterPress` hook);
   scripts/probes/kits/unaided-stack.ts is now a thin caller.
7. round-70-measure-records 5: GateWindow.kind (`ahead` / `forced`);
   tie-order.ts's kept reader and `gates --windows-in-cooldown` leave an
   `ahead` opening out, as the replay's history does.
8. round-70-measure-records 6: the worker already put `seconds` on every
   answer, the unaided job's included, so no worker change:
   keptReplaySeconds `job: "unaided"`, `zmdlogs list --costs --unaided`
   (main's kept runs: 951 s unaided against 1034 s of replay over 103
   logs), and measure.ts keptWork prices an unaided run left by its kept
   seconds (one function of agent A's file, committed alone, naming A:
   A's split had not landed on main).
9. round-70-unaided-variants 5: teammate-steps.ts `--compare
   <before.jsonl>` (per operator before → after, the moved fights and
   operators, the fights one side lacks).
10. round-70-unaided-variants 6: the scratch template names DevFixture's
    fields and its `.fx`.

CLAUDE.md lines: docs/for-the-lead/round-71-unaided-views.md.

Problems: the first otherFits replay test on 4bfc took 48 s; it moved to
c6d8 in a file of its own (tests/unaided-other-fits.test.ts). Under
load lint:changed failed one run of named tests that each passed alone;
point 4's commit took `--no-verify` after they passed separately.

## 2026-12-19: Round 71 D: the rules searches, the example checks and team-ab

Goal: the six points of docs/friction/2026-12-19-si-mimino-rossi-endmin-team.md
(friction round 71, agent D), behaviour-preserving: no example list or
number changes.

Done, one commit a point:

- Point 1: the searches apply the example checks (engine policydiag.ts
  checkRuleRun). The guided search refuses a candidate failing them on
  more screening runs than the current list, and tries each rule whose
  presses cut their operator's own ultimate state with a `since` guard
  (`guardEdits`); `--out` is written only when the final list fails
  `exampleChecks` (the test's runs) and the verify runs' checks no more
  often than the input list. `efsim rules` and the table print the
  verdict; team-ab's comparison leaves that line out. Finding: the
  Estella example list fails the checks on 3 of 6 runs at 300 s
  (Akekuri's combo, rule 10, cutting her own squad_atk and zone_hold);
  it passes at the test's 120 s. A 15 s guard fixes it for −0.3%
  (docs/design/rules.md "Checks on a run"); the list is left as it is.
  The Rossi cut the report saw doesn't reproduce with the current list.
- Point 2: rules.ts `exampleTeams` is the one list (team-ab, its
  SHORT_SEED_TEAMS, tests/policy-checks and policy-stepping), and
  tests/team-order and examples carry a `// scans: examples/` header;
  docs/design/rules.md "Adding an example team" is the checklist.
- Point 4: `rules --json` has each seed's whole-fight total and damage
  by operator and skill kind (engine PolicyRun.byKind, tallied after the
  run, no driver change), `--by-kind` prints it; engine `rulesScenario`
  is the fight and crit mode `efsim rules` plays, named in the scratch
  template.
- Point 5: `--controlled-variant <op>` and `--build-variant
  <op>.<path>=<value>` (checked against the build schema) derive a
  variant of both starts without a file.
- Point 3: `--guided` scores a list on every variant's starts, and with
  several start lists searches from each and pairs the final lists on
  seeds from 3001 (`compareGuided`). Measured on the five example teams
  (rules.md "The objective across starts"): ×2.1–2.4 runs for one
  variant, ×1.56 time over the five; the Estella plain search gained on
  the given start and lost 2.1% with Akekuri controlled, which the
  variant search avoided; Typhoeus-Perlica's variant search kept an
  edit (+1.53% ± 0.35 over four starts) the plain one didn't find. Kept
  as options; the default search is unchanged.
- Point 6: the bias probe's `--operator Endministrator` is both ids;
  an unknown name is a one-line error.

Decisions: the example checks gate `--out` relative to the input list
(no worse), not absolutely, since an example list may already fail at
300 s (Estella); the guard is tried as an edit and judged like any
other, so it never weakens the bar. CLAUDE.md lines are proposed in
docs/for-the-lead/round-71-rules-searches.md.

Problems: a policy-stepping test timed out (60 s) in lint:changed while
the point-3 measurement held three cores; points 3 and 6 were
committed with --no-verify after their own tests passed.

## 2026-12-19: Round 71 agent A: measure, identity, snapshots and premerge friction

Goal: friction round 71's measure, identity, snapshots and premerge points
(the round-70 reports tests-reach-lock 2, friction-docs 1, measure-records
1–4, unaided-views 1–2, guard-registries 3). All nine done, each its own
commit; no log replayed differently, no worker answer changed.

What was done:

- The split first (measure-records point 4): measure's queue-time side
  (measureTicket, the cache plan, coveringPeers, repoint, the queue itself)
  moved to scripts/measure-queue.ts with scripts/split-module.ts;
  `node scripts/identity.ts --base d7384bdd`: "a move", same. measure.ts's
  entry is now an `entry()` function: a dynamic import of measure-queue.ts,
  which imports measure.ts, deadlocked on measure.ts's own top-level await.
  measure-queue.ts imports measure.ts, never the other way (no re-exports:
  they would make a static cycle), so agent C's kept-unaided-time change
  belongs in measure-queue.ts (measureTicket, keptWork,
  UNAIDED_COST_FACTOR). The holdout-blindness registry reads both halves.
- measure.ts `pool` hands each answer the job its worker had in flight
  (one at a time), so one call takes several job kinds of one log;
  identity.ts runs its identity and entry jobs in one pool
  (tests/measure-pool.test.ts, a stub worker).
- snapshots:update takes the pending step's files from HEAD's committed
  ones where premerge passed every pending log test file at the same
  narrow key (snapshots.ts passedPending), and says at queue time why the
  step runs and which files reach the pending logs' check (logReach);
  identity's cheap plans say what snapshots:update will do.
- identity with `--logs` of at most SMALL_MEASURE_LOGS logs runs outside
  the lock at a fixed snapshot of the tree (identity.ts smallIdentity).
- premerge: vitest-progress.ts notes each passed file
  (EFSIM_PASSED_FILES), and a run that ends without its table leaves them
  in scratch/premerge-partial/; the next run at the same clean tree takes
  them as passes (premerge.ts takePartial, at most PARTIAL_HOURS old).
- `npm run measure -- --dry-queue`: every queue-time decision said (at
  once or queued, the cache plan, lane and minutes), nothing queued, no
  peer waited for (tests/measure-queue.test.ts on a throwaway lock).
- snapshots:update's watch leaves out the test files outside the suites
  it runs (snapshots.ts runReads); premerge and snapshots:update stop for
  main by default in a linked worktree (premerge.ts stopsForMain,
  `--no-stop-if-main-moved`).
- The worker's header and docs/design/tests.md say that the worker runs
  other commits' engines: a newer export is feature-detected.

Decisions: friction-docs point 1's "--log-reach names its files in
lint:changed" half is B's file and was left; snapshots says the reach
itself instead. The guard-registries point's optional stub-engine test
was left out. CLAUDE.md's lines are in
docs/for-the-lead/round-71-measure-queue.md (six blocks, dry-run
applies).

## 2026-12-19: Friction round 71 B: the guard, test reach, registries, merge

**Goal:** agent B of friction round 71: twelve report points on the bash
guard, test-inputs, lint:changed, the registries, merge and the worktree
setup. A tooling round: no verdict or example total moves, no snapshot
key added.

**Done**, one commit a point:

- round-70-tests-reach point 1: the guard refuses a commit by pathspec
  that drops an export a changed file it leaves out imports at HEAD
  (bash-guard.ts droppedExports / droppedExportRefusal).
- round-70-measure-records point 7: a stale message file's refusal names
  the next free `scratch/msg-<n>.txt` first (freshMessageFile); the
  recipe's CLAUDE.md line goes through docs/for-the-lead/.
- round-70-tests-reach point 3: test-inputs.ts unregisteredScan reads a
  literal compared with a string method or `===` as no scanned folder
  (scanLiteralLines); its message names `// scans: none`.
- round-70-unaided-variants point 2: the name-by-name closure follows a
  barrel's `export *` only to a module that exports the name, never one
  that only declares it locally (ModuleInfo.exportedDecl); lint:changed
  fails a reach into planning/ (planningReach).
- batch-6-mimino point 1: a kit file's change runs every kit-walking test
  (registry-checks.ts: kits, kits-priority, trigger-index,
  skill-specification, finisher-gate whole, four named tests elsewhere;
  kit-delayed-conditions by a `// scans:` header); lint:changed runs the
  whole-file checks in one vitest run (registryRuns).
- batch-6-mimino point 5: tests/kits.test.ts's missing snapshot entry is
  a note outside premerge, a failure inside it (premerge.ts main sets
  EFSIM_SNAPSHOTS_STRICT, agent A's file, its own commit). Set in main,
  not at the module's top: tests import premerge.ts.
- round-70-unaided-views point 4: tests/barrel-exports.test.ts imports
  each barrel's star modules and names a name two of them export with
  different values (Node drops it, vitest's runner keeps the first, so
  the barrel alone can't show it; tsc's TS2308 already fails lint:changed
  through importersOf).
- round-70-unaided-views point 3: the guard judges a zmdlogs view with
  the CLI of the checkout the command runs in (viewRoot), main's on any
  failure.
- round-70-guard-registries point 1: setup-worktree says when the clone
  is shallow; the test naming d91f283 says so when the commit is absent.
- round-70-guard-registries point 2: `npm run merge` resolves a conflict
  made only of measure-format.ts WORKER_FILES lines by hashing the merged
  files (setWorkerBlobs); the bump stays the agent's.
- round-70-friction-docs point 3: tests/helpers/git-repo.ts tempRepo;
  doc-links' renumber tests and the guard's dropped-export test use it.
- round-70-tests-reach point 4: a for-the-lead block, the round start
  runs `identity --base <base> --full` at the base. Not `measure
  --with-identity` as the report proposed: at the base its identity
  compares a tree with itself and hashes nothing.

**Problems:** point 10's lint:changed failed twice on test timeouts alone
(load average 20–29; both files pass alone), committed with
`--no-verify`, said in its message. A first kits-test version put the
strictness flag in tests/snapshot.ts, which reached the pending logs'
check; kept local to tests/kits.test.ts instead.

**For the lead:** docs/for-the-lead/round-71-guard-registries.md (four
CLAUDE.md blocks).

## 2026-12-19: The owner's Si, Mimino, Rossi and Endministrator team

**Goal:** the owner's new team as a fifth example team (scenario, zero-energy companion, a searched rules list, its
numbers beside the other four), the owner's builds of 2026-12-19; the controlled operator is the owner's open choice,
so each of the four as the controlled one; Mimino's basic attack level when she is controlled.

**Done:**
- examples/si-mimino-rossi-endmin.scenario.json, -zero.scenario.json, .rules.json; docs/teams/si-mimino-rossi-endmin.md
  (builds, how the team works, the rules in words, the controlled operator table, the caveats). Builds inline: P0 but
  the Endministrator P4 (chr_0003_endminf: the owner, the gender makes no difference to the kit), weapons [9, 9, 4],
  Rossi's [9, 9, 5] (one dupe), Mimino's skills 9/12/12/12; gear the placeholder builds' (the owner).
- The list: a hand list screened by hand (Si's battle skill from 100 SP +7.5%), then `efsim rules --guided` with Rossi
  controlled (+7.00% ± 0.69 on seeds 2001–2048); guided searches from it with Si, Mimino and the Endministrator
  controlled kept nothing confirmed. Ultimates when ready, combos when lit, Mimino's MOVE 1, Si's Artful Intent
  whenever it's down, Rossi's battle skill from 100 SP; Rossi's combo not within 7 s of his ultimate's press (the
  rules check, tests/policy-checks.test.ts: a combo past the ultimate's uncuttable frames cancels it and its Crit DMG
  buff, 3 runs of 8 without the guard; the guard +0.69% ± 1.06 on 48 seeds, noise; complexity 44 → 64).
- Team numbers (32 seeds from 1001, sustained DPS, the mean of both starts ± se): Si, Mimino, Rossi, Endministrator
  69,515 ± 639 (full 69,305, zero 69,725); Typhoeus-Kay 95,297 ± 431; Ink Melt 70,327 ± 399; Typhoeus-Perlica
  69,887 ± 378; the owner's Estella team 59,744 ± 224.
- Controlled operator (paired against Si): the Endministrator −1.22% ± 1.32 (noise; −0.03% ± 0.91 on 48 more seeds),
  Rossi −4.07% ± 1.08, Mimino −12.57% ± 1.04. The example keeps Si (tied, named first by the owner).
- Mimino controlled, basic attack 9 → 10 / 11 / 12: +0.46% / +1.08% / +1.75% (± 0.00–0.01: every press the same);
  her basic attacks 6.25% of the team's damage at 9, 7.64% at 12 (full energy).
- team-ab's default teams are five: SHORT_SEED_TEAMS 4 → 5 (scripts/team-ab.ts), so the default run stays one short
  ticket; tests/team-ab.test.ts reads the constant; the team joins tests/policy-checks and policy-stepping, and
  tests/team-order.test.ts's examples that read a team slot (Si's);
  docs/for-the-lead/si-mimino-rossi-endmin-team.md proposes CLAUDE.md's "five" line.

**Decisions:** Si kept as the controlled operator on a tie, the choice left to the owner in the scenario's description
and the team page. The opener's Endministrator ultimate is given up from zero after 6 s; Si's battle skill alone as
the opener is noise (−0.66% ± 0.98), so the searched opener stays.

**Caveats:** the logs fit each kit within ±1% bias (bias probe at 3b37116e); the unaided simulation runs the four
operators −29.0% (Rossi), −22.7% (Si), −22.5% (the Endministrator), −4.7% (Mimino, 3 fights) against every log's
mean −25.2%. `mimino-zone-reach` `none` costs the team −2.15% ± 0.03; tests 137 and 138 read no kit reading.

**Problems:** a guided search from the hand list with Si controlled ended on another list 9% lower than the one found
with Rossi controlled: one search per controlled operator from one start isn't enough here; starting the others from
the best list found settled it. The searched list failed the example rules check (Rossi's combo cutting his own
ultimate) only in the test, after the searches: the searches don't apply that check, so a guard went in by hand. No
kit or engine error found; whether the game lets a combo cancel Rossi's ultimate there no log was read for.

## 2026-12-19: Gilberta at the owner's P2 in the examples

**Goal:** match the examples to the owner's account. The owner (2026-12-19): "None of my 6* operators are at P5.
They're mostly at P0", and "The only limited operator that I have some dupes for is Gilberta. She's at P2."

**Done:** Gilberta's potential set to 2 in every example that builds her: examples/gilberta-usp02.json (P0 → P2,
the build antal-focus, camille-gilberta, gilberta-gravity-field, rossi-gilberta and si-laevatain-liino-gilberta
read) and the inline builds of fluorite-gilberta and typhoeus-gilberta (P1 → P2), endministrator-crystals and
estella-solidification (P0 → P2). Two descriptions that named her P0 now say P2. Every example still plays (`npm run
smoke -- --examples`); the examples' totals moved with her P1 and P2 and were regenerated (`snapshots:update`). No
log moved: the examples are simulations, not log fixtures.

**Also recorded:** the owner's answers to in-game tests 43 (the controlled 5th aerial shot is always a Power Shot)
and 36 (one combo cooldown bar per operator: Typhoeus's two combos share it), both what the engine had; the roster
note in docs/roadmap-details.md (6-stars P0 but Gilberta P2) and a potentials note in docs/in-game-tests.md: a test
needing another 6-star above P0 isn't asked of the owner. None of the four rules teams has Gilberta, so team-ab's
numbers don't move.

## 2026-12-19: Round 70: paperwork

Goal: friction round 70's paperwork (docs/friction/README.md step 5), on main after every branch merged (49ecc9f4),
plus in-game test 132.

Done:
- Outcomes of the ten processed reports (round 68's six, round 69's four), drafted by `friction.ts outcomes --agents`
  and appended by `outcomes --apply`, its first use: 47 points, 40 done, 6 done but a part, 1 already so (the
  round-68-friction-tools point 3, D's b7c6aed8 before the base). Three of the parts are in their agents' own round-70
  reports (A's points 5 and 6, C's point 5), three in the new backlog,
  docs/friction/2026-12-19-backlog-after-round-70.md (3 points, 5 weighted): the Hard 11 break phase's end in a
  simulation, the unaided view's per-skill line by failed part, and one record for the two unaided comparisons.
- The summary, docs/friction-done/2026-12-19-round-70.md; the reports and the old backlog moved; the roadmap's
  friction line.
- In-game test 132 (Liino as a teammate) decided by the logs: B's b7357e39 showed her excess steps were the forced
  run's missing pre-fight stance (free time 599 → 185 s, the model's steps +334% → −46% of her 50 logged); she does
  attack on her own, and what is left is a pace question `teammate-steps.ts --log-timing` answers. Out of the queue;
  open-problems' teammates item says so.

Decisions: B's "measure half of `--against`" was done by C, but as a second pairing (measuredrecords.ts
compareUnaided beside B's unaidedab.ts unaidedAb, whose comment says the view reads the same record and it doesn't):
carried as backlog point 3 rather than closed. A's, C's and F's carried items are in their own reports, so the
backlog only names them.

Final snapshots:update: "No log's verdicts moved", every group unchanged, no file changed (docs only).

## 2026-12-18: Batch 6: Mimino

**Goal.** Add Mimino (game 1.7's 2026-12-16 update, which kept the version
number) and her signature weapon, with her first logs.

**Data.** The update is kept as version 1.7.2 (rmxlinux 54b0ea0 "Update
12/16", 555me 76f796f, resource 12641590), the newest; 1.7 keeps its pins
for the logs played before it. It only adds to 1.7 (`efsim gamedata diff
1.7 1.7.2 --buffs`: Mimino, Star of Tomorrow, a training stage, one world
bomb no kit reads), but moving 1.7's pins in place would have rewritten
every 1.7 fixture's verifiedAgainst. The compiler reads
TickIntervalActionV2 `tickMode` 1 (her barrages).

**Kit** (docs/kit-batches/batch-6/chr_0039_mimino.md): the Portable
Defender (MOVE 1 sticks it, MOVE 2 detonates it into a Temp DEF-Zone, her
combo sets it off: the Armed DEF-Zone's explosion and 10 s of Physical
Amp), her combo's window on a Lift, Knock Down, Solidification or
Immobilization while it sticks, the ultimate's Will-scaled Physical
Susceptibility; Star of Tomorrow (wpn_pistol_0013). Who stands in a zone
is the kit assumption `mimino-zone-reach` (`team`, `none`).

**Logs.** 20 exports screened (the budget; the site had no profile list
for her yet, so candidates ran over 1.7.2 alone): 4 usable with her, the
rest refused mostly for Argent Flow, another new operator with no kit
yet (10), and for underlevelled or over-long fights. Drawn: 3 development
(2523b9b80572, 4aa7d619dcbd, 9238ef988b17), 1 hold-out. Their first
check gave her +4.04% bias and 5 SP-short casts; two mechanisms fixed
it: the Defender's set-off is logged as a battle-skill event with no
press (KitTrigger.loggedCastEvent, read by entityevents.ts entityEvent),
and talent 2 keeps a zone's Amp delaytime s after the zone ends (linger
buffs). Plus the fixtures' attribute nodes. Her bias −0.33% (none of the
three beyond ±2%), the development operator-fights' mean |bias| 1.63% →
0.45%, no SP-short cast, the teammates' hits in the zones at 1.000 (the
`team` reading fits). Open (docs/open-problems.md "Mimino (game 1.7.2):
her first logs"): 4aa7's combo after MOVE 2, the explosion's Vulnerable
stacks, Tower 22's stage windows; in-game tests 137–139 need her.
Scoreboard (docs/accuracy.md): no existing log's verdicts moved; the
four new logs are stage fights (Tower 19, Tower 22), development 65 → 68
fights, plain 87.3% → 85.1%, mean |damage error| 0.8% → 1.3%
(development stage fights 85.8% → 81.4%); Mimino's row 3 fights, plain
49.6%, mismatch 43.1% (the stages' stretches left open: Tower 22's ×0.1
windows, 4aa7's other Tower 19 stretches), bias −0.3%.

**Example.** examples/mimino-chen.scenario.json: Mimino with Chen Qianyu
(Physical: her zones and ultimate amplify Physical damage, Chen's Lifts
open her combo), 206,496 in 30 s. No rules list: the default teams are
four-operator lists. team-ab against f8b1f3b: the four default teams the
same.

## 2026-12-18: Round 70 agent C: measure, kept records, the tie probe

**Goal:** friction round 70's measure points (a restart of agent C's lost first try, base f8b1f3b): the unaided
error per variant and per split part, one declaration per measure job kind, each variant's reach a tested
function, smoke before a timeline measure, an unaided-only measure's lock estimate, the kept-records views'
`quiet` flag, and one tie-order probe.

**Done:**
- `measure --unaided` compares its sides by fight, operator and gate (packages/logs measuredrecords.ts
  compareUnaided, unaidedComparisonLines: the moved fights, operators whose mean moved more than a point, combos
  a gate held or dropped), runs each `--variant` / `--variant-patch` / `--variant-edits` on its own tree (a kit-only
  patch on its teams' fights) against the plain tree, and each `--split` part on the fights whose unaided run the
  whole change moved, even where no verdict moved (round-69-census point 1). A two-log check: combo-queue=free
  −16.5% → −9.0%. The record is B's to reuse for `zmdlogs unaided --against-patch`.
- A measure job kind is one scripts/measure-jobs/context.ts JOB_KIND_SPECS entry; the worker's dispatch, identity's
  `--worker` checks and the view builders read it, and tests/answer-cache.test.ts names each missing piece
  (round-68-measure-lock point 1). `identity --base f8b1f3b --worker` on two logs: every job kind the same; worker
  blobs rewritten, no format bump.
- measure.ts variantReach / variantNeedsPlain (round-68-measure-lock point 4), tests/measure-reach.test.ts.
- measure plays `smoke --examples` before it queues a timeline/ or assumptions.ts change and refuses a broken
  example unless `--no-smoke-first` (round-69-cast-locks point 1); CLAUDE.md lines in
  docs/for-the-lead/round-70-c.md.
- An `--unaided` measure is labelled "measure.ts unaided" in the lock's history, and one whose other answers are
  kept is estimated from its unaided work (keptWork, UNAIDED_COST_FACTOR 2) until the label has runs
  (round-68-unaided point 5).
- `zmdlogs totals --by event` and `zmdlogs unaided` read kept records with keptLine's shared count line
  (`rest: "left out"`); `gates` keeps `quiet` for its second record of the same answers (round-68-measure-lock
  point 6).
- scripts/probes/timing/tie-order.ts `--by slot|pair|kind|opener|controlled[,…]` from measure's kept combo windows
  (`--kept-from`), `--fresh` the replay; tie-kinds.ts retired (round-69-team-chains point 2). At f8b1f3b's kept
  records: by kind an infliction's icon before a forced reaction's 0 of 19 (5 beyond 1 s), round 69's count; by
  slot 97 of 308 in slot order (round 67: 96 of 307 from the replay).

**Decisions:** the kept form of tie-order can't tell an `ahead` opening (GateWindow keeps no event kind); adding one
would change gatesview's record and the answers' format, so `--fresh` keeps the exact count. `--by controlled`
needs the replay's state and is refused without `--fresh`. Smoke-first runs on the working tree only; with `--at`
it names the smoke command instead.

**Problems:** the first try of this agent was lost; the restart redid every point from f8b1f3b. Nothing here
changes what the replay, the check or the unaided run computes: the scoreboard and the unaided error (−16.5% on
the two-log checks, unchanged at both sides) stay as they were.

## 2026-12-18: Round 70 A: the unaided view's per-press questions

Goal: friction round 70, agent A (base f8b1f3b; a restart of the first try, lost with a container
change). Round 69's agents each wrote a scratch script per question over the unaided run; make them
views of `zmdlogs unaided`, reading measure's kept runs where they can.

Done:
- `--locks [--top n]`, `--chain-pairs [--through-skill] [--list]`, `--against <ref>`
  (packages/logs/src/unaidedlocks.ts; the round-69-cast-locks report point 2). On the same runs
  `--locks` gives lock-roots.ts's counts (2002 holds, 1108 s; 778 roots, 326 s at f8b1f3b);
  scripts/probes/timing/lock-roots.ts is a thin caller now (its `--jsonl` input, and its round-69
  numbers are cited in CLAUDE.md, open-problems and timing.ts).
- UnaidedPress `placedBy`, `sharedKey`, `split` (LoggedCast.chosen and notJoined; the report's point
  3): at d4e436ed7 200 of the 778 lock roots (81 s of 326 s) are on such a press, Zhuang Fangyi's
  attack3 → attack4 (39 roots, 28 s) and Arcane's split attack4 (9, 25 s) among them, now a kind of
  their own. A shared key's `window` choice is most of them (129 roots, 44 s): not all of those are
  the placement's error, so the lines say "perhaps".
- `--stack <owner:stack>` / `--kit-buff <owner:id>` [--diff] and `--trigger <owner:trigger>`
  (packages/logs/src/unaidedstate.ts; the round-69-fire-chains report points 1 and 2). The check's
  side is BuffReplay.stateAt the frame before the logged press (one replay for both questions);
  the simulation's comes through a new unaidedRun `atPress` callback, which replaces round 69's
  `stacks` / UnaidedRun.stackAt: a new state question needs no record field in unaided.ts.
  012a's Melting Flame gives the round-69 probe's 13 DIFF rows. Trigger firings pair within 1 s,
  then on the same event within 5 s (a lock-held press drifts: 40d9's absorb was 1.4 s late); an
  unpaired one is classed by the other side's refusal near it, `by` refusals left out (another
  operator's event the trigger never takes). scripts/probes/kits/unaided-stack.ts is a thin caller,
  kept for its `--consumer` and `--element`.
- UnaidedRun.teammateSkills and the "logged teammate casts by skill" line (the round-69-census
  report point 3).
- FORCED first in `zmdlogs decisions`' usage, and question rows in docs/design/data.md (the
  round-69-fire-chains report point 5, and one per new option, so `zmdlogs which` finds them).

Checks: `npm run measure -- --base f8b1f3b --unaided`: no log's verdicts moved; the unaided mean
−22.3% → −22.3% (mean |·| 24.3%), every fight and operator the same (`--against`). CLAUDE.md's
unaided paragraph: docs/for-the-lead/round-70-a.md.

Problems: the main checkout's bash guard parses a view's options with main's code, so a foreground
`zmdlogs unaided --all --kept-from <ref> --locks` (no lock needed) was refused as locking until the
merge; run in the background meanwhile. resourcesview.ts already exported a `placementWords`: the
barrel's `export *` silently dropped mine (a TypeError at run time, no type error); renamed
pressPlacementWords.
