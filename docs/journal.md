# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 211 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

## 2026-11-28: Trigger-made landings off their logged hits: Arcane's lasers from the data, joined bleed ticks, Combustion ticks from the log

**Goal:** the LOST lines' timing leads (docs/open-problems.md "Logged crits no landing takes", its "Timing leads"):
the replay's unpinned landings off their logged hits by offsets shared by kind (Arcane's ultimate lasers, Liino's
projectiles, Laevatain's and Wulfgard's Combustion ticks, Rossi's bleed ticks). Base main at c29f857.

**Found** (scripts/probes/trigger-offsets/: dump.ts writes every paired unpinned landing of every development log,
offsets.ts by kind, series.ts per firing, tick-gaps.ts a series' logged gaps):
- Arcane's Cluster Strike lasers +1 to +5 frames (108 of 168): the Final Strike path's target_mark (duration 0.1 s,
  triggerInterval 0.033, maxTriggerCnt 1) has waitFirstTriggerInterval false, so its one tick, which makes the laser
  buff, comes at once: lasers at 12, 16, 20, 24 frames (the laser entities at the buff's frames 0, 4, 8, 12, each
  damage at the entity skill's frame 12), as the Finisher path's. The firings with all four logged lasers: 12.0 frames
  to the first on average (9.2–14.0), in every operator's Final Strike but Typhoeus's floating attack 5 in four
  firings (19 frames).
- Rossi's bleed ticks +1 to +3 (63 of 354): the placement joins a tick logged 0.91–0.93 s after a tick logged late in
  a batch to that tick's trigger cast (PlacedHit.joined `span`), and the tick holds read only each cast's start
  (holdinputs.ts loggedTickLandings), so the joined tick had no logged start and the replay's came 1–4 frames late.
- Combustion ticks: each series a constant 2–12 frames off (458b 113.65–117.56 s +9 to +12), its application placed
  off the game's; the logged gaps 0.99 s on average (223 under 1.15 s), the bleed's too.
- Liino's volley: no shared offset; her projectiles' flight isn't in the export, and the logged volleys bunch (four
  hits at one ms, two 3 frames later most often) against the launch frames 24–33.

**Done:**
- Kit: Arcane's cluster_strike lasers at 12, 16, 20, 24 (was 15–27).
- holdinputs.ts loggedJoinedTicks (TickEvents.joined, heldTicks): a joined tick's start brings a tick forward by
  JOINED_EARLY_FRAMES (4, the log's flush grain) at most and holds one within half an interval. Paired bleed ticks at
  their logged frame 274 → 351 of 356.
- Replay assumption `status-ticks` (`own` default, `logged`; holdinputs.ts heldStatusTicks, loggedStatusTicks): the
  Combustion ticks held to their applier's logged ticks, the end moved as far: 15 → 211 of 224 (Laevatain) and 7 → 116
  of 121 (Wulfgard) at their logged frame. buffreplay.ts wires both (a commit of its own, naming the same-ms agent).
- tests/trigger-offsets.test.ts.

**Measured** (`measure --base c29f857 --split files`, `--variant status-ticks=logged`; `npm run snapshots:update`):
the scoreboard's rows the same (development plain 84.7%, mismatch 4.5%, |damage error| 1.2%; hold-outs 82.8%, 5.1%,
5.9%; earlier pending 85.6%; several targets 69.0 → 69.1%); Arcane plain 87.7 → 87.6%, Rossi 79.4 → 79.3%. Better:
3aa6 420 → 423, 5082, 7910, a7a7, 4a64, 9c6e, 7b54; worse, explained: 489c 749 → 746, 79cc 407 → 405, 8915, af7b, c83c,
f978, 012a, d774 by one or two plain: laser firings inside a time stop (the replay holds them 16 frames, the game 19–22;
the old 3-frame lead hid part of it) and Typhoeus's floating Final Strike (19 frames to the first laser); 489c also
through the hidden holds placed from the bleed's clock (`node scripts/cli-ab.ts HEAD --holds 489c`). Hold-outs 3
better, 1 worse (aggregates). The kit part alone: development 2 better, 6 worse; hold-outs 2 better, 1 worse.
`status-ticks` `logged` on top: development 3 better, 1 worse, 2 mixed, hold-outs 1 better, 2 worse: not the default.
team-ab against c29f857 (the lasers move simulated fights): the owner's team (Estella, Si, Akekuri, Arcane) sustained
DPS +0.00% (full energy) / −0.00% (zero), Typhoeus's team (Typhoeus, Arcane, Liino, Perlica) −0.01% / −0.01%; Arcane's
share 6.9 → 7.0% / 7.6 → 7.5% in the owner's. `npm run smoke`: only the examples' snapshot (queued before
snapshots:update; passes after it).

**Decisions:** the lasers from the data, though the verdicts move both ways: the firings outside stops decide the
delay, the ones inside a stop are the stop's hold (a lead of its own). The joined ticks capped at the flush grain: with
half an interval, 8f32's 70.85 s tick came 8 frames early, an unlogged hold after, and its Razor Clawmark ended 1 s
early (seven hits lost its DMG Taken, plain 434 → 427). A later volley slot's landing as a tick start was tried and
dropped (the volleys 4–9 frames early). The Combustion reading registered, not the default (mixed verdicts).

**Left:** the Combustion series' applications (why each phase is off), Typhoeus's floating attack 5 lasers, the
lasers' hold in a stop, Arcane's INT lasers 2 frames late against a cast event the log flushes with the first laser
(a tick taken early leaves the event a combo press), Liino's projectiles' flight.

## 2026-11-28: Hits logged at one ms: a trigger's hits inside its crit's handling, Rossi's projectile order, Si's record

**Goal:** the lead's two leads from the logged-crits round (docs/open-problems.md "Logged crits no landing takes"):
whether the game resolves the triggers of hits batched at one ms after all their damage (Rossi's Wolven Blood in 2fd9
44.34 s and 4a64 61.13 s), as one engine rule; and what Si's Inksoul record should count (c3c7 62.50, 100.08 s). Base
main at c29f857.

**Found** (scripts/probes/same-ms/: batches.ts, every log's ms batches and the layers each value implies; wolves.ts;
inksoul.ts):
- Not "after the batch": the log's listing is one state for every hit of a ms (the batch's start), but the values
  step. Every Wolven Ambrage batch the values read (2fd9 43.68 / 44.34, 4a64 61.13, 4e5e 13.31 / 13.41 s) has each
  Seething Blood extra read its own projectile's layers, and the next projectile both crits' layers more: the extra
  lands inside the crit's handling (its DamageAction at frame 0 of the buff the handler creates), before the
  weapon's and the gear set's triggers on that crit. Scheduled, the extras had landed after all four projectiles.
