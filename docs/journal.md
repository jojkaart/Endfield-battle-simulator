# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 227 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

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

## 2026-12-01: Improvement round 26: snapshots from a measure, single-threaded jobs side by side, rolls the log doesn't decide

**Goal:** friction round 26 (seven reports, round 25's backlog, the lead's themes: the lock's queue, random kits, a
broken roster entry, scripting the simulator, briefs and file ownership); base main at 02d180d.
Summary: docs/friction-done/2026-12-01-round-26.md; new backlog docs/friction/2026-12-01-backlog-after-round-26.md.

**Done:**
- The lock: `with-lock --history 96` put the 422 min of waits behind premerge's vitest steps 85, snapshots 72,
  variant measures 65, a search 59, single-threaded probes 40. `snapshots:update -- --from-measure <dir>` takes a
  complete measure's pending and hold-out files (its code checked by codeKeyAt, the verified file compared byte for
  byte); `with-lock --kind single` runs single-threaded jobs side by side (a shared flock, up to the cores but one);
  measure prints the narrower form when the queue is long and checks a kit patch through the kit loader at queue
  time.
- Rolls: TimelineState.rolls (a replayed fight's chance and choose draws, the log's marked), ROLL decision lines,
  measure's re-dealt rolls on the moved logs (hold-outs a count).
