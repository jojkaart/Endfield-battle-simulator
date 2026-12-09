# Backlog after improvement round 66 (2026-12-08)

Task: the points of the reports round 66 read (docs/friction-done/2026-12-08-round-66.md lists them) that round 66
didn't do. Round 66 ran as five agents on 62742bc with no network, and a sixth, P, did the paperwork after the merges.
Agent A did the lock, long runs and runstate: a bench's estimate by its own command, a ticket's "holding" while it
waits, what a lock ticket carries besides its command, a locked view's code (docs), `runstate wait`, runstate's
subcommands' `--help`, the quick behaviour check per step named. Agent B did tests' reach, lint, premerge,
edit.ts and measure: `measure --enemy` over every hold-out, `test-inputs --chain`, a changed name's tests by its code
uses, the import cycle cut, `--stop-if-main-moved` as functions, edit.ts's appends, snapshots:update's preflight, a
scripts/ scanner's registration, the queue-time routing shared, a split test file's registries, tests/slow/ in smoke.
Agent C did the log views and the test-time tools: the kept damage sides for `clock --by-damage` and `kit-lanes`,
a kit window's frames documented, the unaided hit beside the check's, the review's per-file table and test-count
proof. Agent D did the engine: TimelineState.hits' type, GC's sources and a hot function's lines in the profile, the
data cache kept across engine edits, expected crits and crit-triggered effects, the attack input's skill. Agent E did
friction.ts, the friction docs, lead-files and split-module: the agents' final checks in the summary, `move-links`,
the files the paperwork writes, `summary`'s whole draft, a report's commands tried first, `lead-files --record kept`,
lead-families.json's format, split-module's type left in both files, `journal:new`'s refusal (the session's
permission check).

Every point of the processed reports was taken; the five below are the parts left. Point 1 is the round-64-check-links
report point 1's cut: setup-worktree.ts's static import of usage.ts. Point 2 is the round-64-lint-premerge report
point 2's `--related --named`. Point 3 is the round-64-measure-identity report point 1 (a), the friction README's
line. Point 4 is that report's point 3 (c), a scanner's header line. Point 5 is the round-64-log-views report point 2's
rest: one declaration per kept record kind and measuredRecords' `rest`. The parked list, the Declined section and the
accuracy list are round 64's; no report brought a parked entry back.

The round's own five reports are the next round's: docs/friction/2026-12-08-round-66-lock-friction.md (A),
docs/friction/2026-12-08-round-66-tests-reach-friction.md (B), docs/friction/2026-12-08-round-66-log-views-friction.md
(C), docs/friction/2026-12-08-round-66-engine-friction.md (D) and
docs/friction/2026-12-08-round-66-friction-tools-friction.md (E).

A branch that closes a point adds a line under it: "Closed by <branch>, <commit>: how".

## 1. Every test run loads scripts/usage.ts through setup-worktree.ts

- **What happened:** the round-64-check-links report point 1: a two-function edit to scripts/usage.ts reran both
  suites in full, since test-inputs said every test file reaches usage.ts. Round 66's agent B added `node
  scripts/test-inputs.ts --chain <test> <source>` (the shortest import path, ImportGraph.chain) and a `--related` line
  for a changed file every test reaches (reachesAllLines; 0faf7c0). The chain is real, not the folder taken whole:
  vitest.shared.ts → scripts/setup-worktree.ts → scripts/usage.ts. setup-worktree.ts imports printHelp statically,
  and vitest.shared.ts imports setup-worktree.ts in every run, so a change to usage.ts (every script's help) still
  reruns both suites.
- **Suggestion:** cut the chain: setup-worktree.ts imports usage.ts only where it runs as a script (a dynamic
  `await import("./usage.ts")` behind its entry guard), or vitest.shared.ts imports the linking function from a
  module without the help; or teach the closure to tell a module a test imports from a script it spawns. A test:
  `--chain` from a test file to scripts/usage.ts finds no path.
- **Needs:** scripts/setup-worktree.ts (its import of usage.ts), vitest.shared.ts, scripts/test-inputs.ts (the
  closure, if the second form), tests/test-inputs.test.ts.
- **Why it helps:** a scripts-only branch that touches usage.ts reuses the suites' passes instead of about 15 min of
  the lock on the logs suite.
- **From:** docs/friction-done/2026-12-08-round-64-check-links-friction.md point 1 (the part carried: cutting
  setup-worktree.ts's static import of usage.ts, or a closure that tells an imported module from a spawned script).

## 2. `test-inputs --related --named` lacks the "too common" rule

- **What happened:** the round-64-lint-premerge report point 2: runstate.ts's `where` named 21 test files through
  test-inputs.ts namesWord. Round 66's agent B made namingTests match a changed name only by its code uses, and
  namedTestsOf leaves a name more than TOO_COMMON_TESTS (8) test files use without importing it to the files that
  import it, printed by lint:changed as "too common: <name> (n files)" (eaf2e9e). namedSplit, which `--related
  --named` (premerge's narrower related) calls, has the code-use match but not the too-common rule, so a common name
  still names every file that uses it there.
- **Suggestion:** namedSplit takes the same rule as namedTestsOf (one helper both call), and `--related --named`
  prints the too-common line; a test: a changed `where` names only tests/runstate.test.ts there too.
- **Needs:** scripts/test-inputs.ts (namedSplit, namedTestsOf), tests/test-inputs.test.ts.
- **Why it helps:** both callers of the named tests pick the same files for a common name.
- **From:** docs/friction-done/2026-12-08-round-64-lint-premerge-friction.md point 2 (the part carried: `--related
  --named`'s namedSplit lacks the too-common rule).

## 3. The friction README doesn't say each branch still writes its own journal entry

- **What happened:** the round-64-measure-identity report point 1: an agent read "no paperwork (a fresh agent does
  it)" as covering its own journal entry, ran snapshots:update, and premerge then failed on the missing entry (about
  two hours and a wasted snapshots run). Round 66's agent B made snapshots:update ask premerge's preflight before it
  queues (part (b), fea4598). Part (a), the line in docs/friction/README.md, wasn't written: agent E's step-5 rewrite
  lists the files the paperwork writes, but no line says a round's other branches keep their own journal entries.
- **Suggestion:** one line in docs/friction/README.md step 5 (and the lead's brief template, CLAUDE.md "Friction
  reports"): "each branch still writes its own journal entry; the paperwork agent writes the round's".
- **Needs:** docs/friction/README.md (step 5), a for-the-lead block for CLAUDE.md's line.
- **Why it helps:** the preflight now catches the mistake before the lock; the line keeps it from being made.
- **From:** docs/friction-done/2026-12-08-round-64-measure-identity-friction.md point 1 (the part carried: its part a,
  the friction README's line on the branch's own journal entry).

## 4. A source-scan test registers only in lint-changed.ts's list

- **What happened:** the round-64-measure-identity report point 3: tests/measure-importers.test.ts scans scripts/
  and wasn't registered, since REGISTRY_CHECKS was another agent's file. Round 66's agent B registered it and made
  unregisteredScan flag a scripts/ scanner too (346d39f), parts (a) and (b). Part (c) wasn't built: a new scanner
  still needs an edit of scripts/lint-changed.ts REGISTRY_CHECKS, which is often another agent's file.
- **Suggestion:** a test registers itself with a header line (`// scans: scripts/`, with `scan: true`), read by
  registryChecks and merged with REGISTRY_CHECKS; tests/test-inputs.test.ts accepts either form.
