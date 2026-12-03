# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 262 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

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
9c6e 4.8 → 10.6%: offsets undone, 9c6e's 77.70 s replay-only Power Shot burst, 9.7%), better aff7 −3.1 → 1.8%, e2db
plain 199 → 200, mismatch 16 → 15, −10.3 → −0.2%, f574 −15.7 → −7.8%; the shares "|matched| 2.37 → 2.58%,
replay-only 4.70 → 4.62%, log-only 7.88 → 1.93%, one-sided 6 → 4". All but the hold-outs (against main after the stage merge): within ±5% 94 → 93, mean 1.6 → 1.5%.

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

## 2026-12-03: Round 36 error kinds: killing statuses, final-strike twins, tail-cut rounds

Goal (the lead's brief): the hold-outs' two biggest one-sided kinds, chased in the development logs. At c7da3a3
measure's kind table gave hold-out "cast tail · kit hit" 1.47% replay-only and "no landing: a status the replay
didn't deal near the logged hit (none within 5 s)" 1.04% log-only. In the development logs they were 0.09% and 0.08%.
Hold-outs were read only through measure's aggregates.

Done:

- **Killing statuses** (castassembly.ts castsFromKillingStatuses; tests/killing-statuses.test.ts). All five
  development instances of the status kind (c703, 1b17, d572, a9d7 ×2) are the same thing. A Lift, Knock Down, Crush
  or Breach sits at the log's last ms with no hit of the skill that dealt it. The status deals its damage first,
  kills the enemy, and the skill's own hit is never logged; where the status didn't kill, that hit is logged beside
  it (99fb, b657). The new rule places the one kit skill whose first hit on its shortest path deals the status, with
  the timing jumps read from the data's paths. A first version ignored the paths and landed Rossi's d572 combo
  0.47 s early.
  - Hold-out kind 1.04 → 0.12%.
  - Hold-out log-only 3.2 → 2.0%, hold-out mean |damage error| 6.4 → 5.3%.
  - Development: 1b17 and a9d7 better. c703 −0.9 → +1.9%, an offset undone. Earlier d572 1.1 → 1.3%.
- **Final-strike twins** (logcasts.ts placeWith `finalAgain`; targets.ts assignTargets twins across ms;
  tests/final-strike-twins.test.ts). In e2db (11.86 / 12.25 s) and aff7 (23.13 / 23.19 s), Typhoeus's Power Shot is
  logged twice at one value: the same shot on the second Heavy Ram. The placement had opened a second cast for it,
  whose burst landed replay-only (e2db +5.5%, the refresh's largest new cast tail).
  - Several-targets cast tail 3.36 → 1.85%, replay-only 6.4 → 4.9%.
  - Its |damage error| went 4.8 → 6.0%: two offsets undone (aff7 −3.1%, e2db −10.1%; open-problems item 4).
- **TAIL_CUT_ROUNDS 8 → 16** (replayrun.ts). Over every log, 64 tails had been kept only because the cut's rounds ran
  out. 12, 16 and 32 rounds measured alike. 32 also took d572 1.3 → 0.8%, but it doubled d572's replay (24.5 → 50.9
  s) and its tick test timed out, so 16 (every log's replay sum +2%). That test, two d572 replays (75 s), moved to
  tests/slow/log-cases.test.ts.
  - Hold-out cast tail 1.46 → 1.36%, |damage error| 5.3 → 5.2%.
  - Earlier 1.2 → 1.1%. a9d7 plain 347 → 395.
  - Round 21 had measured 16 worse; the code has moved since.

Dropped: `fight-end` off (TAIL_END_MS 0; docs/tried/2026-12-03-tail-end-zero.diff). It leaves the hold-out kind
unmoved and makes one hold-out and 92b4 worse.

What stays open (docs/open-problems.md "The hold-outs' one-sided kinds"):

- The hold-outs' other 1.36% of cast tail. The development cast tails are small and scattered, so they don't show
  what it is.
- Several-target twins of other shapes: e2db's 32.73 s burst and aff7's gated 22.47 s burst.
- Da Pan and Antal, both physical-status dealers, are in no development log
  (scripts/probes/onesided/roster.ts).

Scoreboard (docs/accuracy.md, snapshots:update against main e71ab66): hold-out mean |damage error| 6.4 → 5.2%, plain 72.0 → 72.1%, within 5% 18 → 20 of 29; development plain 82.7 → 82.9% (a9d7 345 → 395), |damage error| 1.6%; earlier 1.1%; several targets 4.8 → 6.1% (aff7, e2db: offsets undone). Smoke and team-ab not run: the changes are the log check's alone (castassembly, placement, targets, the tail cuts), no engine timing or kit file.

## 2026-12-03: Round 36 refresh: the 2026-12-03 logs' build offsets and first checks, Tower 25's combo buff

**Goal:** the 2026-12-03 log refresh's first checks (docs/accuracy-plan.md "Choosing logs" steps 4 and 6): the 15
development logs' ten unaccounted build offsets, each log's first check ranked by cause, the ready in-game tests
against the new logs, snapshots and README (base main c7da3a3, beside the error-kinds agent).

**Done:**
- **The ten offsets are build inputs** (`buildOverrides`, each with its fit): Kay's attribute nodes in e2db (0), c77c
  (1), 25db (2), a1aa (2); Arcane's weapon at level 80 in a8fc (79 of 83, 17 of 17 clean); Xaihi's at level 80 in
  25db (35 of 39, 11 of 11); c28e's four operators at +4.0% were Arcane's wpn_funnel_0008 skill 3, exported 4, listed
  at level 7 (plain 6 → 549 of 970). Kay is not a shared cause: her potential-5 logs (2495, 9c13, d7fb) fit every node,
  and the four ratios are her Strength nodes' steps, each fit at a median ×1.000.
- **Tower 24's twins aren't several targets** (85b2, 2ffa, a8fc): each totals 9.500 × Max HP as c703 does, and the
  twins are c703's same-ms Cryst bursts after Crushes.
- **First checks** (docs/open-problems.md "The 2026-12-03 log refresh"): seven logs within ±2%, 2ffa +3.2%, e2db −4.8% (two
  targets), the six Tower 25 logs −1.5 to −7.1% with plain 49–81%. **Tower 25's stage buff isn't modelled** (buff_tower_025_combo_cd_down_on_combo,
  found through c28e's combo seals at ×1.500): 589 of 798 non-crit combo hits in the six fit exactly +0.5 in the
  DMG-bonus zone, none ×1 (scripts/probes/stages/tower25-combo.ts); 99 of 190 combo pairs come before the replay's
  cooldown (3 of 62 in the other nine); the team SP runs short (c28e 152). Every Tower 25 fight-wide factor but 6271's
  spout Susceptibility is it.
- The error-kinds agent's kinds listed by fixture and time: cast tails in seven logs (e2db's Typhoeus 12.73 s +5.5% the
  largest), no logged physical status the replay never deals.
- In-game tests: none decided by the new logs. Test 33 (`window-reaction`) measured on the 15: `press` mixed (c28e
  plain 549 → 739 but −2.3 → −5.6%, beff worse), `applied` worse in three; Rossi's (86), Arcane's P5 cut (36) and
  Tangtang's stare (37) have no case in them (6a02's early Rossi combos are Tower 25's cooldown layers).
- tests/logcasts-stops.test.ts: four new overlapping ultimate pairs (2ffa, b657, cb92 ×2), not looked into.

**Decisions:** Tower 25's buff is no file of this round (stageRules.ts, tables/enemies.ts, the engine's combo
cooldowns): documented with its evidence as the refresh's first lead for a stage round, not fitted (a stageFactors
entry can't single out combo hits, and a fit would hide the cooldown and SP halves). The weapon-level fits rest on
docs/accuracy-plan.md's breakthrough bounds: WeaponBreakThroughTemplateTable is not fetched.

**Measured** (`measure --base c7da3a3`): the fits' logs c28e better (plain 6 → 549, −6.1 → −2.3%), 25db better, a1aa,
a8fc, c77c, e2db mixed with their per-hit error closer (c77c and e2db totals 0.9 and 0.2 points worse: offsets undone);
nothing else moved. Scoreboard (snapshots:update, docs/accuracy.md): development 51 → 65 fights, plain 86.5 → 82.7%,
mismatch 3.6 → 5.2%, |damage error| 1.4 → 1.6%; all but the hold-outs 85 → 100 fights, matched 94.7 → 92.2%; hold-out
21 → 29 fights, plain 76.3 → 72.0%, mismatch 10.3 → 12.6%, |damage error| 6.9 → 6.4%; several targets 5 → 6. No
kit or engine change: no smoke or team-ab.

**Left:** Tower 25's stage buff; 6271's Kay (likely one node, under the combo bonus); e2db's Typhoeus burst between
the two Heavy Rams; cb92's Si record ending 2.4 s early; 2ffa's Endministrator ultimate hits in cast gaps.

## 2026-12-03: Friction round 33: the lock's second slot, readings' readers, data readers, records that say what they cover

**Goal:** friction round 33 over round 32's own report, the round-34 hitstop, Kay and several-targets reports, the
round-35 freezes, order and several-targets reports and the backlog after round 32 (base main bdb2683, every file
free, no network). Summary with each point's outcome: docs/friction-done/2026-12-03-round-33.md.

**Done:**
- The lock and the queue: a second side-lane slot (testlock.ts `short2`): a short job runs beside one short job past
  3× its estimate and 6 minutes, never beside two (601 of 1754 minutes of recorded waits were short behind short);
  measure names a narrower form after 10 minutes, with the last measure's moved logs.
- Readings: `npm run measure -- --variants-read-by <logs>` (every other reading of what those logs' plain run read,
  one plain run; 6339's run: 46 readings, 86 variants); EngineAssumption.checkReaders and `efsim assumptions
  --readers` (the four simulation readings the check reads on its own path), held both ways by
  tests/assumption-readers.test.ts; tests/exemption-examples.test.ts re-runs each verdict exemption's example.
- Data readers: JOB_FORMATS (an answer format per job kind); buffData.ts actionsOfType / buffActions; `gamedata curve`
  reading an unknown named curve's inline keys, `gamedata dilations --targeted` (105 targeted dilations); `zmdlogs
  hits`' `<kind> stacks n`; `zmdlogs buffs`' "reads:" and "data:" lines (Camille's talent1_atkup: attribute 51,
  damageBonus fire).
- Records: model.ts loggedDelay; `hits --layers`' "listing n" (2495's ticks: listing 4, implied 4.00) and `--by-cast`;
  MadeCast.rule on the MADE lines (Si's strokes `as`, Typhoeus's hover attacks `chain-state`); `zmdlogs targets
  --against <id>=<r>` (targets matched by kill and span); the traced fields' and BuffReplay.landing's docs; IN_FRAME's
  comment on a trigger inside its event's step.
- Tools: split-module.ts `--copy` and a cycle refused without `--allow-cycle`; `tried.ts new --commits`; the
  `cli-ab … --trace-trigger` check in timeline.md and kit-process.md; `buffs` in a zmdlogs module.

**Decisions:** the round-35-order report's `orderAt` tie-break is carried: it reads in every dueBefore call, an engine
timing change that wants its own smoke and team-ab, where the round kept to behaviour-preserving tools. HitTarget's
`how: "applied"` is carried too (it changes the check's assignment record); `targets --against` covers the
question's rest. JOB_FORMATS keys a job by its format only above 1, so every kept answer stands. The lock's second
slot waits on an estimate (3×, 6 min floor) instead of a kind of its own: a probe of unknown length can't declare one.
`zmdlogs buffs` prints the zones rather than the `hits --json` listed entries carrying them: one call answers.

**Problems:** one shell `for` loop slipped into a command early on (refused forms are listed in CLAUDE.md); the
--variants-read-by test run on 6339 read `break-hold=12f`, `break-hold=none` and `totals-crits=expected` better:
one log's verdicts, on the backlog's accuracy list for a run over every log.

**Checked:** see the summary's "How behaviour was checked" (identity, team-ab, snapshots:update, premerge).

## 2026-12-02: Round 35 (several targets): a buff's applying hit, Camille's move no battle cast

**Goal:** round 35's several-targets leads (docs/open-problems.md "Several targets…", round 34's paragraphs): (1) an
HP check in the target assignment, (2) 7b54's log-only landings that Si's `death_linkline` uncovered, (3) what turns
Jade Vessel off at 7b54's 31.89 s combo, (4) an HP column in `zmdlogs targets`. Base main 57931b9, beside the order
and freezes agents.

**Found:**
- **7b54's largest log-only, Laevatain's 36.84 s extra hit (87,261, 8.26%), is the target assignment.** Her 34.47 s
  battle skill had Melting Flame 3, not 4 (`zmdlogs stack chr_0016_laevat:melting_flame 7b54`): the missing one is
  the Heat of Si's 29.50 s battle skill, which the assignment put on the slug hit last (T4) while the same hit's Jade
  Vessel DMG taken was read on the slug killed at 32.94 s (her Artful Intent's: `death_linkline`); the second replay
  put the Heat on T4, so Laevatain's 31.05 s Final Strike on the other slug absorbed none.
- **7b54's 31.89 s combo: nothing turns Jade Vessel off.** It reads 1 Yinglung's Edge layer with Jade Vessel on; the
  replay's second layer was Camille's 16.59 s Vesperwings move (vesperwings-move-cast `battle`). Every Si combo in a
  fight with a move fits `none` (scripts/probes/edge/layer-combos.ts): 7b54 31.89 s 0 → 11 of 11 plain, 6339's
  28.39 s (the old evidence for `battle`) has its 3 layers without the move since `death_linkline`.
- **The HP check doesn't help inside the greedy assignment.** Every Hard 33 log totals eight slugs of 132,072, 9c6e
  nine Wanderers of 369,801 (now each fixture's severalTargets.hp). Held to it, the targets' sums come near their HP
  (9c6e's 79.85 s pair +138,038 / −138,971 → +28,576 / −29,509; 6339's 19.91 s bursts exact), but as a filter f574
  −15.7 → −18.7% (its 35.68 s lift lost on its slug) and as a tie-break only 7b54's total moved, by a replay-only burst.

**Done:**
- targets.ts appliedHitTargets: a hit whose landing applied an enemy-side kit buff instance goes to the target the
  later hits show had it, where its own target was read without it, one other had it and opened with it within 1 s,
  and no other hit of its key shares its ms (without those guards 9c6e's 57.96 s Arcane ultimate moved and the next
  Wanderer's sum went −308k). Tests in tests/several-targets.test.ts (a synthetic case, 7b54's 29.50 s and 36.84 s).
- shielded-targets `casts` the default: with the empowered battle skill, Laevatain's 36.84 s combo (its event only)
  finds Combustion and lands 72k replay-only; `casts`, the mechanism round 33 built, puts it on a shielded slug.
- Camille's vesperwings-move-cast `none` the default; notes in suit_atk02 and Jade Vessel.
- `zmdlogs targets`: each target's logged damage and its difference from severalTargets.hp (the round-34
  several-targets report point 3). Dropped: docs/tried/2026-12-02-hp-check-assignment.diff.

**Measured** (`measure --split commits --base 57931b9`): the rule 7b54 plain 160 → 176, mismatch 36 → 19, −9.5 →
+11.2% (the combo); `casts` +11.2 → +2.5%; `none` plain 176 → 187, +2.3%; nothing else moved (16 logs read the
Camille reading, 2 of them hold-outs: unchanged). Scoreboard (snapshots:update, docs/accuracy.md): several targets
plain 79.2 → 81.5%, matched 89.7 → 91.1%, mismatch 9.7 → 8.2%, mean |damage error| 6.3 → 4.8%, within 5% 3 → 4; all but
the hold-outs mismatch 3.9 → 3.8%, |damage error| 1.6 → 1.5%, within 5% 79 → 80; development, verified, earlier and
hold-outs unchanged. team-ab: unchanged (every team's own fight the same). smoke passed.

**Left:** 7b54's 48.06 s final on the second slug (72,464 log-only, both finals ×1.328 the reading, a twin no state
fits) and Si's 25.77 s Inksoul burst (3.7% replay-only, a shielded hit's Artful Intent); an assignment that searches,
judged by the second replay's statuses (9c6e's pair). Camille's kit and replay-assumptions.ts were no agent's files
this round (two reading defaults, each committed alone).

## 2026-12-02: Round 35, freezes: a layer-1 dilation holds no clock (the physical statuses, Last Rite's combo, the ultimates)

**Goal:** round 35's freezes lead (base main 57931b9, beside the several-targets and order agents): the data's
targeted dilations round 34 left unmodelled. (1) The Crush / Breach / Shatter freezes, (2) Last Rite's combo
dilation, (3) whether a layer-1 dilation on an operator holds her clock as Typhoeus's layer-0 hit-stop does.

**Found:**
- **The data.** A scan of every enabled TimeDilationAction with effectTargets: 45 in BuffData (44 layer 1), 60 in
  SkillData (57 layer 1). buff_physical_do_crushed, _do_fracture and _handle_cryst_break run one at their start on the
  enemy and the status's source (targetSource 4 and 1), layer 1, curve interrupt_weakness (a named curve whose
  inline keys the files carry: about 0 for most of it, up to 1 at its end), 0.1 / 0.1 / 0.25 / 0.5 / 0.65 s by the
  count (Vulnerable stacks consumed; a Shatter's Solidification level): 2 / 2 / 6 / 11 / 14 frames held. The same
  slot and the count-0 priority as buff_common_interrupted's and the Stagger Node's (buff_common_mini_poise_break),
  which holds no clock the logs show (break-hold's evidence). The ultimates' frame-0 layer-1 self-dilations are
  RESETto1 (scale 1 for 1 s, priority -2059842104): resets, holding nothing. Last Rite's combo dilation is Si's
  Immobilization's to the field (buffEvent 5, finishByAction, layer 1, scale 0, slot, priority), less the control
  (applyTags Immobilization, countAsControlled).
- **The attacker isn't held** (scripts/probes/freezes/attacker-next.ts): a27b 32.47 s Mi Fu's attack 1 655 ms after a
  4-stack Crush (held, at least 767 ms), d4fb 112.35 s the Endministrator's attack 4 595 ms after hers (held, at least
  700 ms); no applying hit's gaps to the next press sit higher with a status than without. Spanning casts are few
  (scripts/probes/freezes/physical-freeze.ts: the status mostly comes with its cast's last hit).
- **An operator's own layer-1 dilation doesn't change her skill clock** (scripts/probes/freezes/mifu-speedup.ts): Mi
  Fu's Trail and Mangle runs ×1.25 on herself over frames 0–15; its mangle comes at median 24.8 frames after the
  flurry's 3 (n 17, 21.1–26.5), against 24 unsped and 21.6 sped. Her kit's Ti1b decided (not sped).
- **The enemy's debuffs aren't held:** as engine assumption `physical-freeze` (prototype: runTriggers calling
  dilateClocks at each Crush, Breach and Shatter; `measure --variant physical-freeze=enemy --variant
  physical-freeze=both`): `enemy` development 1 better, 1 worse (2495), 4 mixed, earlier pending 3 worse (d572 plain
  1056 → 1046: Mi Fu's combo Susceptibility held past its logged end by her own Crushes, at 28.15, 72.46, 100.31,
  156.79 s; 2fd9 mismatch 2 → 9), hold-outs 1 better, 1 worse (aggregates); development plain 86.0 → 86.0%, earlier
  86.6 → 86.5%, hold-outs 76.1 → 76.2%. `both`: worse (d4fb 881 → 876, d572 −11, c4f3 −3). The hidden holds shrank
  where Crushes and Breaches are many (d4fb 7.90 → 5.72 s, de6a 6.05 → 5.28 s) without the hits following.

**Decided:** a layer-1 dilation that isn't a control holds no clock the logs show; the engine leaves them out
(docs/design/timeline.md "Slow-downs"). `physical-freeze` dropped, not registered: the logs decide it
(docs/tried/2026-12-02-physical-freeze-holds.diff). Last Rite's combo dilation stays left out, its kit note giving the
reason: an "ends at once" reading would end Si's identical dilation too, so where Si's freeze holds, its control
holds, not the dilation (open-problems "Freezes: what round 32 left"). No engine or kit behaviour changed, so no
smoke, team-ab or snapshot change.

**Left:** d4fb's three Breaches listed 1.5–3.5 s past the replay's end (`zmdlogs holds d4fb --why status:breach`);
the perfect dodge's layer-1 freeze of the dodger, which simulations hold (advance.ts enemyAct: shiftOperator by
dodgerSlowdown) against this reading (not this branch's file); HitStopAction's attacker pauses (not a
TimeDilationAction, not measured here).

## 2026-12-02: Round 35 order: a tick's ATK from the tick before, its DMG bonus at the tick; no static order inside a logged ms

**Goal:** accuracy round 35's order lead (base main 57931b9, beside the several-targets and freezes agents): (1) what
happens first inside one logged ms where an infliction and a consumer meet (00ae 64.83 s, af7b 69.80 s, af7c 5.27 s),
(2) what a status tick snapshots (2495's Combustion ticks ×1.060, a listing lag or the state one tick earlier).

**Found (lead 2):**
- **Not a listing lag: the game takes a tick's ATK at the tick before.** 2495's ticks each read Liino's Bedazzling
  Night Debut layers as listed at the tick before (8 of 8) while Kay's own hits between read their own listing (59.16 s
  has a layer her 58.57 s ultimate hit and 59.03 s burst, both plain, already lack). The engine had this since
  2026-11-23 (combustion-snapshot `last-tick`), but the check read a buff the replay can't judge from the
  application's hit (or the tick's own listing for a forced Combustion): one reading, two code paths.
- **Only the ATK: the DMG bonus is the tick's own.** e989's ticks follow Camille's talent layers (attribute 51, Heat
  DMG, named `atkup`) as each tick's own listing has them (×4, ×5, ×4), 8555 26.11 s the same; the ATK ones (Liino's,
  Ardelia's potential in 0c14, Akekuri's in 458b) follow the tick before. As the bleed's takeAtkSnapshot, ATK alone.
- **A buff that ends at a tick's ms is still in that tick's snapshot** (0c14: Ardelia's potential gone from the
  32.64 s tick's listing, a boundary entry there, yet in the 34.09 s tick): the tick is taken inside the batch, the
  statusTick step before buffExpiry.
- **Rossi's bleed retakes its ATK each tick too** (`tick-snapshot` measured as a variant: 1b17 950 → 1000 plain, 8f32,
  4a64, d572, 0c14 better, hold-outs 2 better, none worse; d572's ticks from 29.78 s lose Camille's weapon ATK that
  ended before 27.79 s, the 27.79 s tick keeping it).
- Over every log's moving ticks (attacker-side listing different from the tick before's;
  scripts/probes/ticks/listing-snapshots.ts), before the zones: plain under the tick before only 34, the application
  (or own) only 9, both 43, neither 65; on the six logs with an application-only win, under ATK-only zones: 12 against
  1 (f978 41.87 s, 3.1 s after the logged tick before).

**Found (lead 1):** no static order. For each frame where two operators' pinned landings at one logged ms act on the
arts state and the bars don't order them, the fight was checked again with the other order
(scripts/probes/order/flip-batches.ts, a ms moved by 1; scripts/probes/order/flip-rules.ts scores rules): of 377
such frames 55 read better one way, the ID order 31 of them, the team slot 32, the log's listing 26, a forced
reaction first 10 of 11 (3 against the ID: a lead, not built). The same pair goes both ways (1b17: Si's attack
before Rossi's perfect combo hit at 6.57 s, after it at 128.53 s), as the Stagger bars' 60 pairs did in 2026-11-26:
the game's order is the hits' frames inside the ~100 ms the log flushes as one ms. Reversing the ID order fixes 00ae
and af7b (Typhoeus's consumption before Arcane's Nature
both times) and measures neutral to worse (13 better, 19 worse; docs/tried/2026-12-02-batch-tiebreak-reverse.diff).
00ae's consumption is a delayed hit's effect at its kit frame (unpinned, no logged ms), so no ms rule can reach it.
af7c 5.27 s is plain since round 31.

**Changed:** logcheck.ts tickSnapshotSource (the tick before of the same Combustion, its ended boundary buffs with it;
the application's under `application`); enginecheck.ts primaryParts reads a tick's unjudged kit buffs from that
listing too, by the zones; engine assumptions `combustion-snapshot-zones` (default `atk`: ATK from the snapshot, the
rest at the tick; landing.ts eventDamage) and `tick-snapshot` (default `last-tick`: advance.ts' buffTick step retakes
an atkSnapshot buff's ATK).

**Measured** (`measure --base 57931b9 --variant combustion-snapshot-zones=atk --variant
combustion-snapshot-zones=atk,tick-snapshot=last-tick`): the check's tick before alone (the plain tree, the whole
attacker side) was mixed (5 better, 9 worse; hold-outs 1 better, 3 worse); with ATK-only zones, against the base: 14
better, 0 worse, 3 mixed (each closer by the per-hit error), hold-outs 6 better, 1 worse by totals only; both readings
together: development plain 86.0 → 86.5%, mismatch 3.7 → 3.6%, 17 better, 0 worse, 5 mixed (1b17 950 → 1000, 8f32
437 → 448, 8056 518 → 527, 2495 376 → 380), hold-outs plain 76.1 → 76.3%, mismatch 10.4 → 10.3% (7 better, 1 mixed
against the plain tree), verified 4e5e one worse (68.45 s: Camille's tick keeps her talent's fifth Heat DMG layer its
own listing lacks: the one tick against the zones; a fallback under the other reading now, as at the base). Scoreboard
(snapshots:update after merging main, docs/accuracy.md): development plain 86.0 → 86.5%, matched 94.1 → 94.2%,
mismatch 3.7 → 3.6%, |damage error| 1.4%; hold-outs plain 76.1 → 76.3%, matched 86.9 → 87.0%, mismatch 10.4 →
10.3%, 6.9% (8 better, 1 worse by totals only); all but the hold-outs plain 85.9 → 86.2%, mismatch 3.9 → 3.8%;
verified unchanged; Rossi 81.7 → 84.6% plain, Wulfgard 90.5 → 91.6%, Laevatain 87.8 → 88.6%. team-ab (32 seeds,
against 57931b9): the owner's team ±0.00% (full 54,241, zero 53,163 → 53,162), Typhoeus's unchanged. smoke: the eight
Combustion examples moved (snapshots regenerated), kit-wulfgard's Scorching Fangs test updated, the rest passed.
The first premerge then failed: batch4-values' V2 engine tests were written for the whole attacker side (now named
with `combustion-snapshot-zones` `attacker`, beside a new test of the `atk` default), and the log-only check
(`buffs: "log"`, tests/slow/log-cases.test.ts) lost 4e5e's 67.45 and 68.45 s ticks: the listing of the tick before
lacks Lustrous Carmine's DMG up, which only the 65.10 s application lists. A last fallback, the whole side from the
application (the other reading of combustion-snapshot), matches them; measured against the branch: no log's verdicts
moved.

**Left:** an order rule inside a ms (the frames are lost; a forced reaction first is the one lead); the tick before
when the log shows none (f978 41.87 s); 4e5e 68.45 s; the status pairing reads a tick's fit at its own listing
(buffreplay.ts asChecked).
