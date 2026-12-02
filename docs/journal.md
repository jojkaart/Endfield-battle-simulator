# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 245 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

## 2026-12-02: Round 33: Typhoeus, her 5th shot's hit-stop and Xaihi's ultimate at its stop's end

**Goal:** round 33's Typhoeus lead (docs/open-problems.md "Typhoeus: her mismatches…"): (1) Hovering ATK listed
on the 5th shot's burst where the replay's hover had ended (8 bursts), (2) bb80's knife-edge hover, never a bb80 fix.
Base main eb6ed78, beside the stages and Arcane agents; main (Arcane's merge) merged before the final snapshots.

**Found:**
- **The 5th arrow has a hit-stop**, the only one of her shots: floating_attack5_01_projhit creates
  buff_chr_0034_typhoea_normal_skill_hitstop when she's controlled, a 0.35 s layer-0 TimeDilationAction at ×0.135
  on its source and target (7.6 frames held: `efsim gamedata curve`). The logs (scripts/probes/typhoeus/fifth-shot-hitstop.ts,
  44 5th shots): shots 1–4 come 0.63 s apart (held attack), the 5th's arrow 0.78–0.98 s after the 4th's with its
  burst 0.60–0.72 s later, or 1.15–1.32 s after it with its burst 0.25–0.35 s later; the burst is 1.47–1.63 s after
  the 4th's arrow wherever the 5th's is logged, and so is the hover's last listing. Every earlier probe anchored on the
  5th arrow's ms and saw "a varying 0.03–0.7 s": the arrow's ms is what varies, logged anywhere inside the hit-stop.
  Ruled out on the way: a world pause (her Barrage Array keeps its phase; one tick inside the hit-stop is unlogged).
- **bb80's knife edge is Xaihi's ultimate.** Her hitless ultimate event at 20.255 s was read as her press because no
  other's hit came within 1.4 s of log time after it; Arcane's ultimate stop (20.37–21.93 s) held them, the team
  resuming at 21.937 s, 0.12 s of world time after the event. Read as her press, 1.6 s of world time passed without a
  hit by anyone and her Cryo burst (due 18.93 s) landed replay-only where the log has it at 21.937 s; read at her
  stop's end (18.76–20.26 s) the burst lands at 22.00 s and Typhoeus's idle hover lasts to 23.7 s: no shot that hit
  nothing, her shots 1–4 as logged.

**Done:** the kit: end_5 at frame 15 + 8 when controlled (off-field 15: no hit-stop), the 5th burst's enemyDelay 18;
logcasts.ts `delayedStarts` (after inTurn): a cast's start from its delayed landing where that is more than 100 ms
earlier than its first landing's (a log ms never precedes what it logs; only Typhoeus's bursts are delayed landings);
ultimateevent.ts `ultimateEventRead`: the stop a start at the event would make counted in world time (other operators'
stops after the event left out). Tests in tests/buffreplay-typhoeus.test.ts (fc63 15.28 / 46.82 s, bb80), failing at
the base (verify-at).

**Measured** (`--split commits --base eb6ed78`): the kit's hover end: bdf2 (verified) plain 157 → 159, −0.7 → −0.1%,
9090, e30b better, bb80 and d7fb mixed, fc63 +3.3 → +3.8% (its bursts now read with Hovering ATK, ×1.11–1.13 each,
exact; the fight's surplus is its 87.8–110 s Corrosion, test 33: an offset undone), af7c −1 (a fast case, fixed by
delayedStarts); hold-outs 1 better, 1 worse. delayedStarts: 9090, af7c, fc63 better, one hold-out better; 9c6e
(several targets) per-hit 3.69 → 4.70%, damage −1.2 → +4.7%: its 52.80 s bursts now plain on both slugs, four of
Arcane's and Ardelia's 77–79 s hits assumed (Arcane's arts_taken), the second slug's totals; at 40 ms a shot 1–4 moved
by its burst's 0.30 s (grain), hence 100 ms. The event read: d774 +17, bb80 +6, 5082 +2 (Xaihi, Yvonne), 79cc +1
(Laevatain: at her stop's end in every log), 8555 −2 (Laevatain's read the same way; its Link stack at 25.93 s);
**two hold-outs worse (plain −7, mismatch +15, aggregates only)**: kept, as the reads it makes match the known
per-operator patterns (Xaihi b6aa, Laevatain every log) and bb80's burst decides it; the cost is named here.
Scoreboard (snapshots:update, docs/accuracy.md): verified plain 78.6 → 78.9%, |damage error| 1.5 → 1.4%;
development plain 85.9% (matched 94.0 → 94.1%), mismatch 3.7%, 1.4%; earlier plain 86.4 → 86.6%, 1.2 → 1.1%; several
targets plain 77.3 → 77.2%, mismatch 10.8 → 10.6%, 4.3 → 5.0% (9c6e); all but the hold-outs plain 85.6 → 85.7%,
|damage error| 1.5 → 1.6% (9c6e, fc63); hold-outs plain 76.0%, matched 87.0 → 86.9%, mismatch 10.2 → 10.3%, 6.8%
(1 better, 3 worse, 1 other). team-ab (against eb6ed78, 32 seeds): Typhoeus's team full −0.99% (58,178 → 57,604,
sd 1,916), zero +2.99% (56,659 → 58,351, sd 2,599), within one sd; the other team unchanged. smoke: the three Typhoeus
examples moved (snapshots regenerated), the rest passed. tests/replayrecord.test.ts's 5082 holds --why line moved to
the 22.53 s instance (Xaihi's ultimate read at its stop's end).

