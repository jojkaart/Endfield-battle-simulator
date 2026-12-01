# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 232 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

## 2026-12-01: Round 30, team buffs: Tangtang's dive that hit nothing, Xaihi's crystal before the log

**Goal:** accuracy round 30's "team buffs and Arts readings the 1.7 logs list and the replay lacks" (Arcane, Tangtang,
Xaihi): 94e2's Tangtang (−6.6%), e30b's Xaihi Amp (−10.3% on Typhoeus), 2495's Nature at 45–53 s, c627's replay-only
battle-skill shots, test 33's Corrosion readings. Base main 13c7fd2, beside the Holds and Stages agents.

**Found:**
- **Tangtang's early rogue wave after a dive that hit nothing (six logs).** 94e2's "ultimate first hit ×17.5 the
  reading" at 38.32 s is the early rogue wave (700% against a stare tick's 40%), which the kit makes only after a dive
  by the controlled operator; no dive is logged. The game's listener (buff_chr_0027_tangtang_ultskill_buff) is
  abilityEvent 104 with decorate mask 1024 and its enemy check switched off (its abilityEvent 13 "deals damage"
  handler is disabled): a dive that hits nothing ends the stare. Six development logs have such a wave with no logged
  dive (2495, 7910, 94e2, 9c13, c627, c703; c703's carries the wave's Stagger 20), three log the dive (b7b3, c703 44.69
  and 129.29 s). The replay ran the stare on (stares and the plain wave replay-only) and placed the Riot Bringer
  Waterspouts as a battle skill: shots replay-only (c627's 61.2 s "cast gap", 94e2's 38.97 s), the spouts ×1.14–1.47
  low (no dmg_up_water_ult), and a Bonekrusha layer used up that the game kept (94e2's 43.76 s battle skill has two
  layers, ×1.176). The brief's will_susc lead was a misread: the replay applies it; the log lists will_dmg twice per
  application (an effects-0 twin lane).
- **Xaihi's crystal before the log (e30b).** Her Auxiliary Crystal Amp is listed on Arcane from 4.12 s (Arcane's Final
  Strike at 3.91 s) and on Typhoeus from 11.25 s, her combo (the crystal used up) at 10.58 s, her first battle-skill
  event at 14.96 s: she cast it before the log began. bb80 and c627 log the battle skill before their first Amp.
- **Test 33 (fc63's and e30b's Corrosion):** `window-reaction` `applied` over every log: e30b −9.3 → −19.6%, 9a80
  worse, fc63 mismatch 179 → 94, a hold-out much worse: not the default. e30b needs Cryst from its first touch and
  Nature from its second, both after the same kind of Corrosion; the first's window also had Xaihi's Cryst hit before
  the Corrosion, so "the window's first opener" is a candidate reading (open-problems, test 33's section).
- **2495's Nature at 45–53 s** stays after the fix (the log's Nature on the enemy before Arcane's 46.01 s touch, a
  non-Nature at 52.07 s): Tower 24's conversion after the Shatter is the first candidate, the Stages agent's question.

**Done:** packages/logs valuefirings.ts (a decorated-hit trigger's firing the log shows by its hit's value: the hit
under a skill's key whose value fits the trigger's multiplier over the key's lowest peer better than any skill hit's,
no logged decorated hit before it): the placement fires the trigger group there (logcasts.ts groupsOf `firedAt`;
choose: a fired group lands nothing before its firing, and its landings are measured from it in the world's time), the
replay makes the event (a log-driven step only that trigger runs on, replaysteps.ts `only`; the group's placed landings
pinned). The kit's Riot Bringer spouts are `detached` (Waterspout entities: a finisher no longer ends their cast in the
placement). castassembly.ts castsBeforeLogByNeeds (a kit buff listed from its owner, only applied by triggers needing a
buff one cast trigger of one skill applies, under names no other kit buff of the owner's has, before any cast of that
skill: cast before the log). tests/value-firings.test.ts.

