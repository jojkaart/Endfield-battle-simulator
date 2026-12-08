# Backlog after improvement round 60 (2026-12-08)

Task: the points of the reports round 60 read (docs/friction-done/2026-12-08-round-60.md lists them) that round 60
didn't do. Round 60 ran as four agents on b4e3b2b with no network. Agent A did measure's kept records: the nearest
kept code for smoke's moved logs and the records' readers, entryOfCheck (the totals-only seam), combo-order's counts.
Agent B did the lock, team-ab and the rules lists: `efsim rules` over several lists and both starts, rulesFight, the
lock's waits. Agent C did test reach, guards and smoke. Agent D did the records, small tools and the paperwork:
friction.ts's drafted outcomes and `summary`, check-links' example marker, `gamedata who` with a number, shut-presses'
measure line, and the combo window's opener event (WindowOpener). The lead had done the CLAUDE.md half of the
round-59-cooldowns report point 4 (b4e3b2b); round 59's agent C had done the round-57-teams report points 3 and 4
(83e9d84, 89afe0f).

Point 1 is carried whole: it waits on the owner's decision. Point 2 is carried with round 60's seam done (its findings
below): the job, the safety check and the routing are still more than a point, and A's own report point 1 (the next
round's) carries the plan. Points 3 and 4 are this round's remainders. The parked list, the Declined section and the
accuracy list are round 58's; no report brought a parked entry back.

The round's own reports are the next round's: docs/friction/2026-12-07-round-60-measure-records.md (A),
docs/friction/2026-12-07-round-60-lock-team-ab-rules.md (B), docs/friction/2026-12-07-round-60-test-reach.md (C) and
D's own.

A branch that closes a point adds a line under it: "Closed by <branch>, <commit>: how".

## 1. `measure --enemy` counts the hold-outs it selects by the enemy fought

- **What happened:** round 48 (the round-46-measure report point 3) made every reach measure every hold-out whatever
  its team. docs/design/tests.md now says a count of hold-outs selected by their team is a per-kit split.
  `measure --with <operator>` keeps its count as round 9's exception. `measure --enemy <id>` (round 31) reads each
  hold-out's enemy and prints "n logs (k of them hold-outs)", which is the same shape by the enemy fought: it tells a
  blind agent how many hold-outs face a given boss. Agent A left it as it is; the doc names it as the lead's question.
- **Suggestion:** the lead decides. Either `--enemy` measures every hold-out whatever its enemy, as kitReachKeys does
  for a kit (the run then costs the hold-outs' replays), or the doc names it a second exception beside `--with`'s.
- **Needs:** the lead's decision; then scripts/measure.ts (the `--enemy` filter), docs/design/tests.md "What a hold-out
  output may say", tests/holdout-blindness.test.ts.
- **Why it helps:** the hold-out rule gets one answer for every selection, not a different one per option.
- **From:** docs/friction-done/2026-12-05-round-46-measure.md point 3 (the part about other reaches: `--enemy`'s count,
  found by round 48's agent A); docs/friction-done/2026-12-05-backlog-after-round-48.md point 1; backlog after round 50, point 1; 2026-12-06-backlog-after-round-52.md, point 1; the backlog after round 54 point 1; the backlog after round 56 point 1; the backlog after round 58 point 1.

## 2. A totals-only change waits for and pays a whole replay per variant

- **What happened:** round 53's stage agent measured three `--set` values of enginecheck.ts LEAVING_EDGE_MS, a rule
  that only decides which of the replay's landings the totals count. Each variant replayed all 129 logs (441 s for
  variant 1), the same replays the plain tree had just made; four such measures cost about 3 h of queue and replays.
- **Found (round 54, agent A, carried: more than a point):** measure's worker (scripts/measure-worker.ts, this
  checkout's script) loads a tree's packages by path (workerData.tree), so one worker can load two trees: the plain
  tree's @efsim/logs for the replay, engineHits and checkLog, and the variant tree's (`import(<vtree>/packages/logs/src/
  index.ts)`) for `engineReport(data, fx, replay, byHit, verdicts)` alone (entry.ts entryOf: `totals`, `shares`,
  `partRows`). The parts that make it a round's work rather than a point: (1) a safety check that the variant's diff
  reaches only the totals (the changed functions of enginecheck.ts after the replay: totalsContext, countedLandings,
  fightTotals, oneSidedRows, kindShares, and nothing they share with the replay; a refusal otherwise), (2) a job kind or
  worker option of its own with its JOB_FORMATS entry and answer-cache key (the variant tree's code, the plain tree's
  replay), (3) the two module instances' types (the engine's classes, `data` loaded once), checked by `node
  scripts/identity.ts --base <ref> --worker`, (4) measure.ts routing a `--set` / `--variant-patch` variant to it.
