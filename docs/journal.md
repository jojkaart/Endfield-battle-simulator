# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 288 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

## 2026-12-04: Round 45: time gates (Final Stroke beside her action, startCdFrame, Laevatain's combo lock)

**Goal.** Round 45's "time gates" brief (base 19e74c0): open-problems "Time gates" items 1 (Laevatain's combo lock),
7 (castData.startCdFrame unread) and 2 (Si's Final Stroke's empty window), then items 3–4 as time allowed.

**Done.**

- **Si's Final Stroke runs beside her action** (df7954d, chr_0036_jsspsi.json). Its SkillData has a
  switchToBuffConfig with asSkillCast and buff_chr_0036_jsspsi_xianjing_inkboom under a condition that always holds
  (CheckEntityNum on herself; the EntityBB_issoulfinish check disabled): the press creates the inkboom and plays no
  timeline, so her action, lock and chain go on (KitSkill.beside, as Last Rite's and Liino's asSkillCast casts),
  and its trigger ends Artful Intent at once (final_stroke without its delay of 12). The logs agree
  (scripts/probes/timing/final-stroke.ts): of the 39 development Inksoul bursts with a battle-button event in the
  2.5 s before, 9 come 9–14 frames after it (13 in 4), none at the timeline's 25. Its empty window 9–38 is then never
  read for her. Measured against 19e74c0 (scratch/measure/2026-12-04T23-47-58): no development verdict moved; the
  hold-outs' aggregates unchanged (plain 76.0%, mismatch 8.8%, mean |damage error| 3.5%; one hold-out "worse" in
  totals, counts only); time gates, early battle skills development 24/725 → 18/716, hold-outs 12/311 → 5/304.
  `beside` takes a Predicate and `{"all": []}` fails the schema (at least one item): `{"potentialAtLeast": 0}` is the
  always-true one (a `buffActive: inksoul` condition left f4d7's forced Final Stroke on its timeline).
- **castData.startCdFrame** (b4aff7b, 43d2eb9): compiled into SkillTiming.startCdFrame (skillData.ts) and read by
  resources.ts castCooldowns (one function, the "resources" agent's file, committed alone): a skill's cooldown, and
  its group's, start that many frames after the cast (Lifeng's combo 9, Lifeng's and Meurs's ultimates 9, Rossi's
  combo 2 12; many basic attacks, which have no cooldown). Measured against df7954d: no verdict and no gate count
  moved (the log check places casts from the log). `zmdlogs cooldowns`: Lifeng's least combo slacks 0.53 → 0.23 s
  (8273, inside a stop) and 0.87 → 0.57 s (d4fb), still positive; Rossi's combo 2 slacks unchanged (a later cast's
  cooldown decides her ready frame).
- **Laevatain's combo lock: no change.** 64 combo → basic pairs, 33 before frame 57; in Twilight 10 of 17 at 42–45
  frames, outside a spread over 32–56. Ruled out: any clock reading (her slow-down ends at frame 18, before the
  hit's buff starts at 20: hit → lock 16 frames on any clock, hit → basic 4 at the mode), a late start (event lags
  +0.03 s world), one "exclusive less own hold" rule across operators (Arcane, Perlica, Typhoeus press at the lock),
  a frame-45 action in her combo's SkillData. No mechanism, so no per-operator value: in-game test 121 (one ZMDLogs
  upload, mashing the attack through her combo without dodging, in and out of Twilight).
- **Kay's combo before its cooldown** (102 pairs, 7 early): six of them after a cooldown the replay already cut
  (`set` 2.3–5.1 s against 6 s), one (543f) by about the teammates' ultimate stops between; the reduction's source
  not traced. Open-problems "Time gates" items 1, 2, 4, 7 rewritten.

