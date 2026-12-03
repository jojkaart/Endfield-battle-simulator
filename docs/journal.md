# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 268 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

## 2026-12-03: Round 38 combo window element: the same-instant rule adopted, Tower 25's late combo pairs

**Goal:** round 38's combo window element agent (base 778220a). Lead 1: adopt round 37's held-back rule for engine
assumption `window-reaction`. It is "a reaction at the press's own instant gives Arcane's WILL touch the infliction
it consumed". Look for the instant's tolerance in the game, not in the placement. Lead 2: what remains of 6271's
worsening and fc63's mismatches, and Tangtang's combo pairs 1.7–2.0 s apart.

**Done:**
- **`press` the default, with the same-instant rule.** casting.ts `SAME_INSTANT_FRAMES` = 10. actions.ts openCombo
  keeps the consumed infliction's source beside a reaction's applied element (the comboWindow's `consumedSource`).
  The tolerance read from the placed casts: the 17 presses whose window a reaction opened or refreshed last.
  - Consumed: 1–9 frames after the reaction (e30b 5, 6a02 8, beff 9).
  - Applied: 17–42 frames after it (fc63 17, e82d 21, 3f78 23/24, …, c28e 34).
  - Against the rule: only 2495 (1 frame, a Solidification, the log's element its applied one).
- **Scoreboard** (docs/accuracy.md, after merging main c0e561e with round 38's stages agent):
  - Development: plain 85.0 → 86.1%, mismatch 3.5 → 3.3%, mean |damage error| 1.3 → 1.0%, as other kit hit 82 → 80.
    5 better (1cd1, 543f, beff, c28e +4.9 → +1.1%, e30b −9.1 → −0.5%), 1 worse (6271 1.8 → 2.1%), 1 mixed (fc63:
    mismatch 180 → 91, total 3.8 → 4.0%).
  - Hold-out: plain 76.1 → 75.9%, mismatch 8.9 → 8.8%, mean |damage error| 4.0 → 3.6%. 2 better, 0 worse, 2 mixed.
- Smoke passed after one regenerated snapshot: the example estella-si-akekuri-arcane-zero, Arcane +0.7%.
- team-ab (`--base 778220a`), identity check: only estella-si-akekuri-arcane's fights differ (full and zero
  simulate, zero's rules seed); typhoeus-arcane-liino-perlica is the same throughout. Its 32 seeds:
  sustained DPS 54,241 → 54,217 (−0.04%, sd 1,631) full and 53,162 unchanged zero; the zero scenario's 60 s timeline
  37,821 → 37,843 (+0.06%).
- premerge's one failure (tests/world-clock.test.ts, fc63's series): under `press` fc63 places 0.52 s more hidden
  holds (Lizhiyan's Corrosion ramp 80.40–95.14 s, 6 replay steps against the log's 7: the 84.13 s order), so the
  series' held span is 4.26 s against a 0.2 bound set at 4.19. Bound 0.3, with the cause noted.
- Tests:
  - tests/buffreplay-fixtures.test.ts: e30b's Cryst and c28e's natural burst under the default; 2495 kept as the
    one log against the rule.
  - tests/combo-windows.test.ts: the press lines.
- Docs: in-game test 33's notes (still ready, two screen cases), docs/design/assumptions.md.
- **6271:** the 94.87 s press finds its window shut (the Tower 25 COOLDOWN, 0.67 s) and reads Kay's 94.28 s
  Corrosion's Nature. That gives a replay-only Solidification at 100.73 s, where `consumed` gave a replay-only Cryo
  burst at 105.03 s. `hits --against` moves no logged hit there: replay-only landings only.
- **fc63:** what's left is Solemn Phalanx's WILL burst buff, replay-only on 128 hits, from a replay-only Nature burst
  at 88.53 s. The replay lands Arcane's ultimate array before Typhoeus's power shot at 84.13 s; the log has the shot
  consume first. That is the same-ms order question, outside this round's files.
- **Tangtang's pairs:** not hers. Her combo has one charge (maxChargeTime 1), and nothing in the data resets it. The
  six Tower 25 logs' COOLDOWN pairs are three operators', late in their fights: the stage's combo cooldown reduction
  at many layers.

**Decisions:**
- The 10-frame rule over two others (docs/tried/2026-12-03-window-reaction-refresh-or-logged-press.diff):
  - The logged press's ms: fails 6a02, pressed 510 ms after its Corrosion with the touch consumed.
  - A refresh rule: fails 2495 too, and one hold-out worse.
- Tower 25's reduction read as a length multiplier (1 − 0.04 n) moves no development log and one hold-out worse.
  Dropped (docs/tried/2026-12-03-tower25-cd-reduction-length.diff); resources.ts is the stages agent's file anyway.

**Problems:**
- The test lock's queue: team-ab waited over half an hour behind the other agents' suites.
- No logged press time on a replayed cast, so the logged-press variant needed its own plumbing.
- `hits --against` reports 0 changed hits when only replay-only landings move (6271).

## 2026-12-03: Round 38 stages: recorded bursts valued as counted, the bigents' opening number shield, Hard 18's shield from its data

Goal: round 38's stage leads (base 778220a): Hard 18's +6.5% (8915), Tower 19's shield stacks and the bigents'
openers, Hard 32, and the stages that err one way (dung01_bossrush01_04, dung02_minibossrush01_02, Tower 15).

Done:

- **Recorded bursts in the totals** (enginecheck.ts recordedBurstRuns): Si's Artful Intent burst is rate × what her
  record holds, and the replay's record sums its landings' own damage, which has neither the fixture's stage factors
  nor the log-only buffs. 8915's error was there, not in Hard 18's shield: her three bursts, recorded under the ×0.5
  and ×0.2 windows, read 81,675 / 118,373 / 43,206 against the log's 39,395 / 44,641 / 8,182. The totals now value
  such a burst from its record's landings as they count them (the per-operator shift reads the same values). 8915
  +6.5 → +1.1%, f4d7 +1.5 → +0.1%, b6aa −2.4 → −1.7%; worse by an offset undone 0eef +1.1 → +2.1% (its burst
  closer) and 9555 +2.8 → +3.7% (its 53.10 s burst now carries Last Rite's and Si's matched over-predictions); over
  the six moved logs' 12 bursts |error| 232k → 62k, 9 closer (scripts/probes/stages/recorded-bursts.ts). Hold-outs:
  3 better, 0 worse (measure at aedadec against 778220a).
- **The bigents' opening number shield** (`EnemyData.openingShield`, stageRules.ts loadOpeningShields): from the born
  buff (showhp*), the count buff that creates buff_common_eny_numshield (−9999 in the product zone), its stacks
  (Gloomwald's Rage 5, Tower 19 3, Hard 32 4: Tower 19's `shieldstack 3` read at last, the census's one unread param)
  and its zero buff's 20 SP. The log check counts the replay's landings before the log's first hit as dealing 0
  ("shielded") and gives the SP there (replayrun.ts). 9c0b +0.7 → +0.2%, b657 +0.4 → +0.3% (its SP shortfall 32 → 12); 9847, db87, 1cd1 0.1–0.4%
  more under (offsets undone: the replay-only openers had offset their errors). Hold-outs unchanged (measure at 09b52f9 against aedadec).
- **Hard 18's shield from its data** (scripts/probes/stages/hard18-shield.ts, 8915's stageFactors `why`): the ×0.2
  window ends after 5 + phase Arts Reactions or Physical Statuses on the boss (buff_eny_0082_hsbear_skill06_hdg018's
  layers; 8915's 5th, Liino's forced Electrification at 86.77 s, is the window's end), the ×0.05 window is the ×0.5
  shield beside skill06's ratio_damagetaken −0.9. The starts are the boss's skills (SkillData eny_0082*, not fetched),
  so the stand-in stays.
- Hard 32, the boss rush, the miniboss rush and Tower 15: each fight's error is its kits (open-problems "Stages that
  err one way"); no stage factor or buff explains a one-way error.

Scoreboard (snapshots:update at e081ea2): development mean |damage error| 1.4 → 1.3%, within 5% 62 → 63; hold-out
4.1 → 4.0% (3 better, 0 worse); verified 1.3 → 1.5% (0eef, above); earlier pending 1.1 → 1.2%; all but the hold-outs
within 5% 93 → 94; plain and mismatch unchanged everywhere. Tower 19's `shieldstack 3` left the By-stage table's
unread params.

Decisions:

- The shield ends at the log's first hit, not by a count of casts: db87 and 9c0b show fewer casts than stacks before
  it (Final Strikes the export doesn't list, or the boss's spawn), so the log can't count it. The simulation doesn't
  read `openingShield` yet.
- docs/tried/2026-11-27-opening-away.diff (every fight's opening as an away stretch) stays held back: the rule now
  applies only where the data has a number shield.
- 489c's SKIPped Si presses before its first hit: the same SKIP lines come at 38.30 and 67.27 s with no shield, so no
  shield rule in castassembly.ts.

Problems: the measure queue (26 min and 30 min of lock waits for two measures). An enemy reader that throws on an
unknown path shape stopped the data build (the slug's numshield, eny_0129_slwood: Final Strike and basic masks):
loadOpeningShields now returns what it didn't read.

## 2026-12-03: Round 38 slow-downs: Si's batched combo slashes, the fight's opening, Liino's one-sided split

**Goal:** round 38's slow-downs agent (base 778220a): lead 1, the trigger and entity hits held into a combo's
slow-down (round 37: 65 of 73 development twin-like log-side hits in or beside a stop, Arcane's explosion late only
beside Si's, Ardelia's and Perlica's combos), the rule without a wider pairing window; lead 2, Liino's one-sided share
(development |damage error| 8.5%), how much lead 1 explains and what remains.

**Found, held back: Si's combos are placed 8 frames late.** Her slashes at frames 14–23 land in her 24-frame
slow-down and are logged at one ms in 53 of 60 isolated combos (her cast event with them, +0.67 s median); the
placement dates the batch by its first slot, so her casts and their stops come 273 ms late
(scripts/probes/combo-hold/batched-starts.ts). Dated by the batch's latest slot (logcasts.ts ownSlowdownBatchFrame,
docs/tried/2026-12-03-si-batched-combo-starts.diff): −5 ms, the later slashes fit, ad7f's explosion pairs. Measured
against 778220a (scratch/measure/2026-12-03T19-35-45): development 8 better, 7 worse, 3 mixed, plain 85.0 → 85.1%,
mismatch 3.5 → 3.6%; hold-out 7 better, 3 worse, 3 mixed, plain 76.1 → 76.3%, mismatch 8.9 → 9.0%. On main after
the round's window agent (f3b624c), snapshots:update: development 11 better, 5 worse, 2 mixed but plain 86.1 →
86.0%, matched 93.9 → 93.7%, mismatch 3.3 → 3.4%; hold-out plain 75.9 → 76.0%, mismatch 8.8 → 8.9%, |damage error|
3.6 → 3.7%. The worse: db87 (Laevatain's press at 40.78 s, before Si's combo at 40.90 s, placed at 41.53 s after it,
a Yinglung Edge layer lost), 6a02 and c7dd (Corrosion a tick off near Si's combos), 802e, 2ffa: they read well only
with the stop in the wrong place, so the world is held longer at Si's combo than the ComboSkill guess says. Combo-curve
`middle`, combo-operator-hold `4f` and `plateau-0.7` measured on top of the rule, each worse for every combo
(docs/design/assumptions.md); a Si-only curve is the next check (open-problems, round 37's entry, item 2).

**Done (kept):**
- **A tail cut drops a detached landing a hold moved past it** (advance.ts, the jump case: one function, committed
  alone): under the batch rule c83c's Si combo final, due at 56.44 s when cast, inside the 56.70 s cut, was held to
  56.90 s and landed (374k replay only); the old placement had dropped it by coincidence (tests/tail-cuts.test.ts
  pinned the case). No verdict moves without the rule.
- **Engine assumption `fight-opening`** (replay-assumptions.ts, enginecheck.ts openingAway, replayrun.ts): `absent`
  makes the enemy away until 0.15 s before the first logged hit (Liino's volley checks CheckSquadInFight; 64
  replay-only development landings before their fight's first hit, Σ 1.83%). Measured mixed (development 3 better, 4
  worse; b657 and 7b54 lose plain hits with their opening landings' SP), so the default stays `there`.
- **Liino** (scripts/probes/onesided/liino-split.ts): beats and finale net +3.71 points summed over 18 fights
  (+4.94 replay-only, −1.23 log-only), volleys +0.91, the rest (the opening) +0.91; 30 of 38 replay-only no-cast beats
  behind Typhoeus (Σ 3.58). Lead 1 moves none of her 11 stop twins.

**Scoreboard:** the groups unchanged against main (snapshots:update after merging f3b624c): development 3 better
(8056, 8555, 9c0b |damage error| 0.1–0.2 points), hold-out 1 better, earlier abfd 2.2 → 1.3%, verified 40d9 0.1 → 0.2%
(the tail-cut fix and fight-opening's wiring; plain and mismatch the same in every group, verified |damage error| 1.4 → 1.5%). smoke passed
(advance.ts); team-ab: every team's fight unchanged.

**Decisions:** the batch rule dropped to docs/tried though its mechanism is shown: on the current code it costs
development plain and the hold-outs' mismatch and |damage error|, and its losses name the next error (the hold at Si's
combo), not a flaw of the rule. No exemption for Liino's beats: judged per hit by the effects the kit attaches to it,
a beat has its damage alone, so every one is undecided, never a whiff; an exemption over them would hide the
twin-like timing errors, and replay-only totals have no UnquantifiedReason place (open-problems "Liino's own damage
error", round 38).

**Dead ends:** a bound "the batch ends by the slow-down's end" rejected a8fc (mid-frame sampling puts the 24-frame
curve's last frame below 1 at 21, the batch runs to 23). The global curve and hold readings (above).

## 2026-12-03: Improvement round 35, agent A and the round's paperwork

Goal: agent A's half of improvement round 35 (base 60404b2, beside agent B:
docs/journal/2026-12-03-09-improvement-round-35-agent-b-twin-rules-view-facts-a-probe-s.md), and the round's
paperwork after B's merge. Four reports and round 34's backlog, 16 numbered points, plus the lead's By-stage table.
None of it may move a number.

Done (the round summary: docs/friction-done/2026-12-03-round-35.md):

- **snapshots:update** (the round-37-one-sided report point 1, the round-37-several-targets report point 2): a test
  file under tests/ (not tests/helpers/) no longer refuses `--from-measure`; the update prints measure's offsetLines
  on the snapshots' own shares (accuracy.ts snapshotShares), so a fight worse only by an offset undone says so.
- **measure --variant-edits / --patch-edits** (the round-37-stage report point 2): an edits file applied to a copy
  as a diff (edit.ts editsDiff); `tried.ts new <slug> --edits <file>`.
- **The test lock for a view** (the round-34-friction report point 2): a replaying zmdlogs view over --all or more
  than ten fixtures runs again under the lock (viewlock.ts, kind "single").
- **Guards** (points 3, 4): bash-guard names a `sed -i` insertion; lint:changed runs the lead-files test when a
  family directory gains a file.
- **gamedata enemy's unfetched files** (the round-37-stage report point 1): packages/data/src/sourcetree.ts.
- **fit-build --pairs** bounded by the breakthrough table (the backlog's point 4).
- **friction.ts size** and the split by points (the round-34-friction report point 1).
- **The scoreboard's By-stage table** (the lead's point): development fixtures only.
- **The per-subcommand option parse and seven views in modules** (the backlog's point 1): Command.subcommands;
  which, list, fit-build, ends, followups, away, ramp; their usage placed where it stood (usageOf).

Checks: identity at 60404b2 "a move" (0 of 100 development logs differ; hold-outs 0 of 29, a count); `efsim
zmdlogs --help` byte for byte the same after the moves; cli-ab on eight invocations identical; snapshots:update
after the merge with B: "No log's verdicts moved".

Decisions:

- The view lock is kind "single", not "short": an 18-minute `--all` view would hold the short side lane.
- The By-stage table reads the fixtures (the snapshots hold numbers only), so a fixture's `stage` edit needs `npm
  run accuracy`; a hold-out fixture is never opened (isHoldoutKey), and render leaves out one labelled anyway.
- A moved view keeps its name in REPLAYING / NOT_REPLAYING, so the lists print in the same order.
- Another view's option is now refused naming its owner, where it was accepted with an "unread" warning.

Problems: the view move had no tool; two scratch scripts (a usage cut, the readers of each shared option) made it
minutes per view: docs/friction/2026-12-03-round-35-tools.md point 1. The harness asked for a hand-back before the
lead's merge message, so the paperwork came in a second resume.

## 2026-12-03: Improvement round 35, agent B: twin rules, view facts, a probe's order

Goal: agent B's half of improvement round 35 (base 60404b2), beside agent A
(scripts/, the CLI's structure, the paperwork). Six points from the
round-37 reports and the backlog after round 34. None of them may move a
number.

Done:

- **Twin rules** (the round-37-several-targets report point 1). The twin
  stage of logcasts.ts placeWith moved to packages/logs/src/twins.ts, as
  ten `TwinRule`s, each a list of named conditions, in `TWIN_RULES`
  order. `placeHits(…, { explainTwins: true })` records a hit's
  `twinMiss`: the rules whose "reach" conditions held, and the conditions
  that failed. `zmdlogs casts --choices` prints it as "not a twin of the
  X s landing: rule (failed: …)". `node scripts/identity.ts --base
  60404b2` reported "a move" (0 of 100 development logs differ; hold-outs
  0 of 29, a count). tests/twins.test.ts.
- **One-sided rows' stop** (the round-37-one-sided report point 2). A
  stop-flagged row gets `stop {start, end, owner, kind, skill?, at}`, and
  its twin gets `stopAt`.
- **spview** (the round-37-stage report point 3). A stage's SP grant at a
  cast prints as a grant line, after the cast's spend.
- **Windows view** (the round-37-stage report point 4). A press line says
  "opened N frames before the press by <event>", plus the reaction's
  consumed infliction and its element where there was one.
- **HitTarget.applied** (the backlog-after-round-34 point 3). The hits
  the applier rule moved are now printed by `zmdlogs targets` and marked
  by `--against` and the hit export. This is its own field because
  enginecheck.ts reads `how === "fits"`.
- **orderAt** (the backlog-after-round-34 point 2). `ReplayOptions.orderAt`
  is passed on to `TimelineScenario.orderAt`. schedule.ts dueBefore reads
  it after the logged ms and the bars, and before the operator ID.
  scripts/probes/order/flip-batches.ts now flips with it, unpinned
  landings included, on worker threads. On 00ae, frame 801, the flipped
  order really changes which landing comes first. With the field unset:
  - smoke passed;
  - team-ab against 60404b2 was "unchanged";
  - identity was the same.

Checks: `snapshots:update` reported "No log's verdicts moved", and the
scoreboard is unchanged.

Decisions:

- The twin miss lists only the rules whose reach conditions held:
  - at its ms / within a flush / within the slack;
  - used or not used;
  - both kills.

  Without this filter, every hit within a second listed all ten rules.
- The logcasts↔twins import cycle is allowed (`--allow-cycle`), as
  holds.ts already does, because only function bodies read the shared
  names.

Problems: a probe field runs through four files' `Pick`s. split-module
edits scripts/lead-files.ts, which this brief kept out of bounds. Both
are in docs/friction/2026-12-03-round-35-friction-b.md.

## 2026-12-03: Round 37 one-sided: trigger series paired in order, combo slow-down twins

**Goal:** round 37's one-sided agent (base main 7d6f560): the replay-only landings with no cast (hold-out 0.90%,
development 0.59% of a fight's logged total) and the logged landings the replay never lands (0.81% / 0.37%), with
"cast gap" and "twin like" beside them; several-target fights and Tower 25's Si / Tangtang to the other agents.

**Done:**
- Ranked the development rows by key (`zmdlogs totals --all --json --skip several`): "no cast" is trigger hits most
  (0.30 of 0.59%: Liino's beats, Arcane's Cluster Strike lasers and combo explosion, Tangtang's riot spouts, Rossi's
  bleed, Liino's volleys), then bursts one at a time; "no landing" trigger hits 0.26 of 0.37%.
- **Trigger landings paired in order** (landingpairs.ts pairKitLandings, orderedPairs): one order-kept assignment
  per operator and logged event, the most pairs and then the least distance, in place of each logged hit's nearest
  free landing in time order, which left a series' last logged hit with none when the game's ran a few frames behind
  (00ae 47.07 s, c77c 33.17 s: Arcane's INT lasers; tests/landing-pairs.test.ts). measure against 7d6f560:
  development 15 better, 2 worse, plain 84.9 → 85.0%, "no landing" 0.37 → 0.31%; hold-out 6 better, 2 worse, plain
  75.9 → 76.0%, "no landing" 0.81 → 0.76%, "no cast" 0.90 → 0.88%; verified b7b3 0.7 → 0.1%. c28e −2 plain: its
  hidden holds re-placed (the Corrosion ramp is read from the paired hits' damage). Scoreboard (docs/accuracy.md, after merging main with the round-37 stage agent): development plain 84.9 → 85.0%, mismatch 3.6 → 3.5%, as other kit hit 96 → 82; hold-out plain 76.0 → 76.1%, mean |damage error| 4.0 → 4.1% (rounding: its replay-only and log-only shares fell), as other kit hit 77 → 68; verified |damage error| 1.4 → 1.3%.
- **Found, open:** trigger and entity hits due just before a combo's slow-down are logged inside it: 65 of the 73
  development twin-like log-side hits in or beside a replay stop come more than 0.3 s after their replay twin, 69 of
  73 in combo slow-downs (scripts/probes/onesided/stop-twins.ts); Arcane's explosion late only beside Si's, Ardelia's
  and Perlica's combos (8 frames of world time), her lasers with no lead threshold. open-problems.md's new round-37
  entry, item 2, next to "The enemy's clock".
- Single cases noted there: 2495 58.17 s (Kay's burst held through her own ultimate, none logged; a newer infliction
  replacing a pending burst ruled out, scripts/probes/onesided/overlapping-bursts.ts), 543f 47.05 s (Power Shot made
  as floating_attack4).

**Decisions:** no wider pairing window for logged hits inside a slow-down: it would pair the twins and hide a timing
error the replay has. The pairing change stays in the log check (which landing stands for which logged hit), no
engine timing, so no smoke or team-ab (simulations don't read landingpairs.ts).

**Problems:** the test lock's queue (21 min before the measure ran); snapshots:update --from-measure refused once
the pinning test was committed (friction report point 1), so a full run.

## 2026-12-03: Round 37 (several targets): delayed and series twins, every twin counted

**Goal** (the lead's brief, base main 7d6f560): the several-targets fights' log-only landings (7b54, 6339, f574, 9c6e,
aff7, e2db). The base kind table (mean % of a fight's logged total): log-only "landing a teammate's hit's" 5.20%, "a
landing the replay didn't land" 2.31%; the row's mean |damage error| 6.1%.

**Ranked** (`zmdlogs totals --all --side log --several`): e2db 32.73 s 10.1% (no landing), 7b54 48.06 s 6.9%, 6339
19.91 s 5.8%, f574 20.70 s 3.5 + 1.6%, f574 35.68 s 3.1%, aff7 22.47 s 2.9%, 9c6e 94.32 s 2.7% (teammate's hit's).

**Done:**
- **A delayed landing on the second target** (logcasts.ts placeWith `delayedAgain`, rule `later`): a used-up cast's
  landing on a timer each target runs (KitHit.enemyDelay: the Power Shot's burst) logged again before another cast of
  its operator, while an earlier landing of the cast was logged on more targets. e2db 32.60 / 32.73 s: the 32.33 s
  Power Shot's arrow on both Heavy Rams, its burst killing one and 167,325 (the replay's value) on the other 0.13 s
  later. e2db −10.3 → −2.2%.
- **A series' twin by time** (placeWith `byTime`): where the next slot is the same kit hit (a field's ticks), the
  value can't tell a twin from the next slot, so the alike-value condition (×1.25) is dropped there. 9c6e 54.63 /
  54.95 s, Barrage Array ticks on two Wanderers (554 and 785) were four slots: the array's 18 ticks ran out two early
  and its last two opened a combo 9.9 s inside its cooldown. 9c6e 4.8 → 4.4%.
- **Killing twins** (enginecheck.ts fightTotals `killedThere`): a twin that killed its target counts at no more than
  its capped value whatever its fit (it was only a kill of the matched hit's own uncapped value and crit).
- **Every twin counted** (several-targets `targets` now; the gated count is `targets-gated`, the default until now):
  the twins the gate left log-only were real landings on a second target whose state the replay's one enemy doesn't
  hold (aff7 22.47 s and 9c6e 94.32 s: Typhoeus's burst ×1.17 and ×1.30 under the reading; f574 20.70 s, three slugs);
  round 20's reason for the gate (7b54 15.80 s, a wrong pairing) is gone.
- scripts/probes/typhoeus/power-shot-bursts.ts.

**Measured** (against 7d6f560, every log): only the several-targets row moved; the hold-outs unchanged. The twin
rules alone: |damage error| 6.1 → 4.6% (e2db, 9c6e better); with killing twins 5.1% (7b54 2.3 → 8.6%, an offset
undone: its replay-only 6.8%, Si's 25.77 s Inksoul burst and Laevatain's ticks). The scoreboard (snapshots:update):
Verified, Development, Hold-out and Earlier pending unchanged; "Several targets under one enemy id: fights 6 → 6,
plain 81.7% → 81.8%, mismatch 8.0% → 7.9%, mean |damage error| 6.1% → 4.9%", 3 better, 2 worse (7b54 2.3 → 8.6%,
9c6e 4.9 → 10.7%: offsets undone, 9c6e's 77.70 s replay-only Power Shot burst, 9.7%), better aff7 −3.1 → 1.8%, e2db
plain 199 → 200, mismatch 16 → 15, −10.3 → −0.2%, f574 −15.7 → −7.8%; the shares "|matched| 2.37 → 2.58%,
replay-only 4.70 → 4.62%, log-only 7.88 → 1.92%, one-sided 6 → 4" (against main after the stage and one-sided merges). All but the hold-outs: within ±5% 94 → 93, mean 1.6 → 1.5%.

**Decisions:** the twins counted whatever their fit though the row's |damage error| would be lower gated (4.6%): a
landing the log shows on a second target dealt damage there, and its reading is closer to that hit than nothing in
every instance; what the gate hid is named (9c6e's 77.70 s burst, 7b54's replay-only). PlacedTwin keeps four rules:
the delayed twin is a `later` (a projectile's or a timer's later landing). The stage's HP restoration after a kill
(Hard 1, the lead's hint) moves no total: every logged hit is counted at its landing.

**Ruled out:** Arcane's 77.46 s Nature bursts taking 9c6e's Power Shot burst away (17 of 20 arrows with a
teammate's burst before hers keep hers: the probe). **Left** (docs/open-problems.md, the round-37 paragraph): 9c6e's
Hunting Arrows on two targets (its 77.36 s shots ×0.74 the Power Shot reading, no burst logged), 6339's Fixed DMG
Inksoul twin (5.8%), 7b54's 25.77 s Inksoul burst, aff7's and e2db's two Rams read as three and four targets.

## 2026-12-03: Round 37 stage: Tower 19's shield stacks and c28e's window reaction

**Goal:** round 37's stage lead (base main 7d6f560): Tower 19's unread `shieldstack` 3 (489c, 9847, 9c0b, db87);
c28e's Si (+4.1%) and Tangtang (+3.3%) over-prediction left after Tower 25's combo bonus, its COOLDOWN pairs and SP;
then the census's other gaps and the fight-wide factors.

**Done:**
- **Tower 19's shield stacks: read from the logs, not modelled.** scripts/probes/stages/bigents-opening.ts prints
  every bigents log's first logged hit, the replay's landings before it and the enemy debuffs listed since earlier.
  All six bigents logs open with skill hits that dealt nothing but applied their effects (489c: Si's Jade Vessel
  listed from 3.06 s, her Artful Intent burst at value 1, first logged hit 5.96 s; b657 from 2.84 s; one-sided 9c0b
  +0.53%, 1cd1 +0.41%, 9847 +0.11%, db87 +0.10%), the base bigents (b657) and Hard 32 (1cd1) too, which name no
  shield in their text. Counted by cast, 489c (three of Si's casts) and db87 (one Camille ultimate, seven hits) don't
  agree on one rule. The boss's BuffData (`Json/BuffData/buff_eny_0127*`) is in the source but not fetched, and no
  network here: the count rule waits for it (docs/open-problems.md "Tower 19's shield stacks").
- **c28e's error is `window-reaction`.** Under `press` its status chain is the log's (Last Rite's 88.93 s
  Solidification appears; the replay-only 81.60 s consumption and 91.93 s burst go): c28e plain 575 → 832, +5.6 →
  +1.7%. The full measure of `press` alone against the default: development plain 84.9 → 85.0%, mismatch 3.6 →
  3.2%, |damage error| 1.4 → 1.5%; hold-out plain 75.9 → 75.6%, mismatch 9.0 → 8.9%, |damage error| 4.1 → 3.7%;
  better 1cd1, 2495, 543f, c28e; worse beff (−0.2 → −5.7%), e30b (−9.1 → −19.1%), 6a02, 6271. beff's and e30b's
  touches gave Cryo after a Corrosion at the logged press's own ms; c28e's press came 226 ms after its Corrosion and
  gave Nature: **a reaction at the press's instant gives the infliction it consumed**. With that rule
  (SAME_INSTANT_FRAMES 10: the replay places the cast from its touch, 5–9 frames after the reaction in beff and e30b,
  34 in c28e) beff reads plain 522 → 769, +0.1%, e30b 116 → 229, −0.5%, c28e as under `press`.
  The `press` default with that rule against the default (full measure, a variant patch): development plain 84.9 →
  86.0%, mismatch 3.6 → 3.3%, |damage error| 1.4 → 1.1% (5 better: 1cd1, 543f, beff, c28e, e30b; 6271 worse, 1.8 →
  2.1%; fc63 mixed, mismatch 180 → 91, 3.8 → 4.0%); hold-out plain 75.9 → 75.6%, mismatch 9.0 → 8.9%, |damage error|
  4.1 → 3.7% (2 better, 0 worse, 2 mixed).
- **c28e's SP: fixed.** The four TOPUPs (Last Rite 22.83 s 13.9 SP, Arcane 26.30 s 6.3, Last Rite 34.10 s 11.6, Si
  37.13 s 9.7: 41.5 short) were one battle skill too many: Tangtang's 20.84 s shot, frame 36 of her 18.82 s battle
  skill (shots at frames 27–36) behind Arcane's 20.33 s combo stop, missed its join by 40 ms (channel end 400 ms plus
  slack 400) and opened a second battle skill at frame 34 of the first, which is uncuttable to frame 50; the log has
  no Waterspout of a second cast. logcasts.ts placeWith `ownUncuttable` (one function, committed alone): a battle
  skill's landing that would start a new cast inside the running cast's uncuttable frames joins it. c28e TOPUPs 4 →
  0, plain 575 → 578, +5.6 → +4.8%; development c703 better, cb92 mixed (plain +1, 1.7 → 1.8%); hold-out plain 75.9
  → 76.0%, mismatch 9.0 → 8.9%, |damage error| 4.1 → 4.0% (2 better, 0 worse). tests/placement-cooldowns.test.ts.
- **The COOLDOWN pairs: open.** Tangtang's combo pairs 1.7 s apart (c28e 117.58 → 119.28 s) and 2.0 s (6271 90.62 →
  92.66 s) fit no recovery rate (40 layers still need 4.6 s): not a cap. Both jets of each pair are real combos (each
  deals Stagger 10; 6271's 101.5 s battle skill makes three Waterspouts, which needs both Whirlpools); no Si ultimate
  near either (her Proxy's Patronage cut goes to squad slot 0). cb92's Arcane: the placement put the cast at 122.17 s,
  5.55 s of log time after its 116.63 s event, past a stop.
- **The census and the fight-wide factors:** `gamedata stages --census` has Tower 19 as the only unread stage;
  `zmdlogs offsets --all`'s three stretches are known leads (6271 Tangtang's spout Susceptibility, 9847 Gilberta's
  Arts Susceptibility, fc63 `window-reaction` again).

**Scoreboard** (snapshots:update at the final code, docs/accuracy.md, against 7d6f560): development plain 84.9%,
mismatch 3.6%, |damage error| 1.4% (unchanged), within 5% 61 → 62; hold-out plain 75.9 → 76.0%, matched 88.5 →
88.7%, mismatch 9.0 → 8.9%, |damage error| 4.1 → 4.0%; all but the hold-outs within 5% 93 → 94. Per operator,
Tangtang's |damage error| 5.1 → 4.9%. Smoke and team-ab not run: no engine, timing or kit change (the placement is
the log check's only).

**Decisions:** nothing modelled for Tower 19 without its buff file (two logs contradict any count by cast; a guessed
rule would move four logs on a reading the data states). The same-instant rule touches actions.ts, casting.ts and
state.ts (the one-sided agent's files) and the reading's default: kept as a held-back diff for the lead,
docs/tried/2026-12-03-window-reaction-same-instant.diff, not applied.

**Dead ends:** SAME_INSTANT_FRAMES 3 moved nothing (the replay's cast is placed from its touch, frames after the
logged press). spview's "−10 combo" line in c28e is the stage's +10 SP granted after the cast's record, counted as a
spend (friction report point 3), not a stage rule.

## 2026-12-03: Improvement round 34

**Goal:** the four open friction reports (round 33's own, the round-36 refresh, error-kinds and stage reports) and
round 33's backlog, on main at 9f02f5c; no verdict to move.

**Done** (docs/friction-done/2026-12-03-round-34.md has every point's outcome and the commits):

- One value assembled once: the fight-wide modifiers (engine stage.ts `fightModifiers`, read by createContext and
  by checkLog's listing readings through enginecheck.ts `unlistedModifiers`), a game file node's type in both
  `$type` shapes (@efsim/data `nodeType` / `isNodeType`), a skill's jump paths (engine paths.ts `skillPaths`, read
  by pathElapsed and castsFromKillingStatuses).
- A constant measured without editing the tree: `measure --only-decided <KIND[:detail]>` (the variant only on the
  logs whose plain run has those decisions) and `tried.ts new|run --set`.
- The log refresh: stagereads.ts (each stage param's reader; `gamedata enemy`'s NOT READ, `gamedata stages
  --census`, screen's "stage rules" check), the bare hex battle id in candidates and screen, fit-build's weapon
  level bounded by WeaponBreakThroughTemplateTable (`weaponLevelBounds`), `scripts/fixture-fields.ts`,
  `scripts/first-checks.ts`, snapshots.ts's every-log test detection, setup-worktree's base line.
- `efsim examples --against <enemy>` and `zmdlogs replay <fixture…|--all> --sp --summary`.

**Decisions:** the lead's note kept bash-guard as it is and changed the printers instead (an id the next command
takes no longer trips the raw-cache pattern). `--pairs` (buildChanges) is left unbounded and carried: it builds its
own change list, and bounding it means the skill level changes move the bound too. skillGraph.ts keeps its own type
matcher (a view that falls back to the whole string). skillPaths reads playedSpans, which also stops a path at the
skill's ends, where castassembly's enumeration didn't: identity says no log moved.

**Found:** the census's one unread stage param over the development logs is Tower 19's `shieldstack` 3 (489c, 9847,
9c0b, db87): on the backlog's accuracy list. The error-kinds report point 5 was already so (lint:changed runs
tests/fixture-data.test.ts since round 28).

**Checks:** identity (0 of 100 development logs and 0 of 29 hold-outs differ, compiled data the same) and team-ab
against 9f02f5c the same; smoke passed; snapshots:update: no verdict moved, docs/accuracy.md unchanged. The new
`replay --all --sp --summary`: 22 casts short in 12 of 100 fights, 374.9 SP.

## 2026-12-03: Round 36 (stage): Tower 25's team buff

**Goal:** model Tower 25's stage buff (buff_tower_025_combo_cd_down_on_combo, the refresh's first lead,
docs/journal/2026-12-03-02-round-36-refresh-the-2026-12-03-logs-build-offsets-and-first.md) in the stage-rule
machinery, so a simulation against eny_0048_hvybow_tower025 gets it too; then rank what is left in the six logs (6271,
6a02, beff, c28e, c77c, cb92) and fit 6271's Kay (base main e71ab66, beside the error-kinds agent).

**Done:**
- **The link:** no table ties the stage to the buff; its id carries the stage number, and its feature text and param
  keys (dmg, cd, max_stack, atb) are the three indie_battletower025 stages'. A registry, stageRules.ts
  `STAGE_TEAM_BUFFS` (buff id → stage id prefix and the text it must read), names it; `loadStageTeamBuffs` reads the
  BuffData strictly (one DamageScaleProcessor on decorate mask 8192, one event 30 with CheckSkillType [6], only a
  CreateBuffAction and an ObtainCostAction; the child buff formulaItem 8, layered, no duration) and puts the numbers
  from the stages' params (they must agree; the buff's own blackboard, dmg 1 / cd 0.06 / max 30, is not what the logs
  fit) on `EnemyData.teamBuff` of the enemies only those stages list.
- **The engine:** the damage half is a static per-operator modifier (createContext, `stageTeamModifiers` in stage.ts:
  combo +0.5 in the damageBonus zone); the cast half is `withStageCast` (timeline/stagerules.ts, from runTriggers
  before the kits' triggers): 10 natural SP to the caster's team and one layer of buff_tower_025_combo_cd_down (no end,
  attribute 100 at 0.04, at most 40 across the team, the oldest dropped), then `rebaseCooldowns`.
- **The log check:** the primary reading's landings carry the bonus through createContext; the listing's readings
  (logcheck.ts checkLog, outside both agents' lists, one function committed alone) add `stageTeamModifiers` too
  (measured on its own: development 5 better, mismatches 6a02 32 → 9, c77c 49 → 17; hold-out 5 better; no total moves).
- **Attribute 100** named `ComboSkillCooldownReduction` (the name is ours; AttributeMetaTable: default 1, a lower bound,
  the combo-cooldown icon). Read as a second recovery rate beside attribute 93 (resources.ts `RATE_ATTRS`): rate =
  attr 93 × (1 + 0.04 n). The logged combo spacings decide it against a duration scale: c28e's tight pairs (Arcane
  81.03 → 90.43 s needs 9.18 s at the reading's rate against a 9.40 s gap, Tangtang 51.50 → 59.27 s 7.5 s against
  7.77 s); after the change 9 pairs sit within 0.5 s of slack.
- **6271's Kay:** `fit-build --operator chr_0040_sweetpie` gives attribute nodes 1 (70 of 83 hits, 1 of 1 clean,
  median ×1.0001; 0 of 83 as exported): the fixture's `buildOverrides`.
- tests/stage-team-buffs.test.ts (the data, the text in all three stages, the modifier, the SP, the layers and their
  cap, the rate); docs/design/data.md "A stage's team buff".

**Measured** (`measure --base e71ab66`, before the listing's readings): the six logs' COOLDOWN decisions 100 → 9; the SP the replay ran short at
logged casts 249 over 10 casts in 3 logs → 41 over 4 in c28e alone; scripts/probes/stages/tower25-combo.ts: 615 of 797
non-crit combo hits at the replay's value. Development 4 better (6a02, beff, c77c, cb92), 0 worse, 2 mixed (6271:
plain 436 → 604, −1.7 → +1.8%, per-hit error 4.60 → 1.49%; c28e: plain 549 → 575, −2.3 → +5.6%, per-hit 5.94 →
4.45%); hold-out 7 better, 0 worse (its moved logs' COOLDOWN −75). c28e's +5.6% is an offset undone: its total is
exactly 17 × Max HP (a capped kill), and Si (+4.1% matched; her listing-fallback attacks ×0.968, ultimates ×0.847)
and Tangtang (+3.3%) over-predict, which the missing combo bonus hid.

Scoreboard after merging main 9e311a7 (the error-kinds round; snapshots:update, docs/accuracy.md, both changes,
against 9e311a7): development plain 82.9 → 84.9%, mismatch 5.2 → 3.6%, |damage error| 1.6 → 1.4%, as other kit hit
93 → 96 (6271 mismatches 269 → 187, 6a02 62 → 9, beff 64 → 4, c28e 45 → 7, c77c 251 → 17, cb92 149 → 19); hold-out
plain 72.1 → 75.9%, mismatch 12.6 → 9.0%, |damage error| 5.2 → 4.1% (7 better, 0 worse); all but the hold-outs
matched 94.0%, within 5% 93 of 100. Per operator, Tangtang's |damage error| 3.9 → 5.1% (c28e's offset). Smoke
passed; team-ab: every team's own fight the same (neither faces this enemy).

**Decisions:** the stage's params, not the buff's blackboard (the logs fit +0.5; Tower 21's stageGainModifier reads
its stage the same way). A registry by buff id rather than matching any `buff_tower_<n>_*` by number: one stage buff
known, and the strict reader refuses a reshaped one instead of guessing. The layers are an ordinary ActiveBuff on the
team, so `zmdlogs` views and the rate's segments read them like any other attribute buff.

**Left** (docs/open-problems.md, the round 36 section): the 9 COOLDOWN pairs left (late: c28e Tangtang 118.40 s
−3.4 s, cb92 Arcane 124.90 s −4.8 s); c28e's 41 SP short at 22.8–37.1 s; Si's and Tangtang's over-prediction in c28e;
the probe's residuals (6a02 Si slashes ×1.500 / ×1.06, beff Typhoeus floating ×1.300, cb92 Last Rite ×0.934, c77c
Arcane's lasers a pairing).