- **Needs:** scripts/lint-changed.ts (registryChecks), scripts/test-inputs.ts (unregisteredScan), tests/test-inputs.test.ts.
- **Why it helps:** a new scanner registers in its own file, with no edit of a shared list.
- **From:** docs/friction-done/2026-12-08-round-64-measure-identity-friction.md point 3 (the part carried: its option c,
  a test registering itself as a source scan by a header line).

## 5. A kept record kind's module is declared twice, and measuredRecords' line assumes a replay

- **What happened:** the round-64-log-views report point 2: a kept record kind needed entries in five files of three
  owners. Round 66's agent E added `node scripts/lead-files.ts --record kept[:<kind>]`, which prints them (fffd53f).
  The rest was agent C's files and stayed: RECORD_VIEWS (packages/logs measuredrecords.ts) and the CLI's
  RECORD_MODULES (packages/cli measured.ts) still name each kind apart; measuredRecords still prints "n kept, m
  replayed" for a view that leaves the rest out (totals --by event passes `quiet: true` and writes its own line); and
  the header lines E wrote in measuredrecords.ts (a record builder taking data and a fixture starts with fixtureData)
  were reverted, since a comment there reaches the pending logs' check.
- **Suggestion:** each RECORD_VIEWS entry carries its module and RECORD_MODULES derives from it; measuredRecords
  takes `rest: "replayed" | "left out"`; the fixtureData line goes in docs/design/tests.md or the CLI's measured.ts,
  outside the check's reach.
- **Needs:** packages/logs/src/measuredrecords.ts (RECORD_VIEWS, measuredRecords), packages/cli/src/measured.ts
  (RECORD_MODULES), the views passing `quiet`.
- **Why it helps:** a new kept record kind is one line plus recordsOf, and its kept line is right without a
  hand-written one.
- **From:** docs/friction-done/2026-12-08-round-64-log-views-friction.md point 2 (the part carried: one declaration
  carrying each kept kind's module with RECORD_MODULES derived from it, measuredRecords' `rest` option, the header
  lines).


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

## Outcome (round 68)

- 1 (Every test run loads scripts/usage.ts through setup-worktree.ts): done (ea955d5): agent D: the linking moved to scripts/worktree-links.ts, so no test reaches scripts/usage.ts.
- 2 (`test-inputs --related --named` lacks the "too common" rule): done (3a9678a): agent D: `test-inputs --related --named` takes lint:changed's too-common rule.
- 3 (The friction README doesn't say each branch still writes its own journal entry): done (806a7cd): agent E: the friction README's step 5 says each branch still writes its own journal entry.
- 4 (A source-scan test registers only in lint-changed.ts's list): done (9c87eee): agent D: a source-scan test registers itself by a `// scans:` header line.
- 5 (A kept record kind's module is declared twice, and measuredRecords' line assumes a replay): done (49d55b4, 7dd579d): agent C: the kept record kinds are declared once, each with its module (measuredrecords.ts RECORD_VIEW_MODULES), and keptLine takes `rest`; a kept record's unit and size budget followed (`measured-records.ts --sizes`).
