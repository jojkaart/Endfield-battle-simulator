# Engine assumptions: the evidence

Part of the [design](../design.md): the evidence behind each reading of the engine's own open assumptions
(packages/engine/src/assumptions.ts, the simulation's; packages/engine/src/replay-assumptions.ts, the log replay's).
The registry keeps each assumption's question and one sentence per reading; what was measured, on which logs and
when, is here, by id and reading. `efsim assumptions` prints both. The game-data cache doesn't key on this file, so
a measure's numbers or a view's name changed here rebuild nothing (backlog after round 18, point 2).

The form, which `efsim assumptions` reads (packages/cli/src/commands/assumptions.ts assumptionNotes) and
tests/engine-assumptions.test.ts holds to the registry: a `## <id>` heading per assumption; a paragraph of the
question's evidence, if any; then an item per reading that has some (a dash, the reading's id in backticks, a colon
and the evidence), its continuation lines indented two spaces. Every heading names an engine assumption and every
item one of its readings. A reading's evidence goes here, its one sentence in the registry: a change of prose here
needs no team-ab identity run and no cache rebuild.

In short, for a new reading (round 23, the combo-hold report point 4: both rules failed a test round each):

- one item per reading, `` - `<reading>`: <evidence> ``, never several readings in one item (`` - `4f`, `5f`: … ``
  is "a line after its readings that isn't one"); readings that share their evidence each get an item that says so;
- the paragraph of the question's evidence comes before the first item, never after one;
- the registry's sentence for a reading (packages/engine/src/assumptions.ts, replay-assumptions.ts) is at most 320
  characters (tests/engine-assumptions.test.ts); the measures, logs and dates go here;
- a note after the readings (a closing remark, a list of your own) is a line after its readings that isn't one: put
  it in the question's paragraph, or inside the reading it is about, indented two spaces (round 25, the stage-SP
  report point 6: a list item after `sp-start`'s readings failed a 66-minute premerge);
- a simulation reading whose fact the log check also reads from the listing (a tick's snapshot, a zone) is read by
  the check too, and the registry entry names those functions in `checkReaders` (`<file> <function>`):
  tests/assumption-readers.test.ts holds every check-side read of a simulation reading to that list and back, and
  `efsim assumptions <id> --readers` prints every reader of a reading, both sides (round 33, the round-35-order
  report point 1: combustion-snapshot `last-tick` ran ten days in the engine while the check read the application's
  buffs);
- a simulation reading the log check must never read (its placement, replay, holds, check and totals: a change of
  its default moves no log) is `simulationOnly: true` in the registry, never only a sentence here:
  tests/assumption-readers.test.ts traces a log's whole check (6339, e82d; 9090 and 4d60 in tests/slow/) and fails
  on a read of one, with its site (round 56, the round-55-combo-order report point 2: the replay read combo-queue
  through timing.ts earliestStart → windowsAhead while this file said it never did);
- a timer reading (a pause, a delay, a window's length) takes `numeric: {unit, min, max, what}` in the registry:
  any `<number><unit>` in that range is then a reading (`--assume teammate-pause=5.2s`, a measure's `--variant`),
  checked by assumptions.ts isReading, and its reader takes the number with readingFrames on the reading
  engineReading gave it, so a grid over its value needs no registry edit; the named readings stay the documented
  ones, with their items here (round 68, the round-67-teammates report point 1: a fit's 91 variants were
  uncommitted registry patches);
- before relying on a reading's "measured" claim after another change landed, `npm run measure --
  --variants-read-by <logs>` measures every other reading of what those logs read, against the plain tree (round 33,
  the round-35-several-targets report point 1: vesperwings-move-cast `battle` kept by a claim a later commit broke).

Check this file in seconds, before a premerge: `npm run lint:changed` runs the form's tests whenever this file
changed (scripts/registry-checks.ts REGISTRY_CHECKS: tests/engine-assumptions.test.ts and `efsim assumptions`' view in
tests/kit-view.test.ts), or `npx vitest run tests/engine-assumptions.test.ts tests/kit-view.test.ts`.

Kit assumptions (a kit file's `assumptions` entry) keep their evidence in the kit file and their index in the
[last section](#kit-assumptions), after the engine's: a `## <id>` heading always names an engine assumption, and the
form's entries end at that level-1 heading (round 56, the round-54-tools report point 1).

## control-immunity

An immune enemy's clock runs on; only the freezing operator's own debuffs on it are held (timeline/clock.ts
controlImmune, actions.ts runTriggers).

## buff-in-stop

- `held`: (Laevatain's Twilight, created at her ultimate's frame 0, lasts 15 s after her own stop: every closed
  Twilight window in the logs ends later than 15 s from the press allows; Typhoeus's Hail of Arrows window created
  inside Gilberta's and Arcane's stops, d9e59d0fb737) (2026-11-18)
- `ultimates`: measured 2026-11-18 against held: development plain 50.0 → 49.8%, hold-out 66.1 → 65.9%, 11 development
  logs worse, 3 better

## own-slowdown

Round 30 (2026-12-01): Rossi's Moment of Blazing Shadow crit buff (buff_chr_0028_wulfa_combo_criticalrate, no log lists
it) read from her crit hits' damage (×(C ± 0.5) / C off the replay's side), 32 windows in 13 development logs, against
the replay's stops (scripts/probes/rossi/combo-crit-holds.ts); the listed buffs' runs against their holders' own
slow-downs (scripts/probes/buffs/own-slowdowns.ts: barely tell the readings apart, the hidden holds absorb 0.4 s); the
hold placement's agreement over the 85 development logs (dropped bounds and their asks per reading).

- `created`: 1 of the 32 windows fits no hidden hold (8f32 85.30 s, off by 8 s: a refresh the replay makes); the hold
  placement drops 355 bounds (asks 167.6 s; `holds` 357, 169.2 s), 3.6 s more hold over 85 logs. Measured at 9bb6a2f
  against `holds`: development plain 83.2 → 83.1%, mean |damage error| 1.8 → 1.7% (802e −10.0 → −0.1%; 4d60, 7910,
  9a80 better; c703 661 → 642 and 9555 273 → 252 plain, both a hold unit moved where the clocks place it more widely,
  c627 −6); hold-outs plain 73.3 → 73.5%, mismatch 11.9 → 11.4%, mean |damage error| 7.4 → 7.0% (1 better, 2 worse);
  earlier pending 86.5 → 86.3%
- `holds`: 6 of the 32 windows end before the replay's expiry with no hidden hold at all (2fd9 29.18, 489c 99.90,
  99fb 31.93, d572 92.30 and 146.40 s, 1b17 72.09 s: her crit hits ×0.750 there)