- **Found (round 58, agent B, carried: still more than a point):** the seam is packages/logs snapshotentry.ts
  `snapshotEntry`, not enginecheck.ts: its expensive part is composeCheck (the replay, engineHits, checkLog), and the
  rest (logcheck.ts engineReport, totalsShares, the bias and share keys) takes the check as values. First split it,
  behaviour-preserving and identity-checked, into composeCheck plus `entryOfCheck(raw, fx, check)`; then the worker's
  totals job calls the variant tree's entryOfCheck on the plain tree's check (the variant tree's logs module imported
  by path, `data` loaded once). The safety check is a lead-files style function-level diff: the variant touches only
  functions entryOfCheck reaches and the replay doesn't (enginecheck.ts, logcheck.ts). A JOB_FORMATS kind and
  measure.ts's routing as above.
- **Found (round 60, agent A, the seam done):** snapshotentry.ts `entryOfCheck` takes an EntryCheck (825a5af), and
  scripts/probes/totals/cross-tree-entry.ts (8107d27) shows a variant tree's entryOfCheck on the plain tree's check
  gives the variant's own entry (3aa6, 9c6e, e82d, 40d9; 0.01–1.0 s against 0.3–18 s for the variant's full entry).
  Two module instances need the variant tree's own `loadGameData()` as `raw` (fixtureData's registry is per
  instance). The plan for the rest (the `totals` job kind with its JOB_FORMATS entry keyed by both trees' code, the
  function-diff safety check, measure.ts's routing of `--set` / `--variant-patch`) is A's report,
  docs/friction/2026-12-07-round-60-measure-records.md point 1 (Weight 6), the next round's.
- **Suggestion:** a `--totals-only` measure mode (or automatic from (1)): the variants' totals computed in the plain
  tree's worker pass per log, one replay per log for every variant; outside the lock where the plain tree's answers
  are kept.
- **Needs:** scripts/measure.ts, scripts/measure-worker.ts, scripts/measure-jobs/entry.ts (a totals job),
  packages/logs/src/answercache.ts (JOB_FORMATS), packages/logs/src/snapshotentry.ts (entryOfCheck: round 58's
  seam), tests/measure.test.ts, tests/answer-cache.test.ts.
- **Why it helps:** a totals rule's answer in minutes instead of an hour.
- **From:** docs/friction-done/2026-12-06-round-53-stage.md point 1 (carried whole: more than a point; round 54's
  findings above); the backlog after round 54 point 2; the backlog after round 56 point 2; the backlog after round 58 point 2 (the
  totals job, its safety check and measure's routing); docs/friction-done/2026-12-07-round-58-records-views.md point
  2 (the totals job, its safety check and measure's routing).


## 3. A single-threaded job of minutes waits in the main lane behind long suites

- **What happened:** round 57's team agent queued about a dozen scoring tickets of a few minutes' CPU each; most of
  their time was the queue's wait behind premerges and half-hour suites. Round 60's agent B built the comparison
  (`efsim rules` over several lists and both starts, one ticket) and left the lane: `with-lock --kind short` already
  runs beside a long job, and changing which kinds share that lane is a scheduling decision.
- **Suggestion:** with-lock `--kind single` jobs whose estimate is under about 10 minutes run in the side lane as
  `short` jobs do; or the doc says to queue such a job as `--kind short` with its estimate.
- **Needs:** the lead's decision on the lanes; then scripts/with-lock.ts (the side lane's kinds), scripts/testlock.ts,
  tests/testlock.test.ts, docs/design/tests.md.
- **Why it helps:** a series of small comparisons takes minutes each instead of an hour's queue.
- **From:** docs/friction-done/2026-12-07-round-57-teams.md point 1 (its suggestion 3: single jobs in the side lane).

## 4. The views don't print a combo window's opener event

- **What happened:** round 60 recorded the battle event behind each window opening (TimelineState.comboWindow and
  WindowEvent `event`, engine WindowOpener; windowhistory.ts openerWords puts it in words; window-openers.ts reads it).
  `zmdlogs replay --windows` (windowsview.ts) and `zmdlogs gates` (gatesview.ts) still print only the element source
  and the trigger, and replayrun.ts openerAhead's `ahead` event doesn't copy the window's `event`.
- **Suggestion:** windowsview.ts's WINDOW lines and gatesview.ts's stretch openings add "by <operator>'s <kind what>"
  from openerWords with the operator names; openerAhead spreads `w.event` as it does `w.by` and `w.source`. View
  tests pin the new words; no number moves (identity, then snapshots:update with no verdict moved).
- **Needs:** packages/logs/src/windowsview.ts, packages/logs/src/gatesview.ts, packages/logs/src/replayrun.ts
  (openerAhead), tests/gates-view.test.ts, tests/combo-windows-log.test.ts.
- **Why it helps:** "whose reaction lit the combo" reads from the views, without a probe.
- **From:** docs/friction-done/2026-12-07-round-59-combo-windows.md point 4 (the views' part: replay --windows and
  gates print the opener).

## Parked

A new report that hits one brings it back with its full text from there.

Point 2 of docs/friction-done/2026-12-02-backlog-after-round-30.md (full text there under the same number), carried twice without a new report:

- 2. New globs for a version a checkout already holds.

Point 3 of docs/friction-done/2026-12-02-backlog-after-round-29.md (full text there under the same number), carried twice without a new report:

- 3. A logged buff's carrier isn't kept at import.

Point 3 of docs/friction-done/2026-12-01-backlog-after-round-28.md (full text there under the same number), carried twice without a new report:

- 3. The profile list reader is unchecked against a real list.

Points 2, 3, 4, 5, 6, 7 of docs/friction-done/2026-12-01-backlog-after-round-27.md (full text there under the same number), carried twice without a new report:

- 2. The replay has no run object: every entry point takes the data and the fixture apart.
- 3. What the log check reads of the BuffData files isn't in GameData.
- 4. A logged hit's landing is decided in three places.
- 5. A kept previous cast's hits past its own jumps land silently.
- 6. A skill's default SP on its first hit, on exclusive paths.
- 7. A replay-side rule has no narrow measure.

Points 2, 3, 4, 5, 6 of docs/friction-done/2026-12-01-backlog-after-round-26.md (full text there under the same number), carried twice without a new report:

- 2. A LOST line doesn't say whether any trigger hears it.
- 3. The status pairing is a closure of replayKitBuffs.
- 4. A skill's cooldown for a build needs a TimelineContext.
- 5. A backlog's quoted counts go stale.
- 6. The replay's own landings aren't cached.

Points 2, 3 of docs/friction-done/2026-11-28-backlog-after-round-25.md (full text there under the same number), carried twice without a new report:

- 2. placeWith's per-hit stages as functions.
- 3. openCombo's outcomes as the engine's record.

Point 1 of docs/friction-done/2026-11-28-backlog-after-round-23.md (full text there under the same number), carried twice without a new report:

- 1. A hold that isn't a cast's stop: the views' one list.

Round 8's layers point (docs/friction-done/2026-11-23-backlog-after-round-8.md point 1), its other parts after round 21's
`hits --layers` (full text in docs/friction-done/2026-11-27-backlog-after-round-20.md point 3):

- 1 (the rest). `logReading` as an object (value, zones, modifiers, the kit buffs dropped) and `zmdlogs consumed` per
  consuming cast.

Point 1 of docs/friction-done/2026-11-27-backlog-after-round-18.md (full text there under the same number), carried twice without a new report:

- 1. A layered buff's layers have no clock view.

Round 12's backlog point 5 (holds per stretch) moved to the accuracy list below: it moves verdicts.

Round 11's points 1, 2 and 4 (full text in docs/friction-done/2026-11-24-backlog-after-round-11.md under the same
number), each carried twice without a new report:

- 1. A slow-down's identity through the stop lists and the replay's record (carry SkillDilation `n` into TimeStop,
  TimelineState.slowdowns and AppliedStop; pair by it in stopsAgainstList).
- 2. A logged hit placed in the wrong slot is invisible in the totals' parts (TotalPart's cast, a `slot?` flag, a parts
  export).
