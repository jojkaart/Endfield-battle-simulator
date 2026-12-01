# Backlog after improvement round 26 (2026-12-01)

Task: the points of the reports round 26 read (docs/friction-done/2026-12-01-round-26.md lists them) that round 26
didn't do. Round 25's backlog points 1 and 6–10 are carried (point 1 hit again by round 25's own report point 3);
points 2 and 3, carried twice without a new report, are parked; points 4, 5 and 11 are closed (below, in the round's
summary). Points 7–13 are new: the parts of this round's reports it left. The accuracy list gains two entries (chance
triggers from the log; a kept cast's pending jumps). Round 26 had every file to itself.

A branch that closes a point adds a line under it: "Closed by <branch>, <commit>: how".

Closed by round 26 (worktree-agent-a9f490515fd21a03c), from round 25's backlog: point 4 (smoke's wait: the lock's
history over 96 h has short vitest jobs, smoke's among them, 16 runs with no wait recorded; the waits, 422 min, were
spent behind premerge's vitest steps 85, snapshots 72, variant measures 65, a 44-min search 59 and single-threaded
probes 40: `snapshots:update -- --from-measure` and `with-lock --kind single` take the second and the last), point 5
(`snapshots:update -- --from-measure <dir>`), point 11 (measure's narrower form at queue time, narrowerLines).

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
  docs/friction-done/2026-11-28-round-25-friction.md point 3 (the per-subcommand parse: `--kind` means three things).

## 2. A LOST line doesn't say whether any trigger hears it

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
  point 3 (replay's LOST lines); backlog after round 25, point 6.

## 3. The status pairing is a closure of replayKitBuffs

- **What happened:** the crit pairs needed the status pairing on an earlier run; it was a block of replayKitBuffs over
  its locals (`main`), and reusing it meant moving 54 lines above the bound run into a closure `pairStatuses(run)`.
- **Cause:** round 21 moved the kit pairing to landingpairs.ts; the status pairing stayed inside buffreplay.ts.
- **Suggestion:** move pairStatuses (buffreplay.ts, a closure over fx, casts, the readings, unjudgedKitBuffs) to
  statuspairs.ts as a function of a run and the check side, beside pairStatusLandings. A move: `node
  scripts/identity.ts --base <base>`.
- **Needs:** packages/logs/src/buffreplay.ts, packages/logs/src/statuspairs.ts.
- **Why it helps:** both pairings have one home a view or a counterfactual can call on any run; buffreplay.ts, a shared
  hot file, stops being edited for each reuse.
- **From:** docs/friction-done/2026-11-28-lost-crits.md point 4; backlog after round 25, point 7.

## 4. A skill's cooldown for a build needs a TimelineContext

- **What happened:** the cooling placement rule needed "the combo's cooldown at the build's level with the panel's
  combo scalar"; the only function, timeline/context.ts skillCosts, takes a TimelineContext, so logcasts.ts got a copy
  (cooldownMs: skillLevel, skillParam and attribute 47 again).
- **Cause:** the cost and cooldown formula lives in the timeline's context code, not the stats core.
- **Suggestion:** `skillCooldownSeconds(data, build, panel, skillId)` in packages/engine/src/stats.ts beside skillParam,
  called by skillCosts and logcasts.ts cooldownMs. A move: team-ab's identity check, `node scripts/identity.ts`.
- **Needs:** packages/engine/src/stats.ts, packages/engine/src/timeline/context.ts, packages/logs/src/logcasts.ts.
- **Why it helps:** one formula for every reader of a cooldown outside the timeline (views, probes).
- **From:** docs/friction-done/2026-11-28-cooldowns.md point 4; backlog after round 25, point 8.

## 5. A backlog's quoted counts go stale

- **What happened:** the brief listed 14 factor stretches in 8 logs (at 6859f9d); at c29f857 there were six in four
  logs. Re-running first saved the time; otherwise a stage-factor search for 7b54 would have started from a case gone.
- **Cause:** an accuracy entry quotes a view's output once; nothing re-checks it.
- **Suggestion:** `node scripts/lead-status.ts --rerun <entry words>`: for an entry that names a view command in
  backticks (`zmdlogs offsets --all`), run it and print its current rows beside the quoted counts (development logs
  only; a minute for such an entry).
- **Needs:** scripts/lead-status.ts, tests/lead-status.test.ts.
- **Why it helps:** briefs start from today's cases.
- **From:** docs/friction-done/2026-11-28-factor-stretches.md point 3; backlog after round 25, point 9.

## 6. The replay's own landings aren't cached

- **What happened:** a probe of one-sided landings (Liino's volleys' due times) ran logBuffReplay per log, 24 logs
  about 16 min per run, three runs; the hit records' cache keeps logged hits with their landings only.
- **Cause:** no per-fixture cache of the replay's landing list (operator, skill, hit, frame, fired, ref, matched hit).
- **Suggestion:** `replayLandings(data, fx)` in @efsim/logs, cached beside the hit records (reports.ts hitsCodeKey, the
  fixture's hash), every landing with its pairing; `zmdlogs landings --replay-only` reading it.
- **Needs:** packages/logs/src/reports.ts (the cache), packages/logs/src/hitexport.ts or a new module,
  packages/logs/src/landingoffsets.ts.
- **Why it helps:** one-sided-landing questions take seconds after the first run.
- **From:** docs/friction-done/2026-11-28-liino-reach.md point 2; backlog after round 25, point 10.

## 7. The replay has no run object: every entry point takes the data and the fixture apart

- **What happened:** "every reader of game data in a replay takes the fixture's version" meant finding where a fixture
  and the GameData meet: 109 exported functions of packages/logs take `(data, fx)` or a list of fixtures. The
  per-version round inserted `data = fixtureData(data, fx)` into each with a scratch script, handled 20 list-taking
  views by hand, then wrote a source-scanning test (tests/fixture-data.test.ts). About two hours.
- **Cause:** the game data, the fixture and the readings travel as separate arguments through every function; nothing
  holds "the run" whose properties (version, readings, curve) could be decided once.
- **Suggestion:** a `LogRun` (`{ data, fx, assume }`, made once by `logRun(data, fx, assume)`: fixtureData, the
  readings, the curve) taken by the public entry points (placeHits, logBuffReplay, checkLog, composeCheck, the views),
  the inner functions reading `run.data`; the source-scan test then shrinks to "no exported function takes a bare
  GameData and a fixture". Incremental: the views first (they only pass data on). A move: `node scripts/identity.ts`.
- **Needs:** packages/logs/src/*.ts (logcheck.ts, logcasts.ts, buffreplay.ts, snapshotentry.ts, views.ts first),
  tests/fixture-data.test.ts, tests/assumption-readers.test.ts.
- **Why it helps:** the next run-wide property (a stage, a second enemy's data) is one field, not 109 edits.
- **From:** docs/friction-done/2026-12-01-data-per-game-version.md point 1.

## 8. What the log check reads of the BuffData files isn't in GameData

- **What happened:** the Lustrous Carmine change (stackingType 4 → 1) acts through logeffects.ts `countedInstances`,
  which reads the raw BuffData file through `buffFile(id)` behind an id-keyed module cache; `listedOnce`, `loggedNames`,
  `notAClock` and `layerVariants` do the same. A version reached them only by threading a parameter through 45 call
  sites. Round 26 made a module-level cache Map in packages/data/src a lint error (eslint.config.js: versionCache() or
  a disable comment saying why the key is version-proof); the compiled facts are the part left.
- **Cause:** the log check reads facts about logged buffs straight from the files, outside the compiled GameData.
- **Suggestion:** compile what the log check reads of every listed BuffData file (stacking, damage mask and elements,
  attribute skill types, affixes) into GameData once (a `logBuffs` section, a few hundred kB), so those helpers read
  `data.logBuffs[id]`; `efsim gamedata diff` then sees those facts too.
- **Needs:** packages/data/src/gameData.ts, packages/data/src/buffData.ts, packages/logs/src/logeffects.ts,
  replayedhits.ts, enginecheck.ts, holds.ts, holdinputs.ts. A move: identity (compiled data and replays).
- **Why it helps:** the version (and a `--kit` variant) follows the data object.
- **From:** docs/friction-done/2026-12-01-data-per-game-version.md point 2 (the logBuffs section).

## 9. A logged hit's landing is decided in three places

- **What happened:** 6339's 11.31 s twin final, placed right, still read as a slash: the placement (PlacedHit.sameAs)
  said "twin", but pairKitLandings (landingpairs.ts) paired the twin with a free unlogged slash first; then
  replayrun.ts tailCuts' `free` guard counted twins as "a logged hit no cast holds". About 40 minutes with `hits --json`
  dumps.
- **Cause:** "a logged hit's landing" is decided in the placement refs, pairKitLandings' free pairing and
  BuffReplay.landing's sameAs fallback, and "held by a cast" in tailCuts' heldBy, none sharing the twin set.
- **Suggestion:** one function in landingpairs.ts, `loggedLanding(hit)`: pinned ref, else the twin's (per-target
  fights), else the free pairing; BuffReplay.landing, loggedShownLandings and tailCuts' heldBy read it; `zmdlogs hits
  --json`'s landing says how it was found (`ref`, `twin`, `free`). A move where it changes no pairing: identity.
- **Needs:** packages/logs/src/landingpairs.ts, buffreplay.ts, replayrun.ts, views.ts, hitexport.ts.
- **Why it helps:** a twin rule changes one place; a pairing like 6339's shows in one line.
- **From:** docs/friction-done/2026-12-01-several-targets-ranked.md point 1.

## 10. A kept previous cast's hits past its own jumps land silently

- **What happened:** 543f's replay landed Kay's 5.64 s combo's 4–6 m and under-4 m hits (replay-only, +0.5% of the
  fight), though the far path's jump skips them: her attack 3 placed one frame after the combo kept the combo's
  future (castSkill `keepPrevious`), and a cast no longer the operator's current one never takes its scheduled jumps
  (casting.ts takeJump). Found with a measure, the totals view and two scratch scripts tracing `stateAt(f).scheduled`;
  the only trace was a TAILKEPT line naming the wrong landing.
- **Cause:** keepPrevious keeps every scheduled item of the old cast, its pending jumps' skipped part included.
- **Suggestion:** a decisions line (KEPTPAST: a kept cast's hit past a jump it will never take; decisionsview.ts from
  the replay's scheduled items at the keep), so the cases are listed before the engine's fix (the accuracy list's
  "A kept cast's pending jumps").
- **Needs:** packages/logs/src/decisionsview.ts, packages/logs/src/replayrun.ts (the record at the keep).
- **Why it helps:** every skill with a jump whose cast is kept (Rossi's sequences, Arclight, Pogranichnik's paths)
  shows where it lands the skipped part's hits.
- **From:** docs/friction-done/2026-12-01-kay-combo-paths.md point 1 (the KEPTPAST line).

## 11. A skill's default SP on its first hit, on exclusive paths

- **What happened:** Kay's new path hits got no SP: the loader fills a hit's SP from the data only when the data's SP
  places add up to the skill's (kits.ts `spPlaced`), else the engine gives the skill's atb to its first hit, which
  the jumped paths drop. Round 26's `efsim kit` prints each hit's SP and the default ("SP: no hit names it, …: a path
  that skips that hit gives none"); the loader says nothing.
- **Suggestion:** the loader warns (or requires `sp` on each hit) where a skill's hits lie on paths a conditional jump
  makes exclusive (paths.ts playedSpans) and only the first would get the SP.
- **Needs:** packages/data/src/kits.ts, packages/engine/src/timeline/paths.ts (read only).
- **Why it helps:** the SP decides teammates' layers (af7c 222 → 353 plain largely on it); a silent default costs a
  measure round.
- **From:** docs/friction-done/2026-12-01-kay-combo-paths.md point 2 (the loader's warning).

## 12. A replay-side rule has no narrow measure

- **What happened:** a three-variant measure of every log waited 40+ minutes in the queue while two `--logs` measures
  ran at once; only a kit-only diff is scoped to its logs (kitReach), and `--changed placement` only for placement.
  Round 26: a long queue prints the narrower form at queue time (narrowerLines).
- **Suggestion:** `measure --changed replay`: the logs whose replay records differ (identity's per-log hashes, cached
  by the answer cache), then only those measured, outside the lock at three or fewer.
- **Needs:** scripts/measure.ts, scripts/measure-worker.ts (identityOf).
- **Why it helps:** the loop for a rule touching one operator stays minutes.
- **From:** docs/friction-done/2026-12-01-purrchena.md point 3.

## 13. New globs for a version a checkout already holds

- **What happened:** Kay's SkillData wasn't fetched until her globs were in tables.json and fetch-data.ts ran, which
  writes the main checkout's data/ in place (a running measure's data). The per-version round sends a new version's
  pins to the pins cache; new globs for a version already held still extend only the main checkout's sparse paths
  (data/README.md "Adding a table").
- **Suggestion:** `node scripts/fetch-data.ts --into <dir> [--extra-glob <g>…]`: a separate sparse checkout (or an
  overlay) for analysis, from the pins cache.
- **Needs:** scripts/fetch-data.ts, data/README.md.
- **Why it helps:** a new operator's analysis starts at once and can't disturb a running measure.
- **From:** docs/friction-done/2026-11-28-game-1-7-data-and-kay.md point 3 (new globs for a held version).

## Parked

A new report that hits one brings it back with its full text from there.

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
- **The build-offset screen's open lead** (round 9, `efsim zmdlogs offsets --all`; packages/logs/src/buildoffsets.ts
  OFFSETS_EXPLAINED): Snowshine in 04d4, ×0.962 on 77% of her 193 counted hits; `zmdlogs fit-build 04d4 --operator
  chr_0014_aurora`'s best needs two inputs (weapon level 51 and a food, 91 of 207 fit): undecided. A fitted override
  moves the verdicts: measure, snapshots:update; drop the OFFSETS_EXPLAINED entry with it. Round 16: `fit-build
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
- **A kept cast's pending jumps** (docs/friction-done/2026-12-01-kay-combo-paths.md point 1): when a cast keeps the
  previous one's future (casting.ts endCurrentSkill `keep`), the kept cast's pending jumps never run (takeJump works
  on the current cast only), so its hits past a jump land as if no jump existed (543f's Kay combo, +0.5% of the
  fight; fixed there only where the landings decide the path, drivers.ts). Running the kept cast's pending jumps on its
  kept items at once (jumpCast over the kept part, as castJumps' plannedLandings does), or dropping the items a pending
  jump skips, changes engine timing: smoke, team-ab, measure.

## Outcome (round 27)

- 1 (One CLI module for thirty subcommands): carried (2026-12-01-backlog-after-round-27.md point 1); round 27's
  `candidates` is a module.
- 2 (A LOST line doesn't say whether any trigger hears it): parked (carried twice without a new report).
- 3 (The status pairing is a closure of replayKitBuffs): parked.
- 4 (A skill's cooldown for a build needs a TimelineContext): parked.
- 5 (A backlog's quoted counts go stale): parked.
- 6 (The replay's own landings aren't cached): parked.
- 7 (The replay has no run object: every entry point takes the data and the fixture apart): carried (2026-12-01-backlog-after-round-27.md point 2)
- 8 (What the log check reads of the BuffData files isn't in GameData): carried (2026-12-01-backlog-after-round-27.md point 3)
- 9 (A logged hit's landing is decided in three places): carried (2026-12-01-backlog-after-round-27.md point 4)
- 10 (A kept previous cast's hits past its own jumps land silently): carried (2026-12-01-backlog-after-round-27.md point 5)
- 11 (A skill's default SP on its first hit, on exclusive paths): carried (2026-12-01-backlog-after-round-27.md point 6)
- 12 (A replay-side rule has no narrow measure): carried (2026-12-01-backlog-after-round-27.md point 7)
- 13 (New globs for a version a checkout already holds): carried (2026-12-01-backlog-after-round-27.md point 8)