- The projectiles land 5, 3, 4, 2 (wolf_1–4): {3, 5} at one logged ms and {2, 4} at the next where they split, and
  the layers rise in that order in every batch below the max the values read (8 batches in 7 logs). The data has no
  flight times; the kit had 3, 5, 2, 4.
- A Lift's own damage comes before its applying hit's: in 16 of 16 batches where the Lift crit below the Wolven Blood
  max (Rossi 12, Chen 4), the applying hit reads the layer that crit made; the data's AirborneAction / CrushAction
  come before the skill's DamageAction (the Endministrator's gap K1 said the same of her crystals).
- Si's record: the log's own record fits 54 of 59 single-target bursts within 0.2% (c3c7's three exactly), so its
  window, owners, crits and multipliers are right; the replay's record over-counts by the replay's teammates' buffs:
  Xaihi's P1 amp on Si's hits (its data gate, CheckHp ≥ 100% after the crystal's heal, is the kit's interim "always"),
  Ardelia's Dolly Rush Susceptibility at 48.7–52.3 s, Last Rite's kept attack3 tail.

**Done:** Rossi's kit: Seething Blood's hits `now`, the projectiles' events in landing order; engine assumption
`status-hit-order` (default `first`, landing.ts landHit): a Lift's, Knockdown's or Crush's damage and its triggers
before the applying hit's damage (the Endministrator's battle-skill hit now has talent 1 and not talent 2, as 7e19
shows). Tests in kit-rossi and kit-endministrator (both fail at c29f857).

**Measured** (`measure --base c29f857`, `npm run snapshots:update`): verified plain 78.4 → 78.6%, development 84.7 →
84.9% (mismatch 4.5%, |damage error| 1.2%), hold-out 82.8 → 83.1% (mismatch 5.1%, |damage error| 5.9 → 6.0%),
earlier pending 85.6 → 85.8%; no log worse; 2fd9 328 → 338, 9a80 286 → 292, 3f78 151 → 159, 0c14 587 → 593, d572
1052 → 1058, a9d7 341 → 345. Mixed (plain up, totals a tenth of a point further: 207f, 3f78, 99fb, 7e19, two
hold-outs): the applying hits now plain at their logged values no longer offset the fights' other errors. The kit
part alone (`--variant-patch`): every moved log better, hold-out plain +2; `status-hit-order` alone: the rest. Rossi's
ms-batch hits whose value reads the replay's Wolven Blood count 987 → 1039 of about 1155, Chen's 35 → 39 of 48.

**Held back, not adopted:** the general rule, every trigger's frame-0 hits landed at once (actions.ts runActions,
the parallel timing agent's file): Rossi's logs as with the kit flag, six others' worse
(docs/tried/2026-11-28-trigger-hits-at-once.diff).

**Left:** 2fd9 43.68 s, the replay's Stagger bar 1.25 under the log's (its first projectile breaks it, the log's
second); Xaihi's amp gate, Ardelia's Dolly Rush end and Last Rite's phantom in c3c7.

## 2026-11-28: Factor stretches and element masks

**Goal:** two accuracy leads of the round-24 backlog: the fight-wide factor stretches no fixture holds (`zmdlogs
offsets --all`, last section), and log-only buffs applied to elements their game buff doesn't reach (207f's special
case, enginecheck.ts stageElements).