- 4. `zmdlogs explain`: each off hit's first explanation from the counterfactuals, and the per-class shares for the
  hold-outs in measure.

Round 9's points (full text in docs/friction-done/2026-11-23-backlog-after-round-9.md under the same number):

- 2. A kit value written as "the data's length minus what the engine holds" (an extendBuff `pauseFrames` form:
  engine timing, smoke, team-ab).
- 3. No test that a hit's replay-only and log-only twins don't come back (a count of the `twin like` / `twin other`
  contexts in snapshotEntry's `oneSided`, in the pending suite; its bound is an accuracy agent's).

Round 7's points (full text in docs/friction-done/2026-11-23-backlog-after-round-7.md under the same number):

- 2. `zmdlogs clock`'s remainders: `--on/--off` cast brackets, `--all` in place of scripts/probes/buff-clock/lanes.ts,
  the owner's trigger hit after the end with its origin.
- 5. Probes have no "still runs" check (none rotted; round 13 ran tick-chains.ts and tickstag.ts on the shared
  Stagger-span helper).
- 7 (the rest). `zmdlogs statuses <fixture>`: the replay's status events with the logged status hits interleaved.

Round 6's points 1–10 and 12 (full text in docs/friction-done/2026-11-23-backlog-after-round-6.md under the same
number):

- 1. groups: off under both readings or only under the replay's (split by logError, FORCED casts as a cause).
- 2. No interval selectors in census (`stagger:`, `control:<op>`, `--inside`).
- 3. A ticking buff's ticks and holds: logged against replayed (`zmdlogs ticks`, `--trace-buff` nextTick).
- 4. A cast's two variants both landing raises no flag (CastFlag "both-variants").
- 5. One skill's hits across logs with their zones (`hits --operator --event --zones`).
- 6. `differences` blames the applying hit for a buff it creates ("created by this hit").
- 7. A no-landing reason that hides an unlogged crit.
- 8. Open rule questions go stale as the engine moves (`examples/<team>.questions.json`).
- 9. Who inflicts what, as a team table (`kit-census --team`).
- 10. A buff's holds past its modelled end need a kit edit (`--buff-duration`; `measure --patch` covers measuring).
- 12. `zmdlogs instances` and the replay's casts disagree silently (`instances --replay`).

