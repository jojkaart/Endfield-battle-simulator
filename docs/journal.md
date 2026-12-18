# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 370 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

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

## 2026-12-09: Round 68: friction improvements

Goal: friction round 68, round 66's six reports (its paperwork agent's
among them), round 67's three and round 66's backlog (45 points), split
between five agents on 72f4768 (tooling and behaviour-preserving engine
code), then the paperwork by a sixth agent, P, once the five had merged.

- **A** (the unaided simulation and its log rules): the engine's
  forceComboWindow and enemyOnlyOpener shared with the replay, the
  replay's pre-fight press (unaided mean −24.23% → −23.84%), one source
  of a fixture's clock holds (replaysteps.ts logClockHolds) as the
  scenario's clockHolds, UnaidedPress.openerClass, `unaided --windows`,
  `--operator` as a comma list
  (docs/journal/2026-12-09-07-round-68-a-the-unaided-simulation-and-its-log-rules.md).
- **B** (the engine): numeric readings, TimelineScenario.clockHolds,
  tests/helpers/state.ts cloneState, playRotation's teammates "off", the
  data cache's trace past comments, `gates --by skill`,
  `teammate-steps.ts --rows/--from`
  (docs/journal/2026-12-09-04-round-68-b-readings-by-value-a-scenario-s-clock-holds-test.md).
- **C** (measure, the lock, kept records): measure's `unaided` job and
  `unaided --kept-from`, the kept record kinds declared once with their
  size budget, bench's `to quote:` line, a `--with-*` measure queued as
  long, `answer-cache.ts --count`, the queue model in lockqueue.ts,
  measure.ts selectKeys and routeVariants, a locked view's EFSIM-DONE line
  (docs/journal/2026-12-09-06-round-68-c-measure-the-lock-and-kept-records.md).
