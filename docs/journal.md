# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 374 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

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

## 2026-12-09: Round 70 agent D: tests' reach, runstate, the lock

Goal: friction round 70, agent D's six points (11 weighted): the snapshots'
pending step after a move identity proved, a restart's lost queue place,
testlock.ts's re-exports, runstate's waits, a throwaway repository's copied
scripts, and premerge's journal step.

Done:

- **identity proves a move to snapshots:update** (the round-68-tests-reach
  report point 2). A run over every log under the default readings also
  hashes each log's snapshot entry (the entry job, part `entry`), so a
  change only to how an entry is made from the check differs too; after
  "same" it keeps a proof (snapshots.ts keepIdentityProof: the pending key
  at --base and at the tree, in the git directory's
  efsim-identity-proofs.jsonl) unless a file that writes the pending files
  differs (PENDING_WRITERS; tests/identity.test.ts classes every file of
  the pending step's closure outside packages/). snapshots:update with no
  kept run of its key copies the kept run of a proof's base key
  (provenPending). Checked end to end: `identity --base c22d499 --full`
  answered "same" and kept a proof naming the main checkout's kept run.
  Cost: the entry jobs double a side's replays where the answer cache
  hasn't them (the tree side came from the cache here).
- **A restart keeps a queued ticket's place** (the round-68-engine report
  point 1): an earlier boot's ticket leaves its place (`<queue>.pruned/`);
  the first new ticket of the same worktree, kind and label (a premerge by
  kind alone: its label names the suites it still runs) within 30 min of
  the boot takes its arrival. `with-lock --status` and `runstate --rerun`
  list the places.
- **testlock.ts re-exports nothing of lockqueue.ts** (the
  round-68-measure-lock report point 2): ten importers repointed (measure.ts
  as an import-only commit naming agent C).
- **runstate wait** (the round-68-friction-tools report point 1, the
  round-69-team-chains report point 6): doneExit takes each job's success
  word (DONE_SUCCESS: identity `same`, wait-ref `moved`), a test classes
  every done-line word the scripts write; a file no process has open
  (/proc fds) and quiet 5 s is STOPPED at once. lint:changed notes a test
  file another live worktree adds too (runstate.ts sameNewTests; the
  round-68-unaided report point 3; lint-changed.ts is E's, one call).
- **tests/helpers/script-copy.ts copyScriptClosure** (the
  round-68-tests-reach report point 1): merge.test.ts names journal.ts
  alone; tests/test-inputs.test.ts (E's file) refuses a hand copy.
- **premerge's journal check is a gate** (the round-68-unaided report
  point 2): a failed gate skips the suites and tools, the other gates
  still run; `--preflight` runs `journal.ts --check`.

Decisions: the proof hashes the entry job's answer rather than adding a
part to measure-jobs/identity.ts (C's file, and a JOB_FORMATS bump);
the closure test lives in tests/identity.test.ts because a "packages/"
literal in tests/snapshot-file.test.ts, which lists a folder, read as an
unregistered source scan. Not done: split-module's `--drop-reexport`
(the report's general half) and the main-moved line's "run npm run
journal" note (test-inputs.ts, E's).

## 2026-12-09: Round 69 agent B: the owner's team's chains (Kay, Arcane, Liino)

**Goal:** in the unaided simulation of the logs (docs/open-problems.md "The unaided simulation of the logs, round
65" points 3 and 4), why Arcane's ultimates drop, whether Kay's Naives lack touch salvage, and Liino's held and
dropped combos; fix what is a model error. Base d099c54.

**Done:**
- **Arcane's dropped Gloompurge Arcana** (ultimate 2, which needs the second Cluster Strike's buff), nine drops read
  one by one: five follow a finisher-made Cluster Strike the simulation never got (no Stagger in time: its own lost
  hits), one a buff that ran out where the check's teammates' slow-downs (combos the simulation dropped) and hidden
  holds kept it, one a lock hold of Laevatain's (agent A's area), one a replay-only strike, one drift. No kit error.
  One unaided gap: a press its kit made unavailable at its logged frame was dropped at once, where a short ultimate
  waits for its energy and a combo for its window. Now it waits for the state up to the operator's next press
  (unaided.ts judgeFrom, gate `other`, "unavailable to frame n"; tests/unaided-available.test.ts). Unaided over the 94
  one-target fights −23.8% → −23.5% (mean |·| 25.6% both), Arcane −6.6% → −6.1% (her ultimate kind −55.1% → −50.0%),
  Kay and Liino unchanged.
- **Kay's Naives:** of her 28 three-Naive bashes, the simulation had fewer Naives at 8: 6 her salvaging combos held
  or dropped by the queue, 1 a shut window, 1 touches. Touch salvage is 14 of 116 throws (a flat hazard, median
  10.6 s after the throw): not built as a reading (one bash in 28).
- **Liino's combos:** what stays is the queue's order and the opener chains, no kit trigger. One new finding: icons
  lit on one frame by a forced reaction and an infliction were pressed reaction first 19 of 19 times (18 Kay's bash:
  Liino before Kay and Arcane; scripts/probes/timing/tie-kinds.ts). The rule fits Liino's presses better but the
  team's unaided totals worse (10 fights −19.9% → −21.4%): kept as
  docs/tried/2026-12-09-forced-reaction-icon-first.diff, held back for in-game test 134 (the game's order or the
  owner's priority setting).
- The scoreboard doesn't move (the unaided run isn't the check): measure "No log's verdicts moved".

**Decisions:** the queue is the team's main gate (8 team fights: `queue` −20.8%, `free` −8.5%), but every queue
variant tried (reversed slot tie, a refresh keeping its place, ties free, the forced-reaction tie) made the totals
worse: the order is test 126's, and what's left is the simulation's lost hits and per-hit values (Liino's battle skill
+45%, Arcane's basic attacks in 8915 +96% a hit: agent D's area).

**Dead ends:** touch salvage as a reading (too rare to move the Naives); a kit change for Arcane's energy (each short
or dropped ultimate follows the simulation's state).

## 2026-12-09: Round 69 A: cast locks, a chain step's chain goes on through its action

**Goal.** The unaided simulation's cast-lock holds (docs/open-problems.md "The unaided simulation of the logs",
point 5): count the roots against the drift, find each root kind's cause, fix what the logs prove (Typhoeus first,
then Arcane and Si).