**Element masks (done).** BuffData's damage modifiers carry element conditions the reader ignored:
CheckDamageTypeMask (damageTypeMask bits 1 << n) and CheckDamageType (damageType n), n as skillCompile.ts reads a
DamageAction's element (0 physical, 2 Heat, 3 Electric, 4 Cryo, 6 Nature). buffData.ts damageModifierElements reads
them into RawBuffFile.damageElements: per modifier the intersection, over the modifiers the union; a modifier whose
CompareFloat fails on a key of the buff's own blackboard that nothing else names is left out (the stage
Electrification's physical modifier, `if_contain_physicdamage` = 1, never set: tests/buffdata-elements.test.ts checks
every such key against every SkillData and BuffData file). logeffects.ts effectElements: a log effect listed without
an element acts on those elements, in the engine check and the plain log check alike; stageElements is gone. 30
listed buff files have element-limited modifiers; in the development logs the element-less ones on physical hits are
Arcane's Solemn Phalanx WILL buffs (funnel_0016 will_atk / will_dmg), two funnels' Arts DMG Taken (0008, 0013) and
the Electrification. Scoreboard (docs/accuracy.md): development mismatch 4.5 → 4.4%, matched 93.1 → 93.2%; hold-out
unchanged (82.8% plain, 5.1% mismatch; one log better by counts); earlier pending 4.4% (3aa6, 4bfc, 4e36 better).
Better: 489c (mismatch 6 → 0), 9a80 (20 → 15). Worse: 4a64 0 → 1, an exposure: ten Rossi hits whose log reading
couldn't be read (unquantified) now read, one of them (17.69 s, a Lift's physical hit, ×1.084) a mismatch; the
replay's prediction is unchanged. No simulated fight moves (only packages/logs reads the field; team-ab against c29f857: both teams the same).

**Stretches (none a stage factor, no stageFactors entry).** At c29f857 six were left in four logs (7b54's, 9c6e's
and 3f78's had gone with the several-targets round). 4e5e ×1.083 was Rossi's crit-unknown ultimate stabs, each
matched by its assumed reading: factorStretches now also reads a hit against its verdict's reading where that isn't a
mismatch. fc63 (three, 89.9–110 s) is `window-reaction`: under `consumed` a Corrosion level 2 the log has no
reaction for; under `applied` a replay-only Arcane Nature burst at 88.53 s keeps her WILL burst buff on past the
log's 93.72 s end (108 of 119 off hits exact without it), where the game's Nature stacks fed Typhoeus's Power Shots.
`applied` measured again as a variant: fc63 mismatch 179 → 95, 9a80 15 → 27; not the default. 1d91 is Arcane's ATK
steps (Liino's layers), 9847 Gilberta's Susceptibility value: both open leads already. docs/open-problems.md
"Fight-wide factor stretches and element-less log buffs"; the counterfactual tally is
scripts/probes/factors/cf-tally.ts.

**Problems:** the test lock's queue (40+ minutes per job behind other agents' premerges) set the pace.

## 2026-11-28: Logged crits no landing takes: the landings take their paired hits' crits

**Goal:** the backlog's accuracy entry "Logged crits no landing takes" (docs/friction/2026-11-28-backlog-after-round-24.md):
round 24's 1027 LOST lines, landings a trigger made 2 or more frames from their logged hit (or at its frame under
another key) that took no logged crit, so the triggers on crits there read the replay's own. Base main at d3efc26.

**Found** (scripts/probes/crits/lost-crits.ts at d3efc26): 529 trigger-made landings, 484 status landings, 9 a
cast's, 5 pinned; 445 of them 2–4 frames off, 100 within a frame under another key or among twins that disagree. Only
88 fed a trigger on crits of the team, all Rossi's (Wolven Blood and the gear set's on-crit: her bleed ticks, their
Seething Blood extras, her Combustion ticks). 51 were Si's Inksoul burst, Fixed DMG that never crits (60 of 60 logged
false). The offsets are shared by kind (Rossi's bleed ticks +2 frames in 25 of 54, Liino's projectiles, Combustion
ticks, Arcane's lasers): timing leads, handed back, not fixed here.

**Done:**
- Engine TimelineScenario.pairedCrits (landing.ts loggedCritAt, before the nearest-frame lookup): a landing of an
  operator's skill and hit id (a status landing: its element) at exactly its frame, a kit landing also by its place
  among its unpinned twins there (twinsBefore), takes its paired hit's crit; several status pairs at one key that
  disagree give none. Only the log check's replay sets it.
- buffreplay.ts: once the casts are settled, the run's pairing (pairKitLandings, the status pairing now a function
  of a run: pairStatuses) gives the crits (critPairs: no Fixed DMG; a status key only where every unpinned landing
  there is paired), and the replay is made again with them; the bound run takes them too; BuffReplay.pairedCrits.
- lostfacts.ts: Fixed DMG is no LOST crit; a status landing's paired crit is taken. tests/paired-crits.test.ts,
  tests/lost-facts.test.ts.

