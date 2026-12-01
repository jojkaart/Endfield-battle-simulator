# Backlog after improvement round 25 (2026-11-28)

Task: the points of the reports round 25 read (docs/friction-done/2026-11-28-round-25.md lists them) that round 25
didn't do. Round 24's backlog points 1–4 are carried (point 1 the part left: round 25 built the subcommand modules,
packages/cli/src/commands/zmdlogs/, and put its four new views there; the forty older views are still branches of
zmdlogs.ts). Points 5–11 are new: the parts of this round's reports it left. The accuracy list gains one entry (the
joined tick casts of a trigger on ticks). Round 25 had every file to itself.

A branch that closes a point adds a line under it: "Closed by <branch>, <commit>: how".

## 1. One CLI module for thirty subcommands

- **What happened:** every view of round 22 (and round 23's `replay --sp`, `clocks --fit / --json / --around`,
  `totals --side`) meant three edits in packages/cli/src/commands/zmdlogs.ts: the usage string, the shared options
  object (one namespace: `--side` already meant enemy|team in `ends` and now means log|replay in `totals`) and a
  branch in one `run` function of about 900 lines.
- **Cause:** the CLI's one-module-per-command rule stops at `zmdlogs`, which holds every log view; command.ts parses
  one options object per command, so subcommands share it.
- **Suggestion:** a `subcommands` field on command.ts's Command (each with its usage lines, options and run), cli.ts
  picking the subcommand by the second positional and parsing with the global, the command's and the subcommand's
  options; packages/cli/src/commands/zmdlogs/ with one module per subcommand; REPLAYING / NOT_REPLAYING from a field
  of each; `zmdlogs which` reading the per-module usage. A move: the usage text and every subcommand's output the
  same (tests/zmdlogs-cli.test.ts, `cli-ab.ts HEAD -- zmdlogs …` on a few views).
- **Round 25:** the modules exist (zmdlogs/subcommand.ts: usage, options, `replaying`, run; zmdlogs/index.ts lists
  them; zmdlogs.ts appends their usage, merges their options, an option declared unlike another's throwing at load,
  and hands them the arguments with --assume, --operator, the selection and the cache flag read). `landings`,
  `counterfactuals`, `record` and `cooldowns` live there. Left: the older views moved one per edit (their usage and
  output the same), and a per-subcommand option parse in cli.ts so two views may give one name two types.
- **Needs:** packages/cli/src/command.ts, packages/cli/src/cli.ts, packages/cli/src/commands/zmdlogs.ts (split),
  packages/cli/src/which.ts, tests/zmdlogs-cli.test.ts.