**Done.**
- scripts/probes/timing/lock-roots.ts: the lock holds split into roots (the previous press on its logged frame ±2,
  this one judged from its own) and drift, the roots by kind, every hold by its run's root, per operator and per
  skill pair with the log's gap; `--chains` the evidence below. At d099c54: 2807 holds (2098 s), 769 roots (565 s).
- The largest root kind was the engine's: a logged next step past its step's chain window (120 roots, 153 s; 572
  holds, 515 s with their runs). timing.ts chainAfter ended the chain with the window; the logs go on with the next
  step while the step's action runs (past the window, inside the action, 448 the next step against 68 a chain head;
  after the action 5 against 12). The chain now lasts to the step's durationFrames (a step whose timing picks
  between two next steps keeps its window), commit e2d34a9.
- That made a named chain head wait for the action's end: three examples stopped and ink-melt's rules lost 4.1% in
  team-ab. ChainStep.windowEnd (c70d842) keeps the window's end: an attack input until `until` is the step, a chain
  head named past the window starts then, the reset the engine had before. team-ab: every team's own fight the same
  as at d099c54; Ember Guard's rotation −0.4% (an attack1 named after a skill that now keeps the chain).
- unaided.ts withChainReset: a logged chain press whose way starts at a chain head drops the operator's chain first
  (the dash no log records); without it, the first version took the 8-fight sample's mean −20.6% → −30.7%.
- Results at c70d842: 2001 holds (1105 s), 777 roots (327 s); the unaided total's mean −23.8% → −22.9% (mean |·|
  25.6% → 24.9%), Si −23.9 → −22.0%, Typhoeus −27.4 → −25.4%, Arcane −6.6 → −7.0%; the scoreboard neutral
  (development 87.3% plain and 0.8% |damage error| unchanged, 2 better and 2 worse by one hit; the hold-outs
  unchanged in aggregate, one mixed and closer).
- In-game test 133: which step a dash leaves the chain at (the logs repeat a step 110 times, Typhoeus's attack4
  three times in 2.7 s in 00ae).

**Not fixed, and why.** The rest is the log's: Zhuang Fangyi's attack4 shares attack2's key (logged 3 frames after
attack3); Arcane's doubled attack4 casts (16 hits a cast in eight fights); Si's attack4 → skill → attack4 (12 of 14
with the skill before attack4's window: a dash); Arcane's ultimate → combo 32 frames apart, the combo placed from a
seal buff that lands with the ultimate's first hit; chain steps 1–3 frames before their windows (the placement's
grain). Attack 1 after a final strike 4–19 frames before its window in many fights (Wulfgard 36 of 42) is a
player's timing spread, likely a dash: left with test 133. Extending a chain-keeping skill's keep to its action
(13 kept against 12 not past exclusive + 30) has no rule the logs show.

**Files outside the brief's list:** state.ts (the new ChainStep field) and clock.ts shiftOperator (shifts it), both
the field's own; unaided.ts withChainReset is one new function, committed alone with the timing change.

## 2026-12-09: Round 69 agent D: what the unaided simulation's hits miss

**Goal.** Round 69's per-hit lead: which modifiers the unaided simulation's
hits lack against the log check's (docs/open-problems.md "The unaided
simulation of the logs", point 1), fix the ones that are a kit or engine
error, and Mi Fu's, Yvonne's, Rossi's and Akekuri's gaps.

**Done.**
- scripts/probes/unaided/modifier-census.ts: each logged hit's primary
  reading (enginecheck.ts readingBasis) matched one to one to an unaided
  landing of its skill and hit, both valued with expected crits; per key
  (a kit buff by owner:id, a log-only game buff, a status, Stagger, Link)
  the damage it explains, its operator and kind, and whether the
  simulation ever makes it in the fight. One run over the 94 fights
  against one target, under the lock (`--rows`, then `--from` with no
  replay). unaided.ts unaidedRun takes `keepInputs` for it.
