# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 396 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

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

## 2026-12-20: Friction round 73 B: merge's saved tests, the lock history, verify-at's types, the snapshots run test

Goal: friction round 73's agent B points, on fbc28f03: the backlog-after-round-72
point 1 and the round-72-lock-queue report points 1–3. A tooling round: no log,
unaided number or example total moves.

- **merge --tests' saved list** (the backlog point 1): it was
  scratch/runs/merge-tests.json, the merge-tests job's own run record, so the
  previous `--tests` run's record overwrote it and `--tests` crashed on the
  record's missing `head`. merge.ts SAVED_TESTS is now
  scratch/merge/saved-tests.json, and readSavedTests refuses a file without a
  `head` string and a `files` list, naming its fields. runstate.ts
  runRecordFile is the one path of a job's record (startRun, endRun, and
  at-commit.ts snapshotsInFlight, its one read elsewhere), and
  tests/runstate.test.ts holds every other script's code off scratch/runs/.
- **The lock history** (point 1): a history line (lockqueue.ts Past, written
  by pastOf) now keeps the ticket's estimate, `declared` (--expect) and
  `workers`. replayArrivals estimates a run as it was queued where the line
  keeps it, its ticket taking the recorded workers; `--what-if` moves only a
  run of declared threads or estimate under 10 min. Older lines keep the old
  guesses (the key's earlier runs; run time under 10 min), counted apart in
  the what-if's header. The history is append-only and its older lines stay
  readable: no format change.
- **verify-at's types** (point 2): a test that fails at the base is now
  typechecked there (typecheck-scratch.ts typeErrors on the copied test and
  helpers, the base's tsconfig), with or without `--with-helpers`; an option,
  member or export its types lack (verify-at.ts missingByTypes) makes the
  verdict "can't run there", exit 2. The report's own case,
  tests/teammate-invariants.test.ts at e2971f42~1 `--with-helpers`, now says
  "type check: atPress missing at the base" (it had read "fails, as it
  should", on its sanity check). Checked on "fails" only: a passing or
  unloadable run needs no typecheck.
- **The snapshots run under the lock** (point 3): tests/snapshot-file.test.ts
  spawns scripts/snapshots.ts with a record whose code is the tree's with one
  path more and an unknown flag: it refuses on that path, never reads the flag,
  and ends `EFSIM-DONE snapshots fail` in about a second. The report's worry,
  every tracked path printed, went away by naming only the extra path. The
  spawn's run record would have overwritten the worktree's own
  scratch/runs/snapshots.json (a real snapshots run's, which `--where` and
  at-commit read; a premerge's suites run this file meanwhile), so runstate.ts
  RUNS_DIR takes EFSIM_RUNS_DIR, which the test sets to a temporary folder.

For the lead: docs/for-the-lead/round-73-b-lock-merge.md (CLAUDE.md's
verify-at sentence). The backlog file's "Closed by" lines are left to the
paperwork (the round's rule: the reports in docs/friction/ aren't edited).

## 2026-12-20: Round 73 C: record holders, scratch citations, a scan test's list, the checks lines

Goal: friction round 73, agent C, base fbc28f03: the round-72-enemy-clock report points 1–3 and the
round-72-rules-tools report point 2. A tooling round: no verdict, unaided number or example total moves.

- **`lead-files --record type:<Name>`** now lists, after the records holding the type, the code files reading each
  holder field by its word (recordPath's `lines`, holderFields): `type:EnemyActionSpec` names context.ts, whose
  enemyActionsOf reads `scenario.enemyActions` without the type's name. The holders' pattern (holderPattern) leaves
  out a field typed with a member of the record (`kind: EnemyActionSpec["kind"]`), keeping `EnemyActionSpec[]`.
- **check-links scratchCitations**: a standing doc (docs/ outside its history and docs/for-the-lead/) citing a
  `scratch/<file>.ts` path (the placeholder `scratch/x.ts` aside) or "scratch probe(s)/script(s)". Decision: a
  branch's new one is judged by count per file and key against the merge base with main, not by added line numbers
  (the report's suggestion), so a reflowed paragraph keeps its old citations and no allowlist is kept; the 27 already
  there are notes (`check-links --scratch`). tests/doc-links.test.ts fails on an added one.
- **tests/engine-assumptions.test.ts**: the tests/ case asserts containment, and that every header-registered scan
  covering tests/ (registry-checks.ts headerChecks) is among them.
- **The example checks' lines**: rules.ts's plain report and table lines, guided.ts checksLines, the rules usage
  and policydiag.ts's comments name engine checkRuleRun and exampleChecks, never tests/policy-checks.test.ts;
  docs/design/rules.md "Checks on a run" names the test. The guided line's "120 s" (stale since round 72) prints
  EXAMPLE_CHECK_SECONDS. Not split: the file's median premerge time is 26.4 s (`node scripts/test-times.ts`), under
  the 40 s line; a split is now a test change alone.
- CLAUDE.md's three lines on these: docs/for-the-lead/round-73-c-records-docs-checks.md.

## 2026-12-19: Friction round 72: the paperwork

Goal: docs/friction/README.md step 5 for round 72 (base 1f85bb17, main after the merges at a24e86c3).

- The new backlog, docs/friction/2026-12-19-backlog-after-round-72.md: none of the processed reports' points carried
  (all 29 done), one new point from the lead's merge: `npm run merge -- --tests` crashed ("Cannot read properties of
  undefined (reading 'slice')") because scripts/merge.ts SAVED_TESTS and the merge-tests job's run record
  (scripts/runstate.ts, `scratch/runs/<job>.json`) are one path. Round 71's parked list, Declined section and
  accuracy list carried as they were (`friction.ts carry … none --lists`).
- The outcomes of round 71's seven reports and its backlog, drafted by `friction.ts outcomes --agents`, edited (the
  four reports' lint:changed timeout theme and the two reports' side-lane theme named once each; each agent's
  limit pointed at its round-72 report), appended by `outcomes --apply`, and the reports moved to
  docs/friction-done/ with the roadmap's friction line pointing at the new backlog (`friction.ts move-links`).
- The summary: docs/friction-done/2026-12-19-round-72.md.

No code changed; snapshots:update was not needed (`premerge --preflight`). The four round-72 reports stay in
docs/friction/ for the next round.

## 2026-12-19: Round 72 D: a log-timed enemy action, known model errors, gates --earliest, the own-channel probe

Goal: friction round 72, agent D, four points (base 1f85bb17).

- **A log-timed enemy action** (the round-71-versions-casts-leadfiles report point 1). EnemyActionSpec.logTimed
  pins the action's scheduled item at its frame (ScheduledHeader.pinned, which schedule.ts shiftClock already leaves
  alone): no new TimelineState field, the pinned header is in STATE_KEY. unaidedScenario sets it on the revival and
  the break phase. context.ts enemyActionsOf and drivers.ts init carry the flag (a line each, files no agent held).
  `npm run measure -- --base 1f85bb17 --unaided`: no log's verdicts moved; the unaided simulation's 97 fights
  −26.1 → −26.2% mean: c6d8 −75.9 → −81.8%, 8bca −77.2 → −80.1%, c627 −84.9 → −85.1% (the ×0.1 phase now
  covers the 0.7–1.9 s the enemy clock left out), de6a −37.9 → −37.6% (the Si boss's revival). Identity against
  the base: same (every replay record and the compiled data). docs/open-problems.md's unaided item 1 says so.
- **Known model errors** (the round-71-unaided-views report point 3). The lead's round-71 section in
  docs/open-problems.md becomes the standing "Known model errors" section (kept there, not roadmap-details:
  lead-status.ts reads open-problems). A test pinning one cites it in a comment by its bold words; check-links.ts
  knownErrorCitations checks each citation in packages/, scripts/ and tests/ (tests/known-model-errors.test.ts, a
  `// scans:` header) and notes an entry no test cites (the Estella list's, today). tests/engine-assumptions.test.ts
  (A's registry test) names the new scan for a tests/ change.
- **`zmdlogs gates --earliest`** (the round-71-player-model report point 3): the calibration probe's walk back is
  gatesview.ts earliestRows / earliestGates / earliestClass; the view prints per cue class and operator the delays'
  quartiles and with `--list n` the longest. Not kept by measure: a stateAt walk per press would cost every measure
  a few replays, so the view replays and refuses `--kept-from`. The probe keeps its fit on the moved code.
- **scripts/probes/timing/own-channel.ts** (the round-71-rossi-combo-ultimate report point 2), rewritten (round 71's
  scratch scripts were gone): each ultimate's next own cast against its channel, and the windows lit under a channel
  that ran out, by the next press. Part 2's first version took only run-outs under the channel or the uncuttable
  frames and missed round 71's d572 128.00 s (Rossi's window ran out 0.43 s after her channel); it now takes the
  frames `held` would add, and finds d572, 8555 53.70 s and f879 77.17 s as the presses `held` explains (of 148).

A container restart killed the first identity and measure; both ran again at HEAD.

## 2026-12-19: Round 72 C: the rules tools

Goal: friction round 72, agent C: seven points of the round-71 reports
on the rules searches, the rules command, policydiag and policy (base
1f85bb17). A tooling round: no log moves; one example list (Estella's)
changed within the noise, as the brief allowed.

Done, one commit a point:

- round-71-player-model point 1: diagnose.ts `PlayOptions` (seconds,
  reaction, player, workers) is the record every search's options extend
  and `playOptionsOf` its picker; every `playSettings` call takes it.
  tests/play-options.test.ts scans packages/cli/src for the calls.
- round-71-rossi-combo-ultimate point 3: round 71's narrow rule (an
  `endsWithCast` buff whose modifiers are all `onlyKinds` ultimate, left
  out of `ultimateBuffs`) is replaced by an effect check in
  `checkRuleRun`: a buff only damage modifiers read (`onlyModifiersRead`)
  is a cut only where the run without the press, to the buff's end, lands
  a later hit that reads it. Rossi's three dismissed presses in the 300 s
  runs are the same as before; Akekuri's squad_atk stays a cut.
- round-71-rossi-combo-ultimate point 4: engine `cueSigns` (the kit's
  `visible.why` of a cue's buff and stack parts): a "seen as" line under
  the rule in `efsim rules`' list and an "On screen" block in `efsim
  player <list>`. `efsim player` had printed "Si hasn't artful_intent up"
  for the example list: the cue words now find a visible buff by an
  unresolved list's operator name. `rules --format` writes the list file
  only, so it is left as it is.
- round-71-rossi-combo-ultimate point 5: the rules table's objective
  column is "mean ± se" (`objectiveText`), on every table.
- round-71-rules-searches point 1: `exampleChecks` plays the lists' own
  fight (`rulesScenario`, 300 s, its crit mode, the seed's crits). The
  Estella list then failed (Akekuri's combo cut squad_atk and zone_hold
  in 7 of 16 runs, seeds 1–8 of both starts), so its rule 10 took round
  71's 15 s `since` guard: none fail, and the objective moved +0.22% ±
  0.48 (32 seeds from 1001: 59,744 ± 224 → 59,875 ± 196), within the
  noise. The timer-free guard (not in her ultimate) was −0.28% ± 0.40
  with one Si cut in 16 runs: written in the list and the team page for
  the owner to weigh. tests/policy-checks.test.ts takes about 33 s (54 s
  under a load of 13), near the 40 s split line: not split (14 lines
  cite it as the example checks' test).
- round-71-rules-searches point 2: scripts/probes/planning/guided-ab.ts,
  the guided search per example team at two settings over round 71's
  reduced preset, then the input and final lists paired on seeds from
  3001; a code change as two runs (`--out` at the base via at-commit,
  `--with` here).
- round-71-rules-searches point 4: `controlledVariant` notes that a
  list's filler follows the controlled operator (`variantNotes`), under
  the table and before a `--guided` search. No `keep-filler` form: a
  basic step is the controlled operator's only (policy.ts checkStep).

No snapshot key and no log's verdict moved (the change reaches no log
check). docs/open-problems.md's round-71 item 2 is fixed by this entry.

Problems: a container restart killed a lint:changed run and a queued
`efsim rules` ticket; both ran again (the rules ticket with `--at HEAD`).

## 2026-12-19: Friction round 72 A: lint:changed's timeouts, test reach, script side effects, splits

Goal: agent A of friction round 72 (base 1f85bb17): seven points of the
round-71 reports on lint:changed, test-inputs, the source-scan tests and
split-module. A tooling round: no log, verdict or example moves.

Done, one commit a point:

- lint:changed's vitest steps take premerge's timeout rule
  (lint-changed.ts vitestWithRerun): a run whose only failures are
  timeouts re-runs those files alone at `--testTimeout=300000`, and a pass
  there is a pass, so the pass record is written and the commit guard
  takes the commit (four round-71 reports, four `--no-verify` commits).
  A file that times out again alone stays a FAIL: a change that hangs
  times out too. Limit, as in premerge: a test with its own timeout
  argument (`it(…, 30_000)`) keeps it on the re-run; only the lighter
  load helps it.
- tests/test-inputs.test.ts's log-reach test (~24 s alone): ImportGraph
  shares parses by path and blob across graphs, and logReach keeps a Tree
  object's log-check key; the reach describe went from 31.4 s to 12.1 s
  wall (bench, CPU ×0.37). It stays in the default suite.
- The tests/ helpers of the pending logs' closure (snapshot.ts,
  logverdicts.ts, slow/pending.ts) say so in their first line, a test
  holds every such helper to it, and lint:changed's reach line is followed
  by the import path from the pending test to each tests/ or scripts/ file
  of the reach.
- tests/script-side-effects.test.ts: no script writes process.env or
  calls process.chdir outside a function and its entry guard. It found
  premerge.ts's EFSIM_PROGRESS_DONE and EFSIM_TEST_TIMES and snapshots.ts's
  EFSIM_PROGRESS_DONE at the module's top (agent B's files, a commit
  each): since lint-changed.ts, smoke.ts and snapshots.ts import
  premerge.ts, their vitest runs had their times kept as premerge's in
  efsim-test-times.jsonl, which scripts/test-times.ts's suite review reads.
- The fixture-data scan moved to scripts/fixture-data-scan.ts; lint:changed
  runs it first for a changed packages/logs/src module. A step that failed
  without an exit status of its own (also round 71's planning/ reach) had
  written the pass record behind its FAIL line; it now fails the run.
- test-inputs.ts pathPinningTests (the test files quoting a source path
  whole): split-module ends with those of its source, and lint:changed
  runs those of a branch's move sources (moveSources: a changed file whose
  top-level name an added file now declares in its place).
- split-module warns when a new file imports the source back and the
  source awaits at its top level (entryAwaitWarning).

Decisions: the reach test's fix is the cheaper graph, not a move to
tests/slow/ (lint:changed's own-test run and smoke read it). An ESLint rule
for fixtureData was not written: the scan already exists as a script, and
lint:changed's step gives the same answer at edit time.

The CLAUDE.md lines are in docs/for-the-lead/round-72-lint-guard.md.

## 2026-12-19: Round 72 agent B: the lock's side lane, snapshots' record, preflight's snapshots line

Goal: friction round 72's agent B points (the test lock, snapshots,
premerge, runstate, verify-at, the answer cache), base 1f85bb17.

What was done, one commit a point:

- A job of several threads expected under 10 min runs in the side lane as
  a short job (lockqueue.ts singleLane; beside a running single job only
  while the cores cover both, coresCover); a plain job whose record is
  under 10 min names `--workers <n>` (the round-71-player-model report
  point 2 and the round-71-rossi-combo-ultimate report point 1). Measured
  before it is lived with: `with-lock --history 72 --what-if` plays the
  history's arrivals and run times through the queue's rules twice
  (replayArrivals). Over the last 72 h, the 12 plain or single runs under
  10 min waited 460 → 90 min, premerges 488 → 454, test suites 433 → 427,
  short jobs 95 → 170 (the side lane's turns shared). The first replay
  took each run's own time as its estimate and showed the moved runs
  barely helped (551 → 473), because a 61-min short measure was never
  "overrunning"; estimating from the key's earlier runs, as the queue
  does, made the replay match the recorded waits for most runs. No
  rules.ts option was needed: `with-lock --workers 3 --expect 3` does it.
- snapshots:update hands its run under the lock one queue-time record,
  QueuedRun, in the file EFSIM_SNAPSHOTS_RUN_FILE names, in place of five
  environment variables; the run under the lock parses no flag (the
  round-71-measure-queue report point 3).
- `runstate.ts wait` reads a heartbeat behind an overdue holder as "behind
  <job> (overdue by n min; no estimate …)" (the same report's point 4).
- `premerge --preflight` (and `answer-cache.ts --snapshots`) says whether
  snapshots:update is due, from the kept plain entries of HEAD's code
  against tests/snapshots' log verdicts, hold-outs a count (the
  round-71-versions-casts-leadfiles report point 3). At this branch it
  says "matches" (133 logs) against the base's kept measure.
- `verify-at --test --with-helpers` takes the test's tests/ helpers along
  and names what the base still lacks (the round-71-unaided-views report
  point 1). On the report's own case (teammate-invariants at e2971f42~1)
  the test now loads and fails, but on its `states.length > 10` sanity
  check, since the base has no `atPress` hook: the printed tail says which
  assertion, and that one needs an at-commit probe still.
- measure-jobs/context.ts KeptAnswer: the posted shape with the worker's
  seconds; `answer-cache.ts --count` sums the kept seconds (the same
  report's point 4). Types and comments only: no format bump.
- `runstate.ts --touching <file>:<function>`: the other branches that
  moved, deleted or edited a declaration, and main's move since the merge
  base; docs/friction/README.md's brief rule (the same report's point 5).

CLAUDE.md lines: docs/for-the-lead/round-72-lock-queue.md. No snapshot
moved (tooling only).
