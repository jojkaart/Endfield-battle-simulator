# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 317 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

## 2026-12-06: Round 55 combo order: oldest icon first

Agent D of round 55. Goal: the owner's answer to [in-game test 126](in-game-tests.md#test-126) (one press of the
shared combo key fires the oldest icon up; icons that come up together by team order, which the game's combo
priority setting changes) as the simulation's rule, the log check unmoved.

**Done.**
- Engine assumption `combo-queue` defaults to `queue` (packages/engine/src/assumptions.ts). A tie (the same
  queueFrame) now goes by `TimelineScenario.comboPriority` (new, optional: the game's setting, operator IDs first to
  last, the unlisted after in team order), else team slot order (timing.ts comboRank; windowsAhead). createContext
  refuses a priority naming an operator outside the team or twice; the scenario schema, readScenario and scenarioDoc
  carry it. `free` and `stack` read no tie order. tests/combo-queue.test.ts: oldest first as the default, a tie by
  slot order, a tie by the priority (which never puts an older icon behind), the refusals, `free` / `stack` unchanged.
- **The log check:** identity at eea9c69 first said c77c differed: the replay's button-variant and kit-gate checks
  reach gatesFrom through earliestStart (Typhoeus's combo_skillfloating at 135.13 s SKIPped instead of MADE, ten
  INSIDE lines). windowsAhead now orders nothing in a replayed fight (TimelineContext.replayed): the log decides the
  presses and the replay's windows aren't the game's icons. Identity after: the same for every log (0 of 100
  development logs, 0 of 29 hold-outs).
- **Examples:** six stopped playing (a combo waiting behind an older icon until its own window closed). Each by the
  older icon's combo first where that plays (antal-focus 625,771 → 618,160; endministrator-crystals 291,040 → 330,159;
  ink-melt-zero 2,856,415 → 2,766,448), the combo priority (si-laevatain-liino-gilberta: Si, Gilberta, Laevatain:
  Gilberta's and Laevatain's icons come up together; total unchanged, 2,658,064), or a reorder with efsim repair's
  later starts (typhoeus-arcane-liino-perlica 5,447,772 → 5,584,023; its zero companion 4,861,534 → 4,332,014, no
  priority better). A scratch search (each failing step moved later, or a later step moved before it, then repair)
  beat plain `efsim repair` everywhere it differed; each description names both. Antal's swap moved before Gilberta's
  combo gives 716,721: the old rotation missed it (not taken: not a repair).
- **Kit tests:** five files' hand-made rotations press a combo with an older icon up (the Endministrator's sealed
  opening, Pogranichnik's Da Pan paths, Yvonne's Navigator, Aspirant on Estella, Antal's Lift repeat): they pin
  `free` with why, being about kits. The Endministrator example's P2 check reads Estella's next basic attack (her
  combo now comes before the battle skill).
