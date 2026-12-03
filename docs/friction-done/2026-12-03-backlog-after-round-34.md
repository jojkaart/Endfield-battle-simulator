# Backlog after improvement round 34 (2026-12-03)

Task: the points of the reports round 34 read (docs/friction-done/2026-12-03-round-34.md lists them) that round 34
didn't do. Round 33's backlog points 1–3 are carried (point 1 hit again by round 34's own `replay --sp --summary`,
three edits in zmdlogs.ts). New: the round-36-refresh report point 4's `--pairs` half (point 4 here). The parked
list and the Declined section are round 33's; the accuracy list adds one entry (Tower 19's shield stacks, from the
new `gamedata stages --census`). Round 34 had every file to itself.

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
  older views' move); backlog after round 25, point 1;
  docs/friction-done/2026-11-28-round-25-friction.md point 3 (the per-subcommand parse: `--kind` means three things);
  hit again by round 27's own work (seven options added to zmdlogs' one options object; import's export file named
  --export-file because screen's --export is a boolean); backlog after round 26, point 1; hit again by round 28's own work (four options added to zmdlogs' one options object: casts, edges, joins, skill-levels); backlog after round 27, point 1; hit again by round 29's own work (`--by-damage` and `gamedata`'s `--params` added to one options object each); backlog after round 28, point 1; docs/friction-done/2026-12-02-round-31-tangtang-last-rite-kay.md point 3 (a view's options and help: built in round 30; the per-subcommand parse is this point's); backlog after round 29, point 1; backlog after round 30, point 1; hit again by round 32's own work (casts --gaps and hits --at-breaks added to zmdlogs' one options object); backlog after round 31 point 1; hit again by round 33's own work (by-cast added to zmdlogs' one options object; round 33 moved buffs into a module); backlog after round 32 point 1; hit again by round 34 (zmdlogs replay --sp --summary: the usage string, the options object and a branch of zmdlogs.ts run); backlog after round 33, point 1.
- **Round 27:** `candidates` is a module (zmdlogs/candidates.ts); `--kind` is now checked where it is a hit kind
  (hitexport.ts HIT_RECORD_KINDS) and a skill kind (`instances`), beside `decisions`' line kinds, each by hand.
- **Round 30:** `holds` is a module (zmdlogs/holds.ts, with `--against`); `efsim zmdlogs <view> --help` prints the
  view's usage blocks (command.ts usageBlocks, commandHelp), an unknown option's refusal names the nearest options,
  the view's first (subcommandOptions), and the "never read" warning names the views that take it (subcommandsWith):
  all read from the usage text, so they work for the older views too. Left: the older views moved one per edit and
  the per-subcommand option parse (one name, two types in two views).
- **Round 31:** `decisions` is a module (zmdlogs/decisions.ts, with --why-kept, --kind, --counts: its usage text and
  output the same, `cli-ab.ts 5746a94 -- zmdlogs decisions 6339` identical), and the new `targets` view one of its own;
  `counts` and `why-kept` left zmdlogs' shared options object. Left: the older views moved one per edit and the
  per-subcommand option parse.
- **Round 32:** `raw` is a module (zmdlogs/raw.ts, with the new `--lanes`; its usage text and output the same), and the
  new `kit-lanes` and `listing` views modules of their own; `buffs`, `events` and `lanes` left zmdlogs' shared options
  object, `gaps` (casts) and `at-breaks` (hits) joined it. Left: the older views moved one per edit and the
  per-subcommand option parse.
- **Round 33:** `buffs` is a module (zmdlogs/buffs.ts, its usage and output the same, with the new reads/data
  lines); `by-cast` (hits --layers) joined the shared options object. Left: the older views moved one per edit and
  the per-subcommand option parse.

## 2. No way to flip one batch's order in the replay

- **What happened:** to find which order the game took inside a logged ms, scripts/probes/order/flip-batches.ts
  rewrote the fixture (one operator's logged hits 1 ms earlier) and checked the fight again per frame: about an hour
  over the development logs. An unpinned landing (a delayed hit's effect at its kit frame: Typhoeus's consumption in
  00ae) has no logged ms, so it can't be flipped at all.
- **Cause:** schedule.ts dueBefore's order (logged ms, the bars' loggedOrder, then the operator ID) has no override a
  probe can reach.
- **Suggestion:** a ReplayOptions field `orderAt?: ReadonlyMap<number, readonly string[]>` (frame → operators first)
  passed to the timeline's dueBefore as a tie-break before the ID, so a probe flips one frame without touching the
  fixture, unpinned landings included; flip-batches then a measure-like worker job.
- **Needs:** packages/engine/src/timeline/schedule.ts, packages/logs/src/buffreplay.ts (ReplayOptions),
  scripts/probes/order/flip-batches.ts; an engine timing change: `npm run smoke` and `node scripts/team-ab.ts --base
  <ref>` (no change without the field).
- **Why it helps:** an order question becomes a census in minutes.
- **Round 33:** not done: the round kept to behaviour-preserving tools; a field the timeline reads in every
  dueBefore call wants its own smoke and team-ab run.
- **From:** docs/friction-done/2026-12-02-round-35-order.md point 2; backlog after round 33, point 2.

## 3. A hit's target rule on its record (HitTarget.how "applied")

- **What happened:** to learn what the applier rule moved in 7b54's assignment, round 35 added a temporary
  env-gated stderr line inside the rule.
- **Cause:** HitTarget.how says only `fits` / `none fits`; a hit appliedHitTargets moved carries nothing of it.
- **Suggestion:** `how: "applied"` (or a `by` field) on HitTarget for a hit appliedHitTargets placed, printed by
  `zmdlogs targets --against` and `hits --targets`. It changes the check's assignment record (the snapshots read the
  assignment's targets, not `how`, but a describing field there wants a snapshots:update that shows "keys added
  only").
- **Needs:** packages/logs/src/targets.ts (HitTarget, assignTargets, appliedHitTargets), packages/logs/src/targetsview.ts.
- **Why it helps:** an assignment rule's effect per hit without a debugging line.
- **Round 33:** `zmdlogs targets --against <id>=<r>` matches two assignments' targets by kill and span and prints the
  hits that moved (targetsview.ts matchTargets, targetsAgainst): the rest of the point.
- **From:** docs/friction-done/2026-12-02-round-35-several-targets.md point 2 (its HitTarget.how); backlog after round 33, point 3.

## 4. fit-build --pairs isn't bounded by the breakthrough table

- **What happened:** the refresh round fitted a weapon level that its logged skill levels rule out (a weapon whose
  skill levels 9/9/4 need breakthrough stage 4, levels 80–90). Round 34 bounded fit-build's own level search by
  WeaponBreakThroughTemplateTable (@efsim/data weaponLevelBounds; the report prints "weapon levels tried: 80–90
  (…)"), but `--pairs` (buildfit.ts buildChanges) still lists every fifth weapon level and the levels within 5 of the
  exported one, and its weapon skill level changes don't move the bound.
- **Cause:** buildChanges builds its own change list (round 16) apart from fitBuild's searched levels.
- **Suggestion:** buildChanges takes the weapon level bound (weaponLevelBounds for the weapon's skill levels as each
  change leaves them) and drops a weapon level change, or a pair of a level and a skill level change, that no stage
  allows; the report's pairs line says how many it dropped so.
- **Files:** packages/logs/src/buildfit.ts (buildChanges), packages/logs/src/reports.ts (fitBuildReport's pair
  lines), tests/buildfit-levels.test.ts.
- **Why it helps:** "one constant, many explanations" counts only builds the game allows.
- **From:** docs/friction-done/2026-12-03-round-36-refresh.md point 4 (the --pairs search's bound).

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

- **Tower 19's shield stacks aren't read** (round 34's `efsim gamedata stages --census`): the stage
  indie_battletower019_ex's param `shieldstack` 3 is NOT READ by any stage reader (packages/logs/src/stagereads.ts),
  in four development logs (489c, 9847, 9c0b, db87). What the stacks do (a shield per stack on the Bigents tower, its
  break, an SP or a damage rule) is unread: `efsim gamedata enemy <fixture>` and the stage's BuffData first. Moves
  verdicts if modelled: measure, snapshots:update.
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

## Outcome (round 35)

- 1 (One CLI module for thirty subcommands): done but the other views' move (carried: 2026-12-03-backlog-after-round-35.md
  point 1) (e6b4f61, 51f18a6): the per-subcommand option parse (command.ts Command.subcommands; two views may give
  one name two types; another view's option refused naming its owner), and which, list, fit-build, ends,
  followups, away and ramp moved into modules, `efsim zmdlogs --help` byte for byte the same (usageOf).
- 2 (No way to flip one batch's order in the replay): done (e62a15c, d7ac82c): agent B: ReplayOptions.orderAt →
  TimelineScenario.orderAt, read by schedule.ts dueBefore after the logged ms and the bars;
  scripts/probes/order/flip-batches.ts flips with it.
- 3 (A hit's target rule on its record (HitTarget.how "applied")): done (afe38ac): agent B: HitTarget.applied, printed
  by `zmdlogs targets`, marked by --against and the hit export.
- 4 (fit-build --pairs isn't bounded by the breakthrough table): done (7313582): buildChanges drops a change leaving
  the weapon at a level its changed skill levels don't allow (weaponLevelsAllowed); the --pairs line counts them
  (04d4's Snowshine: 28 pairs dropped).