**Left:** the hit-stop holds her next press too (the next grounded attack 1.51–1.76 s after an early-logged arrow,
1.25–1.54 s after a late one), which the kit can't say (no kit action holds its own operator's clock): simulations play
her follow-up 8 frames early; the Barrage Array tick the log drops inside the hit-stop; the basic chain after a combo
by value; 543f's Suffering's End. Arcane's round notes 00ae's 64.83 s same-ms order (her Nature before Typhoeus's
consuming shot): not touched here (open-problems item 4's ms-order case).

## 2026-12-02: Round 33 Arcane: Solemn Phalanx's INT buffs don't run once, the export stops listing them

**Goal:** round 33's Arcane lead (base eb6ed78): docs/open-problems.md "Arcane's remaining error" item 1, Solemn
Phalanx's INT buffs listed once in 00ae, a7a7 and d7fb (refreshed in af7c and 8915), and in-game test 118.

**Found:** the game has the buffs at every later skill; only the export stops listing them.
- By damage (`zmdlogs clock --kit-buff chr_0032_lizhiyan:wpn_funnel_0016.int_arts|int_atk <fixture> --by-damage`)
  both are on at every replayed refresh in 00ae, a7a7, d7fb and 8915, 0 hits off (00ae: 191 of her 237 hits plain
  with them unlisted). At those hits the export lists few buffs of anyone (a7a7 41.19 s: Si's weapon debuff and Hot
  Work unlisted too); 1d91's lists no Solemn Phalanx buff in the whole fight, its will_susc on by damage (36 on, 0 off).
- maxTriggerCnt 1 isn't a per-fight cap: the WILL listener buff_wpn_funnel_0016_will has the same fields (lifeType 1,
  maxTriggerCnt 1, stackingType 7) and is listed at every Susceptibility of hers in every WILL fight
  (scripts/probes/arcane/susceptibility-firings.ts). Event 155's meaning is still unknown, and no longer needed.
- The once-per-fight reading (`maxCount` 1 on both INT triggers) measured worse, the three "once" fights included:
  development plain 85.9 → 84.3%, 00ae plain 705 → 574, a7a7 408 → 285, hold-out |damage error| 6.8 → 7.9%
  (docs/tried/2026-12-02-solemn-int-once.diff).
- The item's largest run, 00ae 66.71–77.86 s ×0.860 (33 hits, 75% of her non-plain error there), is Tide Surge's Arts
  DMG (suit_burst01.arts): without it the hits fit exactly. The replay refreshes it at 64.83 s, the game doesn't: item
  4's one-ms order (her battle skill's Nature against Typhoeus's shot and Gilberta's stack), now noted there.

**Changed:** no kit or engine change (the replay was right). Tests pin a late battle skill in 00ae, a7a7 and d7fb as
plain with both buffs unlisted (tests/kit-arcane-int-listing.test.ts, tests/arcane-int-logs.test.ts); test 118
decided by the logs and taken from the queue; open-problems item 1 shrunk; docs/design/data.md's question table: "a
buff the log stops listing: the game or the export?" → `clock --by-damage`.

**Dead ends:** most of the round went to the data mechanism (event 155's handlers, the 130 maxTriggerCnt-1
listeners, stages, gear, control spans, a slow `--against-lanes` loop over every Solemn Phalanx fight) before one
damage check refuted the premise; the friction report's first point. No smoke, team-ab or snapshots: no code changed.

## 2026-12-02: Round 33 (stages): Hard 11's phase start stays the log's, Hard 33's slug shield decides test 119

**Goal:** the two questions round 32 left for want of game files
(docs/journal/2026-12-02-06-round-32-stages-hard-11-s-phase-ends-at-the-break-hard-33-s.md), now fetched
(docs/journal/2026-12-02-09-hard-11-s-boss-skills-and-hard-33-s-slug-shield-fetched.md): where Hard 11's ×0.1 phase
starts, and which Hard 33 unshielding gives the 20 SP; then the Hard 11 leftovers (base eb6ed78).