**Measured** (`measure --base d3efc26`; `npm run snapshots:update`): LOST crits 1027 → 6 (none heard by a trigger on
crits); verified plain 78.4%, development plain 84.5 → 84.7%, mismatch 4.5%, |damage error| 1.2%; hold-outs plain
82.6 → 82.8%, mismatch 5.1%, |damage error| 5.9%; earlier pending plain 85.4 → 85.5%; the negative control within
its bound. Better: 8f32 409 → 434 plain, d572 1044 → 1052, 0c14 579 → 587, 489c 746 → 749, 9a80 280 → 286. Worse,
explained (docs/open-problems.md "Logged crits no landing takes"): 2fd9 330 → 328 and 4a64's totals 0.9 → 1.1% (a
ms batch's last landing reads the Wolven Blood layers its own batch's crits made, which the log's listing has none
of the batch read); c3c7 2.2 → 2.4% and 9555 2.7 → 2.8% (Si's Inksoul record now counts Last Rite's logged crits:
one record closer to the log, two further, so the record over-counted before). Pairing first or only where the
nearest-frame lookup gives none: the same verdicts (`--variant-patch`). `npm run smoke` passed; team-ab against
d3efc26: every team's own fight the same (the engine field is the replay's only).

**Decisions:** one general rule (the check's pairing, as a pinned landing takes its ref's), not a wider frame
tolerance; the key exact on the frame (the rerun lands the same landings there), with the twins' place so a batch of
Seething Blood extras or returning lances takes its crits one each; not behind an assumption (it gives the log's own
fact to the landing the check already reads it against).

**Left:** the 6 (Arcane's pinned attack4 twins in 4a64, b6aa, c83c; af7b 70.03 s); a ms batch's triggers against its
listing; Si's Inksoul record in c3c7 (62.50, 100.08 s); the landings' shared offsets as timing leads.

## 2026-11-28: Casts made before their cooldown: a combo placed twice, the short gaps grouped

**Goal:** the 26 COOLDOWN lines of `zmdlogs decisions --all` (replayrun.ts cooldownEarly): group them by cause, fix
the double placements as one general rule, decide what the logs say about the short gaps (docs/open-problems.md
"Casts made before their cooldown", new).

**Found:**
- 4 were one combo placed twice: Arclight's combo hits 2–3 (4bfc ×3) and Lifeng's hit_2 (d4fb 145.02 s) opened a
  second combo once a basic attack placed inside the combo (from a hit batched beside them) had superseded the first.
- 3 are Purrchena's second combo and ultimate events, 3–4 s after the first, at her giftbox's and Prezzies' first
  landings (99fb, 04d4); 4 are Wulfgard P5's combo inside his own ultimate, then a second 1.5–2.5 s later (read as a
  press before or at the ultimate whose cooldown the P5 reset clears; 8056 111.05 s: the event 0.72 s before the
  ultimate); one is Zhuang Fangyi's plain combo after her Empyrean (4bfc 98.23 s: the data's swap inherits the
  cooldown one way only, `inheritOriginSkillCdProgress`); one is 9c6e's Typhoeus array ticks past the kit's 18.
- 13 short gaps: five within the press's grain, Rossi's variants, and seven of 0.6–1.9 s (Arcane ×2, Endministrator
  ×2, Avywenna, Estella, Chen). Six of the seven have their first cast made inside another operator's stop or
  slow-down, against 27 of 107 pairs at a slack of 0.5–2 s (scripts/probes/cooldowns/combo-slack.ts). Every
  SetSkillCdAtOnce and attribute 47/93 source in the data is a kit's already, an orphan, or doesn't fit; the tables
  aren't shorter for everyone (each operator's smallest slacks +0.3–0.9 s); Si's Patronage on another slot fits
  neither 3f78 nor 0c14. Two foods cut combo cooldowns (×0.82, ×0.74), and no log records food.

**Done:** logcasts.ts placeWith `cooling`: a combo's landings within its cooldown (the data's at the build's level,
the panel's combo scalar; logcasts.ts cooldownMs) join its last cast while that cast has landings of the key to come,
unless a combo press of the operator's is logged since its last landing (PlacedJoin `cooldown`);
tests/placement-cooldowns.test.ts. COOLDOWN lines 26 → 22.

**Measured** (`measure` against d3efc26): verified, development, hold-out and several targets unchanged; earlier
pending plain 85.4 → 85.5% (d4fb 871 → 879, Chen's ultimate's Link after Lifeng's combo; 4bfc 876 → 874, a hidden
hold placed anew), as snapshots:update has the scoreboard.

**Dropped:** the same join past the cast's last slot (9c6e's ticks): docs/tried/2026-11-28-cooling-series.diff, 9a80
−12 plain (Si's next combo's slashes joined: the placement doesn't run her Patronage's cut). Purrchena's second events
taken for her entities' and not made: docs/tried/2026-11-28-entity-events.diff, 99fb 190 → 160 plain (the second
ultimate's buffs are what the log lists on her teammates; Arcane's tick events also stopped moving her Doubles
Susceptibility).