- Inputs and probes: rosterOddities at import and in screen (99fb's Purrchena alone); a kit hit under a status's key
  refused; `kit`'s per-hit SP; kit-draft's `_alt<n>`; replayStates, readRules, rewriteFixture.
- Views and docs: `lead-files --split`'s unclaimed files, `gamedata text`, `totals --side --several`,
  `runstate.ts --holdout-reach`, the shared frozen data's rules, a lint rule against module-level cache Maps in the
  data package.

**Decisions:** the rolls recorded only in replays (ctx.replayed), so no simulation carries or keys them, and measure's
answers carry a count and a hash, never a draw; re-dealt rolls named per development log in place of a `--seeds`
run (one comparison instead of three measures). A single job runs beside other single jobs only, never beside a
premerge or a long job (4 cores). The roster check leaves weaponRefine out (null in two sound entries of 41).
Round 25's points 2 and 3 parked (carried twice, no new report).

**Dead ends:** none worth a diff; a first unclaimed-files list by family named every file of six families, replaced by
the term's own files nobody holds.

**Checked:** identity against 02d180d: everything the same (0 of 68 development, 0 of 13 hold-outs); team-ab: every
team's own fight the same; smoke pass; snapshots:update: every group unchanged, no file changed, no key added; a
complete measure's files equal the snapshots' by sha1; `--from-measure` refused a stale measure and took a current
one in under a minute (the pending step skipped); premerge at the commit carrying this entry (its result in the hand-back).

## 2026-12-01: Purrchena: 99fb's level and potential, her second events are her entities', chance outcomes from the log, delayed triggers' conditions

**Goal:** Purrchena (chr_0038_purrche), the worst operator row (3 fights, mismatch 29.7%, |damage error| 26.1%, own
one-sided 45.8%): 99fb's level 1, her second cast events, and when a delayed trigger's `if` is judged. Base main
52d6ea2, merged with main d2eedab (Kay's combo paths) before the final checks.

**Done:**
- **99fb's level and potential.** Her roster entry is unlike every other of the 41 cached development rosters
  (characterLevel 1, the only weaponLevel that isn't null, the only null weapon icon; scratch roster scan). `efsim
  zmdlogs fit-build --levels` (buildfit.ts: each level row of the data with its promotion, beside the node counts and
  weapon levels; buildChanges counts a level past its promotion's cap at the next one) finds a ridge: level 90 with
  one attribute node, level 92 with none, level 98 (past 1.6's cap) with weapon level 66 fit 28 of 32 (15 of 16
  clean, ×1.0000; as exported 0, ×2.4794). The record's weapon level 90 and the cap pick level 90, one node. The same
  entry's potential 4 is wrong too: her Ambassador's Special is ×1.2000 her P4 reading (P5's atk_scale_ult ×1.2) and
  the log lists its susceptibility at 0.024 (0.02 × 1.2): P5. The fixture's buildOverrides; `offsets --all` flags no
  other exported level (the rosters at 60–80 are real: no offset). measure --logs 99fb: plain 194 → 222, mismatch
  109 → 71, mean |per-hit error| 18.46 → 2.53%; P5 then the Ambassador mismatch → plain.
- **Her second events are her entities' starts.** Every Purrchena log: a combo's first giftbox landing 3 s or more
  after the press has a second combo event at its ms (99fb +3.84 s, 146d +3.23, +4.49, +9.30 s), one at +1.76 to
  +2.40 s none (9 of them); the Prezzies' first black hole at +3.01 to +3.72 s has a second ultimate event, at +0.43 to
  +2.88 s none; her Ambassador's projectile hit (no entity) never, even at +4.37 s. The data: SpawnAbilityEntity with
  inheritSourceSkillCastId (combo_skill_gene → giftbox; the Prezzie → the black hole) gives the entity the source
  skill's cast, which the log groups under a new event after about 3 s (as an ultimate's repeated events).
  packages/logs/src/entityevents.ts `entityEvent`: a cast event of S within S's cooldown at the first landing of a key a
  detached trigger of S lands; the cast assembly doesn't make it (no second 2.3 s ultimate stop, no second giftbox),
  the replay view says so (EVENT `entity`).
- **Chance outcomes from the log.** The round-26 drop of the same rule (docs/tried/2026-11-28-entity-events.diff) and
  this round's first measure (99fb 223 → 191) were seed 1's rolls re-dealt: her giftbox items and Prezzies roll on one
  stream, so a cast less re-deals every later roll (at seed 1 her 43.53 s ultimate then rolled no Ambassador, whose
  susceptibility and set DMG the log lists on teammates). A seed patch: the rule at seeds 1 / 7 / 13 gave 99fb
  191 / 225 / 193 against 222 / 224 / 223. So TimelineScenario.loggedChoices (engine actions.ts: a `choose` at a
  place, run in a frame window, takes the log's option where its weight is positive, the roll drawn all the same) and
  packages/logs/src/choices.ts: per cast trigger firing (the operator's presses, entity events and repeated events
  left out), the option whose own logged events show, else any whose do, else the hitless one (the Yummy Dessert); a
  stack-gaining choose (ult_rolls) by how many landings of the hits that stack gates show (her Ambassadors), and a
  choose gated on that stack only where the count lets it run. 04d4's twelve items never repeat consecutively, as the
  kit's combo_last says.
- **Measured** (measure --at 1c2eca3, variants): the entity rule alone 99fb 223 → 191 (worse), 04d4 mixed; the chance
  outcomes alone 04d4 599 → 642 plain (damage −1.4 → +0.1%), 99fb 223 → 227; both: 04d4 599 → 644 (damage −1.4 →
  −0.3%), 99fb 223 → 228 (mismatch 70 → 71, damage +1.3 → +0.1%); development, verified, hold-outs unchanged (no
  Purrchena). Both kept.
- **Delayed triggers' conditions.** The engine judges a trigger's `if` at its event and an action's `if` when it runs;
  the game puts a condition in the action that checks it. Purrchena's delayed combo listeners, loop casts and giftboxes
  follow frame 0's IfElse (CheckBuffStackNum aura_block, then JumpToAction 210 / 270): event time, right; the logs
  agree (a battle skill 0.62–0.97 s into a plain combo, 04d4 430.13 and 479.86 s, 146d 159.65 s, and the giftbox still
  lands). Xaihi's crystal_heal: the crystal's listener creates the heal buff at the Final Strike, its tick acts
  unconditionally: event time, right. A DelayTriggerAction's payload (ExecuteDelayTriggerBuffActions, at its buff's
  tick) and a timeline action's own IfElse decide when they run: the actions' `if` (Kay's salvages, fixed in her kit by
  her combo-paths round). The compiler already walks the payload at its tick (skillCompile.ts walkBuff): no compiler
  change, so Kay's kit needs nothing more. The rule in schemas/kit.schema.json (`if`) and docs/design/data.md ("A
  delayed trigger's conditions"); tests/kit-delayed-conditions.test.ts lists every delayed trigger with a
  state-reading trigger-level `if` and where the game decides it.
- After the merges (main d2eedab, then da33536): OFFSETS_EXPLAINED's stale af7c Liino entry dropped; the several-targets
  round's held-back docs/tried/2026-12-01-casts-from-sp-buffs.diff (castassembly.ts castsFromSpBuffs) applied, measured
  on this branch (measure --at 90f1376 --variant-patch): the several-targets row plain 69.6 → 74.0%, mismatch 15.1 →
  12.6%, |damage error| 9.0 → 6.1% (f574 plain 33 → 72, −27.4 → −15.7%), nothing else moved.
- Checks: `npm run smoke` pass; team-ab --base 52d6ea2: every team's own fight the same (loggedChoices is the
  replay's only).

**Decisions:** the level override takes level 90 with one node, not the equally fitting level 92 with none, by the
record's explicit weapon level 90 and 1.6's cap; one constant, written in its `why`. The chance outcomes are a log fact
like loggedCrits, not a registered reading (the readings' registry was another agent's file this round). The engine's
roll is still drawn when the log decides, so every other roll stays where it was.

**Dead ends:** taking the measure's first verdict on the entity rule (twice now); P5 alone changes no stat.

**Open:** `chance` triggers still roll on seed 1; a landing from a roll isn't marked in the views (friction
docs/friction/2026-12-01-purrchena.md); 99fb's level/node ridge; Xaihi's amp attribution (docs/open-problems.md
"Purrchena: what her round left").

## 2026-12-01: Several targets: the one-sided landings ranked, kill twins and twin landings fixed, shielded slugs' casts held back

**Goal:** the lead's question for the several-targets row (6339, 7b54, 9c6e, f574: plain 69.1%, mean |damage error|
14.3%, log-only 17.2% and replay-only 8.9% of the logged total): the log-only and replay-only landings grouped by
cause, ranked by their share of the error, a fix where the mechanism is clear and general. Base main at 52d6ea2.

**Found** (`zmdlogs totals <four> --json`, shares summed over the four fights; the ranking with every case is
docs/open-problems.md "Several targets: the one-sided landings ranked by cause"):
1. Hits on shielded slugs (Hard 33: 6339, 7b54, f574), about 60 points: what they gave missing (f574's Akekuri combo at
   10.47 s, no hit or event, shown by Thermite Cutter's and Frontiers' runs from 11.20 / 11.68 s, 477 ms apart like her
   logged combos' two landings: every hit 12.65–22.03 s ×1.207 low, about 25 points), their landings counted (7b54's
   Laevatain combo and Si's Inksoul burst, 6339's Laevatain battle skill, about 22), what they enabled missing (6339
   Si's skipped presses, so no landing for her logged 19.91 s Final Stroke ink, 11.5).
2. One landing on two targets read as two slots or none, about 21: 6339's 11.31 s finals on two slugs (one uncapped
   value, the first on a slash's slot), 9c6e's bursts 1 and 21 ms apart, 9c6e's 79.85 s killing twin gated out.
3. Twins whose value fits no target's state, about 23 (7b54's 47–48 s slashes ×1.26: Arcane's debuffs the third slug
   lacks; 9c6e's Nature bursts on the other Wanderer).
4. A tail a twin kept (9c6e 77.70 s, 9.7 replay-only), then smaller cases.
The hold-outs' log-only isn't this: their largest kind is a physical status the replay doesn't deal (2.08%), "a
landing a teammate's hit's" 0.36%.

**Done:**
- logcasts.ts placeWith (a "may touch" edit): two kills of one key within a flush (TWIN_LATER_MS) of one value before
  their caps (equal at one crit, or the crit factor apart) are one landing's twins (`killTwin`), and a used-up cast's
  landing one ms after its last is at its ms (`usedNext`); fights read per target only.
- landingpairs.ts pairKitLandings `twins` and buffreplay.ts replayKitBuffs (a "may touch" edit): a twin takes its
  twin's landing, never a free one nearby (6339's second final had taken the unlogged slot-9 slash); per-target fights
  only (in 207f, a single target, the free pairing corrects a placed twin: measured, then restricted).
- enginecheck.ts fightTotals: a killing twin with its landing's uncapped value and crit counts whatever its fit.
- tests/target-twins.test.ts, tests/several-targets.test.ts.

**Measured** (`measure --base 52d6ea2 --split commits`; `snapshots:update`: the summary below): only the several-targets
row moved: plain 69.1 → 69.6%, mean |damage error| 14.3 → 9.0%, as other kit hit 22 → 19; 6339 −15.6 → −4.5%, 9c6e
−11.3 → −1.4% (plain 307 → 310); development, earlier, verified and the hold-outs unchanged.

**Held back** (another lead's file): docs/tried/2026-12-01-casts-from-sp-buffs.diff, castassembly.ts castsFromSpBuffs:
a cast shown only by the runs of the buffs its SP grants give (listed-casts `inferred`): on top of the branch the row
10.4 → 7.5%, f574 −27.4 → −15.7%, plain 33 → 72; nothing else moved. Not adopted: docs/tried/2026-12-01-tail-guard-twins.diff
(9c6e −6.9 → −7.5%: its 77.70 s burst is a trigger's landing, not the tail's).

**Decisions:** the twin gate stays (`targets-ungated` 14.3 → 14.6% at the base: the shielded slugs' replay-only no
longer cancelled); the kill-twin rules read the uncapped values, which only a kill gives, so they say "one landing"
with no state to fit; the shielded slugs' landings stay counted (which landing a shield took the log never says).

**Left:** apply the held-back diff; a press inferred backwards from a logged landing that needs what only it gives
(6339's Si); the shielded slugs as a span kind; 7b54's third slug's debuffs; 9c6e's 77.70 s burst.

## 2026-12-01: Kay's combo paths by distance, the salvage fix applied, af7c's Liino offset gone

**Goal:** round 27's "Kay's combo paths" lead (base main 52d6ea2): her combo's three paths by distance (gap report
G3), then the salvage fix held back for them (docs/tried/2026-12-01-kay-salvage-at-run.diff), then what else her
one-sided error is; the Kay team's numbers and the rule search's "weapons below 2" exploit.

**Done:**
- **The paths** (docs/kit-batches/batch-5/chr_0040_sweetpie.md G3): combo_skill timelineActions 4 jump by the
  target's distance, under 4 m 0 → 414, 4–6 m 0 → 185, past 6 m none; each path's DelayTriggerAction (9 / 201 / 427,
  triggerInterval 0.233 / 0.267 / 0.30 s) launches its own projectile and skill: `combo_skill_projhit` at 16,
  `_projhit_2` at 209, `_projhit_3` at 436, 16 / 24 / 22 frames after the press. No other kit had a distance path
  (docs/kit-unique.md, kit-abstractions.md: distance is among the conditions the draft can't say), so the feature is
  shared code: `KitSkill.jumps` entries may carry a `reading` (listed only under that reading of a kit assumption;
  without `if`, always where listed; context.ts underReadings marks other readings' jumps `off`). Kay's kit: a hit per
  path (launch at its DelayTriggerAction, so a jump over it drops it; `sp: atb` on each: the engine's default gives a
  skill's atb to its first hit, which the jumped paths drop) and kit assumption `kay-combo-path`: `far` (the default:
  30 of the 45 landings in the nine screened 1.7 logs), `mid` (14), `near` (1). Off the field she first teleports a
  random 2–8 m from her target (timelineActions 3), so the path is a chance there.
- **The log check:** engine paths.ts `landingPathJumps` decides a reading jump by the cast's landings' kit frames (of
  the paths from its frame, the only one playing them all), replayCast takes it (as `kitJumps`) and drops the other
  paths' hits (543f's 5.64 s combo, kept by her attack 3 placed a frame later, landed its other paths' hits at 18.77
  and 26.87 s otherwise: a kept cast's jumps never run); logcasts.ts placeHits reads such a first landing from the
  press (`pathElapsed`: projhit_2 24 frames after it, not 209), for its start and for joining an earlier cast (af7c's
  16.19 s landing had joined the 9.35 s cast). Both logcasts.ts edits are one function, committed alone, noted for
  "Purrchena".
- **The salvage fix applied** (salvage_1–3's `weapons below 3` on their actions, judged when each runs): with the
  paths, af7c's 16.19 s combo throws its weapon, and no log's verdicts move (measure --logs af7c,2ca3,543f --base
  HEAD). Kept in Kay's kit, not the compiler's DelayTriggerAction: agent "Purrchena" settles event-time against
  run-time conditions for every kit.
- **af7c's Liino ×1.026 is gone**: Sweet Deal's ATK layers the replay lacked, from the jumped combos' SP (`zmdlogs
  offsets af7c`: Liino +0.0%, 92% tight; her OFFSETS_EXPLAINED entry in buildoffsets.ts is stale, left for the lead).

**Measured** (`npm run measure -- --base 52d6ea2`, the final code): development plain 82.4 → 83.1%, mismatch 4.4 →
4.3%, mean |damage error| 1.6 → 1.2%; af7c plain 222 → 353, mismatch 22 → 0, damage −5.7 → −1.8%; 543f damage −9.0 →
0.0%; 2ca3 mixed (plain 58 → 59, damage 3.4 → 3.5%, per-hit error closer); hold-outs unchanged. The scoreboard's
Kay row (snapshots:update): plain 64.4 → 81.3%, mismatch 3.1 → 2.5%, mean |damage error| 18.8 → 4.4% (largest now
2ca3, 2.2 points), own matched 7.0 → 5.6%, own one-sided 40.1 → 25.1%. In af7c's check Kay
is 68 of 69 plain and her simulated total −32.8 → −3.4%.

**Dropped:** the same landing rule for every conditional jump a kit leaves out, and the placement's pressed frame for
any jumped path (the first version): ten other logs moved, 3f78 plain 159 → 123 and a hold-out worse
(docs/tried/2026-12-01-landing-paths-every-jump.diff).

**Simulations:** the "weapons below 2" exploit is gone: the example list against it (`efsim rules … --compare`, fresh
seeds 1001–1032) −1.80% ± 0.79 across starts for the variant (+0.55% ± 1.22 full energy, −4.22% ± 0.97 from zero),
where it gained +3.60% full energy and +0.98% across starts with the cast-time condition. Team numbers (team-ab
--base 52d6ea2, 32 seeds; the other teams' fights the same): Typhoeus, Arcane, Liino, Kay 69,843 → 70,070 (+0.33%)
full energy, 67,883 → 67,798 (−0.13%) from zero (the combo's SP now before its hit's damage, as the data has it).

**Still open** (docs/open-problems.md "Kay (game 1.7)"): 543f 30.02 s (the 22.53 s cast's tail kept, `no-enemy`, in
a 6 s stretch without hits just under the away threshold: the replay's tail rule), 543f 19.40 s (a combo 1.5 s before
the replay's 6 s cooldown: the log's events 4.62 s apart), 2ca3's opening ultimates and its Sweet Deal instance
counts from 35.8 s, the travel after each path's frame (Ti2, pinned in the replay only).

## 2026-12-01: Kay's pickups: none again (the owner), the logs show no detour, a pickup detour designed; her weapons and battle skill in the rule runs

**Goal:** the owner's note of 2026-12-01 ("It's quite rare that the snacks are picked up immediately. The player has to
go out of their way to pick them up. Often this means pausing basic attacks for that."): `kay-pickups` back to `none`,
what a pickup costs from the logs, a pickup as a choice with a cost; then the owner's three follow-ups on her weapons
(the combo needs one; the battle skill both salvages them and is strongest after three combos; its SP against a
teammate's). Base main at d7cf2c5.

**Done:**
- `kay-pickups` defaults to `none` again, `all` the upper bound (the reading's text, tests/kit-kay.test.ts, the
  examples' descriptions, test 114's answer, the gap report). Team numbers (team-ab --base d7cf2c5, 32 seeds; every
  other team's fight the same): Typhoeus, Arcane, Liino, Kay 70,412 → 69,843 (−0.81%) full energy, 70,185 → 67,883
  (−3.28%) from zero.
- The logs: in Kay's three 1.7 logs (af7c has no ultimate; 2ca3 one at 15.78 s, 543f one at 37.73 s; the replay's
  waffles at 64.30, 47.57 and 57.60 s) the controlled operator, Typhoeus throughout, shows no basic-attack gap after
  the snacks land or a waffle drops beyond his own casts' gaps (his median gap 0.3–0.7 s, an own combo's 1.2–2.2 s;
  2ca3's snacks land inside his own ultimate, 543f's beside his combo, the 543f waffle at his hover's end): no detour
  seen in 0 of 5, and no log records positions (scripts/probes/kay/pickup-gaps.ts). In-game test 115 (ready) asks
  how long a trip takes and how often it's taken.
- The break-even from the rule runs (scripts/probes/kay/pickup-value.ts, `all` against `none`, 32 seeds, 300 s): an SP
  from a pickup is worth 0.030 s of Typhoeus's basic attacks (64,000 a second as controlled) from a full-energy start,
  0.135 s from zero (88 / 80 pickup SP a run): three snacks pay for a trip under about 0.9 s (full) to 4 s (zero), a
  waffle under 0.3 to 1.35 s.
- A pickup as a choice with a cost, designed and not built (docs/kit-batches/batch-5/chr_0040_sweetpie.md G1): a
  `drop` kit action and pickups in the state, a `pickup` pseudo-action of D seconds beside the perfect dodge's (no
  existing action costs basic-attack time without damage: the dodge is forced by an attack, a swap is free), a
  `pickup` event that kit triggers listen to, a rule press and cue, the searches' legal actions. One trip for an
  ultimate's three snacks (thrown together; the owner's one detour). A touch salvage would be a drop of a thrown
  weapon whose pickup replaces the battle skill's salvage of it (the owner: you pick them up only if you don't mean to
  use her battle skill), never an extra.
- `zmdlogs replay --sp` threw on af7c ("can't go back from frame 0 to -30": a pre-fight press); its frames are sampled
  from 0 now (tests/sp-view.test.ts).
- Her weapons and battle skill in the rule runs (scripts/probes/kay/kay-weapons.ts, 5 seeds, 300 s, the example
  list): every one of her battle skills comes at 0 weapons in hand and salvages 3 (59 of 59 full energy, 60 of 60 from
  zero: the list's cue `weapons below 1`); 36 combos a run (cooldown 6 s), her combo off cooldown with no weapon 8.1 s
  (full) / 11.7 s (zero) of 300; battle skills a run: Typhoeus 21.6, Arcane 13.4, Kay 11.8, Liino 4.0 (from zero 22.0,
  12.8, 12.0, 3.8). A 3-salvage cast: its hits (leap 0.6 + bash 2.4 + 1 × 3 naives) and the forced Combustion, 66,000
  on average (Combustion about 16,000 of it); a 1-salvage cast would be 4.0 of 6.0 scale and no Combustion, about half.
  Casting it at one thrown weapon (`weapons below 3`) loses 8.26% ± 0.79 (fresh seeds, the objective across starts).
  No early cast for her infliction: none in the list, and the rule search scores whole fights, so the later value of
  the salvages is in every list's score. A 60 s beam search (`efsim search --single`) didn't finish in 45 min and was
  stopped (it held the test lock).
- A kit bug found on the way: pressing at two thrown (`below 2`: the third combo's weapon still in flight, or one in
  hand) gained +3.60% ± 1.21 full energy, −1.72% ± 0.98 from zero (+0.98% ± 0.77 across starts), and every such cast
  got three naives: salvage_1–3's `if` (weapons below 3) is the trigger's, judged at its event (the cast), not when the
  delayed salvage runs, so a cast with one weapon in hand salvages three. The fix (the condition on the actions;
  tests/kit-kay.test.ts 0 / 1 / 3 in hand → 3 / 2 / 0 naives, failing at the base) makes af7c and 543f worse (measure
  --logs: development plain 82.4 → 81.9%): af7c's 16.19 s combo landed on its jumped path (`combo_skill_projhit_2`,
  G3), which no kit hit lists, so the replay never threw that weapon and needs the cast-time condition to salvage three
  at 21.2 s as the log shows. Held back as docs/tried/2026-12-01-kay-salvage-at-run.diff until the jumped paths are in
  the kit (roadmap). Other kits' delayed triggers with a state `if` (Purrchena's combo listeners and giftboxes,
  Seraph's crystal heal) are judged at the event too: whether that's meant wasn't checked.

**Decisions:** stopped after the logs with a design note, as the brief allowed: the model spans the timeline, the kit
model and the rule driver and both searches, for a choice the break-even says is seldom worth it here (from a full
start a trip must cost under a second of Typhoeus's basic attacks). Test 115's trip length, or a team whose controlled
operator deals less a second, decides whether to build it. The snacks' and waffles' readings stay `none` / `all`.

**Checked:** `npm run smoke` pass; `snapshots:update`: tests/snapshots/kits.json only (Kay's digest), no log's verdicts
moved; premerge at the final commit (the lead's report has its result).
