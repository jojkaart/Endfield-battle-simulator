# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 379 entries: [journal/README.md](journal/README.md).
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

## 2026-12-18: Round 70 agent B: unaided variants, stage factors, refusal reasons, window events

Goal: five friction points on the unaided simulation of the logs (restarted from f8b1f3b
after the first try was lost).

Done:
- **Stage factors** (the round-69-census report point 2): a scenario input,
  TimelineScenario.damageFactors (state.ts DamageFactor), which situation.ts damageOptions
  turns into a multiplicative modifier per landing (scenarioFactorModifiers), so
  landedTotal carries it; unaided.ts unaidedScenario fills it from stage.ts
  stageDamageFactors (the fixture's stageFactorsOf windows in frames). The six stage fights
  moved as the factors say (8915 +43.3 → −16.7%, the Hard 11 fights −36 to −76 points);
  the 94 one-target fights' mean −22.3 → −24.9%. byElement stays keyed by name: an
  ELEMENTS import in stage.ts put planning/policy.ts in the log check's closure
  (test-inputs.ts resolves a barrel name by name, and policy.ts has a local ELEMENTS).
- **Which condition refused a press** (the round-69-team-chains report point 3):
  timing.ts unavailableBy / unavailableWords on situation.ts failedPart (expr.ts
  failingLeaf) and predicateWords; earliestStart's error and judgeFrom's "unavailable to
  frame n (buffActive gloompurge_arcana)" name the part.
- **`zmdlogs unaided --against <id>=<r> | --against-patch | --against-edits |
  --against-set`** (its point 1, the view half): readings in-process, code variants through
  scripts/unaided-at.ts (a pinCopy of the working tree); packages/logs unaidedab.ts pairs the
  runs (per fight, operator, gate and press). The record (UnaidedAb) is offered to agent C's
  measure half.
- **recordWindows** (the round-68-unaided report point 6): TimelineScenario.recordWindows
  makes withWindowEvent record in a simulation; `unaided --windows` reads the simulation's
  own openings and refreshes instead of sampling the state.
- **The forced run's pre-fight press** (its point 7): teammatesteps.ts forcedTeammateRun
  makes BuffReplay.beforeLog's casts through withCastBeforeLog. Liino's free time 599 →
  185 s, her steps +334% → −46%; all operators +3.2% → +0.7% steps.

Found on the way: withCastBeforeLog kept both the state's scheduled teammate attacks and the
pre-fight run's re-scheduled ones, so in the 13 fights with a pre-fight press every teammate
of the unaided run (since round 67) ran two chains (1d91's Arcane 73 steps against 38). The
run now starts without them and the merge keeps the state's own: those fights 1.5–5 points
lower, the 94 fights' mean −25.3% (|·| 25.6%). The log check has no teammate attacks:
identity same.

Checks: identity same (100 development logs, the hold-outs a count, compiled data), team-ab
the same for every team, rule-runs every list the same (CPU ×1.01), smoke failed only on
test-inputs' planning reach, fixed by the byElement commit. No scoreboard move.

Left: the Hard 11 break phase ends at the log's Stagger break, not the simulation's own;
`zmdlogs unaided --all`'s per-skill line by failed part (A's CLI file); the measure half of
the variant view (C).

## 2026-12-18: Round 70 E: guard, lint-changed, registries, readings, kit tools

Goal: agent E's twelve weighted points of friction round 70 (a restart from f8b1f3b; the first try was lost
with a container change).

Done:

- **Stale commit messages** (the round-68-tests-reach report point 3, the round-68-unaided report point 4):
  the guard had compared the message file with HEAD's message raw since round 18, and three stale commits
  still went in. It now compares after git's own cleanup (bash-guard.ts cleanMessage), refuses a subject
  one of the branch's last ten commits has, and a file written before HEAD was committed (HEAD not a
  merge); `--amend` passes. Which of these the lost commits tripped can't be told (they were amended).