**Problems:** the lock queue beside another agent's probes (4–6 min per measure); three scratch probes for a
baseline no view gives (friction report docs/friction/2026-11-28-cooldowns.md).

## 2026-11-28: Improvement round 24: cooldowns and windows as records, the facts a moved landing loses, measuring in words

**Goal:** the five open friction reports and round 23's backlog (docs/friction-done/2026-11-28-round-24.md), tools
only: no verdict moves.

**Done** (round summary for the details):
- Cooldowns and windows as records: COOLDOWN decision lines (replayrun.ts cooldownEarly, MadeCast.early), `zmdlogs
  replay <fixture> --windows <operator>` (ReplayOptions.trace `window:<operator>`, windowsview.ts), `efsim kit`'s costs
  per skill. 3f78 19.30 s reads off one view: Arcane's window kept shut by her cooldown at 19.17 s, the press 0.83 s
  early.
- The facts a moved landing loses: LOST lines (lostfacts.ts; `decisions`, `replay`'s header, measure's decision counts).
- What a pass or a clock read: `zmdlogs casts --passes`, `casts --event-lags --against-holds`.
- Words: measure's variant section against the reference (headed, indented, a note where the variant undoes the tree's
  change), lead-status's negations, `holds --why`'s stacking type, `kit-census`'s layered buffs.
- Reach: split-module `--reexport`, `zmdlogs which` over the scripts' --help, `runstate --where`, a measure of at most
  three named logs outside the lock, fixtures/.ignore and tests/snapshots/.ignore.
- Conventions: open-problems' head (the state that differs; a wording test on a live lead says so), placeWith's
  stages written down, lead-files by family, data.md's question rows.
- Paperwork: docs/friction/2026-11-28-backlog-after-round-24.md (points 1–4, two new accuracy entries, round 23's
  point 1 parked), the reports and round 23's backlog in docs/friction-done/ with their outcomes.

**Checked:** `node scripts/identity.ts --base 36d6843` at 0a1efea: the data and every log's replay record the same (0
of 65 development, 0 of 13 hold-outs); no engine or data file changed (no team-ab); snapshots:update and premerge as
the round summary says.

**Decisions:** COOLDOWN and LOST as records of the replay read off its own state (no engine change, no new snapshot
key); LOST lines only with the fixture (as BATCH), so `decisions --assume` and measure see a rule that drops them; the
window view from a trace of the state (comboWindow, comboTrigger, readyAt) rather than an engine statistic, which would
catch the sourceless events the cooldown keeps out too (backlog point 3); the measure "bug" reproduced as wording, not
a wrong comparison.

**Problems:** ripgrep 14.1 with several roots ignored the root .ignore for the later roots in most runs (the hold-out
logs listed by `rg --files tests fixtures`; counted only): fixed with per-directory .ignore files and a test. The
opener-landed-at-press diff no longer applies on HEAD, so the LOST lines weren't run on the report's own episode.

## 2026-11-28: The clock through overlapping combo slow-downs; layered buffs on their own timers as clocks

**Goal:** two leads: Typhoeus's clock through overlapping combo slow-downs runs late against her landings (fc63: her
conversion's frame-35 trigger at 59.33 s against her arrow at 58.65 s; five battle skills INSIDE her combo's window 0),
across every development log; 458b's Thermite Cutter team ATK layers ending 0.3 s before the log's at 111 s. Base main
at 400bb44, merged with 88d79bb.

**Found:**
- **Combos pressed together each run on their caster's clock.** A combo's landings all come after the overlapping
  slow-downs, so a start placed from them can't tell a hold; the cast event can: it is stamped on the world's clock (a
  plain combo's event +0.5 s in log time, +0.05 s in world time). Over 132 development combos whose first landing comes
  across another operator's combo slow-down (scripts/probes/combo-hold/overlap-events.ts), the event's world lag from
  the start the landing gives unheld is 0.00 s median (99 within 0.1 s), from the start held by those slow-downs
  +0.25 s (20 within 0.1 s). Held only past her own slow-down's end measured worse (Typhoeus's 0eef, bdf2, fc63 9.26 s
  0.2–0.5 s off). Camille's battle-skill explosion lands where 4e5e logs it (8.33, 56.17 s) only unheld. A slow-down
  starting after hers ended holds her (landing pairs; three events, mixed).
- **458b's layers:** not a hold at a break: a layered kit buff was no clock of the hidden holds (holds.ts NOT_A_CLOCK
  `maxStacks`), though Thermite Cutter's layers (BuffData stackingType 11) have their own timers and the log lists each
  apart from its application.

**Done:**
- Engine assumption `combo-overlap` (default `own`; `lowest` the old rule): timeline/clock.ts slowDown, at a combo
  slow-down's start an operator whose own combo slow-down runs loses no frames to it (slow-downs carry `combo`; a cast
  started inside a running slow-down was already not held by its rest). tests/combo-overlap.test.ts. fc63: the
  conversion on time, INSIDE at 37.67 and 59.03 s gone, 81.83 s 11 → 2 frames, 11.37 s 22 → 6.