- **Why it helps:** a new view is one new file; options can't collide across subcommands silently.
- **From:** docs/friction-done/2026-11-28-round-22-friction.md point 2; backlog after round 23, point 2; hit again by
  round 24's own work (three views in the one module: `replay --windows`, `casts --passes`, `casts --event-lags
  --against-holds`); backlog after round 24, point 1; docs/friction-done/2026-11-28-round-24-friction.md point 1 (the
  older views' move).

## 2. placeWith's per-hit stages as functions

- **What happened:** the value rule (round 23's placement paths) needed the cast a landing would open (choose,
  joinDelayed, anchorFree) at the join decision, defined below it in placeWith's per-hit loop; moving 35 lines needed a
  scratch script and a lazy `openChoice()`. Round 24 wrote the four stages down at the loop's head (context, the
  running cast, twin or join, open) with the rule that a later stage's answer is asked through a memoized function, as
  openChoice is, but the body is still one closure of about 250 lines of `const`s.
- **Cause:** each rule reads the `const`s above it; a rule that needs a later stage's answer has nowhere to ask but a
  memoized closure.
- **Suggestion:** each stage a function of the hit and the pass state returning a record (the twin's rule, the join's
  rule, the opening), the opening a memoized record any stage may ask; `--split hunks` then gets a hunk per stage. A
  move: `node scripts/identity.ts --base <base>` first (it hashes every log's placement), `cli-ab.ts <base>
  --placement --summary`.
- **Needs:** packages/logs/src/logcasts.ts (placeWith), tests/logcasts-*.test.ts.
- **Why it helps:** the next rule comparing "stay" with "open" is one function, not a move.
- **From:** docs/friction-done/2026-11-28-placement-paths.md point 2 (the stages as functions); backlog after round 24, point 2.

## 3. openCombo's outcomes as the engine's record

- **What happened:** `zmdlogs replay --windows <operator>` (round 24) reads TimelineState.comboWindow and comboTrigger
  step by step: an opening, a refresh, an event the cooldown kept out are there, but an openCombo whose event has no
  source (windowSourceOf: not an infliction or physical status) and that the cooldown kept out sets no comboTrigger,
  so it leaves no trace, and an operator's own combo's event (no window by rule) neither.
- **Cause:** the engine keeps the window and the latest sourced trigger, not each openCombo outcome.
- **Suggestion:** a statistic (as spGained): TimelineState.windowEvents, per openCombo `{ frame, key, outcome:
  opened|refreshed|cooldown|own-combo, readyAt? }`, left out of the search's state key; windowsview.ts reads it in place
  of the comboTrigger diff.
- **Needs:** packages/engine/src/timeline/actions.ts (openCombo), state.ts, the search's state key
  (packages/engine/src/planning/search.ts), packages/logs/src/windowsview.ts, replayrecord.ts. Engine: team-ab, smoke.
- **Why it helps:** every "kept shut" is on the view, not only the sourced ones.
- **From:** docs/friction-done/2026-11-28-combo-windows.md point 1 (the engine's record of each openCombo outcome); backlog after round 24, point 3.

## 4. smoke waits behind every premerge's test steps

- **What happened:** smoke (2 min of work) waited 28 min in the test lock's queue behind other worktrees' premerges.
  Round 24 let a measure of at most three named logs run outside the lock (measure.ts smallMeasure); smoke still
  queues as a short job, which never runs beside a premerge's or a suite's vitest step.
- **Cause:** one lock lane for every test run: a premerge's two vitest steps of ~8 min each, several worktrees' in a
  row, and a short job takes its turn by arrival.
- **Suggestion:** look at the lock's history (<lock>.history.jsonl) for how long short jobs waited and behind what;
  then either a smoke-sized lane beside a premerge step at a lower worker count (smoke's own vitest `--maxWorkers 1`)
  or premerge's steps queued as one ticket per premerge so a short job between them doesn't wait for the next one's.
  A timing question: `npm run bench` before and after, and the premerge's timeouts watched.
- **Needs:** scripts/testlock.ts, scripts/smoke.ts, scripts/premerge.ts, tests/testlock.test.ts.
- **Why it helps:** the check after a timing change stays a few minutes, as the docs promise.
- **Round 25:** the lock's history keeps each run's wait, start, worktree and the jobs ahead of it (`node
  scripts/with-lock.ts --history`): over the 500 runs kept at round 25 (no waits recorded yet), premerge's vitest steps
  held the lock 1059 min, measures 785, snapshots 356, team-ab 99; read it again once a round of waits is recorded.
- **From:** docs/friction-done/2026-11-28-overlap-clock.md point 4 (smoke's wait); backlog after round 24, point 4.

## 5. snapshots:update from a measure of the same code

- **What happened:** an agent's last measure (every log, the default readings, the code as it is committed) computes
  every verdict entry the pending and hold-out snapshots hold; snapshots:update then queues and replays every log
  again (its logs-pending step, most of its 4–23 min under the lock). Round 25's lock history: snapshots 356 min of
  lock time over 500 runs.
- **Cause:** the snapshot files are only written by the test suites; measure writes the same files (formatSnapshot)
  into scratch/measure/<dir>/, but nothing ties them to the code they were measured at.
- **Suggestion:** measure writes, for a complete run (every log, no reading, variant, patch or --set, a commit's code),
  the measured entries with the code's content key (snapshots.ts codeKey's form over the commit: ls-tree, notCode);
  `snapshots:update --from-measure <dir>` checks that key against the tree's, runs the examples, logs and kits suites
  as now, and writes the pending and hold-out files from the entries, then accuracy.ts --write. Round 25 checked the
  premise once: at cd22e5c a complete measure's log-verdicts.json, -pending, -holdout and accuracy.md equal
  snapshots:update's by sha1 (the hold-out file's hash only compared, never read); a test that keeps it so goes with
  the feature.
- **Needs:** scripts/measure.ts, scripts/snapshots.ts, tests/premerge.test.ts (codeKey of a commit).
- **Why it helps:** the most common second locked job of a task becomes a short one. Risk: two writers of one file;
  the byte-for-byte check and premerge's logs step guard it.
- **From:** the round 25 brief's lock theme (the factor-stretches report point 1, the stage-SP report point 5: the
  queue's cost), carried as the part round 25 left.

## 6. A LOST line doesn't say whether any trigger hears it

- **What happened:** the backlog sized the lost-crits lead by its 1027 LOST lines; 88 were heard by a trigger on crits
  (all Rossi's), learned only after a probe rebuilt a BattleEvent by hand to call landing.ts critMatters
  (scripts/probes/crits/lost-crits.ts `listeners`). Round 24's own report: `zmdlogs replay`'s window gets several LOST
  lines among its landings.
- **Cause:** critMatters is private and takes a BattleEvent; nothing exported answers "who listens to this landing's
  crit".
- **Suggestion:** export `critListenersOf(ctx, landing)` from the engine (critMatters' test, the event built as
  hitEventOf builds it); each LOST crit line says "heard by <owner:trigger>" or "heard by none", and `decisions`'
  table counts the heard ones; `replay` prints LOST lines only with `--lost` (its header's count always).
- **Needs:** packages/engine/src/timeline/landing.ts (critMatters, hitEventOf), packages/logs/src/lostfacts.ts,
  packages/logs/src/decisionsview.ts, packages/logs/src/views.ts (replay's LOST lines). Engine: an export only.
- **Why it helps:** a LOST lead is sized by what can move before a brief is written.
- **From:** docs/friction-done/2026-11-28-lost-crits.md point 2; docs/friction-done/2026-11-28-round-24-friction.md
  point 3 (replay's LOST lines).

## 7. The status pairing is a closure of replayKitBuffs

- **What happened:** the crit pairs needed the status pairing on an earlier run; it was a block of replayKitBuffs over
  its locals (`main`), and reusing it meant moving 54 lines above the bound run into a closure `pairStatuses(run)`.
- **Cause:** round 21 moved the kit pairing to landingpairs.ts; the status pairing stayed inside buffreplay.ts.
- **Suggestion:** move pairStatuses (buffreplay.ts, a closure over fx, casts, the readings, unjudgedKitBuffs) to
  statuspairs.ts as a function of a run and the check side, beside pairStatusLandings. A move: `node
  scripts/identity.ts --base <base>`.
- **Needs:** packages/logs/src/buffreplay.ts, packages/logs/src/statuspairs.ts.
- **Why it helps:** both pairings have one home a view or a counterfactual can call on any run; buffreplay.ts, a shared
  hot file, stops being edited for each reuse.
- **From:** docs/friction-done/2026-11-28-lost-crits.md point 4.

## 8. A skill's cooldown for a build needs a TimelineContext

- **What happened:** the cooling placement rule needed "the combo's cooldown at the build's level with the panel's
  combo scalar"; the only function, timeline/context.ts skillCosts, takes a TimelineContext, so logcasts.ts got a copy
  (cooldownMs: skillLevel, skillParam and attribute 47 again).
- **Cause:** the cost and cooldown formula lives in the timeline's context code, not the stats core.
- **Suggestion:** `skillCooldownSeconds(data, build, panel, skillId)` in packages/engine/src/stats.ts beside skillParam,
  called by skillCosts and logcasts.ts cooldownMs. A move: team-ab's identity check, `node scripts/identity.ts`.
- **Needs:** packages/engine/src/stats.ts, packages/engine/src/timeline/context.ts, packages/logs/src/logcasts.ts.
- **Why it helps:** one formula for every reader of a cooldown outside the timeline (views, probes).
- **From:** docs/friction-done/2026-11-28-cooldowns.md point 4.

## 9. A backlog's quoted counts go stale

- **What happened:** the brief listed 14 factor stretches in 8 logs (at 6859f9d); at c29f857 there were six in four
  logs. Re-running first saved the time; otherwise a stage-factor search for 7b54 would have started from a case gone.
- **Cause:** an accuracy entry quotes a view's output once; nothing re-checks it.
- **Suggestion:** `node scripts/lead-status.ts --rerun <entry words>`: for an entry that names a view command in
  backticks (`zmdlogs offsets --all`), run it and print its current rows beside the quoted counts (development logs
  only; a minute for such an entry).
- **Needs:** scripts/lead-status.ts, tests/lead-status.test.ts.
- **Why it helps:** briefs start from today's cases.
- **From:** docs/friction-done/2026-11-28-factor-stretches.md point 3.

## 10. The replay's own landings aren't cached

- **What happened:** a probe of one-sided landings (Liino's volleys' due times) ran logBuffReplay per log, 24 logs
  about 16 min per run, three runs; the hit records' cache keeps logged hits with their landings only.
- **Cause:** no per-fixture cache of the replay's landing list (operator, skill, hit, frame, fired, ref, matched hit).
- **Suggestion:** `replayLandings(data, fx)` in @efsim/logs, cached beside the hit records (reports.ts hitsCodeKey, the
  fixture's hash), every landing with its pairing; `zmdlogs landings --replay-only` reading it.
- **Needs:** packages/logs/src/reports.ts (the cache), packages/logs/src/hitexport.ts or a new module,
  packages/logs/src/landingoffsets.ts.
- **Why it helps:** one-sided-landing questions take seconds after the first run.
- **From:** docs/friction-done/2026-11-28-liino-reach.md point 2.

## 11. A long queue doesn't say the narrower measure

- **What happened:** a data change that moved a handful of logs waited 42 min for a full measure; `--logs` for those
  logs would have run at once.
- **Cause:** measure knows the queue's estimate (testlock queueEstimate since round 25) and, for a kit-only change, the
  logs it can move (kitReach), but says neither at queue time.
- **Suggestion:** when the estimated wait passes 20 min, measure prints the `--logs` form of the logs the change can
  move (a kit-only change: kitReach over the working tree's diff; a fixture's game buff: the fixtures naming it).
- **Needs:** scripts/measure.ts, scripts/testlock.ts.
- **Why it helps:** the cheap form is offered while waiting is still a choice.
- **From:** docs/friction-done/2026-11-28-factor-stretches.md point 1 (the narrower form at queue time).

## Parked

A new report that hits one brings it back with its full text from there.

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
- **The build-offset screen's open lead** (round 9, `efsim zmdlogs offsets --all`; packages/logs/src/buildoffsets.ts
  OFFSETS_EXPLAINED): Snowshine in 04d4, ×0.962 on 77% of her 193 counted hits; `zmdlogs fit-build 04d4 --operator
  chr_0014_aurora`'s best needs two inputs (weapon level 51 and a food, 91 of 207 fit): undecided. And Purrchena in
  99fb (level 1 in the export, ×2.47): fit-build doesn't vary an operator's level (a buildfit.ts candidate set: the
  operator's level, its promotion following). A fitted override moves the verdicts: measure, snapshots:update; drop
  the OFFSETS_EXPLAINED entry with it. Round 16: `fit-build --pairs` counts the wider space's singles and pairs by ATK
  (the operator's level among them, its promotion not), so Snowshine's is "no single, 26 pairs": undecidable by the
  logs; Purrchena's level is the next try (`fit-build 99fb --operator Purrchena --pairs`).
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

## Outcome (round 26)

- 1 (One CLI module for thirty subcommands): carried (2026-12-01-backlog-after-round-26.md point 1)
- 2 (placeWith's per-hit stages as functions): parked (2026-12-01-backlog-after-round-26.md "Parked": carried twice without a new report)
- 3 (openCombo's outcomes as the engine's record): parked (2026-12-01-backlog-after-round-26.md "Parked": carried twice without a new report)
- 4 (smoke waits behind every premerge's test steps): closed: the lock's history over 96 h (69 runs with their wait) has short vitest jobs, smoke's among them, 16 runs and no wait recorded; the 422 min of waits were spent behind premerge's vitest steps 85, snapshots 72, variant measures 65, a 44-min search 59 and single-threaded probes 40. The next largest cause after premerge's own steps, snapshots, is cut by point 5's `--from-measure`; the probes by `with-lock --kind single` (the Kay-pickups report point 3)
- 5 (snapshots:update from a measure of the same code): done: a complete measure (every log, default readings, no variant, patch or --set, a commit's code) writes measured-code.json (snapshots.ts codeKeyAt of its commit) and prints `npm run snapshots:update -- --from-measure <dir>`; the update refuses at once a tree whose codeKey isn't the measure's, runs the examples, kits and verified suites, checks the verified file against the measure's byte for byte, copies the pending and hold-out files (bytes, never read) and writes the scoreboard (tests/premerge.test.ts: codeKeyAt, measuredCode)
- 6 (A LOST line doesn't say whether any trigger hears it): carried (2026-12-01-backlog-after-round-26.md point 2)
- 7 (The status pairing is a closure of replayKitBuffs): carried (2026-12-01-backlog-after-round-26.md point 3)
- 8 (A skill's cooldown for a build needs a TimelineContext): carried (2026-12-01-backlog-after-round-26.md point 4)
- 9 (A backlog's quoted counts go stale): carried (2026-12-01-backlog-after-round-26.md point 5)
- 10 (The replay's own landings aren't cached): carried (2026-12-01-backlog-after-round-26.md point 6)
- 11 (A long queue doesn't say the narrower measure): done: measure at queue time, with the queue's estimate over 20 min (LONG_WAIT_MS), prints the `--logs` form of the development logs a kit-only change acts in (kitReach over the diff against --base or the merge base with main, teamReaches), else the general narrower forms (narrowerLines; tests/answer-cache.test.ts). A fixture's game buff isn't traced