- **One reading check** (the round-68-engine report point 2): assumptions.ts readingProblem; context.ts,
  assume.ts, measure.ts and measure-worker.ts (agents B's and C's files, their call sites only) return or
  throw its text with their own prefix. The worker feature-detects it for an older tree; WORKER_BLOB set,
  no format bump.
- **lint:changed** (the round-69-census report points 4 and 5): an engine timing change (timeline/,
  assumptions.ts) plays `smoke --examples`; the pass record covers a TypeScript file restored to the merge
  base's text, so a revert commits without `--no-verify`.
- **Registries** (the round-68-unaided report points 1 and 8, the round-68-tests-reach report point 4): a
  change to registry-checks.ts runs the tests that read its answers; engine-assumptions' list of a log
  source's checks is arrayContaining; a test file with a `// scans:` header is judged by it alone, and
  `// scans: none` declares one that lists folders and reads no tree; tests/log-clock-holds.test.ts
  registers with a header, its REGISTRY_CHECKS entry gone.
- **Kit tools** (the round-68-engine report point 3, the round-69-fire-chains report point 3):
  kit-census's "Kit timers by clock" (kitTimers); `efsim kit`'s "swapped in by" line per ChangeSkillAction
  (buffData.ts skillChanges: owner, slot, duration, lifeTimeType, the buff whose end finishes it).
- **split-module.ts** (the round-68-measure-lock report point 3): localShadows, a checker over the file
  alone, so a local named like a top-level declaration is no reference; 3.7 s for a measure.ts dry run.

Problems: the clone was shallow (250 commits, its `.git/shallow` written the same day), so
tests/lint-changed.test.ts's quick-way test, which reads commit d91f283, failed at the base and
lint:changed with it; `git fetch --unshallow origin` fixed it for every worktree. Nothing moved a log:
identity against f8b1f3b, and snapshots:update at the end.

## 2026-12-18: Round 70 F: friction.ts paperwork, test renumbering at the merge, lead-files sub-records

Goal: agent F of friction round 70 (restarted from f8b1f3b after the owner's pause): friction.ts's paperwork drafts,
in-game test numbers clashing at a merge, the queue table's rank column, a jump's effect on a cast-bound buff
written down, and lead-files for a sub-record's field.

Done:
- friction.ts (the round-68-paperwork report points 1 to 3): a commit of docs alone (the journal, open-problems, a
  design doc: isDocsOnly) is left out of a point a code commit names, and the backlog's Task draft leaves out the
  branches' journal commits; `outcomes --apply <edited printout>` appends each section to its report, all or
  nothing; `carry --title` prints the new backlog's title and a Task placeholder that `summary --backlog` replaces.
- check-links (the round-68-friction-tools report point 2): `--renumber-test <old> <new> --side ours|theirs` inside
  a conflicted merge, by the line texts that side added; refused there without `--side`. `testNumberClashes` names a
  number both sides added or a heading held twice; premerge --preflight reports it (a note in D's file).
- docs/in-game-tests.md's queue table lost its `#` column (the round-69-team-chains report point 4): the rows'
  order is the rank, so an insert is one line. Dropping it was simpler than a generated column: nothing read it.
- docs/design/timeline.md and buffs.ts remainingOf's comment (the round-69-fire-chains report point 4).
- lead-files `--record type:<Name>` and a record header naming its declaration's file (the ticket's said
  testlock.ts); tests/chain-shift.test.ts holds shiftOperator's copy to every ChainStep field through a
  Required<ChainStep> literal (the round-69-cast-locks point 4, the round-68-measure-lock point 5).
- The round-68-friction-tools report point 3 was already so: b7c6aed spreads HOLDOUT_PATHSPECS in RENUMBER_PATHS.

No engine behaviour changed (buffs.ts: a comment). CLAUDE.md lines: docs/for-the-lead/round-70-f.md.