Round 5's points (full text in docs/friction-done/2026-11-22-backlog-after-round-5.md under the same number):

- 1. Game-data file reads scattered; table files keyed by size and time (one dataFiles.ts module, exact cache key).
- 2. Status-event landings record no `facts` (`statusFacts` on LandedHit).
- 3. Status and Stagger modifiers identified by their `source` text (`Modifier.status`).
- 4. Test files carry copies of the same helpers (move onto tests/helpers/, drop @efsim/cli's re-export).
- 5. SP kept path-independent by a snap (an SP anchor, only when a shortcut needs it).
- 6. Fixed-length search times not documented (a table in docs/design/search.md).
- 7. Prose citations of doc sections and source paths not checked (extend scripts/check-links.ts).
- 9. Status log keys only in a doc table (`STATUS_LOG_KEYS`; a lane's `since` semantics).
- 10. The importer has no test of its own (on tests/helpers/zmdlogs.ts `syntheticDetail`).
- 11. No shared measure of teammates' attack share (`zmdlogs pace`).
- 13. The cast table's gaps and units (`SkillInstance` world gaps and cooldowns, branded ms / frames).
- 14. The weapon breakthrough table isn't loaded (needs the lead: tables.json, fetch-data in the main checkout).
- 15. A generic "in her ultimate" rules cue (`{ "inUltimate": op }`; team-ab).
- 16. Kit tests pin absolute expiries (`expectLasts`).
- 17. Loop tests depend on engine readings they don't test (pin `options.assume`).
- 18. Test texts in step with the kits (a kit-census warning).
- 19. Kit notes may rest on disabled actions (`efsim gamedata dilations` lists the switched-off dilations).
- 20. Who wears what; an operator's event keys (`zmdlogs list --weapon/--gear`, `census --by-key`).
- 21. `--assumptions` doesn't run the engine's readings (cli/assume.ts `alternatives()`).

## Declined

Suggestions declined for good, with why: a later round doesn't rebuild them.

- **A moved hold-out's change split by cast, skill, operator or rule kind** (declined (blindness), round 20;
  docs/friction-done/2026-11-27-break-placement.md point 2): measure's summary was to count the moved hold-outs'
  replayed casts by cast kind and shift bucket (and the breaks or stops near them), paired by a hash of operator and
  skill, for a placement rule that moved one hold-out by −6 plain with no decision kind's count moved. Round 20 built
  it and the lead had it removed: the standing rule for hold-outs is aggregates only, no per-mechanism-class split and
  no stable per-hold-out labels; counts of moved casts by kind and shift are a mechanism-class split of the
  hold-outs' change and point a blind agent at which kind of rule to tune against the hold-outs, hashed names or not
  (docs/design/tests.md "What a hold-out output may say"). A placement rule's hold-out loss is traced on development
  logs (`cli-ab.ts <ref> --placement`, `zmdlogs decisions --all`), with the hold-outs' aggregates as the check.

## Needs an accuracy or search task (not friction work)

- **Hidden holds per stretch, and conflicts ranked by evidence** (round 12's backlog point 5, carried there from the
  remaining-leads report): holds.ts placeHolds solves one least-total problem over the whole fight, so a local change
  (489c's Gilberta ultimate 1.9 s earlier) moved units 25 s away and lost 103 plain hits. Place holds per stretch
  between moments every clock agrees on (a long Stagger, an away stretch), and rank a conflict by the bound's evidence
  (a listed status's end against a ramp reading's) rather than its ask. Round 13's `zmdlogs holds --dropped --all`
  gives the systematic conflicts first: tick bounds inside the log's Stagger with a combo's stop inside are dropped
  47 times in 9 logs against 35 kept (the enemy-clock round's combo lateness), tick bounds across an ultimate in a
  Stagger 17 dropped, none kept. Moves verdicts: measure.
- **One model of a fight's lives** (docs/friction-done/2026-11-26-away-and-presses.md point 1): the totals' kill
  (enginecheck.ts lastLifeKilled, fightTotals) and the replay's enemy HP (replayrun.ts loggedEnemyHp) each find the
  lives' ends at the away stretches with their own rule, and the two rules differ: lastLifeKilled takes a stretch whose
  damage so far is a whole number of Max HPs to 10% over, loggedEnemyHp one within −0.1% to the fight's excess +0.5%
  over j × Max HP, and only for fights of at least two lives with an excess under 10%. One `fightLives(data, fx)` (each
  life's from, to, HP, killed, what ends it) that both read, and onesided.ts's `away` flag, has to pick one rule:
  it moves verdicts (measure, snapshots:update), so it isn't a move. Test per fixture shape: Si's two lives, a tower's
  ×7.6, a capped kill, 4a64's uncapped one.
- **Combos hold every clock more than their stops** (the enemy-clock round; engine assumption `stagger-holds`,
  registered, off): `zmdlogs clocks --all --by operator` (round 13) gives the lateness per clock kind and combo
  operator in one run: Σ residual ≈ 0.23 × held for tick chains across combos, 0.40 for casts, 0.33 for bursts
  (bursts from the nearest candidate cause then; since round 14 from the replay's recorded infliction: rerun before
  citing); ultimates on time (−0.00). The curve is a reading (`combo-curve`, 2026-11-26). The combo
  hold and replay round placed the operators' excess in the stop's first half and measured a uniform extra hold on
  the operators (`combo-operator-hold`, worse): docs/open-problems.md "The enemy's clock".
- **The placement isn't a fixed point for 21 casts** (round 12's settleCheck, `efsim zmdlogs placement --all`): the
  holds-and-placement round measured a third pass and dropped it (docs/tried/); the 14 overlapping ultimate pairs
  left are pinned in tests/logcasts-stops.test.ts.
- **An "enemy HP unknown" hit's other reading** (round 11's backlog point 7, its second half): round 12 labels such
  hits (buffreplay.ts unknownFacts; `check`, `differences`, `hits --json`); trying the below-half reading as an
  alternative moves verdicts (assumed matches). No development log has the label under the default reading.
- **Engine readings by cooldown mechanism** (round 11's backlog point 12, its second half): KitTrigger.cooldownFrom
  says each trigger's mechanism since round 12; `trigger-cooldowns` could select by it (a reading per mechanism class
  in place of every trigger at once). Moves fights: measure, team-ab.
- **The build-offset screen's open lead** (round 9, `efsim zmdlogs offsets --all`; since round 27 the fixture's
  `openOffsets`, no longer packages/logs/src/buildoffsets.ts OFFSETS_EXPLAINED): Snowshine in 04d4, ×0.962 on 77% of
  her 193 counted hits; `zmdlogs fit-build 04d4 --operator chr_0014_aurora`'s best needs two inputs (weapon level 51
  and a food, 91 of 207 fit): undecided. A fitted override moves the verdicts: measure, snapshots:update; drop the
  fixture's openOffsets entry with it (so the 1.7 refresh's ten in 8bca, c627, 94e2, 1b17, 2495, 9d9b:
  docs/open-problems.md "The 1.7 log refresh"). Round 16: `fit-build
  --pairs` counts the wider space's singles and pairs by ATK, so Snowshine's is "no single, 26 pairs": undecidable by
  the logs. Purrchena's in 99fb (level 1 in the export, ×2.47) was closed by the Purrchena round, 2026-12-01
  (`fit-build --levels`, the fixture's buildOverrides: level 90 and P5); round 26's import note and `zmdlogs screen`
  check flag such a roster entry (zmdlogs.ts rosterOddities).
- **The log tools' stop lists from the timeline's applied slow-downs** (docs/friction-done/2026-11-23-remaining-leads.md
  point 3): BuffReplay.appliedStops has them; replayedCastStops could read the first run's, so a cast cut early or a
  kit trigger's jump shows. `zmdlogs stops --all --differ` gives what is left in a few minutes. Moves the placement:
  measure.
- **Ramp readings anchored on the application's logged ms** (docs/friction-done/2026-11-23-ramp-slowdowns.md point 2):
  where the applying hit landed before a stop and was logged at its end (a7a7 3.86 s, 489c 49.31 s) every reading of
  the instance looks over-held. Pair bounds between consecutive readings of one instance (scripts/probes/corrosion/
  ramp-pairs.ts) and a softer application bound. Moves the placement: measure, the negative control.
- **`launch` delays the next cast, `beside` casts included** (docs/friction-done/2026-11-22-liino-beats.md point 4):
  exempting `beside` casts from timing.ts `ownHitsLanded` changes engine timing; smoke and team-ab.
- **Which skill a logged press is** (docs/friction-done/2026-11-22-yinglung-edge.md point 4): mark a press and a nearby
  placed variant as alternatives of one slot in withLoggedCasts and let makeCast drop the one the state rules out
  (db87's double Twilight battle skill; 04d4's Purrchena counter must stay); measure moves. The replay's SKIP lines
  (round 12) say why each press it didn't make was skipped.
- **A cheaper guided rule search** (docs/friction-done/2026-11-22-rule-objective.md point 3): a screening stage on
  shorter fights or a control variate, and resumable guided searches.
- **Zhuang Fangyi's two extra Sunderblades in 4d60** (physical-statuses report point 3): not Empyrean's free-path or
  Electrification branches (round 10). Still open; the replay's NOLAND lines (round 12) give each Sunderblade landing
  that didn't land its kit hit's `if`.
- **Arcane's bursts** (kit-buff leads): `zmdlogs bursts --all --operator Arcane` (round 11) lists each logged burst
  against the replay's with each side's likely cause and the stops between: the first table for test 33's element and
  the burst's clock across her own ultimate's stop.
- **A reaction's level tried every way where the log decided it** (assumptions.ts ASSUMPTION_FACTS `stacks`, round
  15): logBuffReplay replays again with the levels the log shows (loggedReactionLevels), yet readingBasis still tries
  every other level 1–4 of a non-burst reaction, labelled "the replay's arts state isn't checked against the log's
  reactions yet". Offering them only where the log's level is unknown turns some assumed matches into mismatches:
  measure.