**Team numbers.** `node scripts/team-ab.ts --base 19e74c0`: only estella-si-akekuri-arcane moved (Typhoeus's team
the same). Its 32-seed rules runs are unchanged (full 55,441, zero 55,256: the rules press no Final Stroke); its
scenario's 60 s timeline 61,213 → 60,822 (−0.64%, full) and 37,853 → 37,861 (zero). The examples still play (`npm
run smoke`); five examples' snapshots move with Si. Tests: 0eef's one INSIDE flag was this Final Stroke (held by
Initial Stroke's window), so tests/views.test.ts reads the gate words from b7b3's Estella combo.

**Dead ends.** Rossi's 6a02 combo-2 pair (slack 0.27 s) looked like counter-evidence to startCdFrame until the view
showed its ready frame set by a later cast. A `beside` of `{"buffActive": "inksoul"}` left f4d7's forced Final Stroke
on its timeline.

## 2026-12-04: Round 45 resources: the Si boss's revival and a boss rush's full start bar

**Goal.** Round 45, agent "resources" (base 19e74c0, beside the time-gates and operator-bias agents): why every
operator of 3f78 and 4a64 is short after the Si boss's ~21 s gap while the other seven Si fights aren't; and the
start bar (132 of 327 first ultimates short; Tower 19's "Operators enter battle with max Ultimate Energy" unread).

**Done.**
- **The Si boss's revival** (EnemyData.revival; packages/data stageRules.ts `loadRevivals`): its passive
  eny_0134_jsspsi_passive_phase_ctrl has a CheckHp ≤ 1 (literal, not a ratio) and one SendBattleSignalToLevel
  `bossturn`; the boss comes back at full HP about 20 s later. The level's answer (Json/LevelScriptData/dung02_bdg007/*)
  isn't fetched; the logs show every operator's bar full by the return. Engine resources.ts `reviveTeam` fills every
  bar (source `revival`, past blocks and efficiency); a simulation casts it with an enemy action `revival`
  (advance.ts enemyAct; an enemy without one refuses it). The log check's replay grants it as a ReplayEventStep
  (replaysteps.ts) at the frame before the boss's first hit after the away stretch where its damage reaches its Max
  HP (packages/logs revivals.ts `fixtureRevivals`, the first such stretch only: d774's and de6a's second is the death).
  Why the other seven weren't short: their first lives ended 54–135 s in with the bars full, the ultimates held
  through the stretch; 3f78's and 4a64's ended at 22.7 and 29.2 s, the bars just spent.
- **The start bar** (GameData.stageEnergy; tables/enemies.ts `loadStageEnergy`; packages/logs stage.ts
  `fixtureStartEnergy` → the replay scenario's `startEnergy`): full on every boss-rush stage (dungeonCategory
  `dungeon_bossrush`, no field says so: 98 of 103 first ultimates short at a start at 0, 16 under 5% of the cost) and
  Tower 19's three (the text; 15 of 16 short); 0 elsewhere (21 of 208 short, by under a third but Tower 24's two
  Endministrators). `efsim gamedata enemy` prints both ("modelled").
- **A guard the start bar exposed** (replayrun.ts `inferredPress`, one function, committed alone with a note): verified
  dbae (a mini boss rush, its stage inferred) went plain 68 → 45: its Liino's 2.95 s press, skipped at base for want
  of energy, was now inferred from the listing beside her 5.70 s placed ultimate, which gives the 5.89 s atkup run
  itself. The inference now refuses a press whose evidence a placed cast of its skill (same operator) starting before
  the evidence hit explains. tests/stage-energy.test.ts pins it (fails at its parent).

**Numbers.** `zmdlogs resources --all` (100 development fights): first ultimates short 132 by 9492 energy → 19 by
268; later 13 by 475 → 6 by 226 (3f78 and 4a64 to 0); SP unchanged (17 TOPUP casts, 290 SP). Measure (194c7a7
against 19e74c0): no log's verdicts moved in any group; energy short development 7 logs / 13 casts / 474 → 5 / 6 /
225, hold-outs 3 / 6 / 300 unchanged; the first measure without the guard had dbae mixed (plain 68 → 45). team-ab:
every team's own fight the same (its scenarios name no stage or revival). smoke: one 60 s timeout under load 9.8
(kit-liino-log 9090), passing alone.

**Decisions.**
- The replay's revival is a log event, not an enemy action: an enemy action runs on the enemy's clock, which the
  team's stops hold (it fired ~10 s late in 3f78). At the boss's return, not the life's end: 4a64's Arcane's
  Gloompurger Array ends inside the stretch and clears her bar (array_end), emptying a refill given earlier.
- The boss-rush start is by category, from the logs (no text says it), Tower 19's by its text; a stage of neither
  starts at 0. The view's "later ultimate" rule (a first press's bar unknown) stays as it was: buffreplay.ts isn't
  this round's.

**Open.** The SP at the return (3f78's 2 TOPUPs, 20 SP; the other eight lack none): in-game test 122, the level
script. f00d's Laevatain (189 of 300): the replay's Twilight ends at 89.10 s, her first plain cast is at 88.03 s, so
her 89.83 s extra hit's 116 energy is blocked: a Twilight-hold question (this window too long, the seven of test 21
too short). fc63's Gilberta (74 of 90) small, no mechanism found; Wulfgard's 1.18 needs logs.

## 2026-12-04: Round 45 operator bias: the twin mark, 04d4's promotions, the Swordmancer's order, Ember's layers

**Goal:** fix what round 43's operator bias ranks (base 19e74c0; the brief's items in order: the twin mark,
Snowshine, Ember, Purrchena, Avywenna / Lifeng / Chen / the Endministrator, the hold-outs' aggregate).

**Done** (each measured against the commit before it; docs/open-problems.md "Operator bias" has the evidence):

- **The twin mark** (d72417c): bias.ts left out a landing key on several targets, but every part of a landing the
  totals count again carries the landing's own target, so that inference saw none of the real twins and left out
  distinct landings sharing a key instead (9c6e 51.23 s: Arcane's attack4 projectiles on targets 3 and 4, each its
  own logged hit, all within 1%). operatorBias reads TotalPart.twin. Only several-targets `bias operator` keys move:
  that group's mean −0.51 → −0.95%, mean |bias| 1.88 → 1.49%, beyond ±2% 10 → 8; Lifeng −1.47 → −2.63% (f574),
  Ardelia +1.33 → +0.85%, Chen Qianyu −1.23 → −1.00%. No verdict moved.
- **04d4's level-80 operators at promotion 4** (111e13f, buildOverrides): the export has neither promotion nor weapon
  level; the import takes promotion 3 at level 80 (zmdlogs.ts promotionFor, the lower of the two possible, against
  its own comment). `fit-build --levels --no-foods` gives Snowshine, Purrchena and Catcher their best fit at promotion
  4 with a lower weapon level (80, 80, 1): Snowshine 0 → 203 of 213 hits (round 9's open offset, ×0.9624), 04d4
  mismatch 282 → 3. Snowshine +2.30 → +0.35%. Purrchena's −4.0% is 99fb's −7.9% (paired landings in a 0.8%-share
  fight); her 04d4 reads −0.07%.
- **The Swordmancer hit lands as its status's handler runs** (d72fe31, suit_phy01 `now`): its DamageAction is
  inside the abilityEvent 102 handler, which runs before the applying skill's DamageAction under status-hit-order
  `first`; scheduled at the same frame it landed after Chen's Slashing Edge layer. 15 hits assumed → plain (Chen's
  d4fb, de6a, a27b; Ember's 04d4; a swapped proc and skill hit in 0c14 and c7dd), 2 plain → assumed; development 2
  better, 1 worse (25db 0 → 0.1%), hold-outs 2 better, 0 worse.
- **Ember's layers in the totals** (c2606b2, enginecheck.ts engineReadings): a layered kit buff the replay can't judge, listed
  once whatever its layers, is counted at the `layers` reading nearest the logged value where the log gives the
  crit; Ember −2.25 → −1.13% (04d4 damage −1.3 → +0.1%). A simulation gives her layers only from the scenario's
  enemy attacks on her (`enemyActions`); none, none.

**The hold-outs' aggregate:** +1.67% at the base; +1.68% after the Swordmancer change, the rest left it; mean |bias|
2.58%, 21 of 116 beyond ±2% throughout.

**team-ab:** both teams' fights the same as 19e74c0's (no Swordmancer, Ember or the 04d4 operators in them).

**Open:** Avywenna's 9847 runs are Gilberta's Arts Susceptibility at the log's 0.36 against the replay's 0.30
(×1.043 exactly; two Vulnerable stacks at the field's entry the replay hasn't); Lifeng and Chen's means are f574's
(several targets); the Endministrator's c703 bursts a Stagger timing question; 7e19's −4.7% for Ember one finisher
hit the log lists no ferric entry on.

## 2026-12-04: Round 44 friction: measure's per-fight view records, checks before the commit, the paperwork

**Goal.** Friction round 44 (base 7d8aeff, two agents, no network): five reports, 18 points. Agent A ("tools and
paperwork"): measure's per-fight records for the per-operator views (the round-43-bias report point 2, the
round-43-resources report point 3, the round-43-time-gates report point 3), WORKER_BLOB and lint:changed (the
round-42-tools report points 1 and 2, the round-43-time-gates report point 4), the progress reporter (the
round-42-tools report point 3), the friction process (its point 4), and the paperwork for both agents. Agent B
("structure"): energy in the replay and `efsim kit`, the lock a press met, the JUMPDROP path, the totals parts' crit
and twin, `cli-ab --placement --joins`, identity's per-target parts (its report:
docs/friction/2026-12-04-round-44-structure.md). Nothing was to move a verdict.

**Done (A).**
- **Per-fight records from measure's answers** (ffd3564). scripts/measured-records.ts: the worker keeps each
  development log's resources record, gate rows and bias rows in its entry answer (MeasureAnswer.records, a
  describing extra, computed after the traced run from the check it made anyway: milliseconds). `zmdlogs resources`,
  `zmdlogs gates` and the bias probe read them from the answer cache for this code, fixture and readings, and replay
  only the logs it lacks (`--fresh`: every log). A view whose logs are all kept takes no lock (Subcommand.replays in
  zmdlogs.ts). Never a hold-out's: the worker skips holdout/ keys and split ids (recordsWanted), and keptRecords
  refuses one.
- **Checks before the commit** (41b6659). `node scripts/answer-cache.ts --worker-blob [--write]`. lint:changed runs
  holdout-blindness, landing-value-readers (a new `adding` form: the diff's added lines match `.exact`) and the
  WORKER_BLOB check.
- **The progress reporter** (087ea65). A FAIL line is now followed by the failed tests and their first error lines,
  and the run ends with `EFSIM-DONE vitest pass|fail <passed>/<files>`. premerge, snapshots, smoke and verify-at
  set EFSIM_PROGRESS_DONE=0 so their own done line stays last.
- **The friction process** (ec02edc). The backlog writer takes about two points fewer, and each point is committed
  before the next.
- **Paperwork.** The outcomes, the reports moved to docs/friction-done/ with docs/friction-done/2026-12-04-round-44.md,
  and docs/friction/2026-12-04-backlog-after-round-44.md. One point is carried (landHit's phases, which B didn't
  attempt). One accuracy entry is new: operatorBias reading TotalPart.twin, which would move the several-targets
  fights' `bias operator` keys.

**Decisions.**
- **The answer cache, not a measure tree.** The cache is keyed by code, fixture and readings, so a view can't read
  another code's records and needs no "is this tree's code the working tree's" check.
- **How the CLI reads the cache.** The cache's key lives in scripts/, so the CLI reads it through a run-time import
  of the script, as viewlock.ts already does for testlock.ts. Moving the key into a package is
  docs/friction/2026-12-04-round-44-tools.md point 1.
- **Records computed outside traceReadings,** so a record's reads don't widen MeasureAnswer.read: a variant's reach
  stays the entry's.
- **Combo windows not kept.** The gates' windows need a replay traced per operator, and snapshotEntry takes no
  trace. They come from the replayed logs only (the round-44-tools report point 2).

**Checks.** `identity.ts --base 7d8aeff` before the merge: "a move" (0 of 100 development logs, 0 of 29 hold-outs,
a count). The 46 related test files pass. On 40d9, tests/measured-records.test.ts checks each record against its
view's own computation. After a two-log measure, resources and bias read the kept records and print the same as
`--fresh` (1.2 s against 3.5 s). The merge of main (agent B) conflicted in measure-format.ts, resolved with B's
JOB_FORMATS and `--worker-blob --write`, and in the bias probe, which keeps recordsOf. For B's three-argument
operatorBias, recordsOf passes the old fourth argument too, so older commits read the same. The final snapshots:update
and premerge are in the hand-back.

**Problems.** scripts/edit.ts can't resolve a conflict: its block separator is git's `=======`, so the
conflict-marker blocks were applied wrongly. A scratch script repaired the two files. Resolve conflicts with Edit,
or a script.

## 2026-12-04: Round 43 resources: the replay's SP and ultimate energy against the logged casts, Arcane's bar after Gloompurge Arcana

**Goal.** Round 43, agent "resources" (base 7a4a1cb, beside the operator-bias and cast-length agents): do the
engine's resource rules allow the casts players made, and no more? A rule that gives too little keeps a simulated
team from what players cast; one that gives too much lets it cast more often than the game. First a measure per
operator over the development logs, then the largest lacks by mechanism, then the upper bound.

**Done.**
- **The measure.** BuffReplay.ultimates (buffreplay.ts ultimateEnergies): each made ultimate's bar at the press, the
  overflow a full bar lost since its operator's previous ultimate, and the gain by source (`sp` the team's 0.065 per
  natural SP, `hits`, `kit:<trigger>`) from the state's energyGained. `efsim zmdlogs resources <fixture…|--all>`
  (resourcesview.ts): the TOPUP casts per caster and skill kind, the SP income by source, a row per operator (later
  ultimates, short, lacked, least and median ratio of bar plus overflow over the cost, first ultimates apart), the
  short presses, the energy SKIPs and forced casts; `--json` a record per fight. Snapshot keys `energy short` /
  `energy short casts` (describing: accuracy.ts isDescribingKey) and measure's "Ultimate energy the replay lacked"
  line beside the SP one, hold-outs as sums. The probe scripts/probes/resources/ultimates.ts gives one log's detail.
- **Arcane's bar after her second ultimate** (chr_0032_lizhiyan.json `ult2_ends_arcana`): ultimate_skill2's
  FinishBuffAdvanced (finishAll) at frames 0–3 ends buff_chr_0032_lizhiyan_ultimate_skill_listener and its layer, so
  the cast ends Gloompurge Arcana and its energy block; the kit kept the window 10 s, so her gains after the cast
  were lost. fc63's 82.57 s ultimate 56.6 → 100.4 of 100, 6a02's 74.50 s 66.2 → 104.1. In-game test 32 is answered
  by it. tests/resources-arcane.test.ts pins fc63's.

**Numbers.** `zmdlogs resources --all` (100 development fights): later ultimates short 22 / 222 by 672 energy → 13
by 475; Arcane 11 → 2. SP unchanged: 17 TOPUP casts, 290 SP in 11 fights. Measure at 4ad0d94 against 7a4a1cb: no
log's verdicts moved in any group; the energy line (new key, so from 0): development 7 logs / 13 casts / 474,
hold-outs 3 logs / 6 casts / 300. The Arcane commit alone (b7c3263 against 4220696): no verdict moved; energy short development 14
logs / 21 casts / 641 → 7 / 13 / 474, earlier 1 / 1 / 30 → 0, hold-outs 6 logs / 10 casts / 405 → 3 / 6 / 300. team-ab
(the two Arcane teams moved): estella-si-akekuri-arcane sustained +2.25% (full energy) / +3.93% (zero), Arcane's
share 7.0 → 7.8% / 7.5 → 6.9% at seed 1001; typhoeus-arcane-liino-perlica +0.65% / −0.79% (within one sd), its bot
at full energy −8.09% (the bot's own rotation over Arcane's earlier refill; not looked into further); the scenarios' fixed
60 s timelines +0.00%. smoke passed.

**Decisions.**
- A lack counts only at a later ultimate: a first one's start bar is unknown (132 of 327 first ultimates short,
  many pressed at 0 in the first seconds: players start with energy). The upper bound reads the later presses too:
  a first press's ratio bounds nothing while the start is unknown.
- The ratio adds the overflow a full bar lost: a press long after full reads above 1 rather than capped at 1.
- The helpers (energyLack, laterUltimate, ENERGY_LACK_MARGIN 0.5) live beside BuffReplay in buffreplay.ts, so
  snapshotentry.ts and the view read one definition without an import cycle.

**Open.** open-problems "Resources": the Si boss's revival (3f78, 4a64: the whole team short after the ~21 s gap;
the boss's files not fetched), f00d's Laevatain inside Twilight's block, 2ffa's Endministrator (placement),
Wulfgard's least ratio 1.18 (six presses), the start bar and Tower 19's max-energy start (text only, unread). The
team rate is ruled out as generally off: most operators' least ratio is 1.00–1.05.

**Dead ends and problems.** `zmdlogs resources --all` replays every fight (about 40 min under the lock's queue); a
run started before the kit change was stopped and run again at HEAD. The boss's data needs a network fetch, which
this round had none of.

## 2026-12-04: Round 43: cast lengths and time gates

**Goal.** Round 43's "time gates" brief (base 7a4a1cb): do the kits' time rules (cast lock, next press, chain
steps, cooldowns, combo windows) let a simulated operator act as soon as the game does, and no sooner? Build the
measure per operator and skill over the development logs, rank the gaps by what they change in a simulated rotation,
fix the ones the data explains, and leave log reconstruction alone.

**Done.**

- **The measure.** `efsim zmdlogs gates <fixture…|--all> [--operator <op>] [--list n]` (packages/logs gatesview.ts,
  packages/cli commands/zmdlogs/gates.ts): per logged cast the lock its operator's previous cast set in the replay
  (timing.ts startGateWords at the replay's state: its end, uncuttable frames, a window listing the skill, a
  priority; a chain step's window), followed through the previous cast's holds and jumps up to the press, the slack
  (press − lock), the cooldown's slack, whether a combo's window was open; per operator the lock pairs by smallest
  slack, the cooldowns, the combo windows opened (by source) and used, then the early presses with their words. A
  lock after a cast whose jump the replay dropped is marked (JUMPDROP). Measure's describing extra `gates`
  (scripts/measure-worker.ts) and its "Time gates" line (scripts/measure.ts gatesLines: early/judged per group, the
  hold-outs one aggregate); scripts/probes/timing/chain-slack.ts per pair of skills.
- **Ranking** (100 development logs, 17119 logged casts; docs/open-problems.md "Time gates"): the chain-step windows
  fit (median slack −1…+2 frames for every operator, Arcane's 1920 pairs included): ruled out. A combo inside its
  own ultimate before the window (21 INSIDE lines) is the placement's (Arcane's and Estella's ultimates forbid any
  cast until then). Left as leads, by what a simulation reads: Laevatain's combo → basic gaps peak at 45 frames
  against its exclusive frame 57; Si's Final Stroke's window listing no skill; castData.startCdFrame unread; windows
  opened and never used (Liino, Rossi, Gilberta, Perlica); combo windows shut at the press (Kay, Typhoeus, Camille,
  Ardelia).
- **replayCast, an unreached jump** (drivers.ts): the JUMPDROP check now reads the cast's jumps in frame order and
  leaves out one in the part an earlier kept jump skips. c779's four Wulfgard battle skills on a Combusted enemy
  (31 → 118 past the plain path's 117 → 247, its extra shot logged) dropped that jump, and with it the cast's
  unpinned hits past frame 247. Measured (scratch/measure/2026-12-04T17-17-09 against 7a4a1cb): no log's verdicts
  moved; the JUMPDROP records and the gates' "after a dropped jump" flag go. Measure's time gates at this code:
  development lock basic 1289/9071 early, battle 24/725, combo 21/1153, ultimate 0/355; cooldown 33/1048; combo
  window shut 121/1215 (the hold-outs one aggregate line).

**Tried and dropped.** A detached hit launched before a kit jump (castBound) doesn't contradict it
(docs/tried/2026-12-04-detached-hit-keeps-jump.diff): f879's Laevatain battle skill kept its 37 → 215 jump (her burn
ticks are the frame-22 entity's), which the gates read as 2.50 s early otherwise; development unchanged, one
hold-out worse (plain 75.9 → 75.7%).

**Decisions.** No kit timing changed: none of the leads has a data mechanism that fits every case yet (Laevatain's 12
frames equal her combo's slow-down hold, but Arcane's, Perlica's and Typhoeus's combos release at the kit's lock).
The simulation never runs replayCast's checks, so the drivers.ts change moves only the log check; the owner's team's
examples still play (`npm run smoke` passed); team-ab against 7a4a1cb: every team's own fight the same
(identity), no team moved.

**Problems.** gatesview reads the replay's state at frames, so a jump the previous cast takes only after the next
press isn't foreseen (a lock read too long there); the shared lock's queue (two measures and smoke behind other
agents' runs) took most of the round's wall time.

## 2026-12-04: Round 43 operator bias: the signed bias measure and what it ranks

**Goal.** Round 43's "operator bias" question (base 7a4a1cb): which operators the engine gets consistently high or
low on the hits it matches, and why. The scoreboard's |damage error| and "own matched" share are unsigned: a +2% in
every fight and ±2% noise read the same, but only the first skews a team comparison.

**Done.**

- **The measure** (packages/logs bias.ts `operatorBias`): per operator and fight, counted ÷ logged − 1 over its
  matched landings, in total and per skill kind (basic, battle, combo, ultimate, trigger, status). Left out, and
  counted per operator: a hit whose crit the log doesn't give (TotalsCrit "expected"), a capped kill, a several-targets
  twin (a landing counted on two targets, or two parts on one logged hit; only parts with a `target`, so a volley's
  projectiles sharing skill, hit and frame aren't twins: the first version called 123 of 0c14's Rossi and Si hits
  twins). A recorded burst counts at its own share.
  - The snapshots' describing key `bias operator <id>` (snapshotentry.ts operatorBiasKey; scripts/accuracy.ts
    `isDescribingKey`, and `isHoldoutOmittedKey`: never in a hold-out's entry).
  - docs/accuracy.md's By operator table: Bias mean, median, spread, beyond ±2%, and a line over every
    operator-fight.
  - measure's "Operator bias" lines (measure-worker Shares.bias): per group operator-fights, mean, mean |bias|,
    beyond ±2%, and the development operators whose mean moved; the hold-outs one aggregate
    (tests/holdout-blindness.test.ts: a hold-out-only operator in its fixture would fail a leak).
  - `node scripts/probes/bias/operator-bias.ts --fights`: per operator ranked by |mean| × share, per kind and per
    fight, the hits left out.
- **At the base:** development 260 operator-fights, mean −0.16%, mean |bias| 1.01%, 34 beyond ±2%; the hold-outs
  116, mean +1.60%, mean |bias| 2.58%, 21 beyond. The ranking: Avywenna (−1.51%, two fights), Ember (−2.23%, median
  −1.75%), the Endministrator (c703 −4.0%), Chen (f574), Typhoeus (three fights), then Arcane: 71 fights, mean
  −1.20%, median −0.44%, her status kind −2.19% (pooled −2.09%).
- **Fixed: burst-made weapon debuffs missed the bursting hit.** wpn_funnel_0008's (Detonation Unit), wpn_funnel_0016's
  WILL burst and wpn_funnel_0020's triggers (abilityEvent 127, the wielder applies an Arts Burst) act before the
  burst's damage (`beforeDamage`), as wpn_funnel_0019's did: d774's first bursts read ×1.144 off, the debuff's value
  at its skill level 4, 85b2's and 1cd1's ×1.252 at level 9; 543f's Nature bursts plain with 0020's layer. Measured
  one at a time against the plain tree: 0008 development 6 better, 0 worse, hold-outs 2 better; 0016 development 19
  better, 1 worse, hold-outs 12 better, 0 worse; 0020 543f plain 260 → 264. Arcane −1.20 → −0.4% (median −0.4 → +0.0%, beyond ±2% 15 → 6 of 71 fights).
- **Scoreboard** (snapshots:update against the snapshots at 7a4a1cb):
  - verified plain 78.9 → 79.2%, |damage error| 1.5 → 1.4% (2 better, 1 mixed);
  - development plain 87.0 → 87.1%, mismatch 2.6%, |damage error| 0.9% (25 better, 0 worse, 9 mixed);
  - hold-out plain 75.9 → 76.0%, mismatch 8.8%, |damage error| 3.5% (14 better, 0 worse, 3 mixed);
  - earlier plain 86.8 → 86.9% (5 better); several targets plain 85.4 → 85.9%, |damage error| 3.2 → 3.5% (7b54
    4.9 → 6.8%: within ±5% 5 → 4 of 6);
  - bias: every operator-fight (no hold-out) mean −0.3 → −0.1%, mean |bias| 1.2 → 1.0%, beyond ±2% 68 → 58; the
    hold-outs' aggregate +1.60 → +1.67%, mean |bias| 2.58%, 21 beyond (measure).
  - the snapshots gained `bias operator <id>` (keys added only in 46 logs, 183 keys); tests/hitexport.test.ts
    allows a burst's hit a difference (0eef 3.73 s reads plain with the WILL burst debuff the log doesn't list).
- **team-ab** (--base 7a4a1cb): two teams moved, each by a few hundredths: estella-si-akekuri-arcane sustained DPS +0.01% (full and zero energy; its 60 s timeline +0.06% / +0.03%), typhoeus-arcane-liino-perlica +0.02% (timeline +0.02% / +0.03%). Both carry Solemn Phalanx: its WILL burst debuff now on each burst's own hit; Arcane's share stays about 7%.

**Not changed, and why** (docs/open-problems.md "Operator bias").

- Avywenna's 9847 stretch and Ember's talent layers are the log check's (a listing that lags, layers the totals take
  from the listing where the verdict assumes more), not their kits; Ember's layers come from the enemy's hits.
- The Endministrator's c703 bursts read only Staggered: a Stagger timing question.
- Purrchena's 04d4 is a build offset (fit-build: two attribute nodes, weapon level 87), the fixture's.
- Chen's Swordmancer hit takes the layer her skill hit makes in the replay, not in the game: 1% of her damage.
- The brief's other candidates (Laevatain, Perlica, Estella, Yvonne, Ardelia) have medians within ±0.5%: their
  unsigned "own matched" share counted crit-expected hits and mismatches.
- wpn_funnel_0014's combo burst: no log has it (docs/tried/2026-12-04-funnel-0014-combo-burst-before-damage.diff).

## 2026-12-04: Round 42 friction agent A: the lock's workers and repoint, record summary, probes checked

**Goal.** Friction round 42, agent A ("tools", base 3abe499, beside agent B): the lock queue (the round-41-si-record
report point 2, the round-41-tangtang report point 1, the round-41-several-targets report point 5), every recorded
burst at once (the round-41-si-record report point 1), the probes' help and checks (the round-41-several-targets
report point 3, the backlog-after-round-40 point 6), measure's digests (backlog points 1, 2), cli-ab, zmdlogs-move
and identity (backlog points 3–5), and the round's paperwork. Nothing could move a number.

**Done.**
- **The lock** (testlock.ts, with-lock.ts, measure.ts). `with-lock --workers <n>`: a job of n threads is a single
  job weighing n of the three single slots (weightOf, singlesToEnd), so single jobs run on the cores left. A holder
  past its expected time reads "overdue by m min" in `--status` and the heartbeat, and its waiters say their
  estimate is a floor. `npm run measure -- --repoint [<pid>]` writes a `.repoint` file beside this worktree's
  waiting measure ticket; the waiter takes it before it may go, so the run reads a new snapshot from the same place
  in the queue (refused once started, for `--at` / `--live`, or a `--split` after HEAD moved).
- **measure.** `--explain-worse` names the top three counted parts per worse or mixed development log, each with its
  value before (the worker's part rows carry the logged value). Answers name their describing extras
  (WORKER_EXTRAS), and a kept answer without one prints "N of M answers predate …: --fresh". The plain run's
  decisions carry `ORDER:meets` / `ORDER:tiered` (scripts/order-meets.ts), so an order rule's variant runs with
  `--only-decided ORDER:tiered`.
- **`zmdlogs record --summary` / `--json`** over fixtures or `--all` (recordview.ts recordRows), development logs
  only.
- **Probes.** Every one of the 136 answers `--help` from its header before any work, and tsconfig.json and
  eslint.config.js now cover scripts/probes/**. tests/script-help.test.ts checks them, and lint:changed runs the
  typecheck when a probe changed.
- **zmdlogs-move.ts / split-module.ts** refuse to write over files that differ from HEAD (`--dirty`). identity
  prints the changed engine sources' `test-inputs --related` line after "the same". cli-ab's `--allow-fail` (round
  40) already compared a refusal, so the backlog-after-round-40 point 3 is closed as already so, with the output.
- **Paperwork.** The outcomes, the reports in docs/friction-done/ with docs/friction-done/2026-12-04-round-42.md,
  and docs/friction/2026-12-04-backlog-after-round-42.md. The backlog has no numbered point; two accuracy entries
  come from agent B's held-back parts.

**Checks.** `identity.ts --base 3abe499`: "Everything hashed is the same" (0 of 100 development logs, 0 of 29
hold-outs, a count). The related test files and lint:changed pass. The final snapshots:update and premerge after
the merge of main are in the hand-back.

**Decisions.**
- ORDER:meets alone reached 16 of 20 sampled logs, which would hardly narrow a run. The tiered count (a consumption
  or forced reaction at the meeting frame, the orders that can change a value) reached 10 of 20, so it is the one
  the docs name.
- A kept answer without the ORDER detail counts as reached: it is never silently left out.
- The probes' lint block relaxes five rules their style uses (non-null assertions, `any`, unused expressions,
  useless assignments, loss of precision) instead of rewriting them, because a probe may change only its `--help`
  and its types. eslint.config.js is no agent's file; the commit names it.

**Dead ends.**
- The first related-tests run had logcasts-landings time out at load 9; it passed alone in 115 s.
- holdout-blindness and landing-value-readers each needed a new export listed (engineSourcesLine; recordRows's
  landing value, labelled as the landing's own).

## 2026-12-04: Round 42 agent B: per-target landing facts, join rules as a list, the own-stop rule named

**Goal.** Friction round 42, agent B ("structure", base 3abe499, beside agent A, who does the round's paperwork):
the round-41-several-targets report points 1–2, the round-41-tangtang report point 2 and the round-41-si-record
report point 3. Every change had to preserve behaviour.

**Done.**
- **A landing's per-target facts in one record** (landing.ts, state.ts, damage.ts, enginecheck.ts). landHit's
  other-target loop is now `landOnOthers`, which returns a `TargetLanding` per target (its statuses before the
  hit's applications, what they consumed there). `withOtherTargets` joins them to the landing's record by its index in
  TimelineState.hits, which replaces the lookup by identity. damage.ts `TARGET_SITUATION_KEYS` / `TargetSituation`
  name a Situation's per-target fields. enginecheck.ts `atTargetSituation` applies a target's part in one place.
  landHit's doc and docs/design/timeline.md "A landing's phases" list the phases in order.
- **placeWith's join rules as a list** (joins.ts `JOIN_RULES`, modelled on twins.ts): same ultimate, channel,
  cooldown, cooling, own uncuttable, remainder, and the first that holds takes the landing. PlacedJoin.rule names the
  rule and `by` is unchanged. With `--choices`, a cast that opened records the channel rule's failed conditions
  (NotJoined.failed, the same words as before) and every other rule within its reach (NotJoined.rules, "other rules: …").
- **The own-stop rule named** (logcasts.ts heldStart, clock.ts slowDown's comment, tests/placement-cases.test.ts).
  heldStart's doc names how the placement and the timeline disagree. heldStart's new `own` argument gives the
  timeline's answer, but no caller passes it. The test pins both answers at dbae (5.03 s against the replay's
  5.70 s) and the in-turn moves at e82d, fc63 and 1d91.

**Checks.** `identity.ts --base 3abe499`: everything the same, the hold-outs included (a count). `cli-ab 3abe499
--placement --summary`: the placement of every log (100) is the same. team-ab: every team's own fight is the same.
Smoke passed. snapshots:update: "No log's verdicts moved", and the snapshots and docs/accuracy.md didn't change.

**Decisions.** The report's `landOnOthers` before the record would change the order of phases. The other targets
read buffs and stacks that the first target's late phase leaves. So the loop keeps its place, and the record is
completed at its index. The join rules' order puts the channel's rule before the exceptions (cooling, own uncuttable).
With cooling first, every ordinary combo join was credited to the cooling rule while `by` stayed the same, and the
placement summary didn't show it (only `cli-ab -- zmdlogs casts c28e --joins` did).

**Held back.** The situation's `enemy` per target too (the report's wholesale form). On the six several-targets
logs no verdict moved. It is an accuracy change: docs/tried/2026-12-04-target-situation-enemy.diff. One rule for the
placement and the timeline moves the placement, so it goes on the next backlog's accuracy list (round 41's try:
docs/tried/2026-12-04-ultimate-event-press-over-hit.diff).

## 2026-12-04: Round 41 several targets: f574's slots, kill twin and other targets' triggers; a consumption per target

**Goal.** Round 41's several-targets leads (base d8505f7, beside the Si's record and Tangtang / Pogranichnik agents):
(1) f574 (−7.8%, the worst development fight): kill caps, shields or weakness behind the counted values; (2) 6339's
Combustion on the shielded slug (29.26 s, Laevatain's combo `if` on T5); (3) the batch order's next rule ("forced
reaction first"), kept only if it beats round 39's consumer rule on the development and hold-out aggregates; (4)
9c6e's 94.32 s burst on T7, if time allows.

**Done.**
- **f574: three causes, none a cap or a shield.** Its enemy is Woodcraft Slugs (eny_0129_slwood_hdg033), not the
  babyents the brief named. (a) A landing's other targets run the before-damage triggers of the statuses it put there
  (timeline/landing.ts, 28d7d72): 34.69 s, Lifeng's slam's Knock Down on a fresh slug is a first Vulnerable stack, and
  its turbid_susceptibility, which the log lists from 34.687 s, ran only on the first target (which had a stack). f574
  −7.8 → −6.2%, plain 72 → 83. (b) A cast's lone landing of a key takes the slot its value fits against the group's
  other casts (logcasts.ts realignByValue's lone-landing pass, f16b913): Mi Fu's attack 4 on its first slot (×0.35)
  for the second's. −6.2 → −3.5%. (c) A used-up cast's landing a flush after its last landing's kill, nearer that
  landing's value than a new cast's first hit's, is the same landing on the next target (twins.ts killLaterRule,
  7e5f229): 31.75 s, Mi Fu's attack 3 after its final killed a slug. −3.5 → −3.0%.
- **A consumption per target** (lead 4; landing.ts 68aef6c, enginecheck.ts atItsTarget 21d0bed): a landing on several
  targets records what its applications consumed on each other target (a delayed hit's damage through
  PendingHit.deferred.others), and the check reads a twin's hit with its own target's. 9c6e 94.32 s: the Power Shot's
  burst on the Wanderer without Nature, 89,125 against its twin's 115,862 (the ×1.3 of the consumption), plain; 9c6e
  +1.6 → +0.8%. e2db −0.2 → −2.6%, an offset undone: the assignment opens a third target at the 32.60 s kill for the
  Ram it called T1 until then, and the replay's "T2" has no Nature (open-problems).
- **Forced reaction first: measured, dropped** (lead 3; schedule.ts FIRST_IN_FRAME, ec0525e, the consumer rule the
  default). The flip probe at d8505f7 (466 frames, 57 decided): forced reaction first right 11, wrong 3. As variants
  (measure --set): `forced` development plain 86.5 → 86.1%, 9 better / 13 worse (fc63 685 → 574: round 39's fix
  undone); `forced-consumer` 9 / 11; `consumer-forced` 86.4%, 7 / 8; the hold-outs level each time.
  docs/tried/2026-12-04-first-in-frame-forced.diff, …-consumer-forced.diff.
- The order probes answer `--help` (6b09142): flip-batches.ts started a full run on it.
- Measured, the batch (`--split commits --base d8505f7`): only the several-targets row moved, plain 84.5 → 85.4%,
  mean |damage error| 3.7 → 3.2%; f574 better, 9c6e better, e2db worse; every other group and the hold-outs unchanged.
  The scoreboard (docs/accuracy.md): the several-targets row plain 84.5 → 85.4%, mean |damage error| 3.7 → 3.2%,
  within ±5% 4 → 5, as other kit hit 17 → 14; all but the hold-outs mean |damage error| 1.2 → 1.1%, within ±5% 97 →
  98. Smoke passed; team-ab: every team's own fight the same as at d8505f7.

**Decisions.** Lead 2 isn't decidable from the local data: the slug number shield's buff (buff_common_eny_numshield)
has a −9999 ProdCalcZone damage modifier and seven applyTags whose meaning is in
Json/GameplayConfig/GameplayTagPredefineTable and ForbidByGameplayTagTable (not fetched). The per-target consumption
is kept with e2db's loss: 9c6e's two bursts are the mechanism's direct evidence (each target's value its own arrow's),
and e2db's loss is the assignment's third target (T1 350,773 with no kill, then T2 from the kill on, one Ram).
`fromStart` on e2db would fix it (+2.1%) but costs aff7 plain 270 → 148, so it isn't the rule; not kept.

**Dead ends.** e2db/aff7 `fromStart` (above). Chen's f574 hits ×0.94 from 39.9 s: the replay holds Slashing Edge and
Æthertech layers the listing doesn't show; `clock --by-damage` decides no end (open-problems).