- holds.ts notAClock: a layered buff whose game buff is stackingType 11 is a clock (runBounds, heldToLoggedEnds), each
  layer paired with the run nearest its application (nearestRun). 458b: every 111 s hit plain.

**Measured** (against bf6a399 for the layers, against `lowest` for the engine rule): the layers development plain 84.3
→ 84.5%, earlier 85.0 → 85.4%, hold-outs unchanged, 9c6e −4 (a Corrosion step at 76.46 s the moved holds put off);
with stackingType 2 too, 7910 lost 120 plain (its gear-set runs outlast their layers' timers): left out. The engine
rule: verified 4e5e −1 (its 31.07 s explosion 0.4 s early either way, now across a buff's start), db87 236 → 230 (its
Corrosion steps after three combos at 22.0–22.3 s ask 0.15 s more world hold than placed: the world's per-episode
excess), one hold-out +4 plain.

**Scoreboard** (`npm run snapshots:update`, against 88d79bb): verified plain 78.5 → 78.4%; development plain 84.3 →
84.5%, mismatch 4.6 → 4.5%, |damage error| 1.2%; hold-outs plain 82.6%, mismatch 5.1%, |damage error| 5.9%; earlier
pending plain 85.0 → 85.4%; several targets plain 69.4 → 69.0%. `npm run smoke`: the six example snapshots moved
(regenerated); team-ab against 400bb44 (32 seeds): the owner's team sustained DPS +0.41% full energy (54,023 →
54,247), +0.53% zero (52,889 → 53,168); Typhoeus's team −0.03% both (58,428 → 58,411; 56,844 → 56,825), all within
one sd.

**Decisions:** `own` the default: the events decide it across 132 combos and the placement already reads combos this
way; the verdicts barely move because the replay pins its casts to the log. stackingType 2 layers stay out of the
clocks (measured).

**Found late (premerge):** tests/status-pairing-check.test.ts's a7a7 case: Wulfgard's Heat burst (inflicted at
36.43 s in his combo) needs him held 0.23 s by Arcane's combo slow-down running past his own, so under `own` it comes
at 37.43 s, which the log doesn't show. Registered `own-stop` (held only past her own slow-down's end, as an ultimate's
stop spares its caster): a7a7 +1 plain, nothing else moved; fc63 59.03 s INSIDE again under it, and the events favour
`own` by 5 of 132, so `own` stays; the test pins `lowest`, the reading its case was found under.