- **The log-listing fallback's readings try both crits whatever the replay read** (ASSUMPTION_FACTS `crit`;
  tests/assumption-facts.test.ts exempts the fallback class): logcheck.ts candidates enumerates crit and no crit with
  a "crit" assumption even where the replay read the crit (0c14 165.49 s and 199.14 s, a9d7 101.27 s). A fallback
  stays one either way; the verdict's reading and its labels would follow the replay. Small: measure for the readings.
- **The enemy's side of a value or condition from the replay** (ASSUMPTION_FACTS `situational`, `value`): the replay
  has its inflictions and Vulnerable at each landing, but the check takes the enemy's side as unknown ("its
  inflictions aren't checked against the log's reactions") and tries both ways; a check of the replay's inflictions
  against the log's reactions first, then the replay's side as the primary reading's. Moves verdicts: measure.
- **A batch's Lift before the ultimate the bars put first** (round 16's BATCH line, c4f3 7.05 s): the replay lands
  Estella's first Lift (bar 234 → 224, logged 4,353, the replay's 2,044) right after her combo, before her ultimate
  (254 → 234), which the bars put first; pinned landings follow the bars (schedule.ts dueBefore), a status event's
  landing doesn't. Whether her ultimate's buffs are on that Lift's damage (×2.1) is the question; moves verdicts:
  measure. With Estella's weapon ATK at 7.05 s (open-problems), one batch.