- `spares`: the 32 windows as `created` (her combo_2 slow-downs inside them change none); the listed own buffs ask
  more hold (median 0.10 → 0.63 s over 279 runs with their owner's slow-downs inside), the placement drops 359 bounds
  (asks 183.3 s) with 23 s more hold, and the extra holds move other clocks (c703's Combustion ticks 0.1–0.37 s late,
  00ae's Gilberta Susceptibility at another Vulnerable count): development plain 83.2 → 82.7% (00ae 705 → 599),
  hold-outs mean |damage error| 7.4 → 6.8%, mismatch 11.5% (6 better, 6 worse)

## status-in-stop

- `held`: one world clock (2026-11-23, measured against runs with Liino's combo placed from its stop's end:
  development plain 60.0 → 60.1%, hold-out 70.0 → 70.1% (5 better, 0 worse); 9090afbacec9 +9 plain (Perlica's
  Electrification applied inside Liino's combo slow-down, listed to 16 s), fc63a2001251 +4, 3f78ceb15bc3 −2)
  **A Corrosion that two overlapping stops hold** stands still through both, its growth as its end (round 101,
  2026-12-23; until then the second, beginning before the first was over, held its end alone). The reasons, in this
  order:
  - the data: the growth and the end are one buff's one timer (buff_common_natural_natural_corrupt_do, its growth its
    own triggerInterval of 1 s), so what holds one holds the other;
  - the hold-outs don't get worse (plain 74.7 → 74.8%, mismatch 10.3%; 4 fights better, 1 worse);
  - weakly, four Corrosions of the development logs (of about 100, in 2 fights, the hidden holds left out) on which the
    rules differ: one tells them apart (6a02 85.20 s, 6 → 1 of 23 hits off the log's step), two by 1–2 frames (6a02
    63.77 s, beff 68.83 s), and 6a02 37.67 s fits all 53 hits either way. Weakly, because without the hidden holds the
    log's Corrosion looks younger than the replay's nearly everywhere (open-problems "Corrosion's growth: 2 frames
    late?"), so any rule that holds longer looks closer; and two of the stops there aren't the log's own times
    (`break-hold`'s 14 frames, a combo of Rossi's placed back from its hit).

  The log check's reading of the ramp (packages/logs rampsteps.ts `rampSteps`) adds every hidden hold since the
  application back as if it had held the growth, which is so under this rule only.

  Against it stands the raw total of the development logs: 115 plain hits fewer (85.0 → 84.7%; 112 with the
  several-targets fights), 141 of them 7910's alone, the rest gaining (7 fights up, 2 down). The rule itself loses
  7910's, not another place of its hidden holds: with either rule's holds the old rule has 503 or 500 plain hits, this
  one 362. The Corrosion of 37.20 s is then 2 or 3 frames short of a step (177 or 178 of 180) as the next takes its
  shred over at 49.37 s, and that one's successors carry it on; likely by frames of a hidden hold inside Tangtang's
  combo stop (37.37–38.23 s), through which the old rule lets the growth run on. The fight can't decide: with the holds
  elsewhere in the span the other clocks leave them, either rule wins or loses (all at their earliest, this one has 495;
  from 60% towards their latest on, the old one about 355 too). That the old rule is right would explain those hits as
  well (all from the round's review). Twelve other changes of the rule fitted no better (what a stop holds by who made it, how it overlaps, or its
  kind), nor did a growth some frames late.

## combo-reset

The game keeps one dilation per priority tag (the reset would do nothing under the lowest-scale rule).

- `reaches`: (withResets): 9555de54bb3d at 31.73 s (Xaihi's 27-frame combo slow-down 7 frames after Arcane's start),
  her Imprisonment burst 1.46 s after her cast as with no teammate's combo (81.53 s: 1.48 s; held 1.84 s), and the
  hits after it with her Susceptibility and Gear set bonus as logged; 791020039384 at 4.90 s (Ardelia's), 1d9198480e75
  at 50.30 s (Typhoeus's: Liino's volleys on time, 0.5 s early held) (2026-11-23, measured: development 5 better, 3
  worse, plain 65.7 → 65.8%; hold-outs 1 better, 1 worse)
- `resets`: Arcane's combo holds the world 9 frames, and a combo slow-down running at her frame 9 ends there
  (Corrosion's ramp in 3f78ceb15bc3's and 4a64e58e75ad's openers, Gilberta's, Si's and Arcane's combos: the
  lowest-scale rule holds 0.93 s and 0.91 s where the steps allow 0.73 s and 0.75 s; with the reset 0.72 s and 0.74
  s); one starting after her cast but before her frame 9 runs whole (the engine 2026-11-23, before `reaches`)

## combo-overlap

Two combos pressed together: does the second's slow-down hold the first's caster? The log's cast event is stamped on
the world's clock (a plain combo's event comes about +0.05 s after its start in world time,
`zmdlogs casts --event-lags`), so it dates the press whatever holds the caster. Over 132 development combos whose
first landing comes across another operator's combo slow-down (scripts/probes/combo-hold/overlap-events.ts), the
event's world lag from the start the landing gives unheld is 0.00 s median (99 within 0.1 s), from the start held by
every slow-down between +0.25 s (20 within 0.1 s); the placement's start (logcasts.ts castStart: "a combo isn't held
by another's combo") is that unheld one. A slow-down that starts after hers ended holds her (casts' landing pairs
across one: late by its hold or more); only 3 rows have the event to tell, 2 of them unheld (Laevatain's with
Wulfgard's at her frame 32–33), so that case stays as it was.

- `own`: (2026-11-28) fc63's Typhoeus: her conversion at her combo's frame 35 at 58.65 s, as her arrow (59.33 s held
  by Gilberta's and Arcane's), and three of her five battle skills no longer INSIDE her combo's window (59.03, 37.67
  s; 81.83 s 11 → 2 frames, 11.37 s 22 → 6); Camille's battle-skill explosion in 4e5e at 8.33 and 56.17 s where the
  log has it (held 0.4 s later), db87 24.27 s the same. Measured against `lowest` (the same tree): verified 4e5e −1
  plain (its 31.07 s explosion, 0.4 s early either way, now on the other side of a buff's start), development db87
  plain 236 → 230 (its Corrosion steps after Si's, Camille's and Laevatain's combos at 22.0–22.3 s: the hidden holds
  placed 0.15 s less there, the world's per-episode excess the stop list lacks), earlier a7a7 −1, 99fb's mismatch
  110 → 109, 6339 +1; one hold-out +4 plain (assumed −4)
- `own-stop`: (2026-11-28) the event probe's "held past her own slow-down's end" column: 5 fewer of the 132 within
  0.1 s than `own` (Typhoeus's 0eef 6.77, bdf2 11.00, fc63 9.26 s 0.2–0.5 s off, the other's slow-down running 10–16
  frames past hers); fc63 59.03 s INSIDE again (9 frames: Arcane's combo stop placed 58.27–58.57 s, past her 58.30 s,
  where her battle skill's press at 59.04 s needs her unheld). For it: a7a7's Wulfgard Heat burst (inflicted at 36.43 s
  in his combo, Arcane's combo slow-down 36.57–36.87 s running past his 36.63 s): held 0.23 s it falls into his
  ultimate's stop and lands at 39.20 s, logged at 40.87 s at Arcane's stop's end; under `own` at 37.43 s, which the log
  doesn't show. Both cases hang on an Arcane combo's placed stop (fc63's event at 58.08 s, 0.19 s before its placed
  start). Measured against `own`: a7a7 405 → 406 plain, nothing else moved, hold-outs unchanged
- `lowest`: the engine until 2026-11-28; the replay's casts are placed from the log, so it moved few verdicts

## freeze-ramp

- `statuses`: (clock.ts statusesRunOn): Corrosion's ramp runs on (reading `runs`' logs) and its end too,
  zmdlogs-489c0be3e162's from 13.13 s gone by 49.22 s where Si's Immobilization at 43.6 s held the replay's to 49.47
  s, the Vulnerable run, the ramp, Rossi's bleed and the Combustion ticks there asking about 1 s of hidden hold the
  held end left no room for (plain 488 → 632); Combustion's ticks run on, f978430a083a's at 57.80 and 58.80 s across
  Si's Immobilization at 57.6 s (2026-11-25). Against, weakly: db8711232de9's Corrosion still acts at 55.31 s, 0.58 s
  past this reading's end, in a Stagger whose Combustion ticks come every ~1.5 s (an enemy-clock delay the placement
  can't place there). Electrification and Solidification: no log decides them
- `runs`: (the engine until 2026-11-25): the log's ramp steps across Si's Immobilization in f978430a083a at 57.6 s
  allow at most 0.51 s of hold in its 1.5 s, a7a7a40c97ed at 18.1 s 0.68 s, Tangtang's in 791020039384 at 47.8 s about
  0.7 s of 4 s (2026-11-23)

## combustion-snapshot

The enemy's side is read at each tick either way (timeline/advance.ts, the statusTick step).

- `last-tick`: a tick deals with its owner's side as it was at the tick before (pending/zmdlogs-458b03609665.json,
  Wulfgard's Combustions: 85.70 s ×1.3 only, though Akekuri's ATK came at 84.37 s, then 86.69 s with it; 230.62 s with
  Akekuri's potential ATK the tick before lists, gone from its own listing; 232.58 s without) (2026-11-23). Round 35:
  the check reads the same way where the log lists a buff the replay can't judge (logcheck.ts tickSnapshotSource: the
  listing at the tick before of the same Combustion, with the buffs that ended at that tick's ms). 2495's Combustion
  ticks (Kay's, Liino's Bedazzling Night Debut layers) each read the layers listed at the tick before them while Kay's
  own hits between read their own (59.16 s: a layer gone by her 58.57 s ultimate hit, still in the tick); 0c14 34.09 s
  (Ardelia's potential ATK listed to 32.53 s, gone from the 32.64 s tick's listing, still in the 34.09 s tick, gone from
  the 35.08 s one).

## tick-snapshot

Rossi's bleed (Razor Clawmark, the only kit tick hit with KitHit.atkSnapshot): its ATK from the bleed's application
(effects.ts ATK_SNAPSHOT_ZONES' evidence, d572), or retaken at each tick for the next one as a Combustion's is.

- `last-tick`: round 35, measured as a variant (`measure --variant tick-snapshot=last-tick`): 1b17 plain 950 → 1000
  (mismatch 14 → 3), 8f32 437 → 448, 4a64 211 → 213, d572 1052 → 1060, 0c14 594 → 601, 3f78 and 802e mixed (closer
  by the per-hit error), hold-outs 2 better, none worse (aggregates only). d572's case for `application` (the 27.79 s
  tick unchanged though Camille's weapon ATK +0.096 ended between 26.73 and 27.79 s) holds under it too, the tick
  keeping the tick before's ATK; the ticks from 29.78 s on lack it (×1/1.06, five fallbacks under `application`, plain
  under `last-tick`); 28.83 s lacks it too, which the replay's end of the weapon buff, after 27.79 s, misses.

## combustion-snapshot-zones

What a tick keeps from its snapshot and what it reads live (round 35; scripts/probes/ticks/listing-snapshots.ts).
The ATK evidence above holds for `atk` too; the DMG bonus follows the tick itself: e989 57.37 / 58.74 / 59.71 s,
Laevatain's ticks read Camille's talent layers (buff_chr_0033_camille_talent1_atkup: attribute 51, Heat DMG, not ATK)
×4, ×5, ×4 as each tick's own listing has them, not the tick before's; 8555 26.11 s the same layers from 25.81 s. As
the bleed's takeAtkSnapshot (effects.ts ATK_SNAPSHOT_ZONES, d572), the game's flag names ATK.

- `attacker`: the engine until round 35 (c7790d76a4f0's Combustions read ATK and DMG bonus created by their own
  application either way: those buffs are on at the ticks).
- `atk`: round 35: e989's, 8555's, 2495's and 0c14's ticks all plain under it with `last-tick` (12, 30, 10 and 10).

## battle-sub-skills

Link isn't part of it.

## sp-regen

The logs record no SP, only casts, so they bound the team's SP from below: a reading the replay can't afford a
logged cast under is short of SP the game had (BuffReplay.spTopUps; `node scripts/probes/sp/readings.ts`). Neither
reading changes a verdict (the replay raises SP to a logged cast's cost); they move simulated fights. 2026-11-28,
the 65 development logs after Purrchena's counter presses: `pause` 15 logs short, 27 casts, 706 SP; `ticks` 11, 21,
577; a pause of 0.2 s (6 frames) 10, 20, 527; none (continuous, which 666bj's test rules out) 8, 15, 428. With the
stages' own SP (2026-11-28, the stage-SP round: the Glaiver File's four fights at 700 of 700, gains halved; 1d91, 79cc
and af7b short of nothing under every reading; f574's twin by time before it): `pause` 12 logs short, 18 casts, 360
SP; `ticks` 8, 13, 267; `pause` + sp-start `full` 2, 3, 106; `ticks` + `full` 1, 2, 81 (9c6e 51.83 / 76.50 s; f574
4 SP under `pause`).
- `pause`: the engine since 2026-11-12 (666bj's test, the native settings' interval as Endaxis reads it).
- `ticks`: as much SP as no pause at each tick; between ticks up to 4 less (0eef's opening press at 3.20 s: 9 SP
  short against 8 with the pause). Keys a search state's ticks' phase (statekey.ts spPausedUntil), so fewer states
  merge (tests/search-merge.test.ts's pairs: 9 against more than 10). As the default with sp-start `full`
  (team-ab, 2026-11-28, not committed): sustained DPS +1.9% / +0.8% (the owner's team, full / zero energy), +1.6% /
  +5.3% (Typhoeus's team).

## sp-start

A stage's own start (TimelineScenario.stageSp, GameData.stageSp from DungeonTable paramList; 2026-11-28) wins over
either reading: the Glaiver File's fights (1d91, 4360, 79cc, af7b) start at 700 of 700, every regeneration and grant
halved, and none is short (scripts/probes/sp/stage-variants.ts: the least left after a spend 68 SP, 1d91 52.27 s;
with a 200 start and the halved gains each is 219–400 SP short, so the logs bear the data out). With it, `200`
leaves four openings short: 0eef 3.20 s (8 SP), bdf2 7.63 s (2), ad7f 9.40 s (13), 7b54 11.03 s (18); their stages
(indie_hard021_s, indie_hard016_s, indie_battletower004_ex, indie_hard033_s) have no SP setting in the data.

- `200`: the native settings as Endaxis's notes read them (rules.ts SP); every development log's opening the replay
  can afford but five: 0eef (3.20 s, 8 SP), bdf2 (7.63 s, 2), 79cc (9.10 and 10.73 s, 92: four battle skills in
  11 s, no pause reading pays more than 12 of it), ad7f (9.40 s, 13), 7b54 (11.03 s, 18) (2026-11-28).
- `full`: none of those openings short; with `pause` 5 logs short, 9 casts, 323 SP; with `ticks` 5, 7, 251 (1d91,
  79cc, 9c6e, af7b, f574 mid-fight; scripts/probes/sp/readings.ts). In-game test 113 (the owner, 2026-11-28):
  battles generally start with 2 segments, so `200` stays; some special battles change the start or the maximum or
  both, which the stage's data gives (79cc's tower stage raises both and cuts the regeneration), a stage setting
  for the fixture rather than this reading.

## break-hold

Every damage unit in the data carries enablePoiseBreakTimeDilation (true on all 1514), and no table gives the
dilation's length or curve; a Stagger Node's buff (buff_common_mini_poise_break) has its own 0.5 s layer-1 dilation,
which holds no clock the logs show (86 node crossings: casts and ticks across them on time, median +3 ms).

- `12f`: (the world's, the enemy's, every operator's, the breaker's too), not inside an ultimate's time stop. Measured
  2026-11-27 against none: development plain 82.7 → 82.9%, mean |damage error| 2.9 → 2.9%; earlier pending 81.8 →
  82.0%; hold-outs plain 82.7 → 82.2% (2 worse, about 30 hits plain → assumed), |damage error| 6.3 → 6.3%
- `14f`: the Stagger Node's own dilation holds as much (buff_common_mini_poise_break: 0.5 s, scale 1 → 0.01 at 7% →
  0.1: 0.46 s), within the logs' spread (scripts/probes/stagger/break-hold.ts: the casts' landings and enemy ticks 0.6
  s or more past a break, 26 rows, 0.41–0.61 s but two, median 0.54 s); measured as 12f (hold-outs mismatch 5.4 →
  5.5%); 5082ceaffad1's Yvonne keeps her chain at 45.06 s
- `16f`: measured as 12f but development mean |damage error| 2.9 → 3.1% (c83c75d02a85 1.7 → 6.7%: Si's 55.83 s combo
  keeps its final, a tail cut's threshold), hold-outs 6.3 → 6.5%

## break-hold-combo

A break inside a combo's slow-down (2026-11-28, the break-combo round; scripts/probes/stagger/break-combo.ts: 18
development breaks inside a combo's slow-down). The breaker's own clocks are held by its break (04d4 298.00 s, c83c
55.83 s: Si's combo +0.48 s), the combo's caster's too, and a combo's slow-down is an action on its caster's skill
timeline: held, it resumes later. The clocks across the breaks the reading moves can't tell (most breaks come at the
slow-down's end, scale 0.56–1.0: a7a7 48.14, f879 57.12, 8056 176.76 s, +0.37–0.48 s, as a full hold); the deep
ones (00ae 55.14 s in Typhoeus's combo at 0.01, d4fb 97.05 s in Lifeng's) have no clock across, so the measure
decides.

- `added`: the default since 2026-11-28. Measured against `lowest` (on 2f4afbd's code): development plain 84.2%
  (00ae0a364ad4 689 → 691: its Corrosion steps after the 55.14 s break, Typhoeus's hits, fit; 9090afbacec9 +1),
  hold-outs 82.5% (one +2 plain, one −1: a plain hit to fallback), earlier pending 458b's damage 0.6 → 0.5%, verified
  unchanged
- `lowest`: the default until 2026-11-28 (as any two slow-downs, since 2026-11-27)
- `none`: measured worse: hold-outs plain 82.5 → 82.4% (one −7, mismatch +5), development 00ae −2, 9090 −3, 805687
  mixed, earlier 458b −2: inside a combo's slow-down the hold applies

## break-hold-place

The log stamps most breaking hits at the hold's start (the next moment 0.45 s or more later), some inside it or at its
end (scripts/probes/stagger/break-place.ts: 9090afbacec9 128.92 s, the clocks 0.32 s late at the break's ms and on
time after, the next moment 0.10 s after it; c4f307cd039a 33.58 s, 0.38 s before and 0.12 s after; 3aa6ab93bad4 145.63
s, the breaker's battle skill pressed 0.10 s after her combo's breaking hit). Read only by the log check's replay
(packages/logs holds.ts breakHoldStarts, replayrun.ts), not by simulations, whose breaks hold at the breaking hit.

- `moments`: (not sooner than 134 ms after the moment before the break: the landings logged there, the replay's
  clock a few frames late, land before it), else it starts at the break's ms; 12 of 71 development breaks move, 3 to
  12 frames (three into an ultimate's stop, so not held: 4d60e7fe92c2 56.30 s, 9a8097fcf351 34.93 s, 4e3651100056
  56.07 s). The default since 2026-11-27 (the break placement round): measured against `ms` (on 2d414f3): development
  plain 84.3% either way (4d60e7fe92c2 +2: its INSIDE at 56.60 s gone; 9090afbacec9 −1 and earlier pending
  d4fb69b036fe −1: hidden holds placed elsewhere, 60.63, 75.28, 156.55 s and 115.09 s), verified and hold-outs
  unchanged; the 134 ms keep 9090's 128.50 s volleys landing (tests/buffreplay-typhoeus-9090.test.ts; without it 9090 −1
  more). The log's evidence (no moment inside a hold) where `ms` contradicts it.
- `ms`: the default until 2026-11-27

## break-held-starts

Read by the placement (packages/logs logcasts.ts heldBreaks, castStart), which takes the run's readings
(placeHits' `assume`). A break's hold stops every clock (break-hold), so a cast that ran through one lands that many
frames later than its frame says; the placement read its start from the landing alone, and the replay then held it
again (fc63a2001251 102.33 s: Typhoeus's battle skill INSIDE her combo's uncuttable frames, the combo's event at 98.42 s
before the 101.11 s break). Whether a press inside a hold waits it out or runs unheld the landings can't tell
(scripts/probes/stagger/press-in-hold.ts: 30 starts inside a hold, 12 of them at its last 55 ms), so a start inside
one stays where it is.

- `unheld`: the default; the break's hold isn't read
- `held`: a break between the start the landing gives and the landing, not inside another operator's combo
  slow-down (4360447193ac 49.14 s, d4fb69b036fe 97.05 s: the next moments 0.13–0.25 s after), moves the start
  that many frames earlier (fc63's combo 99.03 → 98.57 s; 3aa6ab93bad4's Zhuang Fangyi combo 144.83 → 144.47 s under
  break-hold-place `moments`, her breaking hit stamped inside its hold). Measured 2026-11-27 against `unheld` (on
  2d414f3's code with `moments`): development unchanged (fc63 totals only: its INSIDE gone), earlier pending
  d4fb69b036fe +2 plain, one hold-out −6 plain (unquantified +3, fallback +1, mismatch +2; no decision kind's count
  moved), the same in every variant tried (every break, outside every combo, the ms reading)

## hidden-holds

The logs show unlogged world holds on one clock per fight, of about a perfect dodge's 0.512 s (enemy tick series,
never while the enemy is Staggered), and longer pauses. The log check's replay can't see them; this decides whether it
places them from the log's clocks (packages/logs holds.ts) and takes a decided buff's end from the log's listing where
that runs later (holdinputs.ts heldToLoggedEnds). Simulations place dodges themselves (--dodge) and don't read it.

- `placed`: (timeline/clock.ts holdWorld: buffs, the enemy's statuses and debuffs, combo windows; not cooldowns, which
  the perfect dodge's slow-down doesn't hold, nor the operators' own timing, which is the log's), then `log` on top;
  measured against log 2026-11-23: development plain 59.9 → 62.6%, mismatch 16.4 → 15.6%, hold-outs 69.6 → 69.9%
- `log`: (HIDDEN_HOLD_SHARE); measured against none 2026-11-22: all but the hold-outs plain 55.7 → 57.5%, mean |damage
  error| 8.3 → 8.1%; the hold-outs unchanged. A layered buff on one shared timer (KitBuff.sharedTimer, BuffData
  stackingType 8 / 10: holds.ts sharedTimerClock) is decided for its whole stack by its newest layer
  (holdinputs.ts sharedTimerEnd, syncSharedTimers: the log lists it as one run from its first layer, its start kept
  through the refreshes, so a run listed past the replay's expiry is the timer still on, and a later layer puts the
  pinned older ones back on its timer); round 51, d4fb69b036fe's Slashing Edge out at 19.37 and 96.27 s in the
  replay, listed through Chen Qianyu's battle skill at 19.46 s and combo at 97.05 s, whose hits read its two layers
  (tests/shared-timer-ends.test.ts). Measured 2026-12-06 against fe7c1b7: development 8 logs better, none worse, 2
  mixed (per-hit error closer in both), d4fb plain 883 → 899 and mismatch 10 → 2, a9d7 395 → 399; the hold-outs one
  mixed (plain +8, fallback −9, per-hit error closer). The same timer's episodes as hold bounds were dropped
  (docs/tried/2026-12-06-shared-timer-bounds.diff)

## stagger-holds

No dodge is possible then (a Staggered enemy doesn't attack), but the enemy's tick chains inside the log's Stagger
come late by about a fifth of what the combos' stops hold where a combo falls (3.43 s over 15.36 s held, 87 pairs), on
time where none does (30 pairs, 0.02 s): a combo slow-down holds more than its stop list says (docs/open-problems.md
"The enemy's clock"). Read only by the log check's replay (packages/logs holds.ts comboHoldSpans).

## pause-holds

A Staggered enemy doesn't attack, so no dodge holds the world there (stagger-holds); but a whole-game pause the log's
clock runs through holds every timer, the Stagger's own included, however short its life. Read only by the log check's
replay (packages/logs holds.ts withoutGaps, pausedBound).

- `away`: pending/zmdlogs-4d60e7fe92c2.json (eny_0120_klbear_tower015) 117.22–124.45 s, inside the log's Stagger
  115.75–133.34 s: its Stagger lasts 7 s longer than the engine's, and Perlica's Wild Wanderer team buff, Arcane's two
  Solemn Phalanx debuffs on the enemy, Perlica's Qingbo layer and Liino's beats all run 5.5–7 s past their ends across
  it; 5.4 s placed there, 13 clocks spanning it, earliest and latest within 0.4 s. Measured 2026-11-26 against `none`:
  development plain 69.0 → 69.6% (4d60 696 → 806, −4.1 → −1.5%), no other log moved, hold-outs unchanged
- `paused`: (holdinputs.ts runBounds, holds.ts statusBounds), the bound of one that asks past its share laid inside
  the stretch (holds.ts pausedBound: only the pause can hold it that long). pending/zmdlogs-4d60e7fe92c2.json
  27.38–37.00 s, outside any Stagger: Arcane's basic string goes on across it (attack 2 at 26.39 s, attack 3 at 36.83
  s: a pause, no reset), and every clock spanning it runs past its end by most of its length, the team's and the
  enemy's alike: Perlica's Electrification from 21.37 s listed to 37.00 s (5.9 s past the replay's expiry), her
  weapon's team buff 6.6–8.6 s on each holder, Liino's Medicant layers (20 s) listed 30–31 s, Arcane's will_dmg 8.1 s;
  8.4 s placed there. Every other away stretch of the development logs (Si's phases, eny_0125_fdcentur,
  eny_0128_babyents_hdg031: 29 of them) has its clocks run on (asks −2.8 to +3.2 s: 0c14's Jade Vessel enemy_vul 0.8 s
  over a 19.9 s stretch, a9d7's Breach −2.7 s over 24.2 s, 4a64's will_dmg −0.9 s over 22.2 s), so nothing is placed
  there; no basic string goes on to its next step across one (`efsim zmdlogs away --all`). Measured 2026-11-27 against
  `away`: 4d60 plain 822 → 987, mismatch 108 → 54, per-hit |error| 4.97 → 1.71% (Zhuang Fangyi's Sunderblades at
  42.98, 48.74, 52.82 s strike 6, 8, 8 times, as logged; her log-only 0.59M gone), its total −1.2 → +1.7% (her matched
  hits' +8.1% that the log-only hits cancelled now +1.5%), no other log moved, hold-outs unchanged

## enemy-away

Read only by the log check (packages/logs enginecheck.ts fightTotals, enemyAwaySpans: the replay's
TimelineScenario.enemyAway), not by simulations: a stage's boss phase isn't the team's to model.

- `away`: (a boss phase), and the replay's landings there that stand for no logged hit, more than 0.3 s inside it,
  aren't counted in the simulated total, as a fixture's hand-written `absent` landings aren't. The logs' gaps fall
  apart at 6 s (development logs 2026-11-23: 18 of 4–6 s, then 1 of 6–7 s and 30 of 7–46 s, in 8 fights against Si
  (eny_0134_jsspsi, 19 gaps: about 20–24 s, then 13–14 s, a phase each fight) and 4 against eny_0125_fdcentur (7),
  eny_0128_babyents_hdg031 (3) and eny_0120_klbear_tower015 (2)), and the team still presses there
  (pending/zmdlogs-d774d0ce7bd3.json 30.6–54.6 s: Liino's ultimate and battle skills, Arcane's combo; Zhuang Fangyi's
  Empyrean strikes and finale, 0.78M, land there in the replay alone) (2026-11-23)
- `absent`: (TimelineScenario.enemyAway, timeline/landing.ts landHit): a hit landing from the frame after the
  stretch's last logged hit to the frame before the next lands on nothing (no damage, application, Stagger, enemy-side
  buff or hit event); an Arts Burst still lands (its effects come: 4a64's Nature burst at 29.30 s, 0.15 s into its
  stretch, gave Arcane's weapon debuff the log lists from 51.31 s; held back, 4a64 lost 6 plain), only its damage left
  out of the totals; what it gives its own team still comes (d774's Liino: her battle skill at 49.86 s, the enemy away
  30.6–54.6 s, puts her stance's ATK on the team, as the log lists it after; 9c6e's three the same). The log records
  every hit that lands, so the totals leave out every landing no logged hit stands for from the stretch's last logged
  hit's frame (the enemy leaves with it: 4a64's Rossi slash2 at 29.15 s, Si's first life's end, has no Seething Blood
  extra at its ms, every other slash2 has one) to its next; from 0.15 s before that hit too (enginecheck.ts
  LEAVING_EDGE_MS, a kill gap's KILL_EDGE_MS, round 53: the replay's frames don't decide whether a landing came before
  the leaving hit or after it; 3aa6's Zhuang Fangyi's ninth strike a frame before the Si boss's life-ending hits at
  45.568 s; the hold-outs' stage fights 5.6 → 3.5%, nothing worse). 0c14's Si (pressed at 139.68 s in the stretch
  134.97–152.91 s): no Artful Intent, Cryo or Jade Vessel run in the game, none in the replay now. Measured 2026-11-26
  against `away`: hold-out mean |damage error| 8.4 → 7.5%, development 4a64 better (+2.9 → +1.6%), d774 +7.1 → +4.7%
  (Zhuang Fangyi's strikes 0.2–0.3 s into its stretches, unlogged); a9d7 −1.8 → −2.2% (Chen's ultimate final at 159.33
  s, 0.74 s into its stretch, no longer refreshes her Slashing Edge, which the log lists to 169.40 s: a hidden hold,
  decided 2026-11-26 from the log: the ~0.4M final isn't logged where every other final of hers is, and a landing that
  refreshes the edge deals damage, docs/open-problems.md "The damage factors"), 9c6e −13.1 → −13.2%
- `absent-edge`: Measured 2026-11-26 against `away`: hold-out 8.4 → 7.5% as `absent`, development unchanged, d774's
  strikes 0.23 and 0.27 s into its stretches counted (replay-only, 0.14M)

## kill-gaps

Read only by the log check's replay (packages/logs enginecheck.ts killGaps: the replay's TimelineScenario.enemyAway),
not by simulations.

- `tight`: Measured 2026-11-27 against `absent`: hold-out mean |damage error| 6.3 → 5.4% but one hold-out −13 plain
  (+8 fallback, +3 mismatch: logged hits' landings a few frames before the next logged ms, dropped), development 9c6e
  −1 plain (Arcane's combo boom at the 55.20 s kill, landing a frame after it)
- `absent`: (a life, a phase or one of several targets ended; the log records every landing that lands).
  pending/zmdlogs-9c6e97486a9d.json 63.34–67.64 s: Typhoeus's shot capped at 8,037 of 17,127 (a target killed), then
  her Power Shot's burst (160k) the log doesn't have; pending/zmdlogs-63398339803e.json's slug, capped at 11.31 and
  24.02 s, Camille's battle skill and Laevatain's battle-skill ticks after them unlogged. Measured 2026-11-27 against
  `there`: hold-out mean |damage error| 7.3 → 6.3% (2 better, plain unchanged), development 3.2 → 3.5% (9c6e −14.6 →
  −20.6%, plain 202 → 200; 6339 −10.4 → −14.1%, plain 113 → 114: both fights under-predicted, their log-only −38% and
  −26% the other side's; the landings gone had cancelled part of it)

## fight-opening

Read only by the log check's replay and totals (packages/logs enginecheck.ts openingAway: the replay's
TimelineScenario.enemyAway, fightTotals' left-out landings), not by simulations (round 38, 2026-12-03).

- `there`: (the replay until 2026-12-03) the development logs' replay-only landings before their fight's first logged
  hit: 64, Σ 1.83% of their fights' logged totals (scratch count over `zmdlogs totals --all --json`), Liino's most
  (her battle skill's projectiles 24 landings 0.72%, her stance's first volley 20 landings 0.24%: 9847, 1cd1, 8bca,
  9d9b, d7fb), then Si's ultimate in 9c0b (0.50%, pressed before its first hit at 13.27 s) and casts placed early
  (db87's Camille ultimate, "cast head")
- `absent`: the log records every hit that lands, and Liino's volley tick checks CheckSquadInFight before it launches
  (buff_chr_0035_liino_normalskill_spelllnfliction_extraattack). Measured 2026-12-03 against `there` (round 38,
  scratch/measure/2026-12-03T18-45-59's variant): development 3 better, 4 worse, 1 mixed (plain 85.1 → 85.0%: b657
  plain 149 → 134, its opening landings' SP gone, 32 → 117 SP topped up; 1cd1, 9847, af7c, db87 |damage| +0.1–0.4
  points, their matched parts low: an offset undone; 8bca, 9c0b, 9d9b better), hold-out unchanged, earlier c6d8 mixed,
  several targets 7b54 plain 187 → 149 (damage 8.6 → 4.3%) and 9c6e better. Not the default: what the opening's
  landings set off (SP, statuses) is in the log where their damage isn't
- `damage`: (round 36 of the friction rounds, the round-38-slow-downs report point 3) `absent`'s totals with `there`'s
  replay: the opening's landings keep their SP and statuses, the totals leave out only their damage (enginecheck.ts
  totalsLeaveOuts, `zmdlogs totals`' "left out by their damage alone" line). Not measured yet: the accuracy list's

## totals-whiffs

Read only by the log check's totals (packages/logs enginecheck.ts totalsLeaveOuts and fightTotals, onesided.ts
whiffsLeftOut), not by simulations (round 49, 2026-12-05; the owner: "do we still count missed hits as errors? ... not,
unless there's a serious chance it hides real errors").

- `counted`: (the totals until round 49) every replay-only landing counts. The development logs' whiff rows (the
  owner's verdict, onesided.ts ownEffects) at 742795d: 63 rows in 30 fights, mean 0.17% of a fight's logged total.
- `left-out`: a whiff row leaves the totals (TotalsComparison.leftOut `whiff`, its effects kept in the replay) unless
  a rule says it may be the replay's error: a twin, a trigger's, an unlogged cast's, one a logged hit of its operator
  fits better than its own match, one an undecided roll may have made (whiffsLeftOut; each rule's development rows in
  docs/open-problems.md "Missed hits"). Before it, two verdict fixes: a buff the fight never lists is untestable
  (Yvonne's ult_layers, Purrchena's and Mi Fu's: 18 rows), and so is no bar step for a Stagger of unknown amount (cb92's
  Si mark burst). The default since round 49: measured against `counted` (scratch/measure/2026-12-05T15-06-32's
  variant), 14 development rows left out (13 Tangtang battle-skill shots in 2495, 6271, 7910, c627 and c703, abfd's
  Yvonne combo explosion), hold-outs 4 landings in 3 fights (2 better, none worse, one other; mean |damage error| 3.5%
  unchanged), development 2 better (7910, c703), 3 worse (2495 −2.1 → −2.2%, 6271 −0.3 → −0.8%, c627 −1.3 → −1.6%: the
  last two an offset undone, the shots offsetting log-only hits the replay didn't land), earlier abfd 3.5 → 3.2% (mean
  1.2 → 1.1%); no verdict moved

## status-pairing

The game's bursts and ticks land 0.55–0.85 s later than the replay's about half the time (a stop starting 0–300 ms
after the burst is due holds the game's: scripts/probes/bursts/burst-before-stop.ts, 13 held, 16 not), which the
replay's timing can't decide. Read only by the log check's replay (packages/logs statuspairs.ts pairStatusLandings),
not by simulations.

- `nearest`: (the replay until 2026-11-27): a burst held late leaves both sides one-sided, and
  pending/zmdlogs-c7790d76a4f0.json's logged 9.68 s took the replay's 10.03 s, so 9.27 and 10.08 s stayed unpaired
- `assignment`: the most pairs, then the least frames apart (a landing whose value doesn't fit counts 60 frames more),
  a landing 16–60 frames away only where its value fits the logged one within 1% (under the log's crit flag and the
  fixture's stage factor). Measured 2026-11-27 against `nearest`: development plain 81.5 → 81.6%, hold-out 82.6 →
  82.7%, earlier pending 81.6 → 81.7% with a 30-frame window (14 logs and 3 hold-outs better, 3 mixed: more plain,
  their totals 0.1–0.2 points further; none worse: pending/zmdlogs-c7790d76a4f0.json's 9.27 / 10.08 s bursts both
  paired, Wulfgard's and Laevatain's Combustion ticks a stop held paired with their own); 60 frames then 7 logs and 2
  hold-outs more better, none worse
- `check`: (packages/logs enginecheck.ts primaryParts: the kit buffs the replay can't judge as the logged hit lists
  them, its log-only buffs), with the landing's modifiers or (not a Combustion tick: its snapshot) with the replay's
  modifiers at the logged hit's frame: a burst the replay landed on the other side of a buff's edge than the game's (a
  stop held one and not the other). pending/zmdlogs-1d9198480e75.json 50.47 / 51.02 s (Arcane's Nature burst before
  her combo's Tactical Doubles Susceptibility in the replay, after it in the game: ×1.095),
  pending/zmdlogs-791020039384.json 28.27 / 29.85 s (Arcane's Cryo burst before her ultimate's stop in the replay,
  after it in the game: ×1.368), pending/zmdlogs-a7a7a40c97ed.json 39.27 / 40.87 s (Wulfgard's Heat burst with Liino's
  Medicant ×4 in the replay, an unjudged kit buff the log lists none of at the burst: ×0.838); a pair within 16 frames
  whose value fits only at the logged frame is read there too (b7b3 10.34, c779 9.68, c6d8 10.86 / 47.33 s: Arcane's
  WILL burst line, assumed → plain). Measured 2026-11-27 against `assignment` (with the 90-frame window, its own
  effect: 79cc, c83c, e989, 012a better, abfd, c3c7, f978 mixed): development 9 better, 2 mixed (c779 and f978, a
  total 0.1 point further), af7b worse (a total 0.7 → 0.8%); earlier pending 7 better, 3 mixed; verified b7b3 better;
  hold-outs 3 better, 1 mixed (plain +3, its total moved), none worse

## status-ticks

The development logs' Combustion tick series sit a constant 2–12 frames off their logged ticks, series by series
(scripts/probes/trigger-offsets/dump.ts and offsets.ts at c29f857: Laevatain's 224 paired ticks 15 at their logged
frame, 85 at −2 to −6, 28 at +2 to +4; pending/zmdlogs-458b03609665.json 113.65–117.56 s +9 to +12,
fixtures/zmdlogs-012ae1c80ae6.json 23.15–27.15 s −2): each series' application placed off the game's on the replay's
clock (a hit logged at its stop's end, a trigger's landing), its ticks a second apart from there. The logged gaps are
0.99 s on average (tick-gaps.ts: 223 gaps under 1.15 s, median 990 ms), so a drift adds to some series. Read only by
the log check's replay (packages/logs holdinputs.ts heldStatusTicks, buffreplay.ts), not by simulations.

- `own`: (the replay until 2026-11-28) each Combustion on the replay's clock from its application
- `logged`: as a kit buff whose hits show its ticks (KitBuff.ticksShownByHits, heldTicks): a tick due within half an
  interval of a logged tick of its applier's is held or brought to it, its end moved as far (one buff timer gives both);
  the paired ticks at their logged frame 15 → 211 of 224 (Laevatain), 7 → 116 of 121 (Wulfgard)

## logged-purges

No kit rule ends them there. Read only by the log check's replay (packages/logs holdinputs.ts loggedPurges,
purgedByLog; enginecheck.ts killPurges).

- `log`: (at least 3 debuffs, a debuff's per-element affixes counted once, from two operators or more, the next logged
  moment within 1.5 s), every enemy-side kit buff, status, infliction, Vulnerable stack and control on ends, and an
  Arts Burst on its way doesn't come. Hard 33's slug, pending/zmdlogs-63398339803e.json at 10.35 s and 29.38 s (Jade
  Vessel, Camille's and Arcane's Susceptibilities, Arcane's weapon lines: the hits after 11.27 s read exactly with the
  log's listing, the replay's 1.40 times the logged; the burst at 29.40 s the log hasn't put Arcane's Solemn Phalanx
  line on every hit after it); no other development log has one. Measured 2026-11-26 against `none`: development plain
  73.8 → 74.3%, mean |damage error| 6.1 → 5.1% (6339 plain 28 → 112 of 140, +40.8 → −8.0%: the over-prediction that
  cancelled Si's low combo-final slots at 11.31 s gone; those and Laevatain's replay-only hit_2 at 21.60 s left),
  every other log, the hold-outs and the earlier pending unchanged
- `log-kills`: (a hit capped at the HP left before the fight's last hit: packages/logs enginecheck.ts killPurges): the
  killed target's debuffs go with it and the hits after it land on another, read as one the team hasn't touched. Hard
  33's Woodcraft Slugs (pending/zmdlogs-7b54dc249bcd.json, pending/zmdlogs-63398339803e.json): eight slugs of 1.2 Max
  HP each under eny_0129_slwood_hdg033, whose debuffs ZMDLogs lists together under the one id. Measured 2026-11-27
  against `log`: only the several-targets row moves (9c6e, 6339, 7b54): plain 40.9 → 54.0%, mismatch 34.9 → 27.6%,
  mean |damage error| 24.5 → 20.0%; 7b54 plain 1 → 65, +40.4 → +15.7%; 9c6e plain 200 → 244, per hit 10.3 → 7.9%,
  total −20.6 → −24.5% (its second target's log-only share no longer cancelled); 6339 plain 114 → 107, −12.6 → −19.8%
  (the slug after its 20.37 s kill had Camille's Susceptibility: Laevatain's 23.04–23.64 s hits ×1.12 low)

## several-targets

Read only by the log check (packages/logs targets.ts, enginecheck.ts fightTargets and fightTotals, killPurges;
replayrun.ts's kill gaps), on the three fixtures marked severalTargets (6339 and 7b54, Hard 33's eight slugs; 9c6e,
Hard 31's two Wanderers), never by simulations or an unmarked log. Measured 2026-11-27 (scratch/measure, the plain
tree against `one` as variants), the several-targets row only, every other row and the hold-outs unchanged.

- `one`: (the check until 2026-11-27): plain 54.1%, mismatch 27.6%, mean |damage error| 20.0% (6339 108 plain,
  −19.7%; 7b54 65, +15.7%; 9c6e 244, −24.5%)
- `targets`: plain 54.1 → 68.5%, mismatch 27.6 → 15.4%; 6339 plain 108 → 115 (Laevatain's 23.04–23.87 s battle skill
  with the Vesperwings the next slug kept across the 20.37 s kill), 7b54 65 → 99 (mismatch 116 → 83: hits on a slug
  without Jade Vessel, which the replay's one enemy had from 3.4 s, and the slugs after the 16.36 s kills), 9c6e 244 →
  314 (mismatch 94 → 33, mean |per-hit error| 7.9 → 3.9%: the second Wanderer without Corrosion and Detonation Unit's
  line). The totals' copies of a landing for its twins on other targets ungated: mean |damage error| 20.0 → 26.3%
  (9c6e −24.5 → +7.4%, 7b54 +15.7 → +61.3%: Si's combo finals the placement paired with slashes, their slots used up
  by the slashes' twins, counted once per slug); gated on the twin's fit (a hit no state fits stays log-only): 6339
  −10.3%, 7b54 +26.8%, 9c6e −11.3%, mean 16.1%
- `targets-once`: the totals as one target: mean |damage error| 20.9% (9c6e −26.1%, 7b54 +26.4%, 6339 −10.3%)
- `targets-gaps-away`: 6339 plain 116, −12.6% against `targets`' 115, −10.3% (Camille's 14.09 s landing on a
  shielded slug, unlogged: with the enemy there it gives the next slug her Vesperwings, as the log lists from 14.089 s,
  and her weapon's Heat DMG, which the log doesn't: a shielded slug takes no infliction); 7b54 and 9c6e unchanged
- `targets-gated`: (the default until round 37, 2026-12-03) as `targets`, but a twin on another target counts only
  where its value fits its target's state or it killed its target (at no more than its capped value). Its history: on
  2026-11-27 (with the placement's twins on several targets, logcasts.ts placeWith `batch` / `later`) the ungated
  count, then a reading `targets-ungated`, counted every twin, fitting or not: the row's mean |damage error| 8.3 →
  13.1% (7b54 −3.3 → +21.5%: its 47.2–48.1 s combo reads ×1.26 high on every slug, so each copy adds the error once
  more; 9c6e −11.3 → +7.4%), plain unchanged; not the default then. Round 37 made the ungated count `targets`.
  Measured at 7d6f560 with the round's twin rules and killing twins (scratch measure 2026-12-03, `--variant
  several-targets=targets-ungated`, the ungated count against this one): the row's mean |damage error| 5.1 → 4.9%,
  log-only 6.5 → 1.9% (aff7 −3.1 → +1.8%, f574 −14.1 → −7.8%; 9c6e +4.4 → +10.6%, an offset undone: its 77.70 s
  replay-only Power Shot burst, 9.7% of the fight, docs/open-problems.md round 37); every other row and the hold-outs
  unchanged. The twins it counts are real landings on a second target whose state the replay's one enemy doesn't
  hold (aff7 22.47 s and 9c6e 94.32 s: Typhoeus's burst ×1.17 and ×1.30 under the reading, a debuff or the infliction
  consumed on the first enemy only); round 20's wrong pairing (7b54 15.80 s) is gone, and 7b54's 47.2–48.1 s twins
  fit since round 34.

## target-deaths

Read only by the log check's replay (packages/logs targets.ts targetDeaths, replayrun.ts's death steps, engine
targetDies' TargetDeathOptions), in a fight read per target (several-targets `targets`): 6339 and 7b54 (Hard 33's
slugs), 9c6e (Hard 31's Wanderers); an unmarked log gets the moves' deaths under every reading. Measured 2026-11-27
(scratch/measure, the three readings as variants, against 14fe159, with Laevatain's death_absorb in every run): every
row but several targets unchanged; one hold-out worse under all three alike (|damage error| 5.8 → 5.9%: the one
unmarked log with a logged Vesperwings move, whose death now also runs the team's other death triggers).

- `moves`: (the replay until 2026-11-27, with Laevatain's absorption at the moves' deaths now) the row plain 71.3 →
  71.5%, mean |damage error| 6.3 → 4.2%; 6339 −6.3 → +0.1% (the slugs' Heat absorbed at the 20.37, 24.02, 29.26 and
  31.62 s kills: Camille's moves land on a slug without Heat, no burst at 21.60, 25.57, 33.17 s; Melting Flame 4 at the
  32.24 s battle skill, so the 35.70 s empowered hit lands)
- `kills`: (default) plain 71.6%, mismatch 15.3 → 15.2%, one-sided landings 40.7 → 36.1% of a fight (replay-only 17.8
  → 16.4%, log-only 22.9 → 19.7%), mean |damage error| 4.6%: 7b54 plain 116 → 117, mismatch 82 → 81, per hit closer,
  −1.2 → −2.3% (Laevatain absorbs the 16.36 and 32.94 s kills' Heat: Si's replay-only 30.50 s burst gone, which an
  under-prediction of the log-only twins had offset); 6339 as `moves`. The default: every death runs its triggers, as
  the data has them, where `moves` runs them only where Camille's happen to be logged
- `statuses`: 6339 +0.1 → −5.0% (its 29.26 s Laevatain combo hit, whose kit hit needs Combustion or Corrosion on its
  target, finds none: the 24.03 s Combustion the replay's one enemy kept stood for whatever its slug had; the replay-only
  Combustion ticks at 25.03–28.47 s go), 9c6e plain 314 → 313 (a kill there leaves the other Wanderer's statuses);
  mean 6.2%

## shielded-targets

Read only by the log check (packages/logs targets.ts shieldedTargets, shieldedLandings and SHIELDED_TARGET; enginecheck.ts
replayTargets and fightTotals), in a fight read per target with the statuses per target, against an enemy in
@efsim/data NUMBER_SHIELD_ENEMIES (Hard 33's slugs: 6339, 7b54, f574). A shielded slug's hit deals 0
(buff_common_eny_numshield: −9999 in the product zone) and the log records only hits that deal damage, so a landing no
logged hit stands for may be on one; what such a hit still does, from the logs: it applies the hit's debuff (6339's
Camille battle skill pressed at 13.63 s, no hit logged, her fire Susceptibility listed from 14.089 s on the next
slug's hits), and the SP it grants runs its buffs (f574's unlogged Akekuri combo, castassembly.ts castsFromSpBuffs);
the zero buff gives the team 20 SP more, which the replay doesn't make. Measured 2026-12-01 (measure --at d8b59ed
--base 2747fdf, variants; with Si's Artful Intent carried past its slug's death, targets.ts carriedPastKill, in
every run): every row but several targets unchanged.

- `none`: (the default to round 35) the row plain 73.9%, mean |damage error| 5.0% (6339 +0.2%, 7b54 +2.7%: its
  replay-only Laevatain combo at 38.20 s, 6.9 points, and Camille's and Si's opening battle skills offset its
  47.18–48.06 s combo twins that fit no slug's state, −15.6 points log-only, which the twin gate leaves out). The
  default while that gate left them out: `casts` is the mechanism, measured worse only by what it no longer offset
- `casts`: (default since round 35, docs/journal/2026-12-02-22-round-35-several-targets-a-buff-s-applying-hit-camille-s.md)
  with Si's 29.50 s battle skill on the slug of its Jade Vessel (targets.ts appliedHitTargets), Laevatain's 34.47 s
  battle skill is the empowered one, so her 36.84 s combo's kit hit finds Combustion on the hit target and lands 72k
  replay-only at 38.20 s under `none`, where its extra hit (87,261) is now matched: measured 2026-12-02 (`measure --base
  57931b9 --variant shielded-targets=casts`, on top of appliedHitTargets) 7b54 +11.2 → +2.5%, the several-targets row
  |damage error| 6.6 → 4.9%, plain unchanged, no other log moved (6339 and f574 read it, no hold-out does). Measured
  2026-12-01 before that: the row 5.0 → 5.8% (7b54 +2.7 → −5.9%: Camille's 3.07 s and Si's 3.40 s landings and the 4.40 s Heat burst
  they make there uncounted, and Laevatain's 36.84 s combo lands nothing, its kit hit's `if` finding no Combustion or
  Corrosion on the shielded target; 6339's 14.03 s Camille landing, uncounted before as in a kill gap, now shielded);
  plain unchanged. With battle-sub-skills `main-only` on top 7b54 +2.5% (its 47 s twins then fit and count; that
  reading measured worse on the development logs and the hold-outs)
- `landings`: the row 5.0 → 7.3% (6339 +0.2 → −5.3%: Laevatain's 32.24 s battle skill's explosion and dots and Si's
  10.93 / 11.03 s slashes uncounted, which had offset its log-only; 7b54 −6.9%)

## hitless-presses

The press may have done nothing (a variant the slot held, a press the game dropped), or landed without its damage
being logged. Read only by the log check's replay (packages/logs replayrun.ts inferredPress).

- `inferred`: (within 1.5 s), a run of a decided game buff starting there that the replay gives with the press and not
  without it: pending/zmdlogs-0c14fb3ce77d.json, Si's battle skill at 153.99 s (Jade Vessel's enemy_vul from 155.79 s,
  which only her battle skill's Immobilization gives; her Artful Intent then ending at the log's 181.00 s), and
  891566c224f8's Liino at 111.23 s (her stance's ATK listed from 111.65 s, the fight's last 0.3 s). Only with the
  log's own cast event (Alesh's 0c14 combo at about 12.5 s has none: not made). The press's own landings stand for no
  damage (the log would show it): the totals leave them out. Measured 2026-11-26 with enemy-away `absent` against
  `skipped`: 0c14 plain 172 → 293 (Jade Vessel on 160 hits, Rossi's 165.49 s Lift, the Endministrator's Crush at 4
  stacks), hold-out plain 80.3 → 80.6% (one log +12 plain, its hits closer, its total further: 7.5 → 8.4% the hold-out
  mean; as 0c14's −3.4 → +2.7%, the readings that now fit raise the total onto what the replay over-predicts
  elsewhere: 0c14's Rossi, 58 replay-only landings, 0.30M)

## listed-casts

The game may have landed the cast's hits without the log recording them, or the buff came from something no kit
models. Read only by the log check's replay (packages/logs castassembly.ts castsFromHitBuffs).

- `inferred`: (on the path that has it: a chance jump's taken), when exactly one kit hit of the team applies the buff
  (no trigger or other hit), no cast of its skill starts from 2.5 s before to the run, and its operator has no logged
  hit from the cast's start to the hit; its own landings stand for no damage (the totals leave them out).
  pending/zmdlogs-0c14fb3ce77d.json: Alesh's combo at about 12.0 s, its Rare Fin slam's P3 team ATK listed from 13.25
  s and its hook's natural SP the second Thermite Cutter layer from 12.71 s, with no hit or cast event of it

## combo-curve

The compiler samples the guess (packages/data skillData.ts slowdownOf) and keeps the curve's name on the timing; a
reading resamples it for the timeline (createContext) and the log tools' stop lists (timeline/curves.ts
withCurveReading). Simulations read it too.

- `middle`: measured again 2026-12-03 (round 38, with Si's combo starts from their batched slashes:
  docs/tried/2026-12-03-si-batched-combo-starts.diff; scratch/measure/2026-12-03T19-35-45's variant 1) against `guess`: verified plain
  78.9 → 76.7%, development 85.1 → 84.0% (13 better, 24 worse), hold-out 76.3 → 75.4%. Si's casts 8 frames earlier
  didn't make a later ramp fit, though db87's Laevatain (pressed 0.12 s before Si's combo at 40.90 s, her frame-13 hit
  logged at 42.00 s) and 6a02's Corrosion (a tick ahead at Si's slashes) ask for the world held longer there

## combo-operator-hold

Across a combo's stop an operator's own cast runs late by about 140 ms (4.2 frames) a combo, the enemy's ticks by 57
ms (1.7 frames), bursts 181 ms (docs/open-problems.md "The enemy's clock"); the operators' excess sits in the stop's
first half, not after its end nor before its start (scripts/probes/combo-hold/edges.ts). Simulations read it too
(timeline/clock.ts slowDown), and since round 36 of the friction rounds the log placement's held starts (logcasts.ts
placeWith, clock.ts operatorHeldStops: the same extra-frames rule, comboExtraHold): the readings' measures below are
from before, when a variant moved only the replay's clocks (db87's 41.04 s Laevatain press, logged at 40.78 s, places
at 40.90 s under `4f` and `plateau-0.7`, 40.78 s under `flat`).

- `3f`: measured 2026-11-26 against `none`: verified plain 78.0 → 77.4%, development 69.0%, hold-out 80.6 → 80.5%,
  earlier pending 67.3 → 66.4%
- `plateau-0.6`: (the world keeps combo-curve's: 0.01 to 40%); about 2.4 frames more on a 24-frame combo, in
  proportion to its length
- `4f`: measured again 2026-12-03 (round 38, on Si's combo starts from their batched slashes, docs/tried/2026-12-03-si-batched-combo-starts.diff;
  scratch/measure/2026-12-03T19-35-45's variant 2) against `none`: verified plain 78.9 → 78.1%, development 85.1 →
  85.0% (6 better, 14 worse), hold-out 76.3 → 76.2%, earlier pending 86.8 → 85.6%
- `plateau-0.7`: measured 2026-12-03 (the same run's variant 3) against `none`: verified plain 78.9 → 78.6%,
  development 85.1 → 85.0% (6 better, 12 worse), hold-out 76.3 → 76.2%, earlier pending 86.8 → 86.1%
- `4f-episode`: (2026-11-28) the frames once per episode, at a slow-down that starts while none runs
  (scripts/probes/combo-hold/episodes.ts: a cast across one combo is 212–285 ms late whatever its hold, 291–615 ms;
  across two pressed together about as late; `5f-episode`, `6f-episode` the same with 5 and 6 frames, earlier pending
  83.4% each). Against `none`: verified, development and
  hold-out plain unchanged, earlier pending 84.6 → 83.9% (4bfc −36 against `4f`'s −97; 3aa6 −40). The loss: the
  replay's landings are pinned to the log, and the hold moves what of a cast isn't pinned, Zhuang Fangyi's strike_n
  stack on her clock (3aa6 21.26 and 32.90 s: the strike's `if` fails, and every later strike takes the one before's
  value), while her strike at 21.26 s after Arclight's combo lands where `none` puts it (−10 ms): not every
  operator's cast is held more. `6f-episode` measured again 2026-12-04 (round 39, on the batch rule of
  docs/tried/2026-12-03-si-batched-combo-starts.diff; scratch/measure/2026-12-04T04-14-08's variant 2) against the
  rule alone: verified unchanged, development plain 86.0 → 85.9% (7 better, 17 worse, 5 mixed), hold-out 76.0 →
  75.9%, |damage error| 3.7 → 3.8% (2 better, 7 worse), earlier pending 86.8 → 85.9%
- `6f`: measured 2026-12-04 (round 39, the same run's variant 1, placement and replay both reading it) against the
  batch rule alone: verified plain 78.9 → 77.7% (b7b3 49 → 43: Si's ultimate at 2.67 s placed 6 frames early, Tangtang's
  combo at 4.27 s inside her own ultimate stop, which the timeline doesn't hold her by, operatorHeldStops does; her
  Amp ends early), development 86.0% (8 better, 18 worse; db87 224 → 234, the Laevatain press before Si's combo; 2de9
  494 → 478, Zhuang Fangyi's strike stack), hold-out 76.0 → 75.8% (1 better, 8 worse), earlier pending 86.8 →
  85.9%. The teammates' landings after a combo run about that late whatever its operator and length
  (scripts/probes/combo-hold/edges.ts --by-op: within 0.8 s of the end, Si's 24 frames 232 ms, Camille's 18 191,
  Laevatain's 18 179, Arcane's 9 210, Liino's 28 263, Tangtang's 26 245): the excess is a constant a combo, not a
  share, and not on every cast
- `flat`: measured 2026-12-04 (the same run's variant 3) against the batch rule alone: verified plain 78.9 → 77.5%,
  development 86.0 → 85.9% (7 better, 18 worse, 7 mixed), hold-out 76.0 → 75.8% (2 better, 7 worse, 5 mixed),
  earlier pending 86.8 → 86.1%

## unlogged-tails

The logs record every landing that lands (enemy-away). Read only by the log check's replay (packages/logs replayrun.ts
tailCuts: ReplayCastOptions.endsAt).

- `cut`: the guards: each of its logged landings its own, not a variant's, when the log has no hit of its operator's
  casts that another cast doesn't hold from there to 1.5 s after its first later landing, that landing is outside the
  away stretches and the fight's last 1.5 s (0.5 s since round 21) with a logged hit of anyone within 1.5 s after
  it, and no decided game buff the replay starts at one of the tail's landings (or the frame after) is listed as a new
  run within 1.5 s
  (the earliest such cast first, the replay made again after each; a run another cast started in the tail's
  time keeps nothing: pending/zmdlogs-d774d0ce7bd3.json, Zhuang Fangyi's Empyrean battle skill at 103.28 s, three
  strikes logged, was kept by a gear set's team ATK from Arcane's ultimate hit at 107.07 s, two frames before a tail
  strike; measured 2026-11-27: d774 plain 388 → 405, +4.9 → −1.4%, no other log's verdicts moved, hold-out unchanged):
  pending/zmdlogs-0c14fb3ce77d.json, Rossi's battle skill at 35.40 s (its two charge hits logged, no Lift at frame 35,
  no wolves, no bleed: the Vulnerable stack the Lift would add isn't there at 53.57 s, where the log has her Lift's
  hit but neither its Lift status nor the follow-up; with it the Endministrator's combo the Lift set off and its
  Essence Disintegration ATK go, and 43.5–60.2 s read plain). Measured 2026-11-26 against `kept`: 0c14 plain 293 → 336
  (its total +2.7 → −3.2%: its hits that now fit were over-predicted with what the tail gave, its Rossi and Si
  under-predicted elsewhere), development plain and verified unchanged (9c6e −13.2 → −13.5%, Liino's combo hit2 at
  48.73 s out of an under-predicted total), earlier pending 67.3 → 67.7%, hold-out plain unchanged, mean |damage
  error| 8.4 → 8.3% (1 better, 2 worse, totals only). Without the listing check and the fight's-end rule the first cut
  lost db87 15 plain (Camille's ultimate, whose gear-set and weapon buffs the log lists after its unlogged hits) and
  2fd9's killing Crush. Since round 21 (2026-11-27; docs/journal/2026-11-27-19-tail-cuts-what-the-shown-hit-guard-stands-for.md)
  the cast's own logged landings are no evidence (its last one, logged a fraction of a ms past its frame's time,
  had passed the "later hit of its operator's casts" test: 143 of 217 kept tails), and what that test stood for is
  read instead: a logged hit no cast holds with a tail landing's event within 16 frames of it (`landed`), a logged
  status hit of its operator whose nearest status landing the tail set off (`status`: c4f3's Pogranichnik battle
  skill at 108.08 s, the Breach logged at 109.01 s), and a cut whose replay loses a logged hit's landing is undone
  (`needed`, replayrun.ts cutTails: 9847's Liino battle skill at 75.44 s, the volley timer it opens at its frame 45
  and the volleys logged from 78.36 s); the fight's end is 0.5 s (0eef's Liino combo hit2 at 8.80 s, the team's hits
  logged to 10.03 s). Measured against fa2c2ad: plain unchanged in every group but several targets 71.6 → 72.1%
  (7b54 +4); mean |damage error| development 1.3 → 1.2% (15 better, 4 worse), verified 1.6 → 1.5% (0eef 2.3 → 1.3%,
  4e5e −3.0 → −3.3%), hold-out 5.9 → 5.9% (4 better, 4 worse, the worse ones basic-attack totals), several targets
  4.6 → 7.6% (6339 +0.1 → −10.4%: Laevatain's 21.60 s finisher hit_2, 10.2% of the fight, no log line). The worse
  ones are under-predicted fights whose unlogged tails had cancelled part of it (db87 −1.5 → −2.2%: Laevatain's
  38.57 s ult_attack2 hit, 38,477, no log line), as at `cut-all`'s adoption
- `cut-all`: (a dodge, a swap, the next attack). pending/zmdlogs-207fff414d82.json 17.42 s: Rossi's not-controlled
  attack 4 (hit_ai, frames 195–213) lands two of its five hits, her next cast 2 s later; 20.72 s the same, under her
  battle skill. Measured 2026-11-26 against `kept`: plain as `cut`; mean |damage error| development 7.0 → 6.9%,
  hold-out 8.4 → 8.3%, earlier 4.0 → 4.0%, 8 development logs' totals closer, 6 further. The default since 2026-11-27,
  measured against `cut`: development mean |damage error| 3.5 → 3.4% (14 better, 6 worse, all six under-predicted
  fights whose unlogged basic tails had cancelled part of it: 5082 −0.2 → −0.7%, db87 −1.2 → −1.5%), replay-only 3.8 →
  3.6%, 207f +1.6 → +0.4%; development plain 81.5% (4a64 209 → 207: two logged attack-4 hits at 16.93 s had matched
  the cut tail's landings 0.30 s later, now Arcane's first attack 4's with its set's Nature DMG), hold-out 6.3% (4
  better, 3 worse), earlier pending 1.4 → 1.3%, verified 4e5e −2.9 → −3.0%

## totals-crits

Read only by the log check's totals (packages/logs enginecheck.ts engineReadings, critFromValue), not by simulations.

- `read`: (a crit's factor is ×1.5 or more, so the value says which), else at expected crits:
  pending/zmdlogs-0c14fb3ce77d.json, Rossi's first ultimate (25.2–27.7 s), ×1.032 below the log on every stab (Alesh's
  weapon layer the replay lacks), 17 of its 28 crit-unknown landings crits by their values (18.5 expected), its two
  finals among them (326,856 and 108,952, counted at expected crits as 250,328 and 83,443). Measured 2026-11-26
  against `expected`: mean |damage error| verified 2.0 → 1.5%, development 7.0 → 6.9%, earlier pending 3.9 → 3.6%
  (0c14 −2.8 → −1.3%, b6aa −5.5 → −2.3%, 99fb −1.9 → −0.3%), hold-out unchanged; plain counts unchanged (a totals rule
  only)

## check-crits

Read only by the log check's readings (packages/logs enginecheck.ts readingBasis), not by simulations: it decides
which of a hit's two crit readings is plain and which is an assumption.

- `replay`: (critSource shown, layers or values: every development log leaves the crit out of Rossi's ultimate stabs,
  whose Seething Blood extras at the stab's ms show it, and Yvonne's ultimate, whose values show it), the other
  reading labelled `no crit`; no crit elsewhere

## enemy-hp

Read only by the log check's replay (packages/logs replayrun.ts loggedEnemyHp), not by simulations: a simulation's
scenario says the HP (TimelineScenario.enemyHp).

- `kill`: (Si, eny_0134_jsspsi: two lives); a fight whose total is the data's Max HP as under max-hp. Development logs
  2026-11-24: Chen's hits in d4fb below half the logged total ×1.16 the reading without Shadowless (89 hits), above it
  ×1.00 (79); Alesh's ultimate ×1.5 exactly where a life's HP was below half in a9d7 (6 of 6), ad7f, 4e36 (2 of 2
  each), 0c14 (2 of 3); a27b (the data's Max HP) fits Shadowless on below half and off above, both sides (in-game test
  69)
- `max-hp`: any other none, and a condition on it never holds (the replay until 2026-11-24)

## combo-press-in-stop

Read only by the log check's replay (packages/logs replayrun.ts heldPress, through CastSkillOptions.cooldownFrom),
not by simulations: a simulation's combo starts its cooldown at its press, which is its cast (round 59,
docs/open-problems.md "Time gates" item 4).

- `press`: a combo placed inside a teammate's ultimate stop runs its cooldown from the stop's start, its window's
  opening or its own ready frame, whichever is latest. Of the development logs' combo pairs whose next press came
  0.6–1.9 s before the replay's ready frame (no rate buff, no setter between), the first cast lay inside a teammate's
  stop in 7 of 9, against 202 of 871 pairs over all; inside an ultimate stop the placed start sits 0.1–0.8 s before
  the stop's end with the first landing after it, and the press at the stop's start makes 0c14 129.73 s (+0.67 s),
  2ffa 73.60 s, 8f32 80.63 s (+0.54 s), 543f 19.40 s (+0.43 s) and c4f3 156.43 s (+0.74 s) fit; of 39 combos placed
  inside another's ultimate stop as a pair's second, one (d7fb 41.13 s, Typhoeus, −0.53 s) would have been pressed
  before its ready frame at the stop's start, which the ready-frame bound keeps out
- `cast`: its placed start (the replay until round 59)

## combo-window-cooldown

**Stands: `shut`**, the default since round 97, for every operator (Typhoeus's icon also comes up at the cooldown's end
itself, if she holds 8 Signs then, since round 99: below). A simulation's numbers under `ready` are off: its window's
end is set ahead and lengthened by the stops before it opens (round 99's review; the round that removes the reading takes
this out). Decided by the logs in round 94; rounds 47 to 96 played `trigger`, after presses a fraction of a second past a
trigger inside the cooldown, which are cooldowns placed too late. Every reading's icons were laid over all 1715 regular combo presses of the
103 development logs (scripts/probes/timing/cooldown-triggers.ts collects, cooldown-triggers-report.ts prints; `--cases` the
disputed presses one a line). What each option leaves unexplained:

| option | presses with no icon | presses past an older icon from inside its cooldown | that icon pressed first | past an icon whose owner was in her ultimate |
|---|---|---|---|---|
| `trigger` | 150 | 78 | 6 | 8 |
| `trigger`, queued from the trigger | 150 | 110 | 3 | 11 |
| `ready` | 137 | 191 | 13 | 11 |
| kept in the last 2 s | 154 | 30 | 3 | 2 |
| kept in the last 1 s | 164 | 14 | 3 | 2 |
| kept in the last 0.5 s | 170 | 8 | 2 | 2 |
| kept while the condition is still true | 163 | 35 | 3 | 7 |
| `shut` | 200 | 0 | 0 | 2 |

(An ordinary older icon is pressed first 116 times and passed 56, Liino's 16 the most.) The 78 and the 50 presses
`shut` adds are the old "87 against 47".

- **What tells the two groups apart is the time before the cooldown's end, and it falls like our error, not like an
  edge.** Pressed within 2 s of coming up, before another trigger: an ordinary icon 83–87%; a trigger in the
  cooldown's last 0.25 s 63%, 0.25–0.5 s 71%, 0.5–1 s 49%, 1–1.5 s 30%, 1.5–3 s 20%, 3–6 s 9–15%, and past half a second
  about half of those presses come before our cooldown's end, which no reading allows. The players press an ordinary icon within
  1 s 41% (the slowest third of the logs) to 83% (the quickest) of the time, and one from inside the cooldown 22–25% in
  both: the quick ones leave it as often as the slow.
- **The pressed ones follow the trigger, not the cooldown's end.** An ordinary icon is pressed a median 0.77 s after its
  trigger. After a trigger 0.5–2 s inside the cooldown (Typhoeus left out) 28 presses come at a trigger's delay, not at
  the end's, 14 of them before our cooldown's end (corrected in round 95: round 94 counted 35 and 19, its report
  ignoring a cooldown's later cuts). A kept icon would come up at the end
  and be pressed 0.77 s after it. So in the game those cooldowns were over at the trigger: ours end late there, by up
  to about 2 s, and the trigger was an ordinary one. Round 95 (open-problems "Time gates" 9): Tower 25's rate and, by
  elimination, the log's first press placed late beside a teammate's stop, one case (4d60) unexplained; no error of the
  cooldown's own on the 475 with no stop there. In the last 0.5 s the two can't be told
  apart (31 presses, 0.67 s after the trigger, 0.47 s after the end): a grace of half a second is as good as our cooldown
  ending that much late, though the shared key was used past 8 such icons and took 2 first.
- **None of the 78 icons was ever pressed from that window.**
- **Likelihood** (786 cooldowns with a trigger inside; an icon pressed at the ordinary rate, a dark combo almost
  never), each option allowed cooldowns that end late, the lateness fitted on half the logs (43, by the parity of the
  id's first characters) and judged on the other 49: against `shut`, `trigger` −274 and −248, `ready` −493 and −473,
  kept in the last 2 s −97 and −74, still true −123 and −60, kept in the last 0.5 s −14 and −2, 0.25 s −8 and 0. With our
  cooldowns taken as exact, `trigger` −378, and a kept last 0.5–1 s +70 to +81: that is the 0.5–2 s group above, whose
  presses come before the end. By log 78 prefer `shut`, 3 `trigger` (at most 3.8), 11 neither; by trigger kind every
  one with over 10 cases but `burstApplied`, by operator every one with over 5 but **Typhoeus** (+13).
  **Corrected in round 95** (771 cooldowns, later cuts followed, at 15950f43; the unfitted half against `shut`): `trigger` −275,
  `ready` −507, kept in the last 2 s −77, 1 s −12, still true −75, the last 0.5 s +0.6, 0.25 s −3; by log 79 prefer
  `shut`, 6 `trigger` (at most 1.8), 9 neither. The verdict stands.
- **A state still true at the cooldown's end** isn't it: 35 of the 78 passed icons had it and 35 of the 51 pressed.
- **The owner's hard case** (2026-12-22: with an icon at the front whose operator is in her ultimate, nobody's combo
  fires): `trigger` has 8 presses against it, `shut` 2 (3aa6 28.13 s, its trigger 0.1 s after the cooldown's end;
  6271 83.33 s, Tower 25).
- **The game data** has no field for it: every opener is a TriggerComboSkillAction without a condition on the cooldown,
  or Typhoeus's buff; what the skill does with it is native code. A hint: the stage buffs that reset a combo's
  cooldown and light it (`buff_cc_chr_combo_skill_extra_trigger…_reset_cd`) trigger 0.033 s after the reset, not with it.

`shut` measured beside 8db6f25a (every log, `--unaided`): no verdict but 2ffa's one hit (plain 370 → 369) and abfd (417 →
414, damage 3.1 → 0.9%), hold-outs' plain 74.7% and mean |damage error| 2.5% unchanged, one better. Presses with an
older icon up from inside its cooldown: development 63 → 0, hold-outs 33 → 0, all older icons 180 → 121 and 91 → 59;
shut presses 22 → 65 of 1263 and 10 → 22 of 583 (the hold-outs were not used for the rule: 33 presses explained for 12
lost). The unaided simulation −25.2 → −27.1% over 97 fights (401 combos dropped against 317): it makes the logged presses, and those
behind a cooldown that ends late in the engine find no icon. Those cooldowns are Tower 25's rate, fixed in round 95, and,
by elimination, the log's first press placed late (open-problems "Time gates" 4 and 9).

The teams' sustained DPS under `shut` (team-ab --variant, 32 seeds, both starts' mean, the lists as tuned under
`trigger`, so an upper bound of the loss): Estella −10.3% ± 0.4, Ink Melt −9.7% ± 0.8, Si-Mimino-Rossi-Akekuri −13.7% ±
0.6, Typhoeus-Kay −14.6% ± 0.4 (−11.2% ± 0.6 with Typhoeus keeping `trigger`), Typhoeus-Perlica −7.4% ± 0.8 (−5.8% ±
0.8). Three example scenarios stop playing: ink-melt-zero (Si's combo at frame 1287) and both typhoeus-arcane-liino-perlica
scenarios.

**Typhoeus: her icon comes up at her cooldown's end if she holds 8 Signs then** (round 99, kit assumption
`typhoeus-combo-kept`, default `ready`: her trigger cooldown_end on the event `comboCooldownEnded`, 6 s from there). Only
her combo takes Signs away, so that is a Sign at 8 made since the combo took them. Her 70 presses in the 25 development logs with her,
nothing fitted (scripts/probes/timing/typhoeus-icon.ts collects, typhoeus-icon-report.ts prints). "Cast event": the press
at the log's own event, the cooldown's end her previous event plus the cooldown, the event's lag cancelling; "placed": the
replay's start, 0.6–2.4 s late in fc63, 9090 and 00ae.

| her icon | presses with no icon, cast event (half a, half b) | placed |
|---|---|---|
| `shut` | 20 (12, 8) | 19 |
| kept 6 s from the Sign | 10 (5, 5) | 11 |
| a Sign at 8 inside kept to the cooldown's end, 6 s from there | 1 (1, 0) | 4 |
| the same, until pressed | 0 | 0 |
| **up at the end if she holds 8, 6 s (`ready`)** | 3 (3, 0) | 6 |
| up whenever she holds 8 | 2 (2, 0) | 3 |

- She holds 8 Signs at 22 cooldown ends and presses after all 22; in 17 with no new Sign first, a median 1.3 s after the
  end where the last Sign came under 6 s before it (10), 3.1 s where it came 6–13 s before (7). An ordinary Sign off
  cooldown is pressed a median 1.3 s after it (46). The three left over: 9c6e 26.17 s follows an away stretch, 8bca
  78.14 s comes 0.07 s before our cooldown's end, and c77c 135.13 s on the frame of the 8th Sign that brings its icon; the
  replay finds both open.
- **She must still hold the 8 at the end.** The combo takes all her Signs 35 frames in, and a Sign made at 8 before that
  brings no icon later: at three of c77c's ends (92.07, 104.77 and 115.73 s, with 4, 1 and 3 Signs) teammates' newer
  combos were pressed past where that icon would be.
- **Her icon's place in the shared key's queue is the cooldown's end**, not the Sign's (timing.ts queueFrame): an icon that
  came up between the two goes first.
- **Not decided:** whether the icon goes after 6 s (the ordinary window, played) or stays until pressed: three presses sit
  at the limit, 5.8–6.2 s after the end by their cast events (a1aa 5.79, 9090 5.98, fc63 6.15), and the replay, which
  places them up to 1 s later, finds those shut that it places past 6 s: a placement's error, not the rule's.
- **In the replay** (at f93e0dc6) 4 of the 70 find the window shut, 17 before: 9c6e's, and three placed late, 9090 60.63,
  fc63 35.97 and 00ae 54.97 s (its cast event at 53.47 s, the window up to 53.70). Hold-outs 15 → 12. No verdict moved.
- **The count against it:** development presses made past an older icon rise 140 → 145
  (scripts/probes/timing/combo-order.ts `--list`). Four of the five are teammates' combos pressed while her icon is now
  up: 8bca 58.37 s (Liino) and fc63 78.93 s (Perlica), and 00ae 75.00 s (Gilberta) and 8bca 59.20 s (Arcane) inside one
  slow-down, where the order isn't known; the fifth is her own press past Arcane's icon (c77c 47.63 s, inside one too).
  And three passed her icon before as well, but one a press of hers had run in, now a new one: 543f 12.47, 14.90 and
  19.40 s. So five clear cases against the 13 presses that now find their icon.
- **Dropped:** a window opened at the Sign with its end set to the ready frame plus 6 s (openCombo `onCooldown`, commit
  4473ee38). The stops between the Sign and the cooldown's end lengthened the icon by as much (7–11 s in fc63 and 1d91),
  and a cooldown moved after the Sign left the window's end where it was (18 s after a reset, none after a slower rate).
- **Why only she** isn't in the data. What listens to combo_trigger_combo isn't exported. Nothing adds a Sign over time:
  arrow_energy's `recover_time` and `auto_enhance_rate` are read by nothing, arrow_recovertimer (which would add Hunting
  Arrows, not Signs) and combo_skill_arrowrecover_speedup are created by no file, and a 24 s timer restarting at each
  combo would have run out before only 2 of the 17 presses. The hover's own combo_trigger_combo pulses
  (floating_attack4, floating_attack5, floating_end) and a grounded Final Strike explain none that this doesn't.
- **Against it, the owner.** Test 124 (2026-12-05): "her combo never comes up unless something happens that'd trigger an
  extra sign, even if she was already at full signs"; test 127 (2026-12-06): a Sign during the cooldown doesn't stick. On
  2026-12-23: "I haven't tested for that, precisely, but there are cases when I've needed to do something that'd give her
  signs to trigger her combo. But that's only a one sided result", and those were not her combo left unused: "she's the
  main DPS, that'd be just bad play". Under this rule such a moment comes only once an icon ran out unpressed or below 8
  Signs, so what the owner saw isn't explained; the logs' 20 presses outweigh it.

`typhoeus-combo-kept` was a kit reading before (rounds 53 to 96, `trigger` its default, gone in round 97);
docs/tried/2026-12-22-typhoeus-kept-under-shut.diff is that form, 6 s from the Sign (10 presses left without an icon, above).

- `shut`: the engine from batch 3 (T5) to round 47, and since round 97.
- `trigger`: the default from round 47 to 96, a window kept from inside the cooldown replaced, not merged, by an event
  after it (9c0b's and f4d7's Si: merged, her finisher read the count of an event inside the cooldown, 31 and 18 hits worse).
- `ready`: ruled out three times (rounds 47, 49 and 94: of the presses after a trigger whose 6 s ended inside the cooldown,
  every operator but Typhoeus has 36 a median 0.57 s after a fresh trigger and 4 before one, though under `ready` the
  button had been lit for seconds: scripts/probes/timing/kept-triggers.ts).

## combo-window-press

Round 49 (open-problems "Time gates" item 5): Kay's shut presses in 6271, a Tower 25 fight (the combo rate cuts her
cooldown to 2.3–3.3 s), come 2–3 s after her previous combo, inside the window that press used (72.57 s: the window
from 67.60 s, used at 69.50 s; 101.17 s: from 95.37 s, used at 95.50 s). (c77c's Liino at 118.27 s, her cooldown
3.08 s, is past the end of the window from 109.90 s her 111.67 s press ran in: shut under both.) Wulfgard presses
twice from one window across a cooldown reset, two combo hits with no trigger between: 8056 29.23 and 30.20 s (Si's
ultimate at 28.88 s resets the team's combo cooldowns), a7a7 48.14 and 49.92 s. Where a cooldown is longer than the
window and nothing resets it (most combos) the two readings are the same.

**Round 102: a plan, reviewed 2026-12-23 ("go after changes": the changes are in it, "What changes" below); round 106
makes it.** Two parts, their evidence judged apart, landing together (7 of the 12 shut presses need both): (1) a press uses its icon up
(`used`); (2) an operator's own combo may light her icon like anyone's (the ban, engine-rules K20, goes). Counts at
69376591 to 7973e7af, the 97 one-target development logs unless said.

**Investigated:** (round 102) whether a used icon can be pressed again is no question for the owner: the logs' 5 of 185
(below) answer it.

*Why `kept` goes.*
- **A used window isn't pressed again.** Where a press left a window open and its combo came off cooldown inside it, with
  no new trigger, it was pressed in 2 of 100 cases that lasted 0.7–2 s and 3 of 85 that lasted longer; an ordinary icon
  is pressed within 2 s 83–88% of the time (`node scripts/probes/timing/cooldown-triggers-report.ts <rows>`, sections 6
  and 1). Four of the five have a new trigger on the press's own frame or in its slow-down; 3aa6 41.30 s is the fifth.
- **It isn't an icon in the queue.** At 120 combo presses a fresh icon and a pressed window were both up: the fresh one
  was pressed 110 times, the pressed one 8, neither 2. Without the three logs the idea came from (c77c, 6271, 8056): 81,
  77 / 3 / 1. With the pressed window the older of the two: 73, 67 / 5 / 1. An ordinary
  older icon goes first 116 times of 172. Spread over the pairs, at most 4 each
  (`node scripts/probes/timing/icon-life.ts --from <rows> --queue`).
- **What round 49 needed it for has other causes.** 15 presses stand on a pressed window alone; the list is below.
- The data has no field for it: only Xaihi's, Rossi's and Liino's trial's triggers are in the files
  (TriggerComboSkillAction), the rest is native code with one 6 s setting (`comboSkillPendingInterval`).

*Why the ban goes.* It was an assumption with no evidence.
- **The text excludes the own combo where the game does.** The Endministrator's says "when another operator in the team
  deals DMG with combo skills". No other combo's text does; Kay's says "Arts Burst DMG is dealt to the enemy", and her
  combo "forcibly applies a Nature Burst". The files hold no trigger of hers, so no source filter can be read. The one
  aura that leaves its owner out is Liino's trial's (`chrdung_combo_teammate`).
- **The logs press those icons at the ordinary rate.** Own combos lit 11 icons no one else had (Kay 10 in 6271 and c77c,
  Arcane 1 in b7b3): all 11 were pressed; of the same two operators' other windows 318 of 326.
- **It touches few.** The own combo's event comes 0.4 to 3.2 s after the press (Kay's burst mostly 1.7 s), inside
  her cooldown, where it is lost (combo-window-cooldown `shut`). In these logs own combos made 411 such events: Arcane 209,
  Kay 81, Wulfgard 66, Chen Qianyu 52, Fluorite 3; outside the cooldown fell only Kay's 14 and one of Arcane's. So the new icons are
  Kay's under Tower 25's combo rate, and anyone's whose cooldown is reset while the combo is under way (Si's ultimate,
  Wulfgard's own at P5). Antal and Mimino have such triggers too and no case here.
- **Its worth is being right about the game, not a number:** in the example teams it changes nothing (0.1% in one casual run).
- **It makes both engines simpler.** The TypeScript engine loses one condition of openCombo. The lean core loses the
  flag `not_by_own_combo`, its check, the `behind` it is passed for and the compiler's line, with the exception for a
  combo's own next sequence (Rossi's), which needs none without the ban.

*The readings side by side* (103 development logs; shut presses and older icons by measure's Time gates line):

| | shut presses of 1769 | older icon up | of them pressed windows | unaided, mean (mean of the absolute) |
|---|---|---|---|---|
| `kept` (now) | 98 | 204 | 67 | −26.0% (26.2%) |
| kept, but not in the queue | 98 | 133 | 0 | −25.2% (25.4%) |
| `used` alone | 116 | 131 | 0 | −25.5% (25.6%) |
| own combo alone | 98 (worked out from the three logs it touches) | not counted | not counted | not run |
| `used` and own combo | 112 | 134 | 0 | −25.4% (25.5%) |
| the same, with heldPress mended | **110** | 136 | 0 | −25.4% (25.6%) |

No log's verdicts move under any of them. "Not in the queue" has the best unaided mean, but it is a window nobody sees,
rarely pressed. Two fights get much worse under `used` (c7dd −24 → −36%, 6a02 −28 → −39%): a combo of Si's that the
simulation had pressed from a used window, the trigger the log has for it coming later or not at all there.

*heldPress* (packages/logs replayrun.ts, combo-press-in-stop) reads the combo's window, even one long run out, to find how
early a press inside a teammate's stop could have come. With none at all it falls back to the placed frame, so under
`used` c4f3's Gilberta press at 84.20 s starts her cooldown 1.3 s late, and her next two find no icon. Mended: no live
window counts as unknown, the stop's start stands.

*The 12 presses the plan shuts, that `kept` left open* (the errors it was hiding: open-problems "Time gates" 11 to 13):

| press | the trigger that explains it | how sure |
|---|---|---|
| Wulfgard 1a77 13.57 and 81.63, 8056 8.40 and 114.77 s | his own grenade's Heat. He presses 1.5–2.5 s after his last press on a 17 s cooldown, so his ultimate (P5: resets it) lies between the two; we place it 1.1–2.2 s before the first | shown by the cooldown; the first press belongs before the ultimate |
| Wulfgard a7a7 49.50 s | his own grenade's Heat, 0.6 s before Si's ultimate resets the cooldown | plausible |
| Kay 6271 72.57, c77c 99.93 s | her own burst, 0.2 and 0.1 s before our cooldown's end (Tower 25) | likely: the edge below |
| Kay c627 63.07 s | Tangtang's burst, 0.23 s before it | likely |
| Kay 8bca 79.40, aff7 35.00 s | Arcane's Infliction 1.2 s and Arcane's burst 1.4 s before it; pressed 0.47 and 0.37 s before our end | the cooldown ended earlier than ours |
| Tangtang c28e 118.40 s | Arcane's Infliction and burst 2.0 and 1.7 s before it, pressed 1.4 s before our end (Tower 25) | the same |
| Arclight 3aa6 41.30 s | Zhuang Fangyi's battle skill, logged at 40.41 s and placed at 42.89 s, consumes the Electrification | plausible |

*Is the cooldown's edge one error?* No common shift: of the triggers in the last 0.1 s before our end 8 of 19 were pressed,
which a cooldown that always starts 0.1 s or more too late would make about 17. From 0.1 to 0.4 s before it 13 of 15
were (few cases), from 0.5 to 1 s 10 of 32, from 1 to 2 s 12 of 97, from 2 to 3 s 1 of 82; in the first 0.3 s after it 35 of 42. The early ones
lean to cooldowns whose press came within 2 s after another's combo or ultimate (0.5 to 1 s before: 8 of 17, against 2 of
11 with none), as round 95 found: a press inside or beside a teammate's stop is placed late, and its cooldown with it.

*The hold-outs, once, for the last row:* no verdict or damage moved; older icons 87 → 41 (pressed windows 47 → 0); but
**shut presses 12 → 29 of 583**, 17 more where the development logs' 0.7% would give 4. That run had heldPress mended
already, so c4f3's fault is none of them. This speaks against the plan or for more of the same causes there (Tower 25,
Wulfgard, Kay), and can't be told without looking at them.

*One more hold-out count, its criterion fixed on 2026-12-23 before it ran:*
- The quantity: of the windows a press ran in whose combo came ready again with no new trigger, how many were pressed.
  Section 6's rule as it stands, over the same rows (own-combo triggers counted as triggers). Two totals over all
  hold-outs; nothing else is printed or kept: no log, operator, combo or stage.
- The development logs: 5 of 185 (2.7%); with the six several-targets logs 5 of 188.
- At or under 8%, a used icon doesn't come back by itself there either, and the first part stands. At or over 25%,
  `kept` is real somewhere and the plan falls. Between them, or with fewer than about 30 windows: undecided.
- No further hold-out count for this plan, whatever comes out, but the final measure of the round that makes the change.

**The answer: 2 of 75 (2.7%), the development logs' own rate.** The first part stands. That the 17 are presses whose
trigger or cooldown the replay has wrong is an inference: section 6 leaves out a window with a trigger in the cooldown's
last 2 s, so at most 2 of the 17 are in that count. The review's check on the development logs supports it (round 95's
rows, own-combo triggers not marked): a press followed a trigger in the cooldown's last 2 s within 2 s in 5 of 81 cases
with a used window still up, in 33 of 155 without one, so an open used window makes a press no likelier. A fairer control than
the 2 s rate above, too: at the same operator's ordinary rate in the same log and the time left, 201 used windows that
came back would have given about 157 presses; they gave 17, own-combo triggers among them.

*The example teams* (32 seeds, both starts, 300 s, the lists tuned under `kept`; change of the objective, `used` and own
combo; own combo alone changes nothing in any of them unless said):

| team | precise player | casual player |
|---|---|---|
| Estella, Si, Akekuri, Arcane | −2.3% ± 0.7 | −0.1% ± 0.7 |
| Ink Melt | +0.2% ± 0.4 | −0.1% ± 0.7 |
| Si, Mimino, Rossi, Akekuri | −4.2% ± 0.8 | −1.1% ± 1.0 |
| Typhoeus, Arcane, Liino, Kay | −8.8% ± 0.8 | −1.4% ± 1.0 (`used` alone −1.3%) |
| Typhoeus, Arcane, Liino, Perlica | −2.4% ± 0.7 | −1.0% ± 1.0 |

All but that 0.1% is `used`. Probably the precise lists lose combos they pressed again from a used window (not checked),
which logged players hardly ever do. So the round that makes the change also searches the lists again, precise and
casual, on the lean core (needs round 105's searches on main).

*What changes, as reviewed:*
- **Both engines in one commit**, once round 105 is on main: `efsim rules` plays on the lean core and the log check on
  the old engine, so one without the other gives two answers and fails tests/lean-comparison.
- **`kept` is deleted, not kept as a reading** (as round 97 did with `typhoeus-combo-kept`), its diff in docs/tried: the
  `else` in casting.ts, the `pressed` field and its window event, `kept.pressed ||` in actions.ts, openerAhead's extra
  clause, the words in windowsview / gatesview, the lean core's pin and `OpenWindow.pressed`; and the ban on the own
  combo with its flag, check, parameter and compiler line.
- **The lean core's window isn't cleared at the press**: afflict.rs (`Repeat … again`, Arcane's touch) reads
  `opened().by` afterwards. Its end is set to the frame before now and `by` stays; `open()` ignores ended windows.
- replayrun.ts heldPress as above; K20 in docs/engine-rules.md and docs/combat-mechanics.md; open-problems "Time gates"
  9, which says the logs decided that a used icon comes back.
- **Edge cases:** a trigger landing before the press on its frame is used with it, one after it is lost to the cooldown;
  a refused press uses nothing; forced and `ahead` windows close at the press; own events now update `comboTrigger` too,
  which Arcane's touch can read. Unaffected: Rossi's sequence 2, Camille's Hunter Pursuit, comboPriority, the
  Endministrator (his kit says `by: "teammate"`). No loop: the cooldown is set at the press, so only a reset or Tower
  25's rate lets an own event through.
- **Tests, failing before, in both engines:** an own hit after a reset in mid-combo lights the icon; a press, then a
  reset, no trigger: no icon; the order of trigger and press on one frame. Then `smoke -- --examples` and repair for the
  fixed rotations.
- **It stops for a word with the lead** if a verdict or a damage total moves, if the development logs' shut presses pass 110
  or the hold-outs' 29 in the one final measure, or if the two engines differ outside these two rules.
- **Wulfgard's four are wrong without this rule too:** all four first presses (1a77 11.03 and 79.97 s, 8056 6.87 and
  112.90 s) sit inside his own ultimate, 26–41 frames before the kit allows them. 8bca, aff7 and c28e are assumed, not
  shown: `kept` needs our cooldown 0.4–1.4 s late, this rule 1.2–2 s.

- `used`: the engine's reading from batch 3 to round 49.
- `kept`: the default since round 49. The window stays open to its end through the press, its count used (a later
  press in it reads 1, as one the replay found shut, and its source is dropped) and replaced, not merged, by the next
  event; a press it ran in counts as shut for an opener inside the combo's own slow-down (replayrun.ts openerAhead).
  Measured as a variant beside 57e1f2c (every log): no log's verdicts, totals or biases moved; shut presses
  development 23 → 12 of 1202, hold-outs 22 → 9 of 566, earlier 45 → 43. A first form that kept the window's count
  and source too read stale counts (the opener's window not taken): hold-outs plain 76.0 → 75.8%, mismatch 8.8 →
  8.9%.
  Under `kept` a window a press ran in stays in the combo key's queue (combo-queue): timing.ts queueFrame makes it
  an icon again once its combo is ready, at the later of its latest opening and that ready frame. Since round 62
  (the round-60-measure-records report point 2) this is the one definition of "an icon up": the engine's iconQueue,
  which gatesview.ts pressIcons reads for measure's kept gate rows (GateRow.icons) and
  scripts/probes/timing/combo-order.ts reads for `--fresh` too. Before, the probe left such a window out (no icon)
  and took an operator's ready frame as the least of all its combos', where queueFrame takes the window's own
  combos (an own-skill window, Rossi's combo 3, by its own skill). On 4bfc, 79cc and 1d91 both paths now count 79
  presses, 26 with an older icon up, 5 of them behind a window a press ran in (class `pressed`). Whether the game
  shows such an icon is open: a press with only `pressed` older icons up would, under `queue`, have fired the older
  combo. Round 60 counted 37 such presses over the development logs at 18b8eb0 (open-problems "Time gates" item 9).
  Kay's and Wulfgard's second presses from one window show that a used icon comes back; they don't show where it
  then stands in the queue.

## combo-window-ultimate

Round 71 (the owner, 2026-12-19: "Rossi's Combo trigger stays visible, but greyed out while she's performing her
ultimate"; in-game test [140](../in-game-tests.md#test-140)). Greyed out is the engine's rule already: an
ultimate's ChannelingCastingAction cantCastSkill holds every cast of its operator (Rossi's frames 0–155, 5.17 s of
her own clock; her stabs and slashes land by frame 131). The logs agree: of every operator's combos that start inside
her own ultimate's action, 153 start after its cantCastSkill channel and 7 inside it (Arcane's five at frame 31–32 of
a 0–48 channel, Estella's at 35 of 0–60, Arclight's 2 frames early: placement, not a press); Rossi's five combos
inside her ultimate's action (0c14 122.92 s, 1b17 67.01 s, b657 30.76 s, d572 121.89 s, 4f7e 27.17 s) start at her
frames 165–216, after the channel and before the action's end (311): the combo cuts the ultimate's recovery, as the
engine lets it. (scratch probes of round 71; `zmdlogs casts <fixture> --json`, each operator's ultimate CAST and
her next combo CAST.) Round 72 made them a probe, scripts/probes/timing/own-channel.ts (the round-71-rossi-combo-ultimate
report point 2), which counts each ultimate's next own cast: over the development logs at 1f85bb17, of 301 logged
ultimates with a channel and a next cast, 30 next casts (11 combos) inside the channel, 2 at its end, 229 (62) after
it inside the action, 40 (11) after the action.

What the logs don't decide is whether the window's timer runs meanwhile. A window is on the world's clock: her own
time stop holds it (57 of Rossi's 155 channel frames), the rest of the channel runs it. Over the development logs
33 windows ran out in the replay inside their operator's own ultimate's uncuttable frames; two of them were pressed
soon after the channel on a window the replay found shut (d572 128.00 s, Rossi, 0.94 s after her channel; 8555
53.70 s, Camille, 0.2 s after hers), which `held` explains (and in d572 a Vulnerable 1.2 s before the replay's would
too); in four others the operator didn't press after the channel though the window would have been lit under `held`
(00ae 53.76 s Arcane, de6a 48.11 s Chen Qianyu, f4d7 54.78 s Camille, fc63 51.90 s Arcane: their combos' readiness
not checked); the rest were pressed in already, Liino's (an 18 s channel), or a new window opened anyway. The probe
(`own-channel.ts --list`) reads each window lit while its operator's channel ran that ran out, against her next combo
press within 10 s: of 148 (37 under the channel), 3 pressed on a shut window inside the frames `held` would add
(d572 127.50 → 128.00 s Rossi, 8555 53.23 → 53.70 s Camille, f879 76.20 → 77.17 s Camille), 3 shut later, 45 on a new
window, 97 no press (Liino's 21, Arcane's 22).

- `runs`: the default, the engine until round 71.
- `held`: the window's timer paused for the channel (casting.ts ultimateChannelHold: at the ultimate's cast her open
  windows' ends move by the channel's world frames, her own slow-downs at their scale; a window opened or refreshed
  during the channel gets the rest of it). Measured as a variant beside d7384bdd (every log, `--unaided`): no log's
  verdicts, totals or biases moved; one development press turned open (d572 128.00 s); but the presses with another
  operator's older icon up rose 182 → 200 development (Liino's 19 → 32 "other": her 18 s channel keeps her icon ahead
  of the presses after it, which test 126's queue says can't pass it), hold-outs 92 → 96, earlier 60 → 64; and the
  unaided simulation went −25.2 → −26.1% (27 fights, the combos a gate dropped 329 → 352: a held icon blocks newer
  ones). On the example teams nothing moved beyond the noise (Si, Mimino, Rossi and the Endministrator: −0.00% ±
  0.11, 32 seeds, both starts). So `runs` stays: the logs lean against `held` (for Liino's long channel most), and
  test 140 asks Rossi's case.

  Round 94: the case is nearly absent. Of 573 logged ultimates 92 have their operator's icon up at some time of the
  channel under combo-window-cooldown `shut`, and in one the icon's 6 s run out before she is free: d572's Rossi, 57.00–62.17 s, who
  does not press after it (a teammate's combo comes 1.4 s after), which leans to `runs`. d572 128.00 s, the press `held` was
  made for, comes 0.5 s of world time after a window that outlived the channel by 0.4 s: `held` explains it, a cooldown or
  Vulnerable a little off does too. 8555 53.70 s is Hunter Pursuit, no window of hers. (Under `trigger` five ran out, two of
  them Liino's, none pressed.) So the two readings differ in about one ultimate of 570: `runs` stays, and nothing in a
  simulation hangs on it.

## combo-queue

Round 51 (open-problems "Time gates" item 9). The owner (2026-12-05): "When something triggers the combo, icons show
up on screen to show each available combo and you trigger them by pressing the single shared combo key. You can only
trigger them in the order they became available by multiple presses if there's multiple." The development logs'
presses against the replay's windows (scripts/probes/timing/combo-order.ts; `zmdlogs gates` order lines,
GateRow.icons): of 1708 logged combo presses (Rossi's sequences included), 603 came with another operator's icon up
(an open window whose combo was ready), 937 alone, 108 shut, 60 again from a window a press ran in. With each icon's
place its window's latest opening or refresh (or its combo's cooldown's end if later), 254 met ties only (icons of
one frame: Typhoeus's Final Strike opens Perlica's and Ardelia's), 236 came with an older icon up and 122 with a
newer one (23 of those only Liino's or Rossi's, windows that often go unused). For 93 of the 236 the older combo was
pressed later from the same window with no refresh between, mostly 0.1–0.6 s later: two presses in a row, the newer
icon's combo first (3aa6, 4bfc and 9d9b: Arclight, then Perlica or Zhuang Fangyi, 14 times; Liino, then Perlica or Zhuang
Fangyi, 11; 79cc 46.50 s Laevatain, 49.37 s Arcane, 50.97 s Si). Under combo-window-cooldown `shut` (no window from a
trigger inside the cooldown) the counts are 127 older (79 of them pressed later, no refresh) against 74 newer, with
170 shut presses against 108. With each icon's place its stretch's first opening instead (a refresh keeping its
place, `--first`): 292 older against 172 newer, both worse, so a refresh moves the icon. The second presses from a
window a press ran in (Kay's Tower 25 fights 8, Wulfgard across a cooldown reset 6, Arclight 2, one each Si, Liino, Camille, Arcane; Rossi's sequences 40) need no new
trigger: a used icon comes back when the combo is ready, as queueFrame reads it.

Round 55: [in-game test 126](../in-game-tests.md#test-126) answered (the owner, 2026-12-06): one press of the combo
key fires the oldest icon up, first in, first out ("this happens a lot"); icons that come up together go by the
operators' order in the team, which the game's combo priority setting can change. `queue` is the default; a tie
(the same queueFrame) goes by TimelineScenario.comboPriority, the setting, else team slot order (timing.ts comboRank:
an operator earlier in the team fires first); the priority only orders a tie, never an older icon behind a newer one
(the owner's words read as a tiebreak; the owner to confirm). The log check never reads the reading: replayCast places
the logged presses, and windowsAhead orders nothing in a replayed fight (TimelineContext.replayed), where the replay's
other starts reach gatesFrom through earliestStart (`queue` moved c77c's button-variant check at 135.13 s and ten
INSIDE lines until that guard: `node scripts/identity.ts` says the same for every log). Round 56: the entry is
`simulationOnly`, and tests/assumption-readers.test.ts traces e82d's whole check (under a second; it read the
reading six times without the guard) and fails on a read of a simulation-only reading. The logs' 236 presses with an older icon up (93 with the older combo pressed next from the
same window) now read as windows the replay opens that the game showed no icon for, or kept up longer than the
game: which openings are wrong is a lead for a later round (open-problems "Time gates" item 9).

Round 57 classed the 235 presses by their least explained older icon (combo-order.ts; Camille's Hunter Pursuit no
longer sets her ready frame to 0).

- 90 aren't window errors. In 79 the older combo was pressed within 3 world frames after the newer one, inside the
  newer's slow-down. There the placement backs each start out of its own hits through the other's stop and can't
  order them. In 27 of the 28 such pairs where both presses have a logged cast event, the older's event comes first
  (13) or in the same ms (14). In 11 more, the log's events put the older first or in the same ms. (Round 99: the same
  ms is no evidence, data.md "Cast events of one ms": 13 of 14 pairs, and 3 of the 11.)
- 87 have an older icon from a trigger inside its cooldown (combo-window-cooldown: test 128).
- 58 others. Among them are Liino's windows from teammates' reactions in her stance, which were never pressed
  (17 rows).

So the replay's press order isn't the game's within one slow-down. The simulation is unaffected: it presses one
combo at a time, by the queue.

- `free`: the engine until round 54 (the default from round 51 until test 126 answered).
- `queue`: the owner's description and answer (test 126); the default from round 55, a tie by combo priority, else
  team order. Round 55's team-ab against eea9c69 (32 seeds from 1001, sustained DPS, full / zero energy):
  Estella-Si-Akekuri-Arcane +0.25% / +0.90%, Typhoeus-Arcane-Liino-Perlica −0.30% / −1.12%,
  Typhoeus-Arcane-Liino-Kay −4.37% / −7.90%, Ink Melt −8.99% / −5.07% (rules lists written under `free`; six examples
  repaired: the round's journal entry). The development logs have 236 presses it forbids (127 under `shut`). The team
  pages' rules runs (32 seeds from 1001 at bcaf4da, team-ab's runs under each reading: the table in the round's journal
  entry): Typhoeus-Arcane-Liino-Perlica −1.33% full energy, −1.53% from zero (sd 2,106 / 1,769: about 2 standard
  errors), Estella-Si-Akekuri-Arcane −0.20% / +0.00%. The typhoeus example scenario's rotation stopped playing (its
  Typhoeus floating combo at frame 256 waits behind an older icon, then her hover has ended; repaired in round 55).
- `stack`: newest first. The development logs have 122 presses it forbids (74 under `shut`), against `queue`'s 236,
  23 of them only a Liino or Rossi window up. The team pages' rules runs: Typhoeus-Arcane-Liino-Perlica +0.15% full,
  −0.47% from zero; Estella-Si-Akekuri-Arcane −0.14% / +0.16% (within the noise); the typhoeus example stops playing
  as under `queue`.

## trigger-cooldowns

The kit compiler says per trigger from the game's mechanism (KitTrigger.cooldownClock; packages/data kits.ts
cooldownClockOf): a CD timer (AddGlobalCDTimer) or a `…_cd` buff the world's, a timed marker (CreateTimedMarker) raw.
A timed marker's clock isn't decided by a log: with `world` for every trigger no development log moves beyond what the
CD timers move.

- `kit`: the world's for Swordmancer, Mi Fu's P3 shield ATK, Laevatain's Final Strike absorb, Antal's talent heal and
  the gear and weapons whose data has a CD timer or a cooldown buff (suit_spellburst, wpn_claym_0004, _0006, _0007);
  raw for the timed markers (Glorious Memory's 0.5 s layers, Xaihi's crystal, Sundering Steel's marker and 19 more)
  and the 8 cooldowns the data doesn't show. Measured against `raw`: the same logs move as under `world` (earlier
  pending 04d4, 2fd9 plain 246 → 250, d4fb, de6a better; fc63's totals; two hold-outs' totals worse, both from
  Swordmancer: replay-only 4.9 → 4.8%, log-only unchanged, so the procs it drops are ones the game didn't deal)
- `world`: every slow-down after the trigger fired, and the log replay's placed hidden holds, push its ready frame
  back by the frames they hold the world. Swordmancer's 15 s (suit_phy01, AddGlobalCDTimer): every wearer's Physical
  status with no logged proc came under 15 s of the world's time after the last proc (de6a 51.79 and 137.84 s at 15.01
  and 14.98 s, 18.8 and 20.5 s of log time; d4fb 53.98, 126.13 s; fc63 59.11 s; d4fb 97.05 s at 16.67 s the one
  exception), every proc past it (17.8 s and more): scripts/probes/cooldowns/physuit.ts; Mi Fu's P3 ATK in 2fd9
  (69.1–70.1 s, 3 mismatches plain). Measured 2026-11-24 against raw: development unchanged but fc63's totals, earlier
  pending 4 better (04d4, 2fd9 plain 246 → 250, d4fb, de6a +1.0 → −0.4%), hold-outs 2 worse by their totals
  (aggregates unchanged)

## burst-stops

- `others`: (the engine until 2026-11-24): Arcane's WILL touch at 4.95 s in zmdlogs-b7b3762d5da8 bursts in the replay
  at 5.97 s inside her own ultimate's stop (5.60–7.17 s); the game's burst is at 10.34 s
- `all`: (2026-11-24): a burst on its way when her ultimate's stop begins, or due inside it, comes that much later.
  b7b3's burst then comes after Arcane's and Tangtang's stops, at 10.34 s as logged; over Arcane's 130 logged bursts
  in the development logs, within 150 ms of the replay's 89 → 94, with none near 23 → 20, replay-only 24 → 21
  (scripts/probes/bursts/arcane-bursts.ts); Perlica's and Xaihi's one each better, no operator's worse. Measured
  against `others`: verified b7b3 plain 44 → 47; development 489c, 984748, 9c0b, c779 better, 79cc one plain fewer
  (its 24.23 s burst: Ardelia's combo, placed from its travelling projectile 0.8 s late, holds it); hold-outs 2 better
  (plain +2), 1 other (a status kind's share), none worse; earlier pending b6aa better, 012a 0.6 → 0.7%, c3c7 closer
  per hit
- `ultimates`: no combo slow-down. Measured 2026-11-24 against `others`: hold-outs 4 worse, 1 better; development 6
  better, 4 worse (e82d plain 21 → 11, c6d8 112 → 104, dbae): combo slow-downs do hold bursts

## window-reaction

- `applied`: pending/zmdlogs-fc63a2001251, the touch at 81.47 s after Arcane's Nature onto Perlica's Pulse (Corrosion,
  80.40 s): Typhoeus's power shot at 84.13 s consumed a Nature stack (its burst ×1.303 the replay's,
  enchence_burst_damage_rate 1.3) and Arcane's array burst on nothing. Measured: fc63 plain 511 → 549, mismatch 179 →
  97, but 9a80 plain 227 → 217 and fc63's total 3.4 → 5.3%
- `press`: (round 31, 2026-12-02): the window's latest event before her press, a reaction's applied element; an event
  after the press (9a80 1.83 and 24.97 s: her own battle skill's Corrosion lands after the combo's cast, the touch gave
  Cryst) counts only where no window was open with a source. It fits 9a80, fc63 81.47 s, e30b's second touch (39.37 s
  burst Nature: the window opened by the 30.42 s Corrosion alone), 2495 (the 45.47 s Solidification's Cryst, so the
  52.07 s Corrosion and Hot Work's Nature DMG after it), c627 32.17 s and 489c 104.07 s (windows refreshed by a later
  Cryst); not e30b's first touch, whose Corrosion (11.248 s) lands at the ms of the logged press (11.25 s) and before
  the replay's placed cast (11.39 s), so the touch takes its Nature where the game gave Cryst (Xaihi's 24.05 s Cryst
  burst). Measured against `consumed` (measure --base 63aa0c0 --variant): development 2495 better (mismatch 110 → 105,
  −4.2 → −2.8%), fc63 mixed (mismatch 179 → 94, its mean |per-hit error| 3.91 → 2.42%), e30b worse (plain 175 → 116,
  −9.3 → −19.6%); plain 83.6 → 83.5%, mismatch 3.9 → 3.6%, mean |damage error| 1.5 → 1.7%; hold-out 1 better, 2 mixed
  (plain −77, per-hit error further in both), plain 73.3 → 72.5%, |damage error| 7.0 → 6.9%: not the default. The
  round's `first` (the window's first opener) and the plain `applied` measured worse
  (docs/tried/2026-12-02-window-reaction-first.diff). Round 34 (Kay): a press the replay found its window shut at
  reads the latest event the cooldown kept out within a window's length before it (543f 31.57 s: Kay's 30.03 s
  Corrosion, 1.4 s before the cooldown ended, its Nature the stack of Arcane's 35.46 s burst and Kay's 41.81 s).
  Measured against `press` without it: 1cd1 (−2.2 → +1.0%), 543f (plain 249 → 257, −5.2 → +1.4%) and one hold-out
  (plain +37, mismatch −24) better, none worse; `press` against `consumed` now: development plain 85.9 → 86.0%,
  mismatch 3.7 → 3.3%, |damage error| 1.4 → 1.5% (e30b −9.1 → −19.1%), hold-out plain 76.0 → 75.6%, mismatch 10.4 →
  10.1%, |damage error| 6.8 → 6.4% (2 better, 2 mixed, plain −77 in those): still not the default. The same rule
  under `consumed` loses 543f's chain (docs/tried/2026-12-02-window-shut-seen-consumed.diff). **The default from round
  38**, with round 37's same-instant rule: a reaction that opened or refreshed the window within 10 frames of the
  placed cast (casting.ts SAME_INSTANT_FRAMES) gives the infliction it consumed (beff 68.83 s 9 frames, e30b 11.23 s
  5, 6a02 77.60 s 8: Corrosion, the touch Cryo; c28e 79.90 s 34, e30b 30.40 s 25, fc63 80.40 s 17: the touch Nature).
  Measured against `consumed` (round 38, measure on 26bc745 against 778220a): development plain 85.0 → 86.1%, mismatch
  3.5 → 3.3%, |damage error| 1.4 → 1.1% (better 1cd1, 543f, beff, c28e +4.9 → +1.1%, e30b −9.1 → −0.5%; worse 6271
  1.8 → 2.1%; mixed fc63, mismatch 180 → 91, 3.8 → 4.0%); hold-out plain 76.1 → 75.9%, mismatch 8.9 → 8.8%, |damage
  error| 4.1 → 3.7% (2 better, 0 worse, 2 mixed). The bound's values: 0 loses beff, e30b and 6a02 (2495 better: its
  Solidification 1 frame before the cast gave its own Cryo, the one log against the rule), 20 and 33 lose fc63
  (mismatch 91 → 180); the game-side readings of the bound (the press's logged ms, a reaction refreshing an open
  window) fit no better: docs/tried/2026-12-03-window-reaction-refresh-or-logged-press.diff

## finisher-stagger

- `cast`: (2026-11-24): pending/zmdlogs-7e19489ae503, Ember's finisher hit_2 at 33.15 s, after Chen's ultimate stop,
  ×1.564 the unstaggered reading, which is ×1.43 (her first hit's Staggered parts: the multiplier 0.3 and
  DamageToBrokenUnitIncrease 0.27) × the ×1.096 her first hit at 30.86 s has; the log lists no poise_break buff on it
  (its Stagger ended at 30.86 s) and Chen's ultimate hit at the same ms is plain unstaggered. The one finisher in the
  development logs with a hit after its Stagger's end: the other 38 multi-hit finishers' hits all list the Stagger

## finisher-ultimate

The buff's tags include battle-skill (-1486085048, buff_common_disable_normal_skill's) and dash (-1601691447,
buff_common_disable_dash's) and one no other buff has (-496376350); Typhoeus's hover, which allows her combo and
ultimate, carries the other two.

- `cuts`: (every logged ultimate inside one: pending/zmdlogs-458b03609665.json, Laevatain's at 156.27 s, 20 frames
  before frame 42, and 223.17 s, 3 frames before, no hit_2 logged either time; pending/zmdlogs-d5720d9ceb94.json,
  Rossi's at 121.89 s, placed from its own hits, 17 frames into her finisher, whose window runs to 65: neither the
  frame-15 hit nor hit_2 logged) (2026-11-23)

## status-hit-order

The data: a skill hit's AirborneAction / KnockDownAction / CrushAction comes before its DamageAction, and the status's
buff (buff_physical_airborne, _knockdown, _do_crushed) runs its own DamageAction, then its IgniteAction, as it's
created (the Endministrator's kit note on 7e19 33.73 s, her gap K1: the battle skill's hit, whose DamageAction comes
after the CrushAction, has her talent 1 and not talent 2). Breach (buff_physical_do_fracture) runs its IgniteAction
first and isn't moved.

- `first`: (2026-11-28, scripts/probes/same-ms/batches.ts at c29f857): every batch where a Lift crit at the ms of
  its applying hit with Wolven Blood below its max (16) has the applying hit read one layer more than the Lift: 16 of
  16, Rossi's 0c14 11.23 and 165.49 s, 207f 13.80, 2fd9 14.56 and 42.14, 3f78 52.21, 4a64 59.71, 4e5e 12.22, 8f32
  9.19, 9a80 7.81, d572 5.50 and 77.69 s, Chen's a9d7 12.04, 40.46 and 61.52, c4f3 65.57 s; the gear set's on-crit ATK
  below its max likewise (3f78 50.55, 4a64 9.90 s). The engine had them read the same count.
- `after`: the engine until 2026-11-28: the status's damage after the hit's, its triggers with the hit's own events.

## follower-reach

A projectile an operator launches from where she stands, aimed by no press of hers, reaches the enemy only when she
is near it; off the field she follows the controlled operator (the owner, 2026-11-28: "She tends to follow the
controlled operator, so close range attackers have an advantage there"). Liino's song beats and finale (buff
ultskill_music_damage: LaunchProjectile from the buff's owner) are the only such hits marked so far
(KitHit.followsControlled). The controlled operator's reach is its basic attack 1's SkillData (SkillTiming.reach):
attackRangeType 0 melee, 1 ranged, and castData's castDistance where useCustomCastDistance sets one; `far` a ranged
one beyond 10 m (Typhoeus 15; Wulfgard's and Xaihi's 12 are far too, unmeasured), timeline/reach.ts. No log has a
melee operator controlled beside Liino: every one of the 22 development logs with her has Typhoeus, Arcane, Zhuang
Fangyi or Perlica controlled. The owner, 2026-11-28: "the player has some control over that and the percentage can
be improved by staying closer to the enemy": the logged shares are how these players played, not a ceiling; the user
sets their own with TimelineOptions.reachShare (scenario `reachShare`, `--reach-share` in simulate, search and
rules), which takes the place of any reading.

scripts/probes/liino/reach.ts (2026-11-28): the beats' slots from the log alone, since the replay takes the song's
beats and its end from the logged beats (kit buff cosmovoice_song `ticksShownByHits`): each Cosmovoice logs its
ultimate's cast event about every 3.3 s while the song runs, a beat or not (1cd1 and 1d91: events, no beat), two
beats to each interval (4bfc 147–164 s, 4d60 82–98 s: all logged). Ruled out as the cause: the enemy away (slots in
an away stretch or a kill gap are left out), several targets (Typhoeus's beats 9 of 20 in single-target logs, 13 of
23 in multi-target ones). Typhoeus's flight is open: slots with only her floating attacks 7 of 12, only her ground
string 4 of 17, both 11 of 14 (scratch counts, too few to split her class by).
Her volleys (the stance's 10 s timer; buff normalskill_spelllnfliction_extraattack checks Liino within 20 m first)
don't follow the reach: 177 of 210 behind Typhoeus, 333 of 378 behind the ranged ones, most misses in multi-target
logs (9c6e 12/24, 4bfe 11/24, 0b4a 9/18); not marked.

- `logged`: behind a ranged controlled operator 76 of 90 beats landed, 0.84 (Arcane 16/19, Zhuang Fangyi 45/52,
  Perlica 15/19; per log 0.70–1.00: d774 0.70, dd08 0.80, 9847 0.78, 8915 0.82, 4d60 0.89, 4bfc 0.94, 7910 1.00),
  behind Typhoeus 22 of 43, 0.51 (per log 0.40–0.86, median 0.56: 9c6e 0.40, 4bfe 0.45, af7b 0.56, 9090 0.57, 7b4e
  0.86; 1cd1 0/1, 1d91 0/3); melee taken as close play's (none logged). The default: every log with Liino shows
  beats missing while the song runs and the enemy is there, so 1 overstates a typical fight (her one-sided error,
  docs/open-problems.md "Liino's own damage error"). The log check's replay never reads it: a logged landing landed
  (timeline/reach.ts followerShare is 1 in a replayed fight), so no log's verdict moves (measured 2026-11-28).
- `close`: the best logs' share, 42 of 46, 0.91 (4bfc 15/16, 4d60 16/18, 7910 5/5, and Typhoeus's 7b4e 6/7: close
  play reaches it behind a far operator too).
- `full`: every beat and the finale land, the engine until 2026-11-28.

## teammate-pause

Round 67 counted the logs' teammate attacks step by step against the model's in the same free time
(packages/logs teammatesteps.ts teammateSteps, scripts/probes/teammates/teammate-steps.ts): the log check's
replay's presses forced at their logged frames, so who is controlled and each operator's own skills are the log's,
and an operator's free time is when it is neither controlled nor in its own action (its exclusive time and its own
hits) and the enemy is there; the 94 one-target development fights, 7710 logged steps in 18253 s of free time. The
pause and teammate-start were fitted together (grids of 63 and 28 variants under temporary readings, one replay a
fight; since round 68 a grid point is a free value of either's numeric range, the probe's `--against
teammate-pause=5.5s,teammate-start=3s`, no registry edit): inside a free stretch the logs' next
chain after a full one starts a median 0.8 s after its last hit (melee 0.8, ranged 0.7, far 1.1 s), but many
stretches have no attack at all (of 4–8 s ones 43% melee, 35% ranged, 30% far; the probe's `--log-timing` under
the old readings), so the one timer stands for both and its value only holds with teammate-start's.
- `6s`: with teammate-start `reach`, the logs' count in the stretches after an own skill or a swap: 7088 model
  steps against 7014 (+1.1%; Liino left out, −0.7%: melee +1.4%, ranged −2.5%, far −1.9%), every stretch 7867
  against 7710 (+2.0%). With 5 s the classes' best delays were 4 s and 2.5 s, as close; 7 s needed shorter ones.
- `6.5s`: in-game test 101's calibration (2026-11-16): the share of a teammate's free time it attacks, 0.5 s bins.
  Round 67: under teammate-start `at-once` it played +41.8% steps in the logs' free time (+30.5% after own skills,
  +207% at the fight's start): the share hid the count, its bins fill as soon as a teammate starts, and it started
  on the frame it was free.
- `3.5s`: the median of the logs' gaps over 1.5 s alone (2026-10-28).

## teammate-start

The logs' own timing (round 67, the same replays; the probe's `--log-timing`, stretches of 4 s and more with a step): a
teammate's first step comes a median 2.7 s into a free stretch for a melee operator (quartiles 1.2–5.2 s), 1.3 s for
a ranged one (0.7–3.5) and 1.3 s for a far one (0.7–4.3), by the stretch's cause alike (melee after a battle skill
2.9 s, a combo 2.4, an ultimate 3.4; ranged 1.0, 1.4, 1.1): a melee teammate goes to the enemy first, the reach class
being its attack 1's (timeline/reach.ts reachClass). At the fight's start (after the log's opening away stretch) the
first step is later, a median 4.8 s (melee 5.7, ranged 4.3, far 4.4), and half the opening stretches of 8–16 s have
none, against 11–15% after an own skill. A teammate with a delay also waits out an enemy-away stretch
(TimelineScenario.enemyAway) and starts its delay at the enemy's return (the logs' away stretches: 198 steps logged,
248 modelled). Liino is left out of every fit: 50 steps in 610 s of free time over 28 fights, none in 19 of them
(docs/open-problems.md, the unaided simulation's point 6).
- `reach`: a melee teammate 3.5 s, a ranged or far one 2 s, 4 s more at the fight's start
  (teammates.ts TEAMMATE_START_FRAMES, TEAMMATE_OPENING_FRAMES). Fitted with the 6 s pause on the stretches after an
  own skill or a swap per class (a grid of 2–5 s by 0.5 s; best melee 3.5 s, ranged 2 s, far 2 s; the classes 1.5 s
  apart where the logs' medians are 1.2 s apart), then the opening on the fight's first stretches (0–12 s more by 2:
  4 s gives 494 model steps against 498, Liino left out; none more, 965). Damage follows less closely than steps:
  the forced run's later chain steps of ranged teammates deal 10–40% less a step than the logged ones with the same
  hits (Tangtang attack 5, Perlica attack 4: the team's Stagger and weapon buffs the simulation doesn't reach,
  the unaided simulation's point 1), so the count, not the damage, was fitted.
- `3.5s`: one delay for every class and at the fight's start; with the 6 s pause, before the away rule, it played
  +1.1% steps overall but melee +16%, ranged −12% and far −8% (a class bias the default removes).
- `at-once`: the engine until round 67: a teammate's chain on the frame it became free, into an away stretch too.
  +41.8% steps and +40.9% damage in the logs' free time with the 6.5 s pause; in the unaided simulation of the logs
  12371 steps against 8052 logged, +31.2% damage (round 65's point 6).

## enemy-attacks

Round 82 (the owner: "add enemy attacks so those combos light"): a simulation's enemy attacks and charges on the
logs' rhythm ([timeline.md](timeline.md#the-enemys-attacks-round-82), "The enemy's attacks": the schedule, its
evidence from scripts/probes/enemy/attack-evidence.ts, why the attacks are taken). Read only where a scenario asks
for the typical actions (planning/policy.ts withEnemyAttacks adds them, in rulesFight and the CLI's seedJobs), never by the log check (simulationOnly).
- `typical`: the enemy's SkillData attack skills one after another, the gap after each skill's last hit set per
  enemy to the logs' rate of attack moments (Rhodagn 8.5 s: 6.8 moments a minute against the logs' 6.4 pooled and
  7e19's 6.6), charges every 75 s; every operator attacked, each draw by the seed alone.
- `none`: no attack or charge but the scenario's own (the engine until round 81): every attack-lit combo, bash and
  block dark.

# Kit assumptions

A kit assumption (a kit file's `assumptions` entry: one operator's open reading, `--assume` like the engine's) keeps
its question and each reading's evidence in the kit file itself, the reading's text carrying its measures, logs and
dates (`efsim assumptions <id>` prints them); its heading never goes among the engine's above, where every `## <id>`
must name an engine assumption (round 54, the round-53-combo-windows report point 4). assumptionNotes reads nothing from this level-1
heading on. The index, which tests/engine-assumptions.test.ts holds to the kits (a new kit assumption adds its line
here): the id, its kit file (packages/data/kits/operators/), the test that reads it, and the engine reading it
narrows, if any.

- `laevatain-twilight-clock`: chr_0016_laevat.json; tests/rules-cli.test.ts.
- `tangtang-stare-freeze`: chr_0027_tangtang.json; tests/kit-tangtang.test.ts, tests/action-readings.test.ts.
- `vesperwings-target-loss`: chr_0033_camille.json; tests/buffreplay-camille.test.ts.
- `vesperwings-move-cast`: chr_0033_camille.json; tests/vesperwings-move.test.ts.
- `typhoeus-sign-cooldown`: chr_0034_typhoea.json; tests/buffreplay-typhoeus-signs.test.ts.
- `typhoeus-combo-kept`: chr_0034_typhoea.json; tests/kit-typhoeus-combo-kept.test.ts; engine `combo-window-cooldown`
  (evidence there).
- `liino-combo-cosmovoice`: chr_0035_liino.json; tests/kit-liino-log.test.ts.
- `liino-soundwave-reach`: chr_0035_liino.json; tests/kit-liino.test.ts.
- `si-haste-every-end`: chr_0036_jsspsi.json; tests/rules-cli.test.ts.
- `kay-pickups`: chr_0040_sweetpie.json; tests/kit-kay.test.ts.
- `kay-combo-path`: chr_0040_sweetpie.json; tests/kit-kay.test.ts.
- `mimino-zone-reach`: chr_0039_mimino.json; tests/kit-mimino.test.ts.
- `snowshine-combo-hp`: chr_0014_aurora.json; tests/kit-snowshine.test.ts.
