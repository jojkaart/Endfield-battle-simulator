# Backlog after improvement round 50 (2026-12-05)

Task: the points of the reports round 50 read (docs/friction-done/2026-12-05-round-50.md lists them) that round 50
didn't do. Round 50 ran as two agents on 180812b. Agent A did the tools, the lock and the paperwork: measure's one
ticket for smoke and team-ab, its view-gated variant patch, `cli-ab --script`, per-test-file coverage, vitest's
TIMEOUT, pending-costs.json's hashed hold-out keys, `lead-files --command`, `zmdlogs fixture`, a cached view's
estimate and the weighted round size. Agent B did the views, the records and the data readers: DungeonTable at the
log's version, fightTotals in parts, the whiffs as a per-landing leave-out, `efsim kit`'s entity ticks, `simulate
--readings`, `zmdlogs list --costs`, `zmdlogs events`, `groups --operator`'s order, `hits --layers`' ATK% step and the
bias probe's `--operator` union. Together they closed 23 of the 26 numbered points of the seven reports.

Three points are new, all three agent B's, each needing a file outside B's set: a window event record (a TimelineState
field and its STATE_KEY rule), a trigger's refusals (ReplayProbe, in buffreplay.ts), and a listed value decoded back to
the stack it read (KitBuff, a schema field, a kit). Point 1, `measure --enemy`'s count of hold-outs by enemy, waits on
the owner's decision. The parked list, the Declined section and the accuracy list are round 48's; no report brought a
parked entry back and no entry was closed.

The round's own reports are the next round's: docs/friction/2026-12-05-round-50-tools.md (A) and
docs/friction/2026-12-05-round-50-views-records.md (B). docs/friction/2026-12-05-round-49-held-back.md (the round-49
held-back fixes) arrived during the round and waits for the next one too.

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
  found by round 48's agent A); docs/friction-done/2026-12-05-backlog-after-round-48.md point 1.

## 2. The windows view infers a press from a window disappearing

- **What happened:** after the press reading left the window open (`pressed`), tests/combo-windows.test.ts failed:
  `replay --windows` said "the window from 1.33 s ran out at 9.07 s unused" for a window a press had used. windowsview.ts
  windowLines diffs successive window states and calls a window "used" only when it vanishes at a press; round 49
  added a branch for the `pressed` mark and threaded it through replayrecord.ts TracedWindow.
- **Cause:** the window traces record states, not events, so every view re-derives what happened (opened, refreshed,
  pressed, expired, closed by its buff) from two snapshots, and a new state field breaks that derivation silently.
- **Suggestion:** the engine's openCombo and the press record a window event (kind, frame, the trigger or cast) on
  the trace (replayrecord.ts WindowTrace `event`), and windowLines prints the events instead of diffing states.
  Round 50's agent B carried it: the record is a TimelineState field with its planning/search.ts STATE_KEY rule
  (tests/state-key.test.ts), outside B's files. An engine state point counts as two in a round's size.
- **Needs:** packages/engine/src/timeline/actions.ts, packages/engine/src/timeline/casting.ts, the TimelineState
  field and its STATE_KEY rule, packages/logs/src/replayrecord.ts, packages/logs/src/windowsview.ts,
  packages/logs/src/gatesview.ts.
- **Why it helps:** a window rule changes without a view guessing it wrong; the gates' window stretches could read
  the same events.
- **From:** docs/friction-done/2026-12-05-round-49-combo-gates.md point 3.

## 3. A trigger the replay never fired says nothing about why

- **What happened:** Arcane's Cluster Strike lasers were log-only in b6aa (47.05 s) and c627 (61.92 s).
  `zmdlogs followups --operator Arcane` printed `LOGONLY laser: … no replay-only landing near` and `replay` a NOLAND
  "none of the replay's unpinned landings of its event lies within 16 frames". Neither said which event could have
  fired the trigger, nor which of its conditions failed. Here the condition was `by: "controlled"`: control came from
  the control spans, whose last evidence was before a Stagger. Finding it took about 40 minutes of views and a scratch
  census.