**Found (Hard 11):** buff_eny_0090_wgabyss_State_Cold_hdg010 has one creator, the boss's skill
eny_0090_wgabyss_skill01_hdg010 at its frame 0 (skill01_end_hdg010 ends it and makes State_Normal); the skill is cast
when the boss's AI decides, and aiconf_eny_0090_wgabyss_hdg010 is in neither source (`node scripts/data-ls.ts
aiconf_eny_0090`: no file), nor do the logs record a boss action (the raw logs' lanes are the team's skills and buffs
only). Ruled out as the start: a fixed time (8bca's phase starts after 12.398 s, c627's at or before it, c6d8's at
14.46–15.75 s; the files are the same in 1.6, c6d8's version, and 1.7); State_Normal's HP_Aim (its HP at its start −
0.15) for the first phase (the damage logged by each start is 157–174k, 157k and 238k of the fight's 2.48M, 6–10%); one
damage threshold with a fixed lag (c627 0.7 s after 156.5k, c6d8 3.1 s or more after the same). So the fixtures'
stageFactors `from` stays the log's (their `why` now name the skill).

**Found (Hard 33, in-game test 119 decided by the data):** the slug's own buffs (buff_eny_0129_slwood_*):
showhp_hdg033 creates the count numshield_hdg033 at 3 stacks; four is-hit paths take 1 each (the controlled operator's
every hit, a teammate's skill once per cast id, Typhoeus's floating hits, an attacker's tag) and at 0 create
buff_common_enemy_numshield_zero (20 SP, the −9999 buff ended); signal_hdg033 (a burrow) sets 3 again, so one slug can
give the SP again. The stage's slug (noshield_hdg033) passes it on at its death by finishing another living slug's
count, which creates no zero buff: no SP at the start or after that kill (the `_zero_first` variant round 32 named is
the story slug's, eny_0129_slwood_first). The replay's rule (a target's first logged hit while another lives) is the
data's chain in all three logs: 6339's and f574's "stage" targets are the chain exactly, and 7b54's first slug, with no
capped kill, died no earlier than 37.19 s by the logged damage (n deaths need n slugs of 1.2 Max HP logged by then and
at every capped kill after), after every other target's first hit, so its seven breaks stand.

**Found (the leftovers):** at a Stagger break's ms the other hits read ×1 where the replay has them Staggered at 13
logs' breaks (19 hits, −23.1%) and ×1.3 where it hasn't at others (12), the same operator and event either way (c627's
and 7910's Tangtang ultimate hits, both listed after the breaking hit): neither the log's order nor the event tells, so
the check's two-sided reading stays; no hit in the 600 ms after a break is off by ×1.3. State_Cold_hdg010's Stagger
×1.5 stays unapplied (the replay follows the logged bars; a simulation of Hard 11 has no phase, its start being the
AI's).

**Done:** packages/data stageRules.ts `loadNumberShieldRules` and `NUMBER_SHIELD_BUFFS` (the slug's own buffs read and
checked: a stage unshielding or a count's finish that made the zero buff, or a decrement without it, is refused);
`gamedata enemy` prints them and a break phase's starting skill with its AI; targets.ts shieldBreaks' docstring
corrected; tests/shield-sp.test.ts reads the rules; docs/in-game-tests.md test 119 answered by the data, off the
queue; probes scripts/probes/stages/slug-chain.ts (the chain against shieldBreaks) and break-ms-hits.ts.

**Measured:** no replay or compiled-data change (`node scripts/identity.ts --base eb6ed78`: 0 of 85 development
logs' replays differ, hold-outs 0 of 21, compiled data and kits the same); snapshots:update: "No log's verdicts
moved", every group unchanged (the fixtures' `why` text only). README's Status and Accuracy table unchanged.

**Decisions:** the SP rule kept as it is: the data confirms both its readings, and the cases it could get wrong (a slug
broken again after a burrow, +20; the stage's next picked among unhit slugs and first hit while a broken one lives)
show in no log, and no logged cast is short of SP. The rules read as a check (a test and the view), not into
EnemyData: nothing in the replay reads the stack count yet.

**Dead ends / problems:** the boss's start can't come from the data without its AI. For the lead: tables.json glob
`Json/SkillData/eny_0129_slwood_*` (the slug's burrow, skill05_hdg033: the re-breaks' timing); the AIConfig files of
both bosses are in neither source.

## 2026-12-02: Improvement round 31: the measure's base and queue, views that hid, action readings, a pickup event

**Goal:** friction round 31 over round 30's own report, the round-32 stages, control-end and Kay reports and the
backlog after round 30 (base main 5746a94, every file free, no network). Summary with each point's outcome:
docs/friction-done/2026-12-02-round-31.md.

**Done:**
- Measure: a queued `--split` with no `--base` takes HEAD only for a changed tree, the merge base with main for a
  clean one, and is refused on main's commit; a code-and-kit patch's kits are checked against the patched schema at
  queue time; the worker refuses a tree whose @efsim links leave it; a later failure prints the finished variants'
  summaries; the game-data rebuild line names the checkout built and the one that wrote the last entry; `measure
  --enemy <id>` and an enemy form of the long queue's narrower line; `with-lock --status` ends with a measure's wait
  and this worktree's tickets.
- Views: `groups --runs` compares a capped kill's uncapped value; `decisions --why-kept` lost landings first and
  `--top`; `zmdlogs targets` (a several-targets fight's targets as spans); a LAND line's "crit unknown";
  loggedPoiseBatch (a ms batch's Stagger listed on several hits) marked in `zmdlogs casts`.
- Model: a trigger action's own `reading` (Tangtang's stare one trigger, one apply per reading); a `pickup` event
  (Kay's touch salvage); engine kitBuffSeconds; abilityEvent 21 / 22 named.
- Versions: `gamedata tree --version / --against`; the freezes' comments say 1.6's tag check and 1.7's
  countAsControlled.
- Tools: the kit schema's errors in words; a test that keeps stageFactorAt the one window test; `commit-hunks
  --with-imports`; friction.ts outcomes skips quoted mentions; `decisions` moved into a zmdlogs module.

**Decisions:** Tangtang's olden_stare_dive_aura stays a trigger: as the dive trigger's last action, its apply acted
before the triggers that trigger's events set off (9c13's 47.67 s Combustion tick moved under `dive`; `cli-ab.ts
5746a94 -- zmdlogs replay 9c13 --assume tangtang-stare-freeze=dive` found it). The batch mark is the casts view's
only: on the replay's LAND lines it marked hundreds of hits. The control-end report's live-tree read didn't reproduce;
its likelier cause (an unchecked code-and-kit patch) and the misleading rebuild line are fixed, and a tree's leaking
links now fail loudly.

**Checked:** identity at 351123c: 0 of 85 development replays and 0 of 21 hold-outs differ (the compiled kits differ by
their text and shapes, as intended); smoke passed; team-ab unchanged; snapshots:update: no verdict moved, the scoreboard unchanged (only the kits snapshot's digests of Tangtang and Kay).

## 2026-12-02: Hard 11's boss skills and Hard 33's slug shield fetched

**Goal:** the round 32 stages agent's follow-up
(docs/journal/2026-12-02-06-round-32-stages-hard-11-s-phase-ends-at-the-break-hard-33-s.md):
the game files it couldn't read, fetched for the next stage round.

**Done:** packages/data/tables.json gains `Json/SkillData/eny_0090_wgabyss_*` (the Hard 11 boss's skills, 52 files a
version: the one that starts State_Cold_hdg010 decides the ×0.1 phase's start, which the fixtures still take from the
log) and `Json/BuffData/buff_eny_0129_slwood_*` (the Hard 33 slug's 12 shield buffs: numshield, numshield_first,
numshield_destory, noshield_hdg033, …, which say which unshielding gives the 20 SP). skillTypes.ts lists the nine node
types they bring (CheckHasDamageSkillCastId undecided; the rest presentation, movement, targeting, saved values and
enemy AI).

**Checked:** `node scripts/identity.ts --base HEAD~1`: 0 of 85 development logs' replays differ, hold-outs 0 of 21,
compiled data and kits the same. Nothing reads the files yet: the next stage round does.

## 2026-12-02: Round 32, Tangtang: a control ended early gives its held time back; the stare holds no enemy timer

**Goal:** accuracy round 32's lead "a control status ended early, and the time it held given back": Tangtang's
OLDEN STARE froze the enemy its 4 s where the game's entity jumps past its aura at a dive, so her spout
Susceptibility ran 4–12 s long (9c13, 2495, c703). Base main 94e5426, beside the stages and Kay agents.

**Found:**
- **The data's early end:** the stare entity's first AuraAction (entity frames 0–121) has an actionWhenExitAura
  that finishes buff_chr_0027_tangtang_ultskill_debuff (the Immobilization and its layer-1 dilation of scale 0); the
  dive's JumpToAction to frame 128 ends that aura, and the aura of frames 128–136 puts the debuff on again for 8
  frames. Of the other kits' freezing controls (`zmdlogs statuses --controls --all`, `gamedata find
  TimeDilationAction`): Si's hitstop (a timed buff, nothing ends it early), Rossi's elite stop (autoFinishByAction on
  a 57–150 clip of an ultimate nothing cuts), Last Rite's 2 s combo freeze (not modelled; timed) and Snowshine's frost
  ramp (a slow-down, not a control): only the stare ends early in the data.
- **But the logs say the stare holds nothing.** From the spout Susceptibility's logged ends and the replay's holds
  (`--trace-buff`), the hold the stare can have had: 0–0.12 s in 9c13, 0.19–0.51 s in 2495, 0.30–0.43 s in c703's
  86 s stare, where the dive end gives 1.4–1.6 s (dives 1.2–1.4 s after the first stare). Ended at the dive, 9c13's
  stronger instance still outlasts the spout ticks, its weaker one never starts and the 54–58 s hits lose their 0.10
  (`measure --hits`: ×0.957 → ×1.100).
- **Game 1.7 changed both freezes:** the 1.6 BuffData of Tangtang's debuff and Si's hitstop checked the control-
  immune tag 188749032 before the dilation; 1.7 drops the check and marks the dilation `countAsControlled`. The three
  deciding logs are all 1.7 Tower bosses. Si's freeze measured without its hold moves 1.6 and 1.7 logs alike (below).
- **No-dive case (test 37 Run B):** every Tangtang stare in the development logs ends with an early wave; the logs
  can't decide it.

**Done:** engine: status.ts `EnemyControl.freeze` / `HeldFreeze` (what a freeze held: its start and end, the
enemy's timers at their held ends, the freezer on an immune enemy; its times move with the enemy's clock);
clock.ts `freezeEnemy` (runTriggers' freeze moved here, recording it; the freeze no longer holds its own control's
end) and `endControl` (the control goes, the rest of the hold comes back for what was held: timers refreshed and
debuffs applied during the freeze keep their ends, another freeze still running keeps its own); the kit action
`endControl` (events.ts, kits.ts, the kit schema, actions.ts runActions). Tangtang: the dive's trigger ends the
Immobilization; kit assumption `tangtang-stare-freeze` (test 37), default `none` (the Immobilization freezes
nothing), `dive` the data's dilation until the dive plus the 8-frame aura (olden_stare_frozen,
olden_stare_dive_aura). Tests: control-end.test.ts, kit-tangtang (both readings, the dive's give-back).

**Measured** (`measure --base 94e5426 --split commits`, at 411849c): development plain 83.9 → 84.4%, mismatch 3.9 →
3.8%, |damage error| 1.4 → 1.4%; hold-out unchanged (no Tangtang); 2495 plain 140 → 187 (−4.2 → −2.6%), 9c13 404
→ 457 (−1.5 → −0.5%), c703 697 → 745 (mismatch 49 → 45), 7910 plain 500 → 499 (2.0 → 1.9%), c627 −0.9 → −1.0%. The
dive reading alone (part 4): plain 83.9 → 84.1% but |damage error| 1.4 → 1.5% (9c13 −3.8%, 2495 −6.3% offset
undone). The engine commits moved no log. The scoreboard (snapshots:update after merging main at 3582c64, the round-32
stages branch; the same moves, c627 −1.2 → −1.3% there): development plain 83.9 → 84.4%, matched 93.5 → 93.7%, mismatch 3.9 → 3.8%, mean |damage error| 1.4% (unchanged),
|matched| 1.4 → 1.3%; all but the hold-outs plain 84.3 → 84.7%; Tangtang plain 74.6 → 76.2%, mismatch 6.2 → 5.4%,
mean |own error| 4.6 → 4.5%, own one-sided 3.9 → 3.6%; Kay plain 83.2 → 87.2%, Liino 81.9 → 83.4%, Perlica 87.1 →
88.7%, Wulfgard 89.1 → 90.5%, Endministrator 89.3 → 90.3%. team-ab: every team's own fight unchanged. smoke: 729 of
730 passed, the one failure tangtang-whirlpools' example snapshot (total 712,772 → 712,361: its stare no longer
holds the enemy's debuffs), regenerated by snapshots:update.

**Decisions:** the mechanism stays general and tested though Tangtang's default doesn't freeze: `dive` is the data,
and in-game test 37's Run B decides between them. Si's freeze kept: without it 9 development logs get better (b6aa,
its old evidence, among them) but the hold-out's |damage error| 7.0 → 7.4% and 7b54, 1b17 worse
(docs/tried/2026-12-02-si-immobilization-holds-nothing.diff); what a freeze holds wants re-reading per log.

**Dead ends:** a measure `--split commits` without `--base` pinned its base to HEAD and compared HEAD with itself
(nothing to split); the first variant run's second patch failed on the half-edited tree's kit (an action `note` the
kit schema refuses).

## 2026-12-02: Round 32, Kay: a bash with no enemy there, a battle skill placed by its Stagger, touch salvages from the log

**Goal:** accuracy round 32's Kay lead (9 fights, plain 83.2%, own one-sided 6.4%): her touch salvages (G1), 543f's
22.53 s bash and 19.40 s combo, af7c's missing Nature stack, Sweet Deal's counts. Base main 94e5426, beside the stages
and controls agents.

**Ranked:** `zmdlogs totals` puts most of her error in 543f (matched −2.6, replay-only +7.0, log-only −3.8 points of
the fight) and 2495 (replay-only +3.1: a Nature burst at 58.17 s). `groups --runs`' top run (9c13 62.88 s, 41.8%) is a
capped killing blow (uncapped +7.6%; friction report point 1).

**Found:**
- **543f's 22.53 s bash had no enemy to hit.** Its leap hit and three salvages are logged (22.62–23.13 s), then no
  hit of anyone 23.19–28.04 s; the 30.02 s bash's 60954, its Corrosion (56329) and Combustion ticks need the three
  naives, so the frame-48 bash took none (no target: the sequence's InterruptAction has no `alwaysNext`, or the cast
  was cut; the replay's result is the same). The replay kept the tail (TAILKEPT `no-enemy`); cut at its last logged
  landing it lost the salvages too, hence round 31's "140 hits move".
- **af7c's Nature stack before Arcane's 4.28 s battle skill** is Kay's first bash: logged at 1.72 s with Stagger 10 and
  ×4 the leap's value, placed on the leap's slot, so her 2.73 s combo cut it with its Nature Infliction. Kay's forced
  burst leaving a stack is ruled out (2495: no burst from her 54.70 s bash after the 53.41 s forced burst).
- **Touch salvages:** the thrown weapon's aura skill (combo_skill_weapon_leave_abilityrange) gives, on the controlled
  operator, a weapon, a naive and an Arsenal layer, no SP. 2495's touch at 9.95 s is also what lets its 27.48 s combo
  have a weapon.
- **Sweet Deal's counts:** the damage implies the cap (ATK: listed 4, implied 3 on 357 of 392 hits; Arts DMG implied 1
  on 368 of 432 at one listed instance); the log lists expired or duplicate instances; the log reading already caps.
- **543f 19.40 s COOLDOWN:** unchanged, no new evidence. 9c13's ×1.10 on Kay's ultimate is Tangtang's weaker spout
  Susceptibility (the controls lead).

**Done:** replayrun.ts tailCuts cuts a tail with no logged hit of anyone within 1.5 s after its first landing the frame
before that landing (not undone by `needed`: NO_ENEMY_NEEDED; the guard `no-enemy` is gone); logcasts.ts: a new cast's
first landing with the log's Stagger takes the first slot that deals Stagger, when no other landing of its key follows
within the skill's action (a first version without that moved Si's combo in 9a80); Kay's kit trigger `touch_salvage`
on the aura skill's hit, which no cast lands, and choices.ts loggedPickups / loggedPickupEvents firing it where an
Arsenal layer starts with no battle skill of hers within 1.5 s (2495 9.95 s; 2ca3 37.69, 50.09 s). Tests:
tests/kit-kay-log.test.ts (split from kit-kay.test.ts), tail-cuts' guard list.

**Measured:** the no-enemy cut (`measure --base 94e5426 --split commits`): development plain 83.9 → 84.3%, mean
|damage error| 1.4 → 1.5%; hold-out plain 73.3 → 74.5%, mismatch 11.4 → 10.3%, |damage error| 7.0 → 6.8%; 543f plain
167 → 249, mismatch 17 → 6, 0 → −5.2% (offset undone: the tail's replay-only reaction and ticks had offset the Nature
chain's log-only bursts), 04d4 −0.3 → −1.3% (offset undone). The Stagger rule, restricted (`--base 43dba74 --split
files`): af7c plain 354 → 396, −2.2 → −0.6%, one hold-out better, d572 plain 1058 → 1056. The touch salvages (`--base
e51bdf4`): 2495 plain 140 → 329, −4.2 → −3.7%; 2ca3 plain 115 → 179, mismatch 5 → 0, +3.1 → +3.3% (per hit closer,
6.80 → 6.04%); a hold-out plain +153, fallback −163.

**Scoreboard** (snapshots:update at the final code): development plain 83.9 → 85.3%, matched 93.5 → 93.8%, mismatch
3.9 → 3.8%, mean |damage error| 1.4 → 1.5%, within 5% 49 → 48 (543f), as other kit hit 69 → 70; hold-out plain 73.3 →
76.0%, matched 85.7 → 87.0%, mismatch 11.4 → 10.2%, |damage error| 7.0 → 6.8%; all but the hold-outs plain 84.3 →
85.3%, matched 94.1 → 94.4%, |damage error| 1.5 → 1.6%. Kay plain 83.2 → 86.8%, mismatch 4.5 → 4.0%, own matched 2.4
→ 0.8%, own one-sided 6.4 → 2.5%, mean |own error| 2.0 → 2.4% (543f); Tangtang plain 74.6 → 81.2%, Arcane 85.2 →
87.2%, Typhoeus 81.5 → 83.8%. After merging main at 53d2f28 (the stages and controls branches), against main:
development plain 84.4 → 85.9%, matched 93.7 → 94.0%, mismatch 3.8 → 3.7%, mean |damage error| 1.4 → 1.4%, within 5%
49 → 48; hold-out as above; Kay plain 87.2 → 90.8%, mismatch 2.8 → 2.3%, own matched 2.0 → 0.4%, own one-sided 6.5
→ 2.5%, mean |own error| 2.1 → 2.6% (543f). team-ab: every team's own fight unchanged; smoke passed.

**Decisions:** the no-enemy cut isn't undone by `needed` (docs/tried/2026-12-02-no-enemy-needed.diff: only 543f moves,
back to plain 167): a tail with no enemy landed nothing, so the landing its cut loses (Arcane's 35.46 s burst) is
another error, the Nature stack her 32.18 s WILL touch would give under another element reading (test 33). The touch
is a log-driven pickup only; a simulation has none (the owner's notes: weapons picked up when not using the battle
skill, after three combos: a reading would need a rule for when).

**Dead ends / problems:** the first Stagger placement rule (Si's combo, 9a80 plain 294 → 282, 7b54, d572 and a
hold-out worse); measures queued 7–25 min each behind the other agents'.

## 2026-12-02: Round 32 (stages): Hard 11's phase ends at the break, Hard 33's shield SP

**Goal:** two stage mechanics the replay got wrong (round 32's stages agent, base 94e5426): Hard 11's ×0.1 phase
taking the breaking hit at ×1 (8bca's Liino bomb, 11.4 of Liino's 17.4 points of mean own error), and Hard 33's
shield break SP the replay never made.

**Found (the data):**
- Hard 11's boss (eny_0090_wgabyss_hdg011) is born with buff_eny_0091_wgshoal_hdg010, whose abilityEvent 21 finishes
  buff_eny_0090_wgabyss_State_Cold_hdg010 and whose 22 creates State_Normal. 21 is the Stagger break, 22 its recovery
  (21 ends buff_common_armor_elite; Tower 22's Inklion passive hides on 21 and shows on 22). State_Cold_hdg010's
  DamageTakenScalar attributes (4, 5, 6, 7, 48) are ×0.1 in formulaItem 8 (Multiply): the logs' ×0.1 on every
  element (not Ether, 60); it also has PoiseDamageTakenScalar +0.5, and the born buff PoiseRecTimeScalar +0.8 (the
  Stagger 10 → 18 s). Its start is the boss's skill (SkillData eny_0090_wgabyss_*, not fetched).
- Every Hard 11 log's breaking hit (its first bar-0 hit) reads ×0.1 (8bca 69.84 s Liino 4,425 for 44,248; c627
  59.23 s Arcane's seal 706 for 7,058; c6d8 75.59 s), the other hits of that ms ×1.3 (the Stagger's, before the log
  lists it) or ×1, so the break ends the phase after its own hit. The other stage windows (8915, 94e2, f4d7) don't
  end at a bar-0 hit.
- Hard 33: buff_common_enemy_numshield_zero (a number shield's count at 0) gives the team 20 natural SP
  (ObtainCostAction, atbGainMethod 0, targetSource 5); its `_first` variant (the stage's own unshielding) gives none.
  The slug's own shield files (buff_eny_0129_slwood_numshield*) aren't fetched.

**Done:**
- packages/data stageRules.ts `loadBreakPhases` (EnemyData.breakPhases) and `loadNumberShieldSp`
  (EnemyData.numberShield); gameData.ts applies the Hard 11 born buff's attribute scales as Tower 24's.
- A stageFactors entry names its phase (`endsAtBreak`): `to` is the log's break, and a logged hit there listing a
  Stagger bar is still inside (packages/logs stage.ts `stageFactorAt`, now the one window test of enginecheck.ts,
  logcheck.ts, statuspairs.ts, views.ts, burstsview.ts). 8bca, c627, c6d8 name it (c6d8's `to` 75592 → 75591).
  tests/stage-factors.test.ts checks the factor against the data and `to` against the log.
- targets.ts `shieldBreaks`: a target's first logged hit while another the log has hit is alive (to its kill, or its
  last hit with none) is a shield the hits broke; the per-target replay grants the 20 SP there (replaysteps.ts
  `shieldSpEvent`, replayrun.ts). tests/shield-sp.test.ts.
- `gamedata enemy` prints a break phase and a number shield; in-game test 119 (which unshielding gives the SP).

**Measured:** the phase (measure --base 94e5426): 8bca better (plain 468 → 469, mismatch 19 → 18, damage 2.8 → 1.2%),
c627 mixed (plain 448 → 449, mismatch 2 → 1, damage −0.9 → −1.2%: the 7,058 offset its deficit; per-hit |error| 1.94
→ 1.76%), hold-outs unchanged. The shield SP and the Stagger scale (--base d6a4f2f --split commits): no verdict moved;
the several-targets SP short 215 → 139 SP (6339 28 → 0, 7b54 18 → 0, f574 30 → 0); the Stagger scale moved nothing
(the replay holds the log's Stagger).

**Scoreboard** (snapshots:update from the final measure): development 1 better (8bca: plain 468 → 469, mismatch 19 →
18, damage 2.8 → 1.2%), 1 mixed (c627: plain 448 → 449, mismatch 2 → 1, damage −0.9 → −1.2%), groups unchanged
(plain 83.9%, mismatch 3.9%, mean |damage error| 1.4%; |matched| 1.39 → 1.37%); hold-outs unchanged. By operator,
Liino's mean |damage error| 16.3 → 9.3% (8bca's share 11.3 → 4.3; her 8bca own error +316.2 → +119.1%).

**Decisions:** the phase's end from the data, its start from the log (no file says when the boss enters it); the
break located by the log's bars, which the replay follows, rather than the replay's own Stagger window (it starts
after the break's 14-frame hold). The shield SP from the per-target assignment, a lower bound in shields (one broken
and restored before any logged hit isn't seen; 7b54's seven may count one the stage made: its first slug's death is
unlogged); not a registered reading: the data's grant is certain, and over-granted SP changes no logged damage.

**Dead ends / problems:** the boss's other buffs (State_Normal / _Weak, skill01_01–03, skill03_coldfire) carry no
damage-taken attribute: the Hard 11 bumps (c627 ×1.14 / ×1.39, c6d8 ×1.09) aren't theirs. Each measure queued 18 min
behind the other agents' runs. For the lead: tables.json globs Json/SkillData/eny_0090_wgabyss_* (the phase's start)
and Json/BuffData/buff_eny_0129_slwood_* (the slug's shield).

## 2026-12-02: Improvement round 30: the join stage's refusals, a reading's variant on the logs that read it, a view's own help

**Goal:** friction round 30 over the four open reports (round 29's own, round 31's Arcane, Liino and Tangtang / Last
Rite / Kay) and round 29's backlog, on main at 42654f4, every file free, no network.

**Done** (summary: docs/friction-done/2026-12-02-round-30.md):
- Records the views print: why a landing opened a cast instead of joining its key's running cast (LoggedCast.notJoined,
  `casts --choices`), where the replay's control comes from (`replay`'s header; `screen`'s control check), a LAND
  line's other crit reading in a crit-unknown log, an EVENT line paired with its own skip (ReplayedCast.event),
  `--against-starts`' refreshes the log kept or not, `--windows`' logged press and the hits at its ms.
- Measure: a `--variant` of readings alone replays only the logs whose plain run read one of them (the worker traces
  each run's reads, MeasureAnswer.read); the answer cache keyed by scripts/measure-format.ts ANSWER_FORMAT, not the
  worker's text.
- The CLI: `efsim zmdlogs <view> --help` prints that view's usage blocks, an unknown option's refusal names the
  nearest ones, the unread warning names the views that take it; `holds` a module with `--against <id>=<r>`.
- scripts/kit-appliers.ts (in lint:changed), `runstate --rerun`, `friction.ts outcomes --commits`.

**Decisions:** the reading reach is automatic (no flag): it is exact, not a guess, as long as every reader goes through
readingOf, which tests/assumption-readers.test.ts holds, and a test runs 6339 under an unread reading and gets the same
entry. The answer format is bumped by hand, with a test pinning the worker's text that names the choice; the per-extra
lazy fill wasn't built (an extra needs the replay, the costly part). The control's fallback and the crit reading are
words on existing lines, not new records the check reads. The backlog's carrier at import is parked (its re-import may
move verdicts: an accuracy round's).

**Checked:** see the summary's "How behaviour was checked" (identity against 42654f4, snapshots:update, premerge).

**Dead ends / problems:** three quoted commands had moved since their reports (round 31's own fixes); the structural
causes were built anyway and their outcomes say what the base printed. `friction.ts outcomes --commits` also matched
the convention's own example in its commit message (two outcomes corrected by hand).

## 2026-12-02: Round 31, Arcane: test 33's readings measured, 2495's burst, the INT weapon buffs that run once

**Goal:** accuracy round 31's Arcane lead (56 fights, plain 85.2%, mismatch 3.2%, own one-sided 7.3%): test 33's
"first opener" reading, 2495's statuses at 45–53 s, her one-sided landings ranked. Base main 63aa0c0, beside the
Liino and the Tangtang / Last Rite agents.

**Found:**
- **Test 33: `first` ruled out, `press` fits all but one touch.** `first` (the window's first opener, a reaction's
  applied element) fixed e30b (−9.3 → −0.6%) but broke c627 (plain 451 → 265, −1.0 → −10.4%) and 489c: windows refreshed
  by a later Cryst whose touch gave Cryst. 9a80 explained `applied`'s failure: its Corrosions land after her press and
  counted through windowSourceAt's "since the cast began" branch. `press` (the latest event before the press, a
  reaction's applied element, nothing after the press where a window was open) fits 9a80, fc63, e30b's second touch,
  2495, c627 and 489c; e30b's first touch is against it because its Corrosion is at the logged press's ms and before
  the replay's placed cast (0.14 s later).
- **2495 45–53 s:** the 48.83 s Nature burst is her 44.07 s array's, held past Liino's 46.17 s ultimate stop (the game
  took 1.30 s of world time, the replay 0.82 s, across three combo slow-downs): no Nature before her 46.01 s touch,
  no Tower 24 conversion needed (none can happen there: no Vulnerable consumed). The 52.07 s Corrosion needs the touch's
  Cryst (the 45.47 s Solidification, `press`), and Hot Work's Nature DMG on 27 hits follows from it.
- **Solemn Phalanx's INT buffs run once** in 00ae, a7a7 and d7fb (each from its first firing for its 20 s, never
  refreshed though the triggers keep firing), refreshed in af7c and 8915; the listener's maxTriggerCnt 1 and its
  re-creation on abilityEvent 155 (unread) are the candidate. In-game test 118.
- Ranked (open-problems "Arcane's remaining error"): beside those, bursts at one ms in another order (00ae 65.83 s),
  Kay's missing Combustion (543f), a Nature stack before af7c's 4.28 s battle skill, her INT lasers (unchanged).

**Done:** engine assumption `window-reaction` reading `press` (landing.ts windowSourceAt; actions.ts windowSourceOf
gives a reaction's applied element under every reading but `consumed`), its evidence in docs/design/assumptions.md, a
test (tests/buffreplay-fixtures.test.ts: 2495's 52.07 s Corrosion and 9a80's Cryst under `press`); in-game test 118;
test 33's text; scripts/probes/arcane/listed-runs.ts.

**Measured** (measure --base 63aa0c0 --variant): `press` development plain 83.6 → 83.5%, mismatch 3.9 → 3.6%, mean
|damage error| 1.5 → 1.7% (2495 −4.2 → −2.8%, fc63 mismatch 179 → 94, e30b −9.3 → −19.6%); hold-out 1 better, 2 mixed
(plain −77), plain 73.3 → 72.5%, |damage error| 7.0 → 6.9%. `applied`: as round 30 (e30b −19.6%, 9a80 worse, a hold-out
plain −316). `first`: above. `burst-stops` `every` (her own combo slow-down holds her bursts): 2495 −4.2 → −3.1%, e82d
plain 22 → 21, one hold-out better by totals.

**Decisions:** no reading becomes the default: `press` explains the most touches, but e30b's first touch and two
hold-outs say the placed cast's moment isn't the game's press where they tie (one ms); the default replays as at the
base (identity at the final commit). `first`, `every` dropped to docs/tried/. Test 33 stays ready (its simpler case,
consumed or applied after a reaction, now decides). The INT weapon lead isn't built: a once-per-fight rule fits three
logs and breaks two, and what re-arms the listener no file says.

**Scoreboard** (snapshots:update at the final code): every group unchanged, "No log's verdicts moved" (the default
readings replay as at the base; no snapshot file changed).

**Dead ends / problems:** the first measure queued behind other worktrees' runs for 20–40 min each; `zmdlogs
replay --against-starts` shows only a buff's distinct since values, so a refresh the game skipped hides there (the
listing's last hit, `--kit-buff … --against-lanes`, showed it).

## 2026-12-02: Round 31: Liino's own damage error ranked; her finale inside Cosmovoice, a beat flushed with her ultimate, a volley cut at the stance's end

**Goal:** accuracy round 31's Liino lead (base 63aa0c0): rank her own damage error (docs/accuracy.md "By operator":
28 fights, mean 17.4%, the largest of any operator, one-sided 16.3%) by fight and cause and fix what has a mechanism.

**Ranked** (docs/open-problems.md "Liino's own damage error", round 31): 8bca's +318.7% is 11.4 of the 17.4 points,
and its matched part is one hit, her bomb at Hard 11's break taken ×1 where the log has ×0.1 (the stages question:
the phase ending at the replay's own break, noted for the lead). The rest is one-sided: replay-only beats (+206
points summed over the fights: the reach, follower-reach), the opening (her stance pressed before the fight's first
logged hit: projectiles +69, the first volley; 5 of 12 such volley ticks landed against 110 of 120 after it),
log-only twins of the song's and the timer's clocks. Her matched parts are within ±1.5% but where teammates' kits
are off (9c13, 2495: Tangtang's spout susceptibility, Sweet Deal's layers).

**Fixed:**
- castassembly.ts withLoggedCasts (a may-touch file, one function): a hitless event of a ticked skill at the very ms
  of its operator's ultimate event logged at that ultimate's stop's end starts a frame before the placed ultimate
  (the log flushed both there): af7c 49.16 s's Vocalist beat was made as a battle-skill press after the ultimate
  had ended the stance (six projectiles and a volley the log never shows; 4bfc 55.27 s read the same way now).
- Her finale lands inside Cosmovoice: the stance's aura is the ultimate's clip 77–527, the finale launched at 508.
  Every logged finale lists it (9 in 8 logs, scripts/probes/liino/finale-cosmovoice.ts); where the replay's own
  clock had ended it (2de9, 9090, 9c6e, 2ca3: ×1.37–1.66 low) the landing gives kit buff cosmovoice_at_finale (the
  same ATK and Amp, 5 frames, no game buff, no category). Two dead ends on the way, both caught only by a full
  measure: re-applying cosmovoice_amp / _atk themselves made the ultimate a hit applying
  buff_chr_0035_liino_atkup (castsBeforeLogByNeeds lost af7b's pre-fight stance, 596 → 239 plain; the short
  instances became hold clocks, 4d60 986 → 560), and an amp-category buff fired her usp02 set's team DMG again
  (9090, 115 hits).
- A volley still to launch ends with her Vocalist Stance (its launchers are child buffs of the volley timer, which
  ends with the stance's action; 4d60 154.13 s, its tick 24 frames before her ultimate).

**Measured** (against 63aa0c0, the final code): development 4 better (2ca3 3.3 → 3.1%, 2de9 plain 492 → 494, 8bca
2.9 → 2.8%, 9090 plain 1041 → 1042), 2 worse (af7c −1.8 → −2.2%: an offset undone, its replay-only projectiles
had covered a log-only burst; 4360 0.0 → −0.1%), several targets 9c6e plain 312 → 314, hold-outs 1 better, none
worse. team-ab: typhoeus-arcane-liino-perlica −0.01% (full), −0.00% (zero). Smoke passed. The scoreboard (snapshots:update
at the merge with main d90cc3a): Liino's mean |own damage error| 17.4 → 16.4%, median 3.0 → 2.8%, weighted by
share 9.0 → 8.2%, without stage fights 6.2 → 5.2%, own one-sided 16.3 → 15.5%, plain 81.7 → 81.9%; several targets
plain 77.1 → 77.3%, |damage error| 4.4 → 4.3%; the other groups unchanged.

**Held back for the lead** (enginecheck.ts and the readings' registry were not this agent's files):
docs/tried/2026-12-02-follower-landings-from-log.diff (a replay-only landing of a followsControlled hit left out
of the totals, the log deciding its reach: development 9 better, 2 worse by offsets, mean 1.5 → 1.4%, hold-outs one
each way; it fits the log by construction) and docs/tried/2026-11-27-opening-away.diff re-measured (now 7b54
2.7 → −15.3%: stays held back).