**Measured** (`measure --base 13c7fd2`, the final code c4b9717): development plain 83.2 → 83.7%, mismatch 4.1 → 4.0%,
mean |damage error| 1.8 → 1.7%, as other kit hit 200 → 85; 6 better (2495 −6.3 → −4.5%, 94e2 mismatch 28 → 1 and −6.6 →
−6.0%, 9c13 −0.6 → +0.3%, c627 −4.5 → −0.7%, c703 −2.3 → −0.6% plain 661 → 699, e30b plain 140 → 175 −9.6 → −9.3%), 1
mixed (7910 plain +25, −1.2 → +1.7%: an offset undone, a replay-only cast gap that offset its spouts' late landings);
hold-out 1 worse (plain −15, assumed +12, fallback +3; mean |damage error| 7.4 → 7.4%, plain 73.3 → 73.2%; `--split
commits`: the placement part, logcasts.ts groupsOf / choose). The scoreboard (snapshots:update): development matched
93.2 → 93.4%, within 5% 46 → 47, |matched| 2.1 → 1.7%; all but the hold-outs plain 83.9 → 84.2%, mean |damage error|
1.8 → 1.7%, as other kit hit 259 → 144; Tangtang plain 66.7 → 73.5%, mismatch 8.4 → 6.3%, as other kit hit 129 → 14,
weighted by share 5.3 → 4.8%, own one-sided 14.0 → 8.6% (her mean |damage error| 5.3 → 6.3%: 2495's and 7910's
totals, offsets undone). team-ab: every team's own fight unchanged; smoke passed. Premerge first failed on a b7b3
regression (its first Riot Bringer spout read 44 ms before Arcane's logged dive: the "nothing before the firing" rule
now allows the log's grain, four frames), 7910's Liino@55.2 overlap back (it had joined her 51.65 s ultimate only
across a phantom stop of the early wave's: tests/logcasts-stops.test.ts) and skillTypes.ts missing the towers' stage
action types (failing at the base: listed as uninterpreted).

**Decisions:** the dive is a log-driven event, not an inferred press: a press would land a dive the log doesn't show
and would fire every hit trigger. The first castsBeforeLogByNeeds fired on Arcane's Susceptibilities and Pogranichnik's
Fervent Morale (game buffs shared by several kit buffs: eight logs worse); a listing no other kit buff of the owner's
shares is its condition. 2495's total moved from −6.3 to −4.5% (a first measure, before the world-time anchor, showed
+1.1%: the misplaced battle skill offset the statuses' error); kept for the mechanism, plain +12.

**Dead ends:** `window-reaction` `applied` as the default (above). commit-hunks misplaced a hunk (the friction report).

## 2026-12-01: Round 30 stages: Tower 24's and Tower 21's rules from their BuffData, Tower 24's Stagger doubled

**Goal:** the stages' rules against the game's own stage buffs, now fetched (`buff_tower_*`, 13c7fd2): Tower 24's
status rules (read from text in the stages round), Tower 21's "SP Regen Rate", the Tower 24 guards, 8bca's and
c627's Hard 11 leftovers (open-problems "The 1.7 log refresh" items 1, 4–7); base main 13c7fd2.

**Which buff is which stage:** Tower 21 (Dominance File, param `atb` −0.3) is buff_tower_021_atb_gain_up (key
`atb`); Tower 22 (`poise`, `cd`) buff_tower_022_extra_poise_on_skill_dmg_hit; Tower 23 (several enemies, a free
ultimate after a group) buff_tower_023_ultimate_double_cast*; Tower 24 (Siege File) the born buff
buff_tower_023_no_guard_on_consume_inflict_enemy and the team's buff_tower_023_no_guard_on_consume_inflict; Tower 25
(`dmg`, `cd`, `max_stack`, `atb`) buff_tower_025_combo_cd_down_on_combo. No development log is on Tower 22, 23 or 25.

**Done:**
- **Tower 24's rule read from its BuffData** (packages/data stageRules.ts `loadStageBornBuffs`): the born buff saves
  the fight's first infliction (abilityEvent 121, CheckSpellInflictionType mask 15, once); the team buff's events 212
  and 213 (consumed / absorbed; nothing else listens to them) give per Arts Infliction stack one
  buff_physical_no_guard stack, per Vulnerable stack one infliction of the saved element (a Switch on the stacks,
  option n doing n inflictions, all four elements), each with `atb` (10) SP per stack, as the text said. One
  correction: the SP's atbGainMethod is 0, **natural SP**, not returned (EnemyStatusRules.spKind). Measured: no
  verdict moved, SP short unchanged.
- **Tower 24's Stagger twice as long:** the born buff's attributeModifier is PoiseRecTimeScalar (31) formulaItem 1
  +1, so 12 s, not the template's 6 s (Tower 22's buff: +1.5). The four logs' Stagger windows: the engine's own ran
  6.5–11 s short before, now 0.6–3.6 s short in three and 3.1 s long in f4d7 (cut by its calm hit). 2495 −6.3 →
  −6.0%; nothing else moved.
- **Tower 21's SP from its BuffData:** buff_tower_021_atb_gain_up is the data's only atbGainModifier:
  allowedGainMethods [0], allowedSourceTypes [3], param `atb`: natural SP from skills × 0.7 (Pogranichnik's,
  Camille's, Kay's, Xaihi's skill SP), not the regeneration (StageSp.filteredGain; enemies.ts stageGainModifier;
  resources.ts gainSp takes the grant's source type, landing.ts and actions.ts pass it, each committed alone).
  Measured against the Stagger commit: no verdict moved; the logged casts' SP short 96 → 124 (9c13 23 → 51, its Kay's
  SP; 44 with `kay-pickups all`), where the regeneration reading (docs/tried/2026-12-01-tower21-sp-regen.diff) gave
  229 over ten logs.
- In-game test 117: what the data says added (no guard in the stage's buffs; the operators' `reduceDamageForGuard`
  flags don't explain the split hits).

**Decisions:** the rule follows the data and throws on a shape it doesn't know; the stage text stays as the test's
cross-check, its params (atb1, atb2) must equal the buff's blackboard. Tower 21's reading kept although 9c13's
shortfall grows: the data names its filter exactly, the six fights a regeneration cut made short stay paid, and
9c13 was short before.

**Not modelled, with why:** the guards (c703 4.5–5.8 s, 2495 3.5–4.7 s, 2de9 41.7–42.7 s): the boss's own skill, not
in the fetched data, and hits at one ms split both ways (2de9 42.65 s, 2495 3.49–3.72 s): a side, test 117. 8bca's
68.53–69.72 s ×1.56 is fixed already at the base (Liino's ultimate amp and ATK now in the replay); 8bca 69.84 s and
c627 59.23 s are each the Stagger break's ms: the breaking hit ×0.1 (Liino's bomb 4,425; Arcane's seal 706), the
hits after it in that ms ×1.3 (Staggered) before the log lists Staggered (70.46 / 59.35 s); the stageFactors'
ms bound can't split one ms, and the replay's 8bca window starts at 70.33 s. c627's ×1.14 / ×1.39 and like bumps
(c6d8 40.34 s ×1.09, 8bca 5.76 s ×1.09): team-wide, differing factors; the Hard 11 boss's own buffs
(buff_eny_0090_wgabyss_State_*_hdg010, buff_eny_0091_wgshoal_hdg010, its born buff) are in the source but not
fetched (a tables.json glob for the lead; no network here).

**Dead ends / problems:** the stages round's "no BuffData" for Hard 11's born buff meant "not fetched"
(`data-ls`); a blob not local can't be read without the network (GIT_NO_LAZY_FETCH=1 says so).

## 2026-12-01: Improvement round 28: the test lock's queue, builds and stages tools, placement joins and short pauses

**Goal:** friction round 28 over four reports (round 27's own, the 1.7 builds, the stages, Typhoeus's hover pause) and
round 27's backlog, every file free, on main at 36e4782; no network; no number may move.

**Done** (summary and per-point outcomes: docs/friction-done/2026-12-01-round-28.md):
- The test lock (the largest cost: 1117 min of waits in a day, half of them short jobs behind short jobs): a short job
  queued ahead of a waiting premerge step, test suite or exclusive job goes first; a quick short job (3 min or less by
  its history) counts as arriving 15 min earlier; the estimates and `with-lock --status` play the queue forward; a
  premerge suite step that passed at the same clean tree isn't run again (`--no-reuse`); snapshots:update writes into
  a staging directory and publishes by renames; lint:changed runs the source-scan tests.
- Journal numbers: `journal:new` after every branch's and worktree's entries of the day; `npm run journal` renumbers a
  collision (the merged-into side's entries keep theirs) and rewrites the citations; merge.ts passes HEAD^1 after a
  clean merge.
- Builds: `fit-build --skill-levels` (1b17's Endministrator at basic 9 in one command), skill buffs listed at another
  level, the offsets screen's team-wide note naming `differences`, the import's several-targets screen (flags exactly
  the five marked development logs).
- Views: `casts --joins` (a join's inputs recorded on PlacedJoin), `away --casts` (the stretched-casts probe as a view),
  `offsets --edges` (a stageFactors entry ready), `gamedata enemy` with a stage's params filled in,
  `scripts/data-ls.ts` (the sources' files fetched or not; `--show`), the ZMDLogs detail's key shape
  (scripts/zmdlogs-shapes.ts) with the synthetic builder held to it.

**Decisions:** the lock keeps premerge's per-step tickets (a single ticket for a whole premerge would hold short jobs
longer) and lets older short jobs in between; a quick job's head start ages like the kinds'. A premerge pass is reused
only at the same clean tree (content, not commit), so docs-only changes still rerun the suites (docs are tested). Two
entries of one day are renumbered at the merge, not historical ties already on main. A buff's carrier at import
(builds point 3) changes every fixture: the backlog's point 4. missedCasts' trial over every step moves verdicts: the
accuracy list, with two leads the new tools found (8056's stretched strings at 62–68 s, Tower 24's BuffData upstream
unfetched).

**Checks:** identity against 36e4782, snapshots:update and premerge: in the round's summary.

**Dead ends:** none worth a docs/tried/ entry.

## 2026-12-01: Typhoeus: 2ca3's hover was a pause (the fixtures' pauses), test 116 decided by the logs

**Goal:** round 29's Typhoeus leads (open-problems "Typhoeus: her mismatches … ranked"): 2ca3's hover after an
ultimate cast from the ground (two inferred shots that hit nothing made her 25.12 s shot the 5th), bb80's placement
floor, the basic chain one step off after a combo, the 5th shot's burst's Hovering ATK, then aff7 and e30b. Base main
5c1e78e, beside the Stages and Builds agents.

**Found:** every ultimate of hers cast from the ground (00ae, 2ca3, 543f, 8bca, 9090, 9c6e, d9e5;
scripts/probes/typhoeus/ultimate-hover.ts) has her first shot within the data's idle (about 2.07 s after the arrow
rain's hit) or inside teammates' stops (543f across Arcane's ultimate, d9e5 inside Gilberta's and Arcane's), but
2ca3. There nobody's hit is logged from 18.94 to 22.90 s, and Kay's ultimate hit and hit_2 (16 frames apart) come 4.46
s apart where the four other logs with her ultimate have 0.58–0.75 s (scripts/probes/pauses/kay-ultimate-gaps.ts);
Arcane's battle-skill event is 4.00 s before her cast (lag −0.48…+0.10 s in 89 casts) and Liino's beats are missing:
every clock stopped for about 3.6 s, the casters' own timelines too, a whole-game pause too short for an away stretch.
Over the development logs (scripts/probes/pauses/stretched-casts.ts) it is the only non-basic cast stretched over a
hitless stretch.

**Done:**
- **LogFixture.pauses** (hand-written with evidence; schema): the replay holds every clock there, the world's and
  every operator's own (a replay step, replaysteps.ts; engine `pauseHold`, timeline/clock.ts: a slow-down at scale 0
  with no caster, as a break's hold; cooldowns run on). 2ca3: 19.0 s for 3.64 s. Her hover then lasts to her first
  shot with no shot that hit nothing, her shots are 1–3, combo, 1–4 and the 5th as the keys say.
  tests/replay-pauses.test.ts; docs/design/data.md, the fixture paragraphs.
- In-game test 116 decided by the logs: the ultimate's hover idles as the battle skill's; the kit stands.
- **8bca's 77.10 s replay-only burst** (the Stages round's top item, +7.2%; after merging main 03b363e): not a missed
  shot. Her Barrage Array's ticks 15–18 (74.88–75.93 s) come after her own ultimate's stop (72.70–74.77 s); the
  placement's "landings to come" measured world time without that stop (7.8 s from the first tick, past the array's
  6.7 s) and opened a combo at 73.71 s the log has no event for, whose conversion gave four Hunting Arrows: her plain
  76.78 s shot became a power shot with a burst. logcasts.ts `worldToCome`: a world-clock channel's landings to come
  on the clock pastChannel already used (every stop, her own ultimate's included). measure --base 03b363e: 8bca plain
  466 → 469, mismatch 21 → 19, damage +13.1 → +2.9%, nothing else moved, hold-outs unchanged.
  tests/channel-ends.test.ts.
- open-problems: Typhoeus's section ranked again; bb80's knife edge, the chain after a combo (her combo keeps the
  chain in the data; the values say attack 1 after it), the 5th shot's listings (frame 15 holds for her other hits,
  all 33 bursts list Hovering ATK), aff7's 67 team-wide mismatches (the enemy's own ATK buff, fixed by the Builds round merged after) and e30b's −10.3% (Xaihi's Auxiliary Crystal Amp
  listed on her and not in the replay; Arcane's Corrosion): neither hers.

**Measured:** the pause, measure --logs 2ca3,bb80,d9e5 --base 5c1e78e: 2ca3 plain 59 → 115, damage −8.5 → +3.3%, the
others unchanged (development plain 75.0 → 75.2%, mean |damage error| 5.9 → 5.8%). A battle skill floored at its own
cast event (bb80's lead), every log: bb80 +0.7 → +0.1%, 2de9 and 4d60 better, d774 plain 409 → 395 and 1cd1, 9090,
9c6e worse: dropped (docs/tried/2026-12-01-battle-skill-event-floor.diff); her idle landing at floating_end frame 14: bb80 only, dropped (docs/tried/2026-12-01-typhoeus-land-at-14.diff). Scoreboard (snapshots:update after merging main 0813091): development plain 78.0 → 78.2%, mean |damage error| 6.0 → 5.8%, within 5% 42 → 43, hold-outs unchanged; Typhoeus row plain 75.2 → 76.1%, mean |damage error| 7.0 → 6.5%. After merging the Stages round (03b363e) and the 8bca fix (snapshots:update): development plain 83.0 → 83.2%, mean |damage error| 2.1 → 1.8%, within 5% 44 → 46, as other kit hit 201 → 200, hold-outs unchanged; Typhoeus row plain 79.9 → 80.9%, mean |damage error| 2.7 → 1.6%.

**Decisions:** a fixture field, not a detector: one instance in the development logs, its evidence four clocks at once;
a rule from one case would act on hold-outs unseen. The idle stand-in (docs/tried/2026-12-01-typhoeus-ultimate-idle.diff)
stays dropped: the pause explains 2ca3 and no other log needs a longer idle.

**Open:** bb80 (her hover ends one frame before her shot: floating_end's end frames 8–14, a shot's start within the
log's batch, Xaihi's stop's start), the chain after a combo (a value-based step choice), the 5th shot's burst (8
bursts), 543f's Suffering's End (a second log).

## 2026-12-01: The 1.7 logs' builds: two weapon skills and a basic attack fitted, aff7's two Rams, an enemy's own ATK buff

**Goal:** round 28's "Builds" agent: docs/open-problems.md's 1.7 refresh items 4–7 (1b17's Pogranichnik and
Endministrator, 9d9b's +0.4–3.4% on everyone, Kay at 0 plain in aff7, 802e's Rossi −13.0%), base main 5c1e78e.

**Done:**
- **1b17:** Pogranichnik's weapon skill 2 at 9 (fit-build's one-input fit, 174 of 183, 58 of 58 clean; exported 7)
  and the Endministrator's basic attack at 9 (144 of 145 plain; 26 at 12). The virtual `chr_9000_endmin` roster has
  no skill levels; the check per group and level (scripts/probes/builds/skill-levels.ts) puts 1b17's other three
  groups and every group of c703 at 12, so the importer keeps 12 and its note now names the fit.
- **9d9b:** Arclight's weapon skill 3 at 9: the log lists OBJ Edge of Lightness's team buff at 0.084 a layer, level
  9's dmg_up (exported 7: 0.066); 18 → 434 plain of 478. fit-build couldn't see it (it scores the wielder's panel,
  not a kit buff's value), so `zmdlogs offsets` now lists weapon buffs whose listed value is another level's
  (buildoffsets.ts listedSkillLevels; tests/listed-skill-levels.test.ts: none in any development log as read).
- **aff7 (Hard 1):** two Heavy Rams under one id (kills at 23.19 s, 1.145 Max HP of damage, and 44.72 s, 2.081; two
  Typhoeus bursts at one ms; the stage text) as `severalTargets` (259 plain of 301 against 229); Kay's attribute
  nodes 2 (×0.958 on every kind before the kill; 0 → 24 of 27 with the rest), as 2ca3's Kay.
- **The check: an enemy's own attacker-side buff isn't the hit's** (logeffects.ts withoutOwnFood,
  isEnemyOwnAttackerEffect): the log lists the target's buffs, and a `buff_eny_*` ATK / DMG / crit line no team member
  gave was read as the hitter's: aff7's remaining Ram's ATK +0.02 (every operator ×0.988 after 23.4 s) and e49e's
  enemy's ATK +0.2 (buff_eny_0055_hscrane_skill2_atk_up, 92.1–108.2 s, every operator ×0.80–0.87). Outside the brief's files (no other agent's): one
  function, committed alone.

**Measured** (`npm run measure -- --base 5c1e78e --split commits`): development plain 75.0 → 78.0%, mismatch 10.5 →
8.2% (1b17 plain 658 → 950, 9d9b 18 → 434; aff7 122 → 259 moves to the several-targets row, 74.1 → 77.1% there);
hold-outs, verified and earlier unchanged. 1b17's total −0.1 → −0.6% is an offset undone: the Endministrator's basic
attacks at 12 (×1.24 on 118 hits) hid his one log-only hit (42,258, one hit with no landing); aff7 +1.0 → −1.9%
(Arcane's one log-only hit, Typhoeus's matched −2.2%). The enemy-buff rule moves no other measured log (e49e is
multi-target). Scoreboard (snapshots:update): development 52 → 51 fights, plain 75.0 → 78.0%, mismatch 10.5 → 8.2%,
mean |damage error| 5.9 → 6.0%; several targets 4 → 5 fights, plain 74.1 → 77.1%, |damage error| 5.0 → 4.4%; all but
the hold-outs matched 89.6 → 91.2%, plain 78.4 → 80.4%; hold-outs unchanged.

**802e's Rossi −13.0%** is one hit: the ultimate's slash2 at 59.02 s (1,608,042) 50 ms after the replay's
combo_crit ran out, read at expected crits in the total (−639k of −644k). The buff's end from its holds is off both
ways across logs (scripts/probes/rossi/combo-crit-ends.ts: late in 7 windows, early in 4): ranked in open-problems,
not changed.

**Decisions:** the fits are buildOverrides with their evidence, not import rules: the other sub-9 weapon skills of
the 1.7 rosters fit as exported (9d9b's Perlica and Zhuang Fangyi, 2de9, f4d7, 802e's Camille: each at 9 loses
every plain hit), so the two exports at 7 are single misreads, not a 1.7 export change. aff7 joins the
several-targets row rather than the development one, as 9c6e did.

**For the others:** 8bca has aff7's roster: Kay at nodes 2 there goes 0 → 18 plain of 96 (Stages' fixture, not
edited). c703 has 18 Cryst-burst twins at one ms (two-targets.ts).

## 2026-12-01: Stages: Tower 24's status rules, Hard 11's and Ruan Yi's phase factors, Tower 24's guard (Tower 21's SP regeneration dropped)

**Goal:** the stage mechanics the 1.7 logs expose (open-problems "The 1.7 log refresh" items 1–3): Tower 24's stage
buff and c703's missing Crushes (the hold-outs' largest error kind), Hard 11's ×0.1 phase, Ruan Yi's ×0.05 stretches;
base main 5c1e78e.

**Done:**
- **Tower 24's status rules** (the Siege File stages, born buff `buff_tower_023_no_guard_on_consume_inflict_enemy`,
  no BuffData in either source, named only in EnemyTable): `EnemyData.statusRules`, read by packages/data
  `stageRules.ts` from the stage text (written once per buff, tests/stage-rules.test.ts checks it) and the stages'
  paramList (atb1, atb2: 10 SP each); engine `stage.ts` `applyStageRules` after every application to the enemy, the
  timeline's hook `timeline/stagerules.ts` where landing.ts and actions.ts called applyToEnemy; the fight's first Arts
  element as TimelineState `stageElement`. Each infliction stack a reaction consumes or a hit absorbs adds a
  Vulnerable stack; each Vulnerable stack a Crush or Breach consumes applies the first element's infliction, one at a
  time, by the consumer. c703: all 11 replayed Crushes now land where the log's do at the log's values (6 of them
  were Vulnerable stacks of their own), the Endministrator's n − 1 Cryo bursts after each match the log's values,
  its SP shortfall 501 → 0. 2495's 45.47 s Shatter (the stage's stacks on a fresh Solidification) at the log's value.
- **stageFactors:** 8bca and c627 Hard 11's ×0.1 to its Stagger break (as c6d8's); 94e2 Ruan Yi's ×0.05 guard until
  a mini Stagger break (her data's buff_common_mini_poise_break_ruanyi creates the weakness that ends it); f4d7 Tower
  24's boss guarding, ×0.2 on the hits it blocks (three stretches, 6% of its total). Kay's attribute nodes 2 in 8bca
  and c627 by fit-build (74 of 77, 38 of 40), exposed once the phase factor was in.
- **Tower 21's SP regeneration −30%** (the Dominance File's "SP Regen Rate: {atb:0%}", read where the text says so):
  measured and dropped (docs/tried/2026-12-01-tower21-sp-regen.diff): no verdict moved, the logged casts' SP
  shortfall 96 → 229 SP, six fights newly short. The enemy view prints a stage's modelled status rules.
- Measured (`measure --split commits`, base 5c1e78e): development mean |damage error| 5.9 → 2.1%, plain 75.0 → 80.0%,
  mismatch 10.5 → 6.4%; the status rules alone 5.9 → 5.0% (c703 −48.6 → −2.3%, 2495 −7.2 → −6.3%) and one hold-out
  better (hold-out |damage error| 8.3 → 7.4%, plain 73.1 → 73.3%); the fixtures 8bca +101.7 → +13.1%, c627 +61.3 →
  −4.5%, f4d7 +8.4 → +1.4%, 94e2 +1.4 → −6.6% (an offset undone: Tangtang's 38.8–45.7 s hits ×1.11–1.18, open).
  In-game test 117 made ready (Tower 24's guard from behind).

**Decisions:** the rule follows the enemy's born buff, not a fixture, so a simulation against that enemy has it too;
its numbers from the stage params (they agree across the three variants), its shape from the text, since the buff's
data isn't in either source. The stage's SP as returned SP (open). f4d7's guard as stageFactors although a few hits
inside read ×1 (a guard by where the hit comes from, which the replay can't place): the established form for a
window every operator's hits share, its exceptions named; the other Tower 24 logs' 5–11 guarded hits left unwritten.

**Dead ends / problems:** the submodule's unfetched BuffData can't be checked from a worktree (`git -C` into the
main checkout's submodule is refused), so "no BuffData" rests on the fetched tree and `gamedata who`; readLogFixture
renames chr_0003_endminf to chr_0002_endminm (a test's operator id). Friction: docs/friction/2026-12-01-stages.md.

## 2026-12-01: Improvement round 27: a log refresh as a checked sequence, ranked runs, replay targets

**Goal:** friction round 27 over four reports (round 26's own, the shielded slugs, the 1.7 log refresh, Typhoeus's
ranking) and round 26's backlog, every file free, on main at e1ffdf5; no network; no number may move.

**Done** (summary and per-point outcomes: docs/friction-done/2026-12-01-round-27.md):
- The log refresh as a sequence (docs/accuracy-plan.md "Choosing logs"): `zmdlogs candidates` (the profile lists
  joined by battle, version, length, `--with`, the per-account limit, a budget against the exports screened, no
  account named, a known log dropped unprinted), `zmdlogs screen --export` (the export stage; the virtual
  Endministrator read as the importer reads it), one user agent, `zmdlogs import` from the cached detail and export
  into fixtures/pending/ with the new log's offsets screen, `holdout-split.ts draw --seed` (CPython's random.sample,
  pinned vectors; two counts printed), a fixture's `openOffsets` in place of code entries (the 1.7 refresh's ten and
  04d4's moved), snapshots:update running the tests over every development log when one is new.
- Views: `groups --runs` (an operator's non-plain hits as runs, by damage), `replay --targets` (each landing's
  target, the passes, entries no landing took), `hits --cache-dir` with scratch/hits-cache/latest and `hitsOf`, a
  records view's `--kind` refused when it isn't a hit kind; measure's "offset undone" lines (development logs only).
- Messages and checks: the kit loader's factor message names frames written off the data's path; measure loads the
  working tree's kit edits at queue time; identity.ts prints per-item progress.
- A move: purgedByLog's `spare` rule (targets.ts carriedPastKill) in place of carriedPastKills' before/after diff.
- Paperwork tools: friction.ts's "(carried whole: …)" From form, `carry --from-add` and `--close-part` (this round's
  backlog used --from-add).

**Decisions:** the profile list's and the export's field names are the docs' and guesses, read in order and counted
when absent; checking them needs the network, so it is the new backlog's point 9. The draw follows Python's sample
over the sorted ids, so earlier rounds' seeds reproduce if they sampled the sorted list. Typhoeus point 3 was already
so (decisions' `--kind` refused unknown words since round 25); the round extended the check to the hit views.
measure's offset lines leave hold-outs out entirely (a kind split of a hold-out's change).

**Checks:** identity against e1ffdf5, snapshots:update and premerge: in the round's summary.

**Dead ends:** none worth a docs/tried/ entry.

## 2026-12-01: Typhoeus: her mismatches ranked, Umbra's battle-skill buffs only from the player's casts, the Hail of Arrows window 20 s, her volley arrows' landing frames

**Goal:** Typhoeus's row (15 fights, 2,531 hits, plain 79.1%, mismatch 5.9%, as other kit hit 25): her mismatches
and "as other kit hit" matches grouped by cause, ranked by hits and damage, a fix where the mechanism is clear and
general. Base main 2747fdf (round 28, beside the several-targets agent).

**Found** (`zmdlogs groups --operator Typhoeus`, the hits cache clustered by scratch scripts; the ranking is in
docs/open-problems.md "Typhoeus: her mismatches and "as other kit hit" matches ranked by cause"): of her 149
mismatches fc63 89–110 s has 87 (55% of their error; 63 team-wide: the replay's Corrosion after Arcane's 80.40 s
opener, `window-reaction`) and 9c6e 23 (25%, its second slug); 1d91's 14 are the export's listing gaps on Liino's and
Ardelia's buffs, 543f's 11 a team-wide Corrosion, d9e5's 7 Liino's Cosmovoice. Her largest own groups were not
mismatches: 2ca3's 84 listing-only matches and the Hovering ATK the log lists past the replay's hover (about 60 hits).

**Done:**
- **Umbra of Frigid Eventide's battle-skill buffs only from the player's casts** (wpn_funnel_0019 battle_cast,
  `followUp: false`). 2ca3 (1.7) has her ultimate's hover at 16.2–31.6 s with no battle skill until 61.1 s: no hit of
  hers lists the weapon's Arts Intensity or Arts DMG before 61.28 s, and those hits fit the listing without them; the
  replay fired the trigger at 19.4, 21.2, 22.2, 23.1 and 31.1 s from her hover's idle steps (floating_loop /
  floating_end, which her skills cast themselves). CharGrowthTable puts those and the aerial shots in the battle group,
  so the group doesn't decide CheckSkillType here. In-game test 29's Typhoeus part decided by the log.
- **The Hail of Arrows window 20 s** (hail_window, was 5 s): cause_subarrowrain is lifeType 1 (until finished, its
  `duration` 5 not a timer, as floatingmode's 10) and is created by the arrow-rain entity's skill over frames 0–600
  with autoFinishByAction; 2ca3's five rains come 5.5–11.6 s after the ultimate's hit (the 5 s window landed one),
  543f's 4th and 5th at 5.3–8.1 s, and no log shows a shot without its rain while some are left.
- **Her volley arrows land at frames 5 and 10** (were the launch frames 2 and 7): 42 battle-skill cast events against
  the arrows' logged hits (scripts/probes/typhoeus/battle-arrow-lag.ts): a median 6.3 and 10.6 frames, never 0 ticks at
  the log's ~0.1 s grain; the placement had started the cast a median 0.14 s after its event (`casts --event-lags
  --all`; Si −0.01 s), so her combo's last arrows at a floating start missed the hover's Hovering ATK (fc63 37.61,
  58.99, 81.81 s). The kit names the arrows' factor, events and detached now that the frames are off the data's.
- In-game test 116 (ready): her hover after an ultimate alone.

**Measured** (measure --split files against 2747fdf; the arrows against a33675f): Umbra alone moves 2ca3 (plain 59 →
58, damage +3.5 → −11.7%) and af7b (+1 plain); the Hail window alone 2ca3 +3.5 → +7.0%, as other kit hit 85 → 81; the
arrows 1cd1, 9090, af7c better, fc63 plain 527 → 534 (damage 3.2 → 3.3%), 9c6e +2 plain, hold-outs one worse (plain
−1, assumed +1). Typhoeus's own hits: plain 2,001 → 2,014, assumed 151 → 134, as other kit hit 25 → 21, mismatch 149.
Scoreboard (`npm run snapshots:update`): development plain 83.1 → 83.2%, mismatch 4.3%, mean |damage error| 1.2 →
1.4%, as other kit hit 85 → 81 (4 better, 2ca3 worse: damage 3.5 → −8.5%, fc63 mixed); hold-outs plain 83.1%,
mismatch 5.1%, 5.9%, one worse (plain −1, assumed +1); several targets plain 74.0 → 74.2%. Typhoeus's row plain
79.1 → 79.6%, mismatch 5.9%, as other kit hit 25 → 21, mean |damage error| 1.4 → 2.0% (2ca3 the largest, 0.8).

After merging main twice (the Slugs round a338b2a, then the 1.7 import da77fbf), measure --base main over its 52
development logs: development plain 75.0% (unchanged), mean |damage error| 5.8 → 5.9%, as other kit hit 199 → 195,
5 better (the four above and the new d7fb), 2 worse (2ca3; the new bb80, total +0.1 → +0.7%, no verdict moved: its
battle skill placed 0.06 s before its event, so its idle ends just before two ultimates' stops and a missed shot is
inferred, open-problems), fc63 mixed; hold-outs (21) one better (plain +4), one worse (plain −1); 8bca, aff7, e30b
unchanged. The arrows' probe over the 1.7 logs keeps its medians (52 events). Snapshots then from that measure
(`snapshots:update -- --from-measure`): Typhoeus's row over her 20 fights (main → this branch) plain 72.9 → 73.4%,
mismatch 12.0%, as other kit hit 27 → 23, mean |damage error| 6.5 → 6.9% (8bca, new, the largest at 5.0 points:
not looked at this round).

**Decisions:** Umbra's fix kept although 2ca3's total moves away (+3.5 → −8.5% with the window): the replay's
weapon buffs had offset an error of its own there (below), and the log's listing and values agree that the buffs
aren't on; the trigger, not an engine rule for every follow-up, since only this trigger has the evidence (Liino's
Starry Boost already takes `followUp: false`). The arrows' frames from the logs at the launch windows' ends, not a
fitted travel.

**Open / dead ends:** 2ca3's hover after an ultimate alone: the replay infers two shots that hit nothing to bridge
18.2–23.4 s, which makes 25.12 s her 5th shot against its log key and value, so the hover ends at 25.6 s and 30 hits
miss Hovering ATK; at most one shot can have missed. A longer idle after the ultimate measured as a stand-in
(docs/tried/2026-12-01-typhoeus-ultimate-idle.diff: 2ca3 plain 59 → 63, −8.5 → −5.6%) has no data reading; test 116
asks. 543f's Suffering's End (maxup ends at 33 s while 11 layers are listed), attack 1's second arrow pinned across a
combo (the "as other kit hit" chain casts) and the 5th shot's burst stay open (open-problems).

**Checked:** team-ab --base 2747fdf: Estella's team the same; Typhoeus, Arcane, Liino, Perlica sustained DPS 58,184 →
58,183 (full), 56,659 → 56,660 (zero); with Kay (`--team typhoeus-arcane-liino-kay`) 70,070 → 70,071 and 67,798 →
67,800 (all within ±0.02%); smoke: the three Typhoeus examples moved with the arrows' frames (their snapshots
regenerated by snapshots:update), then passed; premerge at the commit carrying this entry (its result in the hand-back).

## 2026-12-01: The 1.7 log refresh: 46 loadouts screened, 25 imported (17 development, 8 hold-outs)

**Goal:** the owner's 1.7 log refresh ("up to 50 loadouts"): game-1.7 logs for the favourites (three each), for the
operators with one or two development fights (physical status appliers first: the hold-outs' largest error is a
physical status the replay doesn't deal), and for bosses no log covers; base main 2747fdf. Fix nothing.

**Done:**
- Candidates from every operator's ZMDLogs profile list (36 lists, joined by battle: a battle in several profiles
  shows part of its team before any export): 202 battles on 1.7, 174 of 30–150 s and new. 46 exports screened, 30
  details; refused 16 at the export (11 with Argent Flow, a 1.7 operator without a kit; 5 with a level-80 operator), 5
  multi-target at the detail. Record: docs/accuracy-plan.md "Round 28"; IDs and notes only in the worktree's scratch.
- 25 imported, at most two per account; 8 hold-outs drawn by random.seed(20261201) before any check was read
  (fixtures/holdout/, holdout.json), 17 development (`holdout-split.ts add-development`). All replay with 1.7's data
  (tests/data-versions.test.ts: development 84 on 1.6, 20 on 1.7; hold-outs 13 / 8).
- First checks of the 17 (docs/open-problems.md "The 1.7 log refresh", a table): nine within ±2%, Hard 11's two at
  +102% / +61% (its ×0.1 phase, as c6d8's stageFactors), Tower 24's Endministrator fight −48.6%. That log reproduces
  the hold-outs' largest kind: 26.6% of its total is statuses the replay didn't deal, mostly the Endministrator's
  Crushes, on a stage whose consumed Arts Inflictions give Vulnerability (`zmdlogs totals --kinds`).
- `zmdlogs offsets`: ten candidates in six logs (Hard 11 and Ruan Yi phase factors, 1b17's Pogranichnik weapon skill 2
  at 9 where the export says 7 by fit-build, a loose Tangtang median, 9d9b's team-wide +0.4–3.4% with clean hits as
  exported), recorded as open OFFSETS_EXPLAINED entries so the log suites pass.
- In-game test 115: six new Kay logs, no pickup detour stands out (scripts/probes/kay/pickup-gaps.ts's method); still
  ready. Test 37's Tangtang part: her Susceptibility lane in 9c13 is replaced by her next application before it ends.
- Scoreboard (snapshots:update; no existing log's verdicts moved): development 35 → 52 fights, plain 83.1 → 75.0%,
  mismatch 4.3 → 10.5%, mean |damage error| 1.2 → 5.8%; hold-out 13 → 21, plain 83.1 → 73.1%, mismatch 5.1 → 12.0%,
  mean |damage error| 5.9 → 8.3%.

**Decisions:** the two logs the screen refused for "no kit: chr_9000_endmin" were imported (the importer reads the
virtual id as the Endministrator's kit); the offsets stay unfitted (the brief: notes only), Hard 11's stage factor
included, so the development numbers carry them until the next round.

**Coverage gained (development, on 1.7):** Laevatain 3, Si 7, Liino 7, Kay 6, Typhoeus 5, Arcane 13 (WILL 12, INT 1),
Gilberta 2, Rossi 2, Endministrator 2, Tangtang 5, Xaihi 3, Perlica 3, Zhuang Fangyi 2, Camille 4, Arclight,
Pogranichnik, Last Rite, Wulfgard 1 each. None for Estella, Yvonne, Da Pan, Catcher, Avywenna.

**Dead ends:** the first snapshots:update failed on the offsets screen (9 min), queued again after the open entries.
Friction: docs/friction/2026-12-01-1-7-log-refresh.md.

## 2026-12-01: Hard 33's shielded slugs: Si's Artful Intent carried past its slug's death, shielded casts a reading

**Goal:** the several-targets row's largest cause (docs/open-problems.md "Several targets: the one-sided landings
ranked by cause", item 1: hits on Hard 33's number-shielded slugs, about 60 points over the four fights): what a
shielded hit still does, the shielded stretch in the replay, 6339's skipped Si presses. Base main 2747fdf.

**Found:**
- **The shield, from the data:** buff_common_eny_numshield adds −9999 in the product zone (the hit deals 0), its
  abilityEvent 101 only shakes the count's UI, and it carries none of the immunity tags buff_common_full_immune adds to
  buff_common_damage_immune's (status and control immunity): only the damage is taken. The count at 0
  (buff_common_enemy_numshield_zero) gives the team 20 SP and ends the slug's shield buffs. From the logs: a shielded
  hit applies its debuff (6339: Camille's 13.63 s battle skill, no hit logged, her fire Susceptibility listed from
  14.089 s on the next slug's hits) and its SP runs the buffs it gives (f574's Akekuri combo, castsFromSpBuffs).
  Whether it inflicts no log decides (Camille's weapon Heat DMG, which needs an infliction, isn't listed at 14.09 s).
- **6339's Si was not a shielded press:** the log shows a purge at the 10.35 s kill (her 4.53 s hit's slug), which
  ended her Artful Intent in the replay (a burst mark at 10.83 s the log hasn't), so her 10.91 s press found no Artful
  Intent and her logged 19.91 s Inksoul burst no landing. The data: inkhurteffect's abilityEvent 1 (owner's HP at 0)
  saves the buff's lifetime into an ink phantom with her Inksoul's linkline and moves the slot to Final Stroke.
- **7b54's twins are Yinglung's Edge:** `zmdlogs hits 7b54 --layers chr_0036_jsspsi:suit_atk02.edge` implies 3 layers
  at the 15.13 s combo and exactly 1 at the 31.89 s one, where the replay counts 3 (Camille's 16.59 s move, Si's
  24.80 s Initial Stroke, her 29.00 s battle skill).

**Done:**
- targets.ts CARRIED_PAST_DEATH / carriedPastKills, buffreplay.ts replayKitBuffs' purge step (a "may touch" edit,
  committed alone): a purge at a logged kill of a fight read per target leaves Si's Artful Intent. 6339 −4.5 → +0.2%,
  plain 124 → 123 (Frontiers' DMG on Si's 26.31 s attack 2), the Inksoul burst at the replay's record of every slug
  (73,466 against 60,940 each).
- @efsim/data NUMBER_SHIELD_ENEMIES (enemyFacts.ts, Hard 33's slugs), replay assumption shielded-targets (targets.ts
  SHIELDED_TARGET, shieldedLandings; enginecheck.ts replayTargets and fightTotals' "shielded"): `casts` puts a cast none
  of whose kit landings is logged on a shielded target in the replay with the statuses per target (its statuses there
  its own; the entries kept from replay to replay, as Laevatain's 36.84 s combo hit's `if` fails there and would
  otherwise come back on the target hit last); the totals leave it out. Default `none` (below).
- tests/shielded-slugs.test.ts; docs/design/assumptions.md shielded-targets, data.md "Shielded targets".

**Measured** (measure --at d8b59ed --base 2747fdf, variants; every row but several targets unchanged): the carry alone
(shielded-targets `none`) the row's mean |damage error| 6.1 → 5.0%; `casts` 5.8% (7b54 +2.7 → −5.9%), `landings`
7.3%; battle-sub-skills `main-only` on top of `casts` the row plain 73.9 → 76.6%, 7b54 plain 151 → 175 and +2.5%, but
development plain 83.1 → 82.8% and the hold-outs 83.1 → 82.9%. Scoreboard (snapshots:update): the several-targets row plain 74.0 → 73.9%, mismatch 12.6%, mean |damage error|
6.1 → 5.0%, replay-only 9.05 → 8.50%, log-only 12.97 → 11.52%; 6339 mixed (plain 124 → 123, −4.5 → +0.2%); every
other row unchanged. tests/views.test.ts's trigger-landing NOLAND example moved from 6339's ink (which lands now) to
9c6e's 47.49 s Liino volley.

**Decisions:** shielded-targets defaults to `none`: `casts` is the mechanism, but in 7b54 the shielded casts' replay-only
offset its 47–48 s twins, which fit no slug's state (Yinglung's Edge) and the twin gate leaves out; once they fit,
`casts` is to be measured again. Si's Artful Intent alone is carried, not every debuff: no purge at a kill at all
measured worse (docs/tried/2026-12-01-no-purge-at-kills.diff, 6339 +5.3%: the dead slug's statuses kept). The carried
buff is a list in targets.ts with the data's evidence, read only where several targets die; a second would make it a
kit field. The press inferred backwards (the brief's question 3) wasn't needed: the press was made once its buff was.

**Left:** Yinglung's Edge's layers in 7b54 (which casts CheckSkillType [2] sees: tests 29, 106); the Inksoul burst's
record per target; the shield break's 20 SP; the partial shielded casts (6339's 32.24 s battle skill) and trigger
landings (7b54's 25.77 s Inksoul burst).