- **The replay's Stagger window starts recorded, not derived** (round 16's backlog point 1, parked, brought back by
  docs/friction-done/2026-11-27-break-hold.md point 3): replayrecord.ts derives a window's start as its end less the
  Stagger's length, which a stop at the break moves: with `break-hold` the replay's windows started 15–17 frames after
  every break, and the hidden holds' still spans let holds rise in those frames (the break-hold round dropped its fix
  on the hold-outs). A `since` frame on TimelineState.stagger, set where resources.ts dealPoise breaks the bar and
  where holdStagger starts one, read by replayrecord.ts in place of the derivation. A record for the engine
  (team-ab), but the still spans, the windows' edges (kitBuffNearChange) and the holds read the windows: measure,
  snapshots:update.
- **A shielded target's landing** (docs/friction-done/2026-11-27-several-targets.md point 3): in 6339's kill gaps the
  next slug takes Camille's Vesperwings as the log lists, but no infliction (her weapon's Heat DMG the replay applies):
  a shielded slug takes 0 damage and no status while kit buffs on hit still apply. TimelineScenario.enemyAway is all
  or nothing; a `shielded` span kind (landings at 0 damage, no infliction or status, on-hit kit buffs applied), read
  only by the replay. Measured as `targets-gaps-away`: one plain and 2.3 points of 6339's total either way; Hard 33
  only so far. Moves verdicts: measure, snapshots:update.