- At d099c54: the count is the larger part (6668 logged hits, 120.80 M,
  with no unaided landing; 9516 unaided landings, 33.94 M, with no logged
  hit); the 41191 matched hits are −10.8% (395.55 M against 352.64 M),
  48.80 M of it explained key by key: Stagger +12.20 M, Corrosion level 4
  +4.15 M, Rossi's combo_crit +3.63 M, Arcane's susceptibilities +3.29 M,
  the stage factors the unaided run doesn't apply −5.57 M.
- Yvonne: her enhanced chain after her ultimate (abfd 28.78–37.65 s) was
  read as her own teammate attacks, Si controlled, though her ultimate
  takes control (KitSkill.takesControl) and the chain is the player's
  held repeats 5082 shows controlled. castassembly.ts controlSwaps now
  counts a takesControl cast as control evidence from its start, the
  swap away at the next shown operator's first basic cast after the
  taker's last one; `zmdlogs control` says "taking control". The
  scoreboard didn't move (no log's verdicts); unaided abfd −21.4 →
  −14.0%, f978 (Laevatain's Twilight, the same rule) −34.3 → −3.1%,
  Yvonne −53.3 → −43.6%, Laevatain −22.8 → −20.5%, the 94 fights' mean
  −23.8 → −23.4% (mean |·| 25.6 → 25.2%; `measure --unaided` against
  d099c54).
- Team numbers: team-ab against d099c54, every team's fight the same.

**Decisions.** The rest of the top keys are cascades, not kit errors:
each missing buff follows a dropped or held press (the queue and windows:
agent A's; Arcane's chain: B's; the fire statuses: C's) or a status the
simulation didn't reach. Camille's talent ATK (a log-only buff no kit
models, 0.78 M) is agent C's. Mi Fu's dropped battle skills follow her
combo's (a 3-stack Vulnerable window), the check's hidden holds only +4.7
points of her −51.2%. Akekuri's windows follow the simulation's Stagger,
which comes from fewer presses' poise.

**Dead ends.** The enemy's own Stagger refills the log shows (Rodin's
phase move, 14 fights) as unaided enemy actions `recover`: 10 of the 12
fights it moved got worse (4e5e −10.3 → −27.2%): the simulation already
lacks Stagger, and refillPoise ends a running Stagger
(docs/tried/2026-12-09-unaided-stagger-recover.diff, reverted). A
teammate's chain head as the enhanced basic attack its state maps the
input to (Laevatain swapped out in Twilight): no log moved and no log
decides it (no enhanced attack in the logs is a teammate's once a
takesControl cast counts), two examples moved
(docs/tried/2026-12-09-teammate-enhanced-chain-head.diff, reverted).

**Open.** In-game test 136 (Rossi's sequence 2 behind an older icon);
the unaided run applying the fixture's stage factors (8915 +31%, 8bca
+34%).

## 2026-12-09: Round 69 agent C: the fire chains in the unaided simulation

**Goal.** Why the unaided simulation loses Laevatain's Melting Flame, her
Twilight and Si's and Camille's consumed-fire combo windows (round 65's
point 3), and fix what a log proves.

**Done.**
- Si's (39 of her check-side openers) and Camille's (20 of 20)
  consumed-fire windows are Laevatain's Final Strike absorbs, so the three
  chains are one: her Melting Flame.
- unaidedRun records stacks at each press, watched triggers' firings and
  refusals, and the status events (packages/logs unaided.ts, a probe's
  detail; nothing it computed before moved). The probe
  scripts/probes/kits/unaided-stack.ts compares the stack per press
  against the check's.
- The check has 22 empowered battle skills the simulation lacks, the
  simulation 1 the check lacks; 3 of the 22 are fight-end artifacts.
- Each traced absorb the simulation lacks is upstream timing:
  - a basic chain held by a lock (A's area)
  - a teammate's combo dropped (8056 8.40 s, Wulfgard's cooldown) or burst missing (012a 31.67 s)
  - a plain battle skill dropped with its +1 MF (8555 9.80 s)
  - Twilight played plain (42 enhanced presses)
- No kit trigger or status rule is wrong for Laevatain, Si or Camille.
- Twilight's gating over every log is mixed (3 inside, 8 short, 3 long,
  10 undecided), and the logs press plain battle skills while her sword
  attacks still run: the battle skill's change may have its own clock.
  In-game test 135 asks.

**Dead ends.**
- The change on ChangeSkillAction's own 15 s timer: FORCED casts 3 → 8,
  docs/tried/2026-12-09-laevatain-battle-skill-change-timer.diff.
- A change extended by the combo's re-creation fails 9c0b.
- Twilight less the combo's extensions fails db87.
- A jump shortening pause_ult's cut was a wrong lead: remainingOf adds the jump's `skipped`.

**Result.** No kit or engine change was kept, so the scoreboard and the
unaided error (94 fights −23.8%, mean |·| 25.6%) stay at the base's.
docs/open-problems.md round 65's point 3 carries the round's ruled-out
and still-possible items.
