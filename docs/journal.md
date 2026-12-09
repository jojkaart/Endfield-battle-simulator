# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 362 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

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

## 2026-12-09: Round 68 B: readings by value, a scenario's clock holds, test helpers, the data cache

Friction round 68, agent B (base 72f4768): seven points of round 66's engine report and round 67's teammates and
world-hold reports, all behaviour-preserving.

- **Numeric readings** (the round-67-teammates report point 1): EngineAssumption.numeric `{unit, min, max, what}`;
  assumptions.ts isReading checks a reading (createContext, the CLI's parseAssume), readingFrames gives the reader
  the number on the reading engineReading returned (so tests/assumption-readers.test.ts still traces it).
  teammate-pause (0–12 s) and teammate-start (0–10 s) take it: `--assume teammate-pause=5.2s` with no registry
  edit. Every named teammate-pause reading parses to the frames it had, so no default moved. measure.ts and
  measure-worker.ts (agent C's) still check named readings only: held back as
  docs/tried/2026-12-09-numeric-readings-in-measure.diff.
- **TimelineScenario.clockHolds** (the round-67-world-hold report point 2): `{frame, frames, clocks: "all" |
  "world"}`, applied by advance.ts advanceHeld once an advance reaches a hold's frame (after what is due there,
  before a press there), so earliestStart's look-ahead and the rule driver see it; wake.ts marks the next hold. A
  scenario field, no state field (a state has applied every hold up to its frame), so no STATE_KEY rule. The test
  checks it against the unaided run's manual pauseHold / holdWorld stepping. The unaided run's switch to it
  (unaided.ts runHolds, stepTo) is agent A's, after this is on main: A's file was being rewritten beside me.
- **Tests**: tests/helpers/state.ts cloneState (structuredClone loses a HitLog's prototype) and the landings'
  readers re-exported; playRotation `{ teammates: "off" }` (kit-pogranichnik's Breach test reads its own hits);
  tests/repair.test.ts builds its readings lines from the registry.
- **The game-data cache** (the round-66-engine report point 3): cache.ts strips comments before its import scans; a
  failed trace carries `untraced` (the file and import that ended it), is an input of its own, and the rebuild's
  line names it.
- **Views**: `zmdlogs gates --by skill` and `combo-order.ts --by skill` (gatesview.ts skillOrders: Typhoeus's
  aerial combo 35 presses, 13 with an older icon up, her ground one 26 and 3, at the base's kept rows);
  teammate-steps.ts `--rows` / `--from` (the tables again from a rows file, byte-identical to the run's).

Decisions: the clock holds run in advance itself rather than as a scheduled item, so no Scheduled kind, IN_FRAME
rank or key rule; the loop is named advanceHeld and the old loop keeps the name advanceFrom, which
readingsites.ts's combustion-snapshot reader line names. A numeric reading's value goes through the existing
readingOf / engineReading call and a pure conversion, so the reading-site scanner needed no change.

Problems: the container restarted while the first measure (smoke, team-ab, identity, rule-runs) waited in the
lock's queue; it was queued again.

## 2026-12-09: Round 68 E: friction tools, lead files and the waiting rule

Goal (friction round 68, agent E): twelve weighted points on the friction
tools, the lead's file lists, edit.ts and commit-hunks, check-links, the
waiting rule. A tooling round: no verdict, snapshot or team number moves.

Done:
- docs/lead-families.json `kinds`: "unaided", "combo order" and "press
  order" name timing.ts windowsAhead, and two new kinds name timing.ts
  gatesFrom and buttons.ts attackInputSkill, so `lead-files.ts unaided`
  prints the engine's press-order homes first (round 67's Typhoeus fix
  sat in windowsAhead, nobody's brief).
- lead-status.ts with several leads ranks open-problems sections and
  journal entries by how many leads each names, orders each lead's
  mentions by that rank, caps each list at 20 lines (`--all`): `2ca3
  Typhoeus hold` 158 KB → 33 KB.
- `check-links.ts --renumber-test <old> <new> [--since <ref>]`: renumbers
  the branch's in-game test in the lines it added (heading, links, queue
  row, reply, "test N"), refuses a number taken, lists the other lines
  still naming the old number.
- `edit.ts --reverse` and `commit-hunks.ts --edits <file>…`: one point's
  edits taken out of the tree, or staged alone (the index's text with its
  blocks applied). Decided: a block a later point superseded (an import
  line two points extend) stages its own intermediate text; only a block
  still pending in the tree is refused, since the stricter "the tree
  holds it" check refused exactly the case the report described.
- `runstate.ts wait`'s exit-75 line carries the run's progress (the lock
  queue's estimate or the tests' file count), and docs/design/tests.md
  "The waiting rule" names the sub-agent's foreground form.
- `lead-files.ts --record ticket[:<field>]`: the lock's Ticket, its makers
  (runLockedAsync / holdLock callers) and a field's writers under scripts/.
- friction.ts: a From parenthesis read to its balancing `)`
  (numberedParts); `outcomes --backlog` flags every backlog point's From
  line; a merge names no point and journal-plus-design-doc commits beside
  a code commit are left out; `summary --merge-tests`; outcomes' tally
  by kind; summary's backlog Task paragraph; a test that every open
  report's brief name credits it alone.
- docs/friction/README.md: each branch writes its own journal entry, a
  shared record's writers in the brief, the merge tests' line.

CLAUDE.md proposals: docs/for-the-lead/round-68-e.md (the waiting rule's
sub-agent form, `--record ticket`, the journal line, a test number per
agent, `commit-hunks --edits`, lead-status's ranking).

## 2026-12-09: Round 67: teammates' own attacks

Goal (round 67 B): count the teammates' own attacks against the logs, per step
and per hit, with the log's control and free time fixed; find the mechanism
behind round 65's +31% teammate damage in the unaided simulation; fix what the
logs prove.

What was done:

- A count: packages/logs teammatesteps.ts forces the log check's presses at
  their logged frames and lets the engine's teammate model run in each
  operator's free stretches (not controlled, not in its own action, the enemy
  not away), against the logged basic steps there.
  scripts/probes/teammates/teammate-steps.ts prints it per operator, stretch
  length, cause and reach class (`--against` a column per reading,
  `--log-timing` the log's first-step delays and chain gaps); tests in
  tests/teammate-steps.test.ts. Over 94 one-target development fights (7710
  logged steps) the old model made +41.8% steps (+40.9% damage).
- Where it came from: the start more than the pause. The old model attacked on
  the frame a teammate was free (after a swap, after its own skills, at the
  fight's start: +207% there) and into the enemy's away stretches, where the
  logs' teammates wait (a median 2.7 s melee, 1.3 s ranged; 4.8 s at the
  start); test 101's share of free time hid the count, its bins filling as
  soon as a teammate starts.
- The fix, two simulation-only readings (docs/design/assumptions.md):
  `teammate-start` default `reach` (a melee teammate starts 3.5 s after a swap
  or its own action, a ranged or far one 2 s, 4 s more at the fight's start; an
  attack due while the enemy is away waits for its return; `3.5s` one delay,
  `at-once` the old engine) and `teammate-pause` default `6s` (`6.5s` test
  101's, `3.5s`). Fitted on the step count, not the damage: the damage per step
  of a later ranged step is lower in the forced run (a per-hit gap of its own).
  After: +2.0% steps, −4.2% damage; by class melee +7.6%, ranged −3.1%, far
  −0.3%.
- Scoreboard unchanged (both readings are simulation-only; no log's verdicts
  moved). The unaided simulation's teammate steps 12371 → 8808 against the
  logs' 8052, its teammate damage +31.2% → −4.2%; its fight mean −35.0% →
  −36.9% (offset undone: the teammates' surplus had hidden the shortfall of
  the rest, open-problems "The unaided simulation of the logs"). Merged
  with main (round 67 C's windows): steps 12030 → 8306, teammate damage
  +34.1% → −4.6%, the fights' mean −22.4% → −24.2%.
- team-ab against a302c03 (32 seeds, objective across starts): Estella team
  −4.22% ± 0.48, Ink Melt −1.07% ± 0.03, Typhoeus-Kay −1.20% ± 0.03,
  Typhoeus-Perlica −1.11% ± 0.03.
- In-game test 132: Liino as a teammate (her +334% on 50 logged steps reads as
  a teammate that barely attacks).

Dead ends and problems: fitting the damage instead of the count put the pause
near 8 s and broke the ranged chains; a single start delay for every class
overshot the ranged operators' first step by 1.5 s; Liino and the per-operator
spread (Alesh +38%, Rossi −28%) are left open, not tuned per operator.
tests/kit-pogranichnik.test.ts read the hits after a Breach from teammates'
attacks: it now presses an own basic attack.

## 2026-12-09: Round 67 agent C: combo windows the unaided simulation lost

**Goal** (brief: round 65's unaided point 3, 193 logged combos whose window neither the log check nor the
simulation opens: Laevatain 33, Liino 26, Arclight 15, Ember 14, Purrchena 14): per operator why the window is
shut, and fix the kit triggers the data and the logs prove.

**Found.** The 193 were a miscount: round 65 took an opener's words with "forced" in them (`reaction combustion
forced by self`, a forced reaction) for the check's forced window. By UnaidedPress.opener's kind the check had the
event at the press for 703 of the 786 held or dropped combos and neither side for 83 (the check's own shut presses,
"Time gates" item 5). For the five operators no kit trigger is missing or read wrongly: where the check opens the
window its event is at the press, and the simulation's lack of it follows its own state. Three of those were the
unaided run's own gaps (packages/logs unaided.ts unaidedRun, agent A's file: one function, the commits name A):

- the replay's pre-fight press (BuffReplay.beforeLog: Liino's Vocalist Stance in ten fights, Xaihi's battle skill
  in three) was never made, so Liino's stance-gated combo trigger never fired in those fights;
- a combo the icon queue held behind an older icon whose combo is its operator's next press was dropped for good
  (the check's placement putting the newer of two combos inside one slow-down first): f978 5.17 s, Ardelia behind
  Si, took her forced Corrosion, Laevatain's combo, Melting Flame and the empowered battle skill's forced
  Combustion with it;
- a window only an enemy's attack opens (Ember, Purrchena, Snowshine, Catcher) had no opener at all; it is opened
  at each logged combo of hers, as the check forces it. First built as an enemy attack: it opened Snowshine's
  window too (her kit's interim HP reading takes any attack) and her unpressed icon held Ember's in the queue
  (2fd9 −64.8% → −83.0%), so the window alone.

**Numbers** (`zmdlogs unaided --all --json`, a302c03 against this branch, 94 one-target fights): a fight's total
−35.0% → −23.1% on average, mean |·| 36.1% → 25.2%; combos held or dropped by a window or the queue 786 → 654;
Ember 14 → 1, Purrchena 14 → 0, Catcher 7 → 0, Liino 82 → 70, Laevatain 41 → 33, Arclight 25 → 25. With main
merged (round 67 A's log pauses on by default): −22.4%, mean |·| 24.6%. What is left
for the five is the simulation's own chains (open-problems, the round-65 unaided section's point 3): Laevatain's
battle skill not empowered (Melting Flame short) or pressed plain in a Twilight the simulation keeps longer;
Kay's forced Combustion short of 3 Naives after her own combo was held (c77c), which Liino's window needs;
Arclight's openers held by locks or the queue. The scoreboard doesn't read unaided.ts: `npm run measure -- --base a302c03` says "No log's verdicts moved", every
group unchanged.

**Ruled out:** the tie order of icons that come up on one frame as a log-visible order (new probe
scripts/probes/timing/tie-order.ts: 307 pairs, 96 in slot order and 211 against, 176 of those within 1 s, the
placement's order; beyond 1 s 33 against 35). **Dropped:** a battle skill or ultimate the kit makes unavailable
pressed as the skill its button casts then (8555 −21.6 → −26.4%, 4d60 −11.5 → −13.4%: Liino's End Stance outside
her stance enters it, Arcane's Gloompurge Arcana becomes her array); a three-fight probe, no diff kept.

No kit or engine file changed, so no smoke or team-ab; no in-game test (nothing here only the game can answer).
For the lead: docs/for-the-lead/round-67-c.md (the unaided entry in CLAUDE.md's diagnosis views).

## 2026-12-08: Round 67 A: the log's holds in the unaided simulation

**Goal:** round 65's unaided simulation (docs/open-problems.md "The unaided simulation of the logs, round 65", point
2): is the hold the log check reads in 2ca3 (Typhoeus's ultimate at 16.17 s spanning 7.23 s of log time for 2.31 s
of world time) a world hold a simulation must model, or the log's own? Isolate what the check's holds explain of the
simulation's error, classify them, fix what can be proven.

**Done:**
- `zmdlogs unaided --holds none|pauses|hidden[,…]` (unaided.ts `holds`, stepTo, unaidedHolds, unaidedHoldsLines):
  the run applies the log's clock holds at their logged frames on its own path; by default the fixture's whole-game
  pauses (engine pauseHold), with `hidden` also the check's hidden holds (BuffReplay.hiddenHolds, engine holdWorld);
  several values run every fight under each with one replay, the per-operator means side by side.
  tests/unaided.test.ts on 2ca3; docs/design/tests.md "The unaided simulation of the logs".
- 2ca3's hold is its fixture's pause (19.00 s, 3.64 s, found in round 29), which round 65's run didn't apply: 2ca3
  −67.9% → +0.6%, Typhoeus there −86.9% → −2.6% (her idle hover ends on her own clock: only a pause holds it).
- Over the 94 fights against one target: the total's mean −35.0% (none) → −34.3% (pauses) → −33.5% (hidden holds
  too, 266.8 s over 87 fights); per operator the hidden holds move at most a few points, in small samples
  (Endministrator 3 fights +9.6, Kay +3.6 beyond its pause's +1.9, Mi Fu +4.5), Typhoeus −0.3.
- The engine's ultimate stops run on time against the clocks across them (`zmdlogs clocks --all --fit`: 112 cast
  clocks with an ultimate inside, share of the held time −0.003×); the hidden holds fit no constant per ultimate
  (round 34's "The buff clock"); they read as perfect dodges (test 111). No engine or kit change.
- Typhoeus's remaining −44.7%: her floating combo (it resets her aerial shots and keeps her hovering) dropped in 20
  of 36 presses, 11 by the icon queue, then her floating attacks go as ground ones. Under combo-queue `free` her mean
  is −24.2%; with only the controlled operator's own combo outside the queue −31.8% (held back,
  docs/tried/2026-12-08-controlled-combo-unqueued.diff: timing.ts was agent C's, and only the game can say). The
  check's gate rows press 13 of her 36 floating combos with an older icon up (3 of 34 ground ones; 241 of 1640 over
  every operator): in-game test 131, ready.

**Decisions:** pauses by default in the unaided run: a pause is the player's or the export's, never a mechanism, and
the logged presses after one are on the paused clock (a measure fix, not a simulation reading). The hidden holds only
on request: a simulation makes none (perfect dodges only with `--dodge`). The scoreboard can't move (unaided.ts isn't
read by the check); no measure, smoke or team-ab was needed for it.

**Dead ends:** none measured on the scoreboard. The judge's look-ahead (earliestStart) doesn't see a hold past the
state's frame (a hold only lengthens the world's timers, so a start found stays open); a non-chain press applies the
holds up to its frame first.

## 2026-12-08: Round 66: friction improvements

Goal: friction round 66, round 64's five reports, round 65's three and
round 64's backlog (45 points), split between five agents on 62742bc
(tooling and behaviour-preserving engine code), then the paperwork by a
sixth agent, P, once the five had merged.

- **A** (the lock, long runs, runstate): `runstate.ts wait <file> <job>`
  past Monitor's 30 minutes, every runstate subcommand answers `--help`, a
  locked bench's estimate from its own commands, a ticket waiting for the
  side lane no longer "holding", Ticket.answers for the peer wait, rule-runs'
  quick check per step
  (docs/journal/2026-12-08-19-round-66-friction-a-the-lock-long-runs-and-runstate.md).
- **B** (tests' reach, lint, premerge, edit.ts, measure): `measure
  --enemy` over every hold-out (the lead's decision), `test-inputs
  --chain`, named tests by a name's code uses and a too-common name by its
  importers, REGISTRY_CHECKS in a leaf module, snapshots:update's
  preflight, split-tests' citations and smoke's set, edit.ts's fences and
  `@@` markers
  (docs/journal/2026-12-08-20-round-66-b-tests-reach-lint-premerge-edit-ts-and-measure.md).
- **C** (log views, kept records, test-time tools): measure's kept damage
  sides for `clock --by-damage` and `kit-lanes`, `unaided --hits`,
  `test-times --diag`; fixture-packed shards tried and dropped
  (docs/journal/2026-12-08-21-round-66-agent-c-kept-damage-sides-unaided-hits-test.md).
- **D** (the engine): TimelineState.hits a persistent append-only list
  (rules ×1.10 the Kay team, ×1.20 the owner's older team), the data cache
  kept across engine edits it doesn't read, `profile.ts --alloc --lines`,
  simulationCritMode naming the crit triggers expected crits mute,
  buttons.ts attackInputSkill
  (docs/journal/2026-12-08-22-round-66-d-the-hits-list-crit-mode-attack-input-data-cache.md).
- **E** (friction.ts, docs, lead-files, split-module): `friction.ts
  summary`'s whole draft and `move-links`, the paperwork's file list and
  final checks in the README, `lead-files --record kept`, `journal.ts new
  --print-path`
  (docs/journal/2026-12-08-18-round-66-agent-e-the-friction-tools.md).
- **P** (the paperwork): the nine processed reports moved to
  docs/friction-done/ with their outcomes; the summary is
  docs/friction-done/2026-12-08-round-66.md; the new backlog,
  docs/friction/2026-12-08-backlog-after-round-66.md, has five points, all
  parts left of points done: setup-worktree.ts's static import of
  usage.ts (every test run loads it), `--related --named`'s too-common
  rule, the friction README's line that each branch writes its own
  journal entry, a scanner registering itself by a header line, one
  declaration per kept record kind.

Decisions: the round-64-measure-identity report point 1 (a) is carried,
not written by P: E's step-5 rewrite lists the paperwork's files but no
line says the other branches keep their own entries. The round-65-test-time
point 6 (dropped, within noise) is closed, not carried. The roadmap's speed
line names round 66's hits list; README.md names no speed, so it is
unchanged. P proposes no CLAUDE.md lines; the five agents' were applied at
their merges.

Problems: `friction.ts outcomes` cut a From parenthesis at its first
inner `)` ("(the part carried: (a), …)" drafted as "(a"); reworded
without nested parentheses. Both drafts listed D's journal-and-rules.md
commit 587a97d and its merge of main 0a412e8 under the round-65-speed
point 3; edited out.

Checks: main was still at 174b7ec; `premerge --preflight` found nothing
to fix; the final `npm run snapshots:update` changed no file ("current":
every snapshot suite's inputs as at D's last run, its files that run's).

## 2026-12-08: Round 66 D: the hits list, crit mode, attack input, data cache, profiling

Goal: friction round 66, agent D's five engine points, all
behaviour-preserving (base 62742bc).

Done:
- TimelineState.hits is a persistent append-only HitLog
  (packages/engine/src/timeline/hitlog.ts; the round-65-speed-friction
  report point 3). An append to the tip pushes onto a shared buffer, an
  append to an older log (a search's sibling) copies its prefix; readers
  go through `landedHits` / `hitCount` / `hitAt` / `hitsExact`, and
  tests/hit-log-readers.test.ts lists the direct uses. `efsim rules
  --seeds 32`, one worker, CPU: the Kay team 49.09 → 44.83 s (×1.10),
  the owner's team 28.71 → 23.94 s (×1.20) (docs/design/rules.md "Speed,
  round 66").
- packages/data/src/cache.ts keys the game-data cache on the engine
  modules data's imports reach through the barrels' re-exports (15
  files, was 42): a timeline-only change no longer rebuilds the data
  (the round-65-speed-friction report point 4).
- simulationCritMode and critTriggers moved to the core
  (timeline/context.ts). searchCritMode is now an alias for
  simulationCritMode. An expected-crits fight lists the crit triggers it
  mutes in TimelineContext.mutedCritTriggers and
  TimelineResult.mutedCritTriggers (the round-65-unaided-friction report
  point 2).
- timeline/buttons.ts attackInputSkill and chainSteps, read by
  search.ts nextBasicAttack, unaided.ts judge and replayrun.ts
  replayedSkill (the round-65-unaided-friction report point 3).
- profile.ts `--alloc` (the inspector's sampling heap profiler,
  preloaded in every thread) and `--lines <function>` (self ticks by
  line), folded in from scripts/probes/planning/allocations.ts.
  `zmdlogs which` now stems -ation and a final -e (the
  round-65-speed-friction report point 2).

Proof: `npm run measure -- --base 62742bc --with-smoke --with-team-ab
62742bc --with-identity 62742bc --with-rule-runs 62742bc`. No log's
verdicts moved. Identity found every replay record and the compiled data
the same. Smoke passed. Team-ab found every team's own fight the same.
Rule-runs found every digest the same, CPU 23.61 → 20.70 s.

Decisions:
- HitLog keeps its buffer in private fields, so the replay memo's
  deepFreeze and fingerprint see only `count`, and a frozen log still
  appends.
- It has no array methods, so the typecheck found every reader. A
  structuredClone'd state loses the class, so tests rebuild it with
  `withHits`.
- search.ts committedDamage sums by index in the old order, which keeps
  the result bit-exact.
- The muted-crit note is a result field, not an assumptions line,
  because `efsim simulate` already prints its own line for it.

Problems:
- tsc-driven codemod: a first name for the reader, `hitsOf`, clashed
  with tests' and packages/logs' own hitsOf helpers, so I renamed it to
  `landedHits`.
- The data cache's import scan reads cache.ts's own text. A comment
  quoting a relative path turned the trace off, so the comments name no
  paths.
- Splitting the commits by point took a verify-at snapshot and a
  save/restore script, because the edits for points 1, 3 and 4 shared
  files.

## 2026-12-08: Round 66 agent C: kept damage sides, unaided hits, test diagnostics

Goal: friction round 66's agent C (base 62742bc, beside agents A, B, D and E): the log views, kept records and the
test-time tools, six points.

Done:
- `clock --kit-buff owner:id --by-damage` and `kit-lanes` read a kept record (`--kept-from <ref>`, `--fresh`): measure's
  records job keeps `damageSides` per development log (damageclock.ts damageSidesRecord: every effective kit buff's
  windows per team operator in frames, each read pair's hits with their sides and cast, as tuples, 60–110 KB a fight,
  ~0.2 s beside a 3–5 s check); keptDamage rebuilds the windows and sides, and the views print byte for byte what the
  replay prints (tests/clockview.test.ts on 9a80, listing-gaps on d7fb; measured-records on 40d9). A describing record:
  no format bump, the worker blob set (the backlog-after-round-64 point 2, the round-64-log-views-friction point 1).
- Doc comments on a kit window's three ends (KitWindow: `end` is the expiry, else the first sample without it, a
  use-up at the press) and on a landing's cast frame (BuffReplay.hits: `stateAt(…).casts[landing.cast].frame`), and on
  hitexport's LayerWindow (that report's point 4).
- `zmdlogs unaided <fixture> --hits [--operator] [--from s --to s]`: per logged hit the check's landing (its
  landingCheckValue) and the unaided simulation's nearest one of the same skill and hit, the zones and modifiers only
  one side has, then a tally of the modifiers by side (unaided.ts unaidedHitRows / unaidedHitLines; the
  round-65-unaided-friction point 4).
- `EFSIM_TEST_DIAG=<file>` makes the progress reporter append each file's diagnostic (collect, setup, prepare, tests,
  test count, worker, heap); `test-times --diag <file> [--against <other>]` tabulates it and proves a move's test count
  (the round-65-test-time-friction point 5). Its first bench showed vitest 5's workerId is one per file, not per
  process: the workers' balance groups by the slot (concurrencyId) within each vitest run (`run`, the reporter's pid).
- Fixture-packed shards (that report's point 6): tried and dropped, docs/tried/2026-12-08-fixture-packed-shards.diff.
  Three single-worker vitest processes, the files naming one development log packed together (extra first replays
  100 → 52 of 86 fixtures; 47 still in more than one list: a file names 2.6 fixtures on average, 6339 is named by 25
  files). One paired bench in one exclusive ticket: wall 595.4 → 585.2 s, CPU 1885 → 1840 s (×0.98), 3785 tests in
  347 files both sides (`test-times --diag --against`): inside one pair's noise, for a second way to run the suite.
- Already so: the round-64-log-views-friction point 3 (tests/onesided.test.ts split, round 65 C's eca5f7e).

Checks: identity against 62742bc the same (0 of 100 development replay records, hold-outs 0 of 29, a count; the
compiled data the same); a measure of 9a80 and d7fb with the record kept every line the same.

Decisions: the record stores frames, not ms (rounded ms moved hits across a window's edge), and the windows of every
effective kit buff rather than only the pairs the log reads, so `--kit-buff` takes any buff. The kit-lanes lock count
counts the logs without the buff's holder too (a slight overcount, said in the code).

Problems: the first record was 224 KB a fight as objects; tuples and a cast table brought it to 60–110 KB. The test
lock's queue was 70–80 min behind three premerges for each locked run.