- **Casts made before their cooldown** (round 24's COOLDOWN lines, replayrun.ts cooldownEarly; `zmdlogs decisions
  --all` at 0a1efea): 26 in 17 development logs, 23 combos and 3 ultimates (3f78 19.30 s Arcane 0.83 s, 4d60 97.00 s
  Arcane 1.13 s, fc63 99.03 s Typhoeus 0.27 s among them; the combo-openers probe counted 22 combos, 10 a second
  placement 0.3–7 s after the first). docs/open-problems.md "Combo windows" has what is ruled out (a kit, gear or stage
  reduction for 3f78) and still possible (a team-wide recovery, Si's Proxy's Patronage on another slot, the game's
  cooldowns shorter than the tables). The double placements are placement leads, the short gaps a cooldown question:
  `zmdlogs replay <fixture> --windows <operator>` per case. Moves verdicts where a fix moves a cast: measure.
  tests/combo-windows.test.ts pins 3f78 19.30 s as a live lead: a fix there updates it.
  Partly closed by worktree-agent-a1c18fee3ac2f8317: the 4 that were one combo placed twice (logcasts.ts placeWith
  `cooling`); the rest grouped in docs/open-problems.md "Casts made before their cooldown". `zmdlogs cooldowns --all
  --within 2` (round 25) lists every pair with its slack, the cooldown set and the stops between.
- **A trigger group's tick joined to the tick before** (docs/friction-done/2026-11-28-trigger-offsets.md point 3):
  Rossi's bleed ticks +2 to +4 frames came from placed trigger "casts" spanning two ticks (PlacedHit.joined `span`,
  0.91 s apart); the tick holds read only each cast's start, so the joined tick had no logged start (the trigger-offsets
  round's loggedJoinedTicks caps it at the log's flush grain). placeWith never joining a landing of a `trigger:` group
  on a buffTick to a cast whose slots it used up (each tick its own cast) moves the placement: measure, `cli-ab
  --placement`.
- **`chance` triggers read from the log** (docs/friction-done/2026-12-01-purrchena.md point 1 (c)): the Purrchena
  round reads a `choose` action's outcome from the log (packages/logs/src/choices.ts, TimelineScenario.loggedChoices);
  a trigger's `chance` (actions.ts runTriggers, the other draw on the stream: Antal's, Deepfin's, Bounda's kits) still
  rolls on seed 1. Round 26's ROLL lines (`zmdlogs decisions --kind ROLL`) list the undecided draws per log, and
  measure names the moved logs whose rolls a change re-dealt. Reading a chance's outcome from its effect in the log
  (a listed buff, a landing only that outcome makes) moves verdicts: measure.
- **missedCasts' trials over every step** (docs/friction-done/2026-12-01-typhoeus-hover-pause.md point 3): a missed
  shot's trial (replayrun.ts missedCasts) makes only the cast steps between the operator's previous cast and the need,
  so a hidden hold, a break hold, a whole-game pause, a Stagger step or a battle event in that span doesn't hold its
  state (round 28 wrote it into the function's comment). One step function shared with replayOnce's loop and the
  trial run over `r.steps.slice(i + 1, j)` moves the missed shots where such a step lies between: measure.
- **Readings one log reads better under** (round 33's first `measure --logs 6339 --variants-read-by 6339` run, at
  98e8b60): `break-hold=12f`, `break-hold=none` and `totals-crits=expected` read 6339 better, `battle-sub-skills=main-only`
  worse. One log's verdicts, not a reading's case: a `--variants-read-by` run over every development log (or
  the several-targets three) says whether any default's evidence went stale (docs/design/assumptions.md's
  checklist). Moves verdicts if a default changes: measure, snapshots:update.

- **Fight-opening `damage` measured** (round 36, 436a8c8): replay assumption fight-opening's new reading `damage`
  (`absent`'s totals with `there`'s replay: the opening's landings left out of the totals by their damage alone, what
  they set off kept) is neither the default nor measured; 9d9b under it leaves 12 landings, 9,297, out. A measure
  over every development log (`--variant fight-opening=damage`) says whether it should become the default. Moves
  verdicts if it does: measure, snapshots:update.
- **The combo-operator-hold readings measured again, now that the placement reads them** (round 36, 0a50c44: clock.ts
  operatorHeldStops gives logcasts.ts placeWith other operators' combo slow-downs as they hold an operator, so a hold
  reading's variant moves the placement's casts too; db87's Laevatain press, logged at 40.78 s, lands at 41.04 s
  under `none`, 40.90 s under `4f` and `plateau-0.7`, 40.78 s under `flat`). The readings' measures in
  docs/design/assumptions.md predate it: `measure --variants-read-by` over the logs with a combo, or a `--variant` per
  reading. Moves verdicts if a default changes.
- **A "logged press" window rule** (round 36, 43569e2: logcasts.ts LoggedCast.pressedAt reaches castSkill as
  CastSkillOptions.pressedAt, read by nothing yet): a combo's window judged at the logged press instead of the placed
  start, docs/tried/2026-12-03-window-reaction-refresh-or-logged-press.diff as a one-file variant (casting.ts). Moves
  verdicts if kept: measure, snapshots:update.
- **A twin's situation read wholly at its own target** (docs/friction-done/2026-12-04-round-41-several-targets.md
  point 2, the part round 42 held back): enginecheck.ts atTargetSituation (0280acc) applies a target's
  TargetSituation (damage.ts TARGET_SITUATION_KEYS: enemy, consumed, staggered, enemyHp) to a twin's landing, but
  keeps the situation's `enemy` the first target's; docs/tried/2026-12-04-target-situation-enemy.diff (039828c) sets
  it to the target's statuses too: no verdict moved on the six several-targets logs, hold-outs not measured. Stagger
  and the HP fraction are one per fight in the engine (replayrun.ts loggedEnemyHp), so f574's Chen at 22.03 s
  (×1.209, Shadowless's "below half HP" per target) still can't be read per target: loggedEnemyHp per target from
  the assignment's targets is the next step. Moves verdicts if kept: measure (`--several-targets`, then every log),
  snapshots:update.
- **The own-stop rule, one answer for the placement and the timeline** (docs/friction-done/2026-12-04-round-41-si-record.md
  point 3, the part round 42 held back): logcasts.ts heldStart walks a cast's start back through every stop, the
  timeline's clock.ts slowDown holds it only by its caster's own (ownStop); heldStart's optional `own` (7c7abd4)
  gives the timeline's answer, passed by no caller, and tests/placement-cases.test.ts "the own-stop rule" pins both
  (dbae's Liino stop 5.03 s against the replay's 5.70 s; the in-turn moves at e82d, fc63, 1d91). Pass `own` from
  castStart and inTurnStart and measure it, with docs/tried/2026-12-04-ultimate-event-press-over-hit.diff (round
  41's try: dbae −3.0% → +2.7% from the neighbour's walk) as the case to re-run; update the pinned test in the same
  branch. Moves verdicts: measure, snapshots:update.
- **The Si boss's revival as its level script runs it** (round 46, agent B, c38e641: the round-45-resources report
  point 4): the dung02_bdg007 level script (Json/LevelScriptData/dung02_bdg007/*, now fetched; `efsim gamedata enemy`
  prints the handler) answers the `bossturn` signal with a cutscene (a teleport and buff_eny_0134_jsspsi_second) whose
  exit runs ResetComboSkill (every combo's cooldown reset) and SetAtbValue `setToInitValue` (the team's SP back to its
  starting value). The replay models neither, and no level action gives ultimate energy (the refill stays the logs').
  docs/open-problems.md "Resources" has the reading. Modelling the two actions at the revival moves the Si boss's
  logs' casts and SP (TOPUP lines, COOLDOWN lines): measure, snapshots:update; a simulation of the stage reads them too.
- **A teammate's combo slow-down moves the other combos' ready frames** (round 46, agent B: 6a02): in 6a02 every
  teammate's combo slow-down moves the other operators' combo ready frames 0.1–0.3 s sooner (`zmdlogs cooldowns 6a02`,
  the COOLDOWN lines naming the step that set a ready frame, 66cab5a and ade9535). Whether the game's cooldowns run
  through another operator's combo stop this way or it is an engine artifact (clock.ts: which clocks a combo's
  slow-down holds; a cooldown counted on the world clock against the caster's) is undecided; `zmdlogs gates 6a02` and
  `cooldowns --all --within 2` first. An engine change moves fights: smoke, team-ab, measure.
- **Typhoeus's slot-named cast events read by slot in the replay's other readers** (round 48, agent B: the
  round-47-statuses-and-bias report point 1). Round 47's castassembly.ts `asKitEvent` reads an event that names its
  slot (Typhoeus's `normal_skill`) as that slot's pressable skill in withLoggedCasts and loggedCastFates, and round 48
  gave the readers one helper. Three readers still take an event by its exact id: choices.ts, logcasts.ts' join
  groups and channel end, and castassembly.ts' duplicate and flush checks. Reading the slot there moves Typhoeus's logs,
  so it is a measured round's job, not a tooling one: measure (`--with Typhoeus` first), snapshots:update.
- **A tail cut whose cast's own actions run on** (docs/friction-done/2026-12-06-round-53-laevatain.md point 1): in
  1a77 Laevatain's 60.46 s empowered battle skill's frame-104 hit found no enemy, but its use-up (FinishBuffAction
  at frame 104) ran: the 82.04 s Scorching Heart restart shows it. The replay's tail cut at the last logged tick
  (61.53 s) ends the cast's own actions with its landings (replayrun.ts tailCuts: ReplayCastOptions.endsAt, or the
  noEnemy variant), so the replay keeps 4 Melting Flame for 25 s and three hits at 82.9–86.0 s read 1/1.2 low
  (her −2.70% bias in 1a77). Suggested: a ReplayCastOptions `whiffFrom` frame (landings land nowhere, the cast's
  non-landing actions and the consumptions its kit ties to them happen), chosen by tailCuts where the log shows the
  cast went on, the noEnemy case first. It moves the replay: measure (`--with Laevatain` first), snapshots:update.
  Files: packages/logs/src/replayrun.ts, packages/engine/src/timeline/drivers.ts, advance.ts, model.ts,
  tests/decisions.test.ts.
- **What a jump skips, one rule** (docs/friction-done/2026-12-06-round-53-laevatain.md point 3): schedule.ts
  jumpCast skips by `castBound`, drivers.ts replayCast's `contradicted` (JUMPDROP) by each landing's frame, so a
  Magma Fragment tick spawned at frame 4 and landing past frame 30 dropped Laevatain's 30 → 80 jump.
  docs/tried/2026-12-06-launched-landing-no-jumpdrop.diff was held back for one hold-out (round 53). Suggested: a
  schedule.ts `skippedBy(jump, item)` both read, with a test on a launched hit, a detached item and a cast-bound
  hit; it moves the replay: measure, smoke, snapshots:update. Files: packages/engine/src/timeline/schedule.ts,
  drivers.ts, tests/decisions.test.ts.
- **The landing phases that read only the first target** (docs/friction-done/2026-12-06-round-55-typhoeus-team.md
  point 4; round 56's agent B wrote the table in docs/design/timeline.md and a two-target test pinning it, 62ce821): in
  a several-targets fight, KitHit.if, a hit buff's `if`, the KitHit.sp and KitHit.energy values (the first target's
  consumption), Stagger and the triggers on the hit event read the first target only, where "each target" may be the
  game's. Each phase changed to each target moves verdicts on the several-targets logs: one measure per phase
  (`--several-targets` first), then snapshots:update.

## Outcome (round 62)

- 1 (`measure --enemy` counts the hold-outs it selects by the enemy fought): carried (2026-12-08-backlog-after-round-62.md point 1)
- 2 (A totals-only change waits for and pays a whole replay per variant): done (71af6ce, f91b463) but the queue-time estimates of a totals-routed variant (carried: 2026-12-08-backlog-after-round-62.md point 2): agent A: measure: a totals-only variant's entries from the plain tree's check (the totals job); identity test: the two totals checks in --worker's list
- 3 (A single-threaded job of minutes waits in the main lane behind long suites): done (f74be85): agent B: with-lock: a single job of one thread expected under 10 min runs in the side lane
- 4 (The views don't print a combo window's opener event): done (19745c0): agent C: The views name a combo window's opening event