**Left:** `own` against `own-stop` (both cases hang on an Arcane combo's placed stop); a combo pressed after hers ended but before her landing (three rows); the world's per-episode excess (db87
22 s, the hidden holds); fc63's Typhoeus combo events 0.6–2.4 s before her placed starts (a placement question);
11.37 s's 6 frames.

## 2026-11-28: Combo windows: the opener logged inside a combo's own slow-down opens the press's window

**Goal:** the combo-windows lead's 12 INSIDE lines whose window opener the log has inside the combo's own slow-down
(docs/open-problems.md "Combo windows"), then 3f78 19.30 s (Arcane's combo 17.17 s after her last, 18 s cooldown).
Base main at 400bb44; files: packages/logs/src/replayrun.ts and buffreplay.ts (shared with the clocks agent, one
commit each), decisionsview.ts, views.ts, scripts/probes/placement/.

**Found:**
- The opener's ms inside the combo's stop is the log's flush, not its landing: 7 of the 12 share a ms with the combo's
  own cast event or first hit; Estella's battle skill, its event its placed start ±0.07 s in 19 of 24 casts
  (`casts --event-lags --operator Estella --verbose`), is 0.40–0.81 s off it in exactly the four whose projectile
  opens a combo here (4e5e 27.99, c4f3 40.79 and 117.22, 8f32 82.24 s); 8f32: her event at 81.85 s puts the
  projectile before Rossi's 82.90 s press, the log has it at 83.34 s with his combo's first hit. The combo's own hit
  pins its press (13 frames before it), so the press-at-the-opener reading is out. 8056 112.70 s's opener is
  Wulfgard's ultimate's Combustion at its frame 45 (113.27 s), not his later combo.
- 3f78: no reduction in Arcane's kit, gear or stage (540 frames from the data's level 12; 8915's 12 s cooldown is
  its stage's, c779's short gap Si's ultimate on slot 0, Arcane there); her cast events 16.93 s apart.
  scripts/probes/placement/combo-cooldowns.ts: 22 replayed combos made before the replay's own cooldown, 10 double
  placements (0.3–7 s apart) and 12 early by 0.07–2.4 s across 11 operators: a shared cause, open.

**Done:** replayrun.ts openerAhead (makeCast's first step): a combo whose window is shut at its frame takes the
window the state run on without it opens within its own stop (skillStops from frame 0), its count and source; the
landings stay. OPENER decision lines (`zmdlogs decisions`, `replay`). tests/opener-ahead.test.ts (fails at 400bb44,
verify-at); tests/burst-applied.test.ts's window-words test reads 3f78's line now.

**Dead end:** re-pinning the openers at the press (docs/tried/2026-11-28-opener-landed-at-press.diff): hold-outs
plain 82.6 → 80.9%, 9a80 −27 plain. A moved landing loses the logged facts the engine keys to its frame (a reaction's
logged crit within a frame: 4e5e's Cryst reaction), and Arcane's own ultimate hits moved before her combo lost its
cast-time effects the log shows them with.

**Measured** (`measure --base 400bb44`): no log's verdicts moved, the negative control within its bound. `zmdlogs
decisions --all`: the development logs' INSIDE lines held by a combo window 13 → 1 (3f78 19.30 s), OPENER 29 in 20
logs (17 more combos whose window the replay had opened at the press with count 1 and no source). Scoreboard (`npm
run snapshots:update`: no snapshot changed): development plain 84.3%, mismatch 4.6%, |damage error| 1.2%; hold-outs
plain 82.6%, mismatch 5.1%, |damage error| 5.9%; earlier pending plain 85.0%, |damage error| 1.2%. Log-side only: no
simulated fight moves, so no team-ab.

**Decisions:** the window's facts, not the landings: the brief said only the flag and the window at the cast were at
stake, and the measure agrees (nothing else moved). Not behind an assumption: it changes no verdict, and the press
can't come before its window. The phantom window the opener opens again after the cast stays as before.

**Left:** the 12 early combos (a COOLDOWN decision line would show them; the friction report suggests it); fc63's
battle skills INSIDE her combo's window 0.

## 2026-11-28: Placement paths: a value rule on multiplier bounds, slots cut to a path, hitless ultimate stops

**Goal:** the three placement entries round 23 added to the backlog's accuracy list
(docs/friction/2026-11-28-backlog-after-round-23.md): a cast's slots cut to its path, a value rule on a
consumed-scaled multiplier's bounds (8f32 38.50 s), the unplaced ultimate events' stops at the cast assembly's
reading (458b 84.37 s); then 9c6e's 78.88 s array tick pair. Base main at 967d460; files: packages/logs/src/
logcasts.ts, castassembly.ts, placementwords.ts, the new ultimateevent.ts.

**Done:**
- **A landing kept on its cast by value** (logcasts.ts keptByValue, Group.bounds from multiplierBounds, PlacedJoin
  `value`): a landing a newer cast of its operator's would take off its open cast (`superseded`) stays on it where
  its value, against the cast's last landing with crits taken out, fits the next slot's multiplier within
  VALUE_TOLERANCE and lies outside every slot of the group the key's choice would open (widened by the same). The
  choice is now worked out lazily before the join (openChoice). 8f32 36.11 s: Rossi's combo 2 hit_2 (×0.60, as hit 1)
  against a combo 3 perfect strike (×3.45–11.73): kept, so the 38.50 s perfect strike opens the combo 3, its Lift at
  38.50 s, and the Endministrator's crystal shatter is made.
- **A cast's slots cut to its first landing's path** (pathSlots, onPathFrom): after the first landing, a slot on the
  same path before its end, or on a path a jump on it (at or past the first landing) goes to; the slots before it
  stay as they are (PlacedHit.index counts in the whole list). The world time from the first landing is measured
  against its own slot (`head`), not slot 0, for a jumped first landing; realignByValue assigns one path's slots only.
  8f32 2.02 / 10.02 s: Alesh's 10.02 s hook and slam had joined her 1.29 s combo 7.4 s late as its Rare Fin slots;
  now a combo of their own, and the 2.02 s cast the Rare Fin path by value.
- **A hitless ultimate's unplaced event stop** (unplacedCastStops): from ultimateEventRead's start against the placed
  casts' stops (458b: Akekuri's from 82.53 s, not 84.37 s). ultimateEventRead moved to ultimateevent.ts (a move:
  logcasts.ts can't import castassembly.ts, which imports it); castassembly.ts re-exports it.
- **The second pass's stops with the ultimate merge** (passStops, ultimateMerge): the first pass's stops were built
  without Placement.merge, so 9c6e's Liino ultimate (cast at 67.85 s) placed again from her song's 78.88 s beat made a
  stop 76.30–78.87 s, a frame before the Barrage Array's first tick pair: `byTime` saw a stop's end that could batch
  it. Now one cast: the pair a twin by time, the array's ticks in turn.

**Measured** (`measure --at HEAD --base`, one commit at a time): the value rule 8f32 plain 395 → 405, damage +2.1 →
−0.2%; the ultimate stops no verdict moved (4bfc's 144.37 s volley pair placed elsewhere); the path cut 8f32 405 → 409,
one hold-out mixed (+1 plain, −1 assumed, its mean per-hit error closer); the merge 4bfc 870 → 876, damage −0.6 →
+0.1%, 9c6e other (combo kind +7.6 → +7.0%, Typhoeus −12.2 → −12.3%, damage −11.1% both). Nothing worse.

**Scoreboard** (`npm run snapshots:update`): verified unchanged; development plain 84.2 → 84.3%, mismatch 4.6%,
|damage error| 1.3 → 1.2%; hold-outs plain 82.5 → 82.6%, mismatch 5.1%, |damage error| 5.9%; earlier pending plain
84.9 → 85.0%, |damage error| 1.2%; several targets unchanged but 9c6e's totals. Log-side only (packages/logs): no
simulated fight moves, so no team-ab.

**Decisions:** the value rule asks the choice the placement would make (not every other group), since a new cast of
the cast's own skill fits the same value; it only overrides `superseded`, not `pressed`, the channel end or `used`.
The path cut stays a prefix of the slot list, so the slot indices realign and the replay read stay valid. The pass
merge is the final placement's own rule applied to the stops pass 2 reads; castTimeStops' other callers (the cast
assembly's stop list) keep their list unmerged (not measured: their merge would move the replay's stops).

**Left:** 458b's 111 s layer ends 0.3 s early (world holds 88.7–111.5 s: not the ultimate's stop); the Decisive
Assault's frame (open, a fit only).

## 2026-11-28: Combo windows: Typhoeus's Signs at a burst's application; openers logged inside a combo's slow-down

**Goal:** the backlog's accuracy entry "INSIDE flags that are a shut combo window" (docs/friction/2026-11-28-backlog-after-round-23.md):
the development logs' 18 INSIDE lines held by the cast's combo window, by cause; fix what the data decides.

**Found** (docs/open-problems.md "Combo windows"):
- **Typhoeus, 5 lines** (0eef 6.77, bdf2 11.00, 1d91 8.63, d9e5 11.17, af7b 68.97 s): each floating combo pressed after a
  Power Shot's arrow (or Arcane's Nature infliction, af7b) and before its burst's damage, where the replay's 8th Sign
  came. Her talent's listener (passitive_enemy_listennaturalspellbrust) runs on abilityEvent 9, a buff added to the
  enemy, with the Nature-burst tag that buff_common_natural_natural_triggered and her Power Shot's own burst buff
  carry: the Sign comes at the burst's application, one triggerInterval (1 s, or 0.35 s for her shot) before its damage.
- **12 lines: the opener logged inside the combo's own slow-down** (2–17 frames into 18–25 frames at 0.01: 0.05–1.6
  frames of the world's time), mostly at a ms the combo's own first hit or cast event shares. The kit triggers are
  right; it is the pinned landing's ms (a placement lead, handed back).
- **3f78 19.30 s** (Arcane): her combo 17.17 s after the last against an 18 s cooldown; Gilberta's ultimate's
  infliction came while it ran. Unexplained (a reduction the kit lacks, or either combo's placement).

**Done:**
- Engine: StatusEvent `burstApplied` (landing.ts delayBursts at each burst's infliction, landHit at a burst hit's
  landing, a delayed one's before its damage; not recorded) and StatusOn burst `applied` (events.ts, the kit schema);
  Typhoeus's three Sign triggers read it. tests/burst-applied.test.ts (fails at the base: verify-at).
- Her Sign conversion moved from a delayed cast trigger (frame 35) onto her combo's first arrow (launched at frame 35):
  with the Sign at the application, fc63's conversion (her clock through Gilberta's and Arcane's combo slow-downs put it
  at 59.33 s, the logged arrow at 58.65 s) removed the Sign of Arcane's 58.77 s burst, and her 4th Power Shot at
  89.23 s became a plain shot the log contradicts. A simulated fight's frame 35 is the same.
- timing.ts startGateWords: a shut window's last opening, the skill's last cast, its latest recorded trigger and the
  cooldown that kept it shut, and a start inside the combo's own slow-down (views only).

**Measured** (`measure --at HEAD --base 1c11c35`, the views commit): no log's verdicts moved (the replay makes the
casts as logged; only the flags and the windows' facts at the casts moved); the first version, without the conversion
move, had fc63 "better" (3.2 → 0.9%) by losing that Power Shot, the reason for the move. `typhoeus-sign-cooldown`
`shared` against the default still loses 1d91's Sign (plain 354 → 352), at the applications' times now (10.83 and
10.93 s): `by-source` stays. Final measure against main at f031780 and `npm run snapshots:update`: see the
scoreboard. `npm run smoke`: only the Typhoeus zero-energy example moved (its snapshot, regenerated).

**Team numbers** (team-ab against 967d460, 32 seeds): the owner's team unchanged (its fight the same); Typhoeus's team
sustained DPS +2.60% full energy (56,949 → 58,428, sd 1,942–2,096), +3.03% zero (55,172 → 56,844, sd 2,669–3,039),
within about one sd: her combo windows open 10 frames earlier after her own shots, 30 after a teammate's infliction.

**Decisions:** not behind an assumption: the data names the event (abilityEvent 9, the tag on both burst buffs) and
five presses fit only it. The 12 slow-down cases left to the placement (their files); the INSIDE flag still counts
them (the friction report suggests a kind of its own).

**Left:** the 12 openers' placement; 3f78's cooldown; fc63's battle skills INSIDE her combo's window 0 (her clock
through overlapping combo slow-downs runs late against her pinned landings, as the conversion did).