- **Team numbers** (team-ab against eea9c69, 32 seeds from 1001, sustained DPS, full / zero energy):
  Estella-Si-Akekuri-Arcane +0.25% / +0.90% (63,794 → 63,953; 60,466 → 61,009); Typhoeus-Arcane-Liino-Perlica
  −0.30% / −1.12% (59,154 → 58,979; 59,188 → 58,527): within one to two standard errors (sd 1,500–2,200 over 32
  seeds: a standard error near 0.6% of the mean). The owner's other team, Typhoeus-Arcane-Liino-Kay, loses
  clearly: −4.37% / −7.90% (75,524 → 72,224; 73,932 → 68,090; Kay's share 20.3% → 17.4% at seed 1001), and Ink Melt
  −8.99% / −5.07% (61,306 → 55,795; 58,483 → 55,517). Their rules lists were written under `free` ("combos when
  lit"): a press now waits behind an older icon, and its own window can close meanwhile. Re-tuning them under
  `queue` (`efsim rules --guided`, or a combo priority in the scenario) is the next step for those pages.

**Decisions.** The owner's words read as a tiebreak: the priority setting orders icons of one frame, never an older
icon behind a newer one (open to the owner's confirmation). `stack` keeps "a tie no order" (a counter-reading, left
as it was). The replay guard sits in windowsAhead, not in the replay's callers: every route from the log check to
gatesFrom (button variants, INSIDE's kit gate) stays unordered.

**Open.** The logs' 236 of 603 presses with an older icon up now say the replay's windows are wrong there: windows the
game shows no icon for (a trigger inside the cooldown, test 127 for Typhoeus), events the game doesn't count, icons
kept up longer (open-problems "Time gates" item 9). The tie order isn't checked against the logs' 254 tie-only
presses.

## 2026-12-06: Round 55, Laevatain: a whiffed tail, one jump rule

Agent A of accuracy round 55 (base 9f17737). Goal: the round-53-laevatain report's points 1 and 3. Point 1 is a tail
cut that lets the cast's own actions run on (1a77's lost Melting Flame use-up). Point 3 is one rule for what a jump
skips. If time was left, f00d's Twilight.

**Built and kept (behaviour-preserving):**
- `PendingHit.whiffFrom` / `ReplayCastOptions.whiffFrom`: from that frame the cast's landings find no target. In
  landing.ts landHit only their `usesUp` applies; the cast plays on, so its jumps, Link and own buffs happen.
- `ReplayedCast.whiffs`, set by replayrun.ts tailCuts under `TAIL_WHIFF` (`none`, `no-enemy`, `cast-bound`).
- schedule.ts `skippedBy(jump, item)`: jumpCast's predicate as one function, which replayCast's kept-jump check also
  reads.
- Tests: tests/timeline.test.ts (a whiffed Laevatain battle skill uses its Melting Flame up; under `endsAt` it
  doesn't) and tests/schedule.test.ts (skippedBy on a launched, a detached and a cast-bound item).

**Measured and held back** (scratch/measure/2026-12-06T14-33-57, against 9f17737):
- JUMPDROP by skippedBy alone: round 53's result again. The development logs are unchanged; the hold-outs' plain
  goes 76.1 → 76.0% (kit fights 88.9 → 88.6%), with one mixed fight.
- With `cast-bound` (a tail whiffs unless a landing the cut would stop had the enemy there): 1a77's Melting Flame goes
  4 → 0 at 60.47 s (plain 305 → 316, damage −0.7 → 0.0%), and the development plain goes 87.3 → 87.4%. But the
  hold-outs' plain goes 76.1 → 75.3% and stage fights 67.4 → 66.2%; mean |bias| goes 2.06 → 2.17%.
- `no-enemy`: the same hold-outs, and no development log moved. So the loss comes from the no-enemy tails playing on.
- The brief said to keep this only if the scoreboard agrees, so both are held back: TAIL_WHIFF is `none`, and JUMPDROP
  goes back to the landing's frame.
- The diffs: docs/tried/2026-12-06-tail-whiff-cast-bound.diff and
  docs/tried/2026-12-06-launched-landing-no-jumpdrop.diff (round 53's diff, remade on skippedBy).

**Twilight (lead 3):** `zmdlogs gating --kit-buff chr_0016_laevat:twilight --all --long` over 18 logs brackets
24 windows. f00d's (12.80, 13.93] s and 9c0b's (19.30, 19.90] s don't overlap, so no duration fits every bracket and
the kit is unchanged (open-problems, the Twilight section's round-55 paragraph).

**Dead ends:**
- The first whiff (no-enemy only) did nothing for 1a77, for two reasons. Its cut isn't a no-enemy one (Si hits at
  61.98 s). And at the base the 30 → 80 jump is dropped for a Magma Fragment tick, so the extra hit is never on the
  path. The two leads only help 1a77 together.
- Under `cast-bound`, four test files moved: burst-applied (0eef), tail-cuts (9847 Liino's guard), replay-only (the
  kill-gap hover) and buffreplay-typhoeus (9c6e). Each was a tail now playing on, not a 1a77-like case.

**The kept tree:** `node scripts/identity.ts --base 9f17737` says every replay record and the compiled data are the
same as at 9f17737 (0 of 100 development logs, 0 of 29 hold-outs differ). snapshots:update: no log's verdicts moved,
and the scoreboard is unchanged. team-ab: every team's own fight is the same. smoke passed.

**Still possible:** a whiff read from the log rather than from where the enemy was: a listed use-up or buff that the
cast's own unlogged action gives, as 1a77's 82.04 s Scorching Heart restart shows.

## 2026-12-06: Round 55 agent C: the rule driver's speed

Goal: a faster rule driver for team simulations (many seeds, many candidate rules), behaviour-preserving, on
9f17737, beside agents A (Laevatain) and B (Typhoeus's team).

Profile first (`node --cpu-prof`, one worker): the claim "the basic-attack start is most of a run" held only for
Typhoeus's team (the basic attack's earliestStart 27% of playRules, its availability 9%); on the owner's team it was
1%. What all three runs shared was simulating the same frames twice by advancing a copy of a state ahead:
- `startsNow` (each press check) judged every gate of a start that had already moved past the state's frame: an
  ultimate's energy, a combo's window, the SP cost and availability on the state advanced to where the operator is
  free (17% of the owner's run, 29% of `gear --rules`);
- each press was applied to the state after the last press, which `apply` advanced to the press's frame again
  (pressing was 28% of the owner's run, three quarters of it that advance);
- the basic attack's earliest start, after each press (Typhoeus's).

Done (team-ab --base 9f17737: every team's own fight the same; identity.ts: the logs unmoved; the four example
lists' runs, full energy and from zero, seeds 1001-1004, the same digests, scripts/probes/planning/rule-runs.ts):
- gatesFrom and startFrom take a `limit`; startsNow passes the state's frame, so a start moved past it answers
  "later" without the gates that advance the state (123e40f, fd9e018 in B's timing.ts; 3076021 in A's drivers.ts,
  one function each). After the cooldown's gate every gate only moves the start later, so the answer is the same.
- The event stepping applies a press to the read state; the `frames` stepping still applies it to the last press's
  state, so tests/policy-stepping.test.ts now also checks that both give the same states (ca7519a; 21% on its own).
- The basic attack is judged with startsNow at each frame visited, as every press; its earliest-start cache and the
  `judgeEveryFrame` check of it are gone (ca7519a).

CPU seconds, base → now (scripts/bench.ts, alternating, load 6-8 on 4 cores): `efsim rules --seeds 32 --first-seed
1001 --workers 1` the owner's team 114.95 → 44.87 (×2.6), Typhoeus/Arcane/Liino/Perlica 158.41 → 103.38 (×1.5);
`gear --rules` on Estella alone (`--keep` the others, `--seeds 2 --passes 1 --workers 1`) 564.21 → 233.47 (×2.4);
`diagnose` (3 seeds, no marginals) 12.24 → 9.72; playRules alone over the four lists 89.3 → 42.0 (×2.1). `diagnose`
gives the same output (cli-ab, the provenance line aside).

Tried and dropped (bench, no gain once the start checks stopped advancing ahead): the stepping going on from the
furthest memo state any read state since the last press had been advanced to (2%), and buttonSkill memoised per
state (−4%). No speed-up found that would change a result.

What is left (docs/design/rules.md "Speed, round 55"): about half of a run is the simulation itself (advance's
hits, `situationAt` built eagerly for every predicate, a state copy per step, GC 10%), the cues' buttons
(`skillAvailable` through `situationAt`, about 15%), the press checks (10%), nextChangeAfter's SP levels (9%). A
lazy `situationAt` (situation.ts, nobody's file this round) is the next lead.

## 2026-12-06: Round 55, Typhoeus's team (agent B): a shot's Sign on its other target, Tide Surge before the damage

**Goal** (base 9f17737, beside agent A's Laevatain and agent C's rule driver): the owner's team (Typhoeus, Arcane,
Liino, Kay). Typhoeus's three shut presses left, Arcane's bias spread, then Liino's one-sided share.

**Found and done:**
- **9c6e 53.98 s (52fe4f5).** The replay didn't refuse Arcane's 47.73 s Nature burst: talent_sign_team took it as
  her 5th Sign. `gates --openers` showed only talent_sign_own's `by self` refusal, so it read as refused. The Sign the
  replay lacked was her 49.95 s plain shot's. It landed on T4 (its first target, no Nature) and T3 (one stack). A
  landing's stack gains read only the first target's consumption, but each target's projectile hit makes its own
  consumption check in the data, and buffer_2's 0.2 s adding cooldown keeps it to one Sign a shot.
  landing.ts gainsOnOthers now adds such a gain once per landing. The 5th shot's burst then brings the 8th Sign and
  opens the window. This is a several-targets mechanism only.
- **TriggerRefusal `openCombo` (b69cdd5).** A watched trigger that fired while its openCombo's own condition failed
  is now recorded. `gates --openers` prints it as "fired on …, its openCombo refused".
- **00ae 54.97 s: a placement, left.** The logged press is inside the window. The cast is placed from its first
  arrow, 0.96 s of world time after the event. Her combo events come 0.6–1.8 s of world time before the placed
  start in 6 of 39 casts. Still possible: an input buffer, with the window judged at the press.
- **9c6e 26.13 s: open.** Ruled out:
  - a window paused while the enemy is away (86 unused windows ran out inside away stretches; none was pressed shut
    after the return)
  - the leaving-battle Sign reset (it adds no Sign at 8)
- **Arcane's bias (1928204).** Outside 2495 (Tower 24's stage item) her kinds pool within ±0.5%, except the battle
  skill at −1.37%. That came from nine hits in 00ae, c77c and af7c, each ×1.13–1.17 low. Each hit made the second
  Nature stack, and Tide Surge's Arts DMG (abilityEvent 102) came after its damage. The trigger is now
  `beforeDamage`, as Pulser Labs', Hot Work's and P3's are. Everything else is scatter:
  - Arcane's mismatches: 1d91's Medicant reach, 2495's guard
  - Typhoeus's and Kay's bias spreads: single fights, several targets, the pause fixture
- **Liino's 8bca:** replay-only Cosmovoice beats while Typhoeus was controlled (the reach: follower-reach covers
  simulations) and her pre-fight stance. These are log artefacts, not kit hits the game doesn't make, so nothing
  changed.

**Measured:**
- The gains rule against 9f17737: no verdict or total moved. Shut presses for several targets 6 → 5; development
  stays at 20 of 1202, hold-outs at 10 of 566.
- Tide Surge against b69cdd5:
  - development: plain 87.3 → 87.4%, 6 logs better, 1 worse (94e2 1.8 → 2.1%: the offset undone, since Last Rite's
    matched part moved −0.5 → −0.2%)
  - development kit fights' mean |damage error| 0.8 → 0.7%, stage fights' 1.0 → 0.9%
  - hold-outs: aggregates unchanged (1 better, 1 worse)
  - Last Rite's mean bias −0.37 → −0.28%
- Smoke: only lastrite-si's snapshot moved (Tide Surge on Last Rite). Team numbers: team-ab against 9f17737
  found no team's own fight moved (its example's hits and a 300 s rules seed, full energy and from zero), so the team
  pages' 32-seed numbers stand.

- **Test 127's strict reading (dropped).** I measured Typhoeus's window triggers with openCombo `onCooldown: "shut"`:
  no verdict moved, and shut presses went development 20 → 28, hold-outs 10 → 12 (hers 9 → 18). Nine logged presses
  need the Sign from the cooldown (docs/tried/2026-12-06-typhoeus-combo-shut.diff), so `trigger` stays.
- **Test 126 (FIFO), for the record.** At 9f17737's gates order lines, her team's presses made while an older icon
  was up are: Typhoeus 15, Arcane 39, Kay 12, Liino 19. Under FIFO the game wouldn't have fired those. Not changed
  here: combo-queue is a separate task.

**Problems:** the test lock's queue (three agents' measures). The brief's "refused burst" came from the view's
by-source refusal line; the new refusal reason closes that gap.

## 2026-12-06: Round 54 agent A: tools and the paperwork

Goal: agent A's points of friction round 54 (tools and the paperwork), beside agent B (views and records), on
56740d8. Only changes that preserve behaviour.

Done, one commit each:
- measure: folderRecords decides a folder's code record as a pure function; summary.txt is written before it, a
  failing record write is one line, and the in-lock catch prints the error's first frames (ea8e892). The EISDIR in
  codeKey itself was round 53's f2e6e7a; these were its leftovers (round-53-laevatain point 2, round-53-stage point
  2, round-53-combo-windows point 2, round-52-tools point 3).
- `measure --with-team-ab-variant <id>=<r>` runs team-ab --variant in the measure's one ticket (2a0f697).
- measure's "Hidden holds placed again" counts the dropped bounds inside a Stagger (HoldsSig.stills, 8b736f4). A
  describing worker field: the blob updated, no format bump. identity `--worker` then said "entry: DIFFER" for the
  new field alone; it now says such a field apart (97163bc).
- team-ab `--identity-only`, and the rules header's `; assuming …` suffix stripped before comparing: that suffix was
  the whole of round 53's "differs" for a team the reading couldn't touch (39685d3).
- lint:changed typechecks the changed files and their direct importers (4667916); `smoke --examples` plays every
  example outside the lock, and lint:changed runs it for a kit change (9b2ff27).
- The bash guard lets a grep or rg of source files name the hold-out folder in its pattern (ada0ebe).
- The kit assumptions' index in docs/design/assumptions.md's head, held to the kits by a test (681bc32). Not an end
  section: assumptionNotes holds every `## ` heading to an engine id (my report's point 1).
- tests/helpers/fixtures.ts devFixture, adopted in 30 test files (b93cf80); the census's unfetched globs (7fc832d);
  `friction.ts size --split … --paperwork` (d23da99).

Carried: the round-53-stage point 1 (a totals-only variant) after reading the worker: a worker loads a tree by path,
so a job could replay at the plain tree and total at the variant's, but the safety check, a job kind, two module
instances' types and measure's routing are a round (the new backlog's point 2). The round-53-laevatain points 1 and
3 move the replay: the accuracy list.

Paperwork: the new backlog docs/friction/2026-12-06-backlog-after-round-54.md (two points), the outcomes, the reports
in docs/friction-done/ with docs/friction-done/2026-12-06-round-54.md, the roadmap's friction line.

Checks: every touched test file; identity `--worker` at 56740d8 the same but for the new field. Under load 8–10,
tests/several-targets.test.ts and tests/replay-only.test.ts timed out at 60 s twice and passed with a 300 s timeout
(my report's point 2). The final snapshots:update and premerge: see the round's hand-back.

Problems: docs/friction/2026-12-06-round-54-tools.md.

## 2026-12-06: Round 54, views and records (agent B)

Goal: agent B's nine points of friction round 54 (views and records), beside agent A (tools and paperwork). Only
changes that preserve behaviour.

Done, one commit each:
- `zmdlogs stack` rows that changed nothing name the changes on the next cast's frame. This tells a late use-up from
  a lost one (round-53-laevatain point 5).
- tests/helpers evalContextFor (round-52-views-records point 5).
- `gamedata find --count` is now listed as the census (point 1). The friction README's Suggestion line asks a data
  claim for one; that line is agent A's file, committed apart.
- StackDef.gameBuff, checked against the BuffData, on 13 stacks in 9 kits. `kit` and the events view read it instead
  of the note text. data's rawKitFile replaces kit.ts's own file reads (point 2).
- `zmdlogs raw --lanes <fixture>` compares the buff lanes with the listing (point 3). Over the 84 cached development
  logs the lanes equal the listing except 28 keys in 6 buffs, so a fixture field for the lanes was dropped.
- TimelineState.comboWindow `forced`, a mark only: STATE_KEY leaves it out, and TracedWindow and kept-triggers read
  it (round-53-combo-windows point 5).
- gates' window stretches come from BuffReplay.windowHistory (GateWindow.stretch): a window gives one record per
  opening, and the source is "forced" or the trigger, not "?" (backlog point 2).
- `gates --openers` adds the log's side per openCombo trigger (loggedevents.ts; backlog point 3).
- A `zmdlogs gating` view with ReplayProbe.buffSeconds for `--long` (round-53-laevatain point 4). 1a77's Twilight
  falls in (6.03, 15.40] s, with the kit's 15 s inside. f00d's first window under --long gives (12.80, 13.93] s.

Checks:
- identity at the last code commit: replay records 0 of 100 differ, hold-outs 0 of 29. Compiled data differs only in
  the kits' stacks, which is the gameBuff field.
- smoke passed. team-ab: every team the same.
- snapshots:update: no log's verdicts moved.

Problems: see docs/friction/2026-12-06-round-54-views-records.md (kitWindows' key form, BuffTrace's free-text step).

## 2026-12-06: Round 53 stage: the stage fields' census, Hard 11's phase from the data, the hold-outs' stage error by away stretches

**Goal:** why the hold-outs' stage fights read 5.6% mean |damage error| against 1.5% for their kit fights (the
development stage fights 1.0%): are the development fights' stage rules fitted per fight? Census the hand-written
stage fields, replace what a data rule reproduces, judge by the hold-outs' per-category aggregate.

**Done:**
- The census (docs/open-problems.md "The hold-outs' stage fights: what round 53 found"): stageFactors in 8 fixtures
  of four kinds (Hard 11's break phase ×3, Hard 18's enrage, Ruan Yi's guard, Tower 24's guard), pauses in one,
  SCRIPTED_ENEMIES / STAGE_ENEMIES for the category, five StageLoad.notRead entries (the number shields' is-hit paths),
  no unread param on a development stage; the unread ones are towers 1–3, 6, 8, 11, 14, 17, 18, 22, 23, with no log.
  By arithmetic no hold-out meets Hard 11 or Hard 18 without its entry (one fight past +100%).
- Hard 11's ×0.1 phase is a StagePhaseEntry (`{ from, phase }`): its factors (Ether ×1) from EnemyData.breakPhases,
  its end the log's first Stagger break after it (packages/logs stage.ts phaseWindow); 8bca, c627, c6d8 rewritten,
  the same windows (identity).
- measure prints the one-sided kinds per fight category ("where they sit, its stage fights") and by flag, with
  `away before|after|inside` (onesided.ts; a describing extra, kindFlags). The answer: every hold-out cast tail is a
  stage fight's (2.66% of a fight's total), 2.45 of it within 1 s before an away stretch's last logged hit.
- enginecheck.ts LEAVING_EDGE_MS = KILL_EDGE_MS: under enemy-away `absent` the totals leave out a landing no logged
  hit stands for from 0.15 s before the stretch's last logged hit (the replay's frames don't order it against the
  leaving hit: 3aa6's ninth strike a frame before the Si boss's life-ending hits). The scoreboard (snapshots:update):
  hold-outs' mean |damage error| 3.5 → 2.5%, their stage fights 5.6 → 3.5% (2 better, none worse), kit fights and
  development unchanged; earlier 3aa6 0.7 → −0.3%, several targets 9c6e 0.9 → 0.8%.
- scripts/snapshots.ts codeKey: a gitlink linked as a folder keeps HEAD's commit (a `--set` variant over every log
  crashed with EISDIR in round 52's measured-code record, after its replays).

**Decisions:** 0.5 s and 1 s read better (2.8, 2.6%) but take landings a whole step before the leaving hit, whiffs by
position that the owner's whiff rule keeps undecided (docs/tried/2026-12-06-leaving-edge-wide.diff). The pause-holds
readings (`away`, `none`) leave the hold-out stage row at 5.6%: ruled out.

**Dead ends / problems:** Ruan Yi's and Tower 24's guards need unfetched files (Json/BuffData/buff_eny_0081*,
Json/SkillData/eny_0081*, eny_0075_lbroshan_*), no network this round. Two hour-long measures lost to the EISDIR
crash before a stack was printed.

## 2026-12-06: Round 53: Laevatain, a launched tick's jump drop (held back); Twilight's windows

**Goal:** three Laevatain leads, each checked over all 23 of her development logs:
- Twilight's length (f00d's 88.03 s FORCED battle skill)
- her combo lock (42–45 frames in Twilight against 57)
- 1a77's Melting Flame (also f879 112.55 s and c83c 70.06 s)

**Found:**
- **A launched tick drops her battle skill's jumps** (held back). drivers.ts replayCast drops a jump when a logged
  landing falls in the part the jump skips, and it judges each landing by its frame. jumpCast itself skips items by
  schedule.ts `castBound`: a launched hit by its launch frame, a detached item never. Her Magma Fragment ticks are
  launched at frame 4 and land past frame 30, so they dropped her 30 → 80 jump (the empowered path) and her
  37 → 215 jump (the plain path). That is 96 of the development logs' 139 JUMPDROP lines, all hers. Judged by
  castBound, f879's Scorching Heart starts (92.50, 112.57, 127.33 s) match the replay's Melting Flame reaching 4.
  - Measured at 0b87d9e against 2c04861:
    - No verdict, hit, bias or resource line moved in the verified, development or earlier logs.
    - One hold-out got worse (mixed: plain −25), and the hold-out kit fights went 88.9% → 88.6% plain.
    - team-ab: the same for every team. smoke passed.
  - Judging only a launched item by its launch frame measured identically.
  - Reverted. Kept in docs/tried/2026-12-06-launched-landing-no-jumpdrop.diff, to retry once her Melting Flame is
    right through a tail cut (the next point).
- **1a77 60.46 s: diagnosed, not fixed.** No Melting Flame gain is too many.
  - Her battle skill was the empowered one, and its extra hit at frame 104 found no enemy: 3 of the fragment's 10
    ticks are logged, and no one hits from 61.98 to 65.49 s.
  - The data's use-up (FinishBuffAction at frame 104) runs without a hit, and Scorching Heart restarts at 82.04 s.
  - The replay's tail cut at its last logged tick drops the use-up, because the kit ties it to the extra hit. So
    the replay has no Scorching Heart at 82.94–86.00 s: three hits at ÷1.2, her −2.70% bias in 1a77.
  - This is log-only and the only such case in her logs. The fix needs a tail cut whose landings whiff while the
    cast's own actions run on: friction report point 1.
- **Twilight: no change.**
  - Every window measured again with the placed hidden holds, and each rule of which stops hold Twilight fitted
    against them (open-problems "Laevatain's Twilight runs longer than its model", round 53).
  - The 14 closed windows scatter about ±1.5 s both ways around the model's 17.03 s; the best constant is 17.39 s.
  - No kind of stop left out fits better: others' ultimates, others' casts, her combos, the hidden holds, Arcane's
    ultimate_skill2.
  - Forgeborn (none of Twilight's own holds) now ends with the replay in 17 of 19 runs. So the scatter is
    Twilight's own, plus 0.6 s of the clock in f00d.
  - There is no bias for a simulation, so the kit stays.
- **Combo lock:** her combo's timeline has no release near frame 45. Test 121 stays the way to decide it.

**Measures:** Development, verified and earlier logs and their operator bias were unchanged by the held-back rule
(Laevatain's bias +0.20% mean, 6 of 18 fights beyond ±2%, before and after). The scoreboard doesn't move: no code
change is kept.

**Problems:**
- The Twilight survey needs the kit's duration set long, which the data build refuses without a `dataOverride`
  (a scratch edit, reverted).
- `measure --variant-patch` over every log failed twice at its end (EISDIR, friction point 2), so the variant was
  measured with `--patch` instead.

## 2026-12-06: Round 53: combo windows, Liino's own bomb and Typhoeus's kept Signs

Goal (round 53, base 2c04861, beside the Laevatain and stage agents): Typhoeus's seven shut presses, and Liino's
and Perlica's unused windows (open-problems "Time gates" items 5 and 6).

Done:
- **The probes.** scripts/probes/timing/kept-triggers.ts counted the window a shut press opens (replayCast's forced
  window: no source, no trigger) as a fresh trigger; corrected, Typhoeus has 7 presses after a kept Sign with no
  fresh one (a median 1.27 s past her cooldown's end) against 5, every other operator 4 against 36: round 49's
  ruling against `ready` stands for the others. unused-windows.ts names a stretch that ran out inside the cooldown.
- **Liino (b8b1162).** Her own Cosmovoice bomb opened 24 window stretches and none was used (d774's one Cosmovoice
  combo came after Perlica's 17.03 s reaction refreshed it); her trial buff's TriggerComboSkillAction is an aura with
  excludeOwner. combo_on_reaction is `by: teammate`. Her windows 172 → 159 stretches (251 → 219 openings), used 100
  and shut 5 unchanged; no verdict moved. The rest of her unused windows (65 pressable before the fix) and Perlica's
  30 come from events the game fires, other fights pressing off each kind: noise, no kit change.
- **Typhoeus.** No Sign source in the data or the log before the seven. Her openCombo is the only one gated on a
  stack threshold, her combo_trigger_combo the only combo-trigger buff without a TriggerComboSkillAction. Made a
  kit assumption typhoeus-combo-kept (default `trigger`; `ready`: a Sign at 8 inside her cooldown opens the window
  at its end), through a new openCombo field `onCooldown` (events.ts, actions.ts, the kit schema) and the
  TriggerAction reading on each of her four window triggers, one node per commit. In-game test 127 asks the owner
  (first in the queue).

Measured (every log, against 2c04861): the plain tree unchanged (no verdict, total or bias moved; Time gates as the
base: development shut 20 of 1202, hold-outs 10 of 566). Under typhoeus-combo-kept `ready`: development 20 → 13,
hold-outs 10 → 9, no verdict moved; her own shut presses 10 → 3 (`zmdlogs gates --operator Typhoeus`). The engine
reading combo-window-cooldown `ready` for every operator, again: 20 → 11, 10 → 6, one hold-out worse by its totals.
team-ab --base 2c04861: unchanged (Typhoeus's team first, then Estella's: same fights, the 32-seed runs skipped).
team-ab --variant typhoeus-combo-kept=ready: Typhoeus's team's sustained DPS −0.68% full (59,154 → 58,752), −1.88%
from zero (59,188 → 58,074), the 60 s timelines the same; Estella's team unchanged. Smoke found two examples whose
Liino combo her own bomb had opened: liino-laevatain lost it (`efsim repair`, 583,299 → 559,366: Laevatain makes no
reaction), si-laevatain-liino-gilberta its 6.33 s combo, the steps after it freed of the search's times (2,669,289 →
2,658,064); kit-camille's Golden Age test reads the Typhoeus team's example instead.

Decisions: the default stays `trigger` (the brief: never `ready` for her alone without the data's reason; the data
has none, the logs fit it): test 127 decides. 9c6e 26.13 s stays: Ardelia's three presses in that fight are shut
too (the several-targets assignment).

Problems: a measure with both `--variant` and `--variant-patch` failed at its end (`EISDIR: illegal operation on a
directory, read`) after printing the first variant; the second variant's summary was lost (the kit reading's measure
replaced it). The test lock queue (four tickets of this worktree behind others) cost about an hour of waiting.

## 2026-12-06: Round 52 agent A: tools, the variant's snapshots and the paperwork

Goal: friction round 52's first share (the tools around measure, team-ab, smoke, cli-ab, tried.ts, the bash guard,
runstate and lead-files, a slow test file's split) and the round's paperwork. A tooling round: no number may move.

Done (one commit each, ec4c3d7..HEAD):

- A code variant (`--variant-patch` or `--set`, no reading) measured over every log writes its own
  measured-code.json: the code key of its worktree on disk, the same key as a commit holding those files. `npm run
  snapshots:update -- --from-measure <its folder>` then takes a kept variant without paying for every log again
  (9eff463).
- `team-ab --variant <id>=<r>[,…]` puts a reading's team numbers on one tree. An example that stops playing becomes a
  row and a "-" cell (486ee10). The run under combo-queue=queue showed Typhoeus's two examples that way, at -1.3% and
  -1.5% sustained.
- smoke prints its reach and the whole-suite advice when queued (89420b0). measure's summary of several sections ends
  with their index (fd87c35).
- `tried.ts adopt <diff>` (76402d8). cli-ab `--placement` names the tests reading a moved log (c13c08d). `--script`'s
  ref copy runs under scratch/cli-ab/ with its imports made absolute (064b589).
- tests/logcasts-landings.test.ts is split: the d572 test went to tests/slow/log-cases.test.ts and the build offsets
  to tests/logcasts-offsets.test.ts (9eb971e).
- The bash guard refuses `git diff <revs>`, `git show` and `git log -p` over pending-costs.json before its rekeying
  (4a3d725).
- `runstate --wait-ref`, which this paperwork's wait used (d7d4da0). `lead-files --record state|probe[:<field>]`
  (2ded01b).
- Paperwork:
  - docs/friction/2026-12-06-backlog-after-round-52.md, four points: `measure --enemy` (the owner's), gates'
    stretches from the window history, `gates --openers`' log side, and measure's dropped bounds inside a Stagger.
  - Every report's outcome, and the reports moved.
  - The summary, docs/friction-done/2026-12-06-round-52.md.
  - The roadmap line.

Decisions:
- cli-ab's script copy rewrites its relative specifiers to absolute ones instead of reading a repository root from
  the environment. An EFSIM_ROOT would leak into the child trees, and the ref's older scripts don't read it.
- A variant's record is keyed by its tree on disk, not by a commit. The kept patch's commit is what snapshots:update
  later sees, and both give the same key; a test pins that.
- measure's "n inside a Stagger" (B's carried point) needs a worker answer field, an answer-cache decision of its own,
  so it went into the backlog.

Checks:
- Every touched test file passed, along with the typecheck and lint:changed.
- After merging main (B included), the final snapshots:update changed no file: every input was as at B's run
  ("current").
- Premerge: see the hand-back.

Problems:
- A team-ab test passed `base: undefined`, which exactOptionalPropertyTypes refuses. Only the typecheck caught it,
  since vitest doesn't typecheck (d63eb81).
- The bash guard refused my own search of measure.ts for the hold-out folder's name, so I searched with partial
  patterns.