- **Cause:** the trigger tracer (`replay --trace-trigger`) lists firings, not the near misses. The log-only line
  names the trigger but not the hits of its `on` event around the logged time less the trigger's delay.
- **Suggestion:** for a LOGONLY series of a trigger group, `followups` prints the hits of the trigger's `on` event
  (its decorations, by operator) within the log's delay window before the first logged landing, each with the
  condition that refused it: `by` (with who the spans had controlled), `if` (the failing leaf), the cooldown, or
  `maxPerCast`. The engine already evaluates these in runTriggers; a probe hook that records refusals per trigger
  serves both views. Round 50's agent B carried it: the record belongs in ReplayProbe, declared in
  packages/logs/src/buffreplay.ts, a third agent's file that round.
- **Needs:** packages/logs/src/followupsview.ts, packages/engine/src/timeline/actions.ts runTriggers, a refusal
  record in ReplayProbe (packages/logs/src/buffreplay.ts).
- **Why it helps:** a log-only trigger landing is the commonest one-sided kind for trigger-heavy kits (Arcane's
  lasers: 5.5% of her total). The refusal names the cause class (control, a stack, the cooldown) in one line.
- **From:** docs/friction-done/2026-12-05-round-49-statuses.md point 1.

## 4. No view decodes a listed buff's value back into the state it read

- **What happened:** checking the Vulnerable count across every fight meant turning Gilberta's listed field rate
  (0.30 × (1 + 0.1 n), or 0.2·min(n+1, 4) from P2) back into n and comparing it with the replay's
  `facts.enemy.vulnerable` at her ultimate's landing: a new probe (scripts/probes/statuses/vulnerable-reads.ts), whose
  first run reported a false disagreement because the P2 rate 0.54 fits both 3 and 4 stacks.
- **Cause:** the check compares values (`differences`: "other values 0.36 against 0.30") but never inverts a value's
  formula to the input the game read.
- **Suggestion:** a kit buff whose value is a formula of one state input (a stack count) declares it
  (KitBuff.valueReads: `{ stack: "vulnerable" }`), and `zmdlogs hits --json` adds the input's decoded set beside a
  differing value (`decoded: [3, 4]`, the replay's 4). Round 50's agent B carried it: it needs a KitBuff evaluation,
  a kit schema field and a kit edit, outside B's files.
- **Needs:** packages/engine/src/model.ts (KitBuff), the kit schema, packages/logs/src/enginecheck.ts (the
  differences' record), Gilberta's kit.
- **Why it helps:** "the rate is right, the count is wrong" becomes one field, not a probe per buff.
- **From:** docs/friction-done/2026-12-05-round-49-statuses.md point 3.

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

## Outcome (round 52)

- 1 (`measure --enemy` counts the hold-outs it selects by the enemy fought): carried (2026-12-06-backlog-after-round-52.md point 1)
- 2 (The windows view infers a press from a window disappearing): done (8867f32) but gates' windowStretches from the window history (carried: 2026-12-06-backlog-after-round-52.md point 2): the engine records each window event (TimelineState.windowEvents with its STATE_KEY rule), packages/logs windowhistory.ts assembles them into stretches (BuffReplay.windowHistory), and windowsview.ts reads the history instead of diffing traces. gatesview.ts windowStretches stays on the kept GateWindow records, which measure's kept answers depend on.
- 3 (A trigger the replay never fired says nothing about why): done (2db18f9): ReplayProbe.refusals → TimelineScenario.watchTriggers; followups' LOGONLY lines print `refused: …` (the event's owner, the failing condition).
- 4 (No view decodes a listed buff's value back into the state it read): done (2cad870): engine expr.ts decodeValue, LogDifference.decoded, `hits --json` differences[].decoded (9847: Gilberta's field reads 2 Vulnerable in the log, 0 in the replay).