- **D** (tests' reach, lint-changed, hold-out paths, split-module): no
  test reaches usage.ts (worktree-links.ts), `--related --named`'s
  too-common rule, comments out of the declarations' and the log check's
  keys, scripts/holdout-paths.ts, `// scans:` headers, a changed source's
  own test in lint:changed, split-module's root `--to`
  (docs/journal/2026-12-09-05-round-68-d-tests-reach-lint-changed-hold-out-paths-split.md).
- **E** (friction.ts, docs, edit.ts, lead-files, lead-status,
  check-links): `edit.ts --reverse` and `commit-hunks --edits`, the
  sub-agent's waiting form, `lead-files --record ticket`, lead-status's
  ranking, `check-links --renumber-test`, outcomes' and summary's fixes
  (docs/journal/2026-12-09-03-round-68-e-friction-tools-lead-files-and-the-waiting-rule.md).
- **P** (the paperwork): the ten processed reports moved to
  docs/friction-done/ with their outcomes; the summary is
  docs/friction-done/2026-12-09-round-68.md; the new backlog,
  docs/friction/2026-12-09-backlog-after-round-68.md, has no numbered
  points (the parked list, the Declined section and the accuracy list as
  they were). The parts agents left are in their own round-68 reports (A's
  points 6 to 8, C's points 2 and 4), which with the other three make 69
  points for the next rounds: two rounds.

Decisions: no point carried, so `carry … none --lists`. A's journal
commits 9078f79 and 8b6aa55 (journal and docs/open-problems.md) were
taken out of the outcomes by hand. README.md names neither the unaided
simulation nor the tooling, so it is unchanged. P proposes no CLAUDE.md
lines.

Problems: the drafts still credit a journal commit that also changes
docs/open-problems.md (isPaperwork leaves it out only beside the journal,
the roadmap, docs/for-the-lead/ and docs/friction*/, design docs as an
extra): A's two entries were drafted under three points. Otherwise the
drafts needed rewording only; the tally (45 done) and `--merge-tests`
filled what round 66's P had written by hand.

Checks: main was still at 5c53130; `premerge --preflight` found nothing
to fix; the final `npm run snapshots:update` changed no file ("current":
every snapshot suite's inputs as at A's last run, its files that run's).

## 2026-12-09: Round 68 A: the unaided simulation and its log rules

Goal (friction round 68, agent A, base 72f4768): the unaided simulation's own copies of the log replay's rules
and its views (the round-67-combo-windows report points 1–4, the round-67-world-hold report point 1, the
round-67-teammates report point 2).

What was done:

- One pre-fight press, forced window and enemy-only opener for both paths: replayrun.ts `withCastBeforeLog` is
  exported (taking BuffReplay.beforeLog's {operator, skillId, start}) and unaidedRun calls it where it had pressed at
  frame 0; engine drivers.ts `forceComboWindow` (replayCast's next frame, unaided.ts COMBO_WINDOW_FRAMES,
  teammatesteps.ts's forced press) and model.ts `enemyOnlyOpener` beside windowCombos (B's package, one function
  each, committed alone). The unaided simulation (`zmdlogs unaided --all --json`, 94 one-target fights): −24.23% →
  −23.84% mean, mean |·| 25.98% → 25.59%, 13 fights moved (1d91 −49.7 → −45.2%, e30b −6.2 → −2.3%), combos held
  or dropped by a window or the queue 652 → 657, Liino's mean +9.3 → +8.0%. identity against 72f4768: the same.
- One source of a fixture's clock holds: replaysteps.ts `logClockHolds` (pauses, hidden holds, the breaks' holds
  placed before their ms, each {kind, frame, frames, clocks}), which replaySteps and unaided.ts unaidedHolds read;
  tests/log-clock-holds.test.ts also keeps `fx.pauses` read nowhere else (a registered source scan). Its shape is the one
  round 68 B's TimelineScenario `clockHolds` takes. identity: the same. Once B's field was on main, unaidedRun hands
  them to the engine (unaided.ts unaidedClockHolds: a pause `all`, a hidden hold `world`, whole frames from frame 1)
  and its own stepping (stepTo) went: the unaided run under the default holds is the same, −23.84% mean, mean |·|
  25.59%, no fight moved. tests/clock-holds.test.ts is B's (the engine field); this round's scan was renamed
  tests/log-clock-holds.test.ts at the merge.
- UnaidedPress.openerClass (check-event, forced, ahead, none) and openerBy; the per-fight, per-operator and
  all-operators lines count by class.
- `zmdlogs unaided <fixture> --windows <op>` (unaidedRun `watch`): the operator's window openings as the run's states
  showed them, and per held combo the check's window, the simulation's, and the check's opener followed back press by
  press (openerChain). 1d91 Liino 45.47 s: Ardelia's combo dropped by the queue behind Typhoeus's icon.
- `zmdlogs unaided` prints the forced run's teammate count (teammatesteps.ts, the same replay) beside its own
  teammate line (UnaidedRun.forcedTeammates).
- `--operator` takes a comma list in every zmdlogs view (zmdlogs.ts operatorsOf).

Decisions: the simulation's window history comes from its states, not from window events, which the engine records
only in a replayed fight (TimelineContext.replayed also turns off the icon queue): a refresh overwritten before the
next press isn't seen; an engine flag recording them in a simulation is B's package and goes to the backlog.
teammatesteps.ts's forced run still makes no pre-fight press (adding it would move round 67 B's fitted teammate
count): left as it was, for the backlog.

Scoreboard: unchanged (see the final snapshots:update).

## 2026-12-09: Round 68 C: measure, the lock and kept records

Goal: agent C of friction round 68 (base 72f4768), ten points on measure, the test lock and
measure's kept records. A tooling round: no scoreboard number moves.

Done:

- A measure job kind `unaided` (scripts/measure-jobs/unaided.ts, JOB_FORMATS `unaided: 1`):
  `npm run measure -- --unaided` runs `zmdlogs unaided`'s defaults on every development log at
  the code and the base, kept in the answer cache, and prints each side's mean error;
  `zmdlogs unaided --kept-from <ref>` reads them with nothing replayed (the check's bias from
  that commit's records too), and without it reads this code's kept runs and replays the rest.
  At 72f4768: 94 fights, mean −24.2%, mean |·| 26.0% (the round-67 number), in 206 s of
  workers; the view then takes seconds. identity.ts `--worker` runs the kind.
- measure with `--with-*` jobs queues as a long job whose estimate adds the jobs' recorded runs
  (measureTicket); the exclusive wait's status line was already round 66's (1e29c1b).
- measure.ts main's selection is `selectKeys` (readers passed in; main and cachePlan) and its
  variant routing `routeVariants`: holdout-blindness and measure.test call them instead of
  matching main's source text.
- testlock.ts's queue model moved to scripts/lockqueue.ts (split-module `--reexport`: no importer
  changed; testlock re-exports the names until the lead drops it after the merge). Its jobLabel's
  local `main` had to be renamed first: split-module read it as the module's `main`.
- `node scripts/answer-cache.ts --count --at <ref>`: a commit's kept plain entries and unaided
  runs; measure's cache line says when the base isn't measured whole yet.
- Kept record kinds are declared once (measuredrecords.ts RECORD_VIEW_MODULES); keptLine's
  `rest` ("replayed" or "left out"); a record's unit and size budget (frames, exact values,
  RECORD_BYTES_BUDGET 100 kB median) and `node scripts/measured-records.ts --sizes` (at 72f4768
  the medians run from 1.7 kB, resources, to 77 kB, damageSides).
- The lock's docs: EFSIM_TEST_LOCK_FILE and that a locked command loads only after its wait.
- bench ends with a `to quote:` line; rules.md says speed sections quote it.
- A locked zmdlogs view's rerun ends with `EFSIM-DONE zmdlogs-<view> pass|fail` for runstate wait.

Problems: the container restarted mid-round and killed the base measure; run again, it read
the plain entries from the answer cache and only the unaided runs cost time. The bash guard
judges by main's copy, so `zmdlogs unaided --all --kept-from` is refused in the foreground
until this branch merges (the worktree's copy says ok).

## 2026-12-09: Round 68 D: tests' reach, lint-changed, hold-out paths, split-module

**Goal:** friction round 68, agent D (base 72f4768): ten tooling points from round 66's reports and the
backlog after it, about what a change reaches (test-inputs, lint:changed, snapshots:update), the hold-out
pathspecs, split-module's `--to` and the progress reporter's test. Behaviour-preserving: no scoreboard number moves.

**Done:**

- No test reaches scripts/usage.ts any more: the linking moved from setup-worktree.ts to scripts/worktree-links.ts
  (split-module.ts), which vitest.shared.ts imports (the backlog-after-round-66 point 1). A change to a script's help
  reruns only the tests importing a script.
- `--related --named` takes namedTestsOf's too-common rule through one helper, pickNamed (the backlog point 2).
- test-inputs.ts `declarations` compares a declaration printed without comments, so a doc-only pass over an
  interface's members names no test (the round-66-log-views report point 4; over e1fa8fe: none, where it named
  KitWindow and BuffReplay).
- The pending logs' check's key (logCheckKey) reads a .ts file of its closures by its code without comments
  (codeIds, "log check v2"): a comment or layout change in a packages/logs module keeps the kept runs and premerge's
  narrow key. Every other test file's key stays by blob, since a test may read a source's text. lint:changed says at
  its start when the branch, its uncommitted changes included (treeWithDisk), reaches that check (the
  round-66-friction-tools report point 2).
- `--log-reach` looks the kept run up (snapshots.ts keptPending) and names it, or says that none exists and
  snapshots:update will run the pending step; snapshots:update says why it runs that step (pendingStepWhy). This is
  the round-66-friction-tools report point 1.
- scripts/holdout-paths.ts (HOLDOUT_PATHSPECS, HOLDOUT_EXCLUDE_ARG) replaces the exclusions spelled out in premerge,
  split-tests, journal, tried and lead-files (E's, one call). tests/holdout-paths.test.ts fails for a script's git
  grep/status/diff/log/ls-files/show over "." that doesn't spread them (the round-66-tests-reach report point 3).
- A source-scan test registers itself by a `// scans: <tree>/` header line (registry-checks.ts headerScans,
  test-inputs.ts scansAt), with no edit of the shared REGISTRY_CHECKS (the backlog point 4).
- lint:changed runs a changed source's own test file (tests/<base>.test.ts) beside the named-tests budget (the
  round-66-tests-reach report point 2).
- split-module reads a `--to` path from the repository's root when it starts with the source's folder, and says
  so; otherwise its error names the rule (the round-66-tests-reach report point 4).
- tests/vitest-progress.test.ts runs the reporter in a real vitest child (EFSIM_TEST_DIAG): slots, one run, the
  test counts (the round-66-log-views report point 3).

**Decisions:** the comment-blind key is the log check's alone, not every test file's: a test may read a source's
text (headers, doc comments), and its source-scan key part reads trees by git id anyway. Point 4's split changes
vitest.shared.ts, so this branch itself reaches the pending logs' check once.

**Problems:** the first version of the own-test budget let a changed script's slow test use up the budget of the
quick named files; the own tests now run beside the budget.
