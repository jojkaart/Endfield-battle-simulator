# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 242 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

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

## 2026-12-02: Round 31, Tangtang, Last Rite and Kay: control from a Mirage, stares on the world's clock, the early wave out of the realignment

**Goal:** accuracy round 31's lead "what round 30 left on Tangtang, Last Rite and Kay": 94e2's Last Rite (her Mirage
never fired), Tangtang's one-sided error by fight and cause, Kay's 2495 values. Base main 63aa0c0, beside the Liino and
Arcane agents.

**Found:**
- **94e2's Mirage: control, not her kit.** 94e2 is the only development log with no hit carrying Stagger (Ruan Yi's
  guard), so the replay made every basic cast's operator controlled, and all four operators attack on their own: Si
  was "controlled" at Arcane's 23.73 s attack 5, and the Mirage (`by: controlled`, on a Final Strike) never fired. The
  log's Mirage at 24.05 s is `_phantom` (another holder's, frame 9): Arcane's attack 5 was the controlled Final Strike.
  With it the Mirage lands, its Cryo makes the combo's 4 stacks (talent1_vul 0.16, the log's), and her set's and
  weapon's Cryo buffs come: Last Rite 30 of 30 matched.
- **Tangtang's one-sided error, ranked** (the snapshots' `share own one-sided`): 9c13 26%, c703 14%, 94e2 10%, 7910
  4.5%, 2495 3.3%. 9c13's and c703's were placement: the early rogue wave (×17.5 a stare) joined her ultimate's cast and
  the realignment by value took it for the plain wave's slot, putting the ultimate 2.2 s (9c13) and 3 s (c703 128.20 s)
  before its press, its stares replay-only; and the stares themselves are held by her own stop (the entity spawns at
  frame 76 inside the 82-frame stop: in six logs the first stare is logged at the stop's end, the second 0.41–0.58 s
  later; scripts/probes/tangtang/stare-spacing.ts); and 9c13's battle skill's twelfth spout tick, across that stop,
  opened a new battle skill that used up her Whirlpool (Riot Bringer spouts came as one, not two).
- **2495's spout Susceptibility listing:** each Waterspout tick creates it while its cast has none on the target
  (limitSkillCastId), so the weaker instance comes right after the stronger ends (9c13 45.65 s, 2495 50.31 s, c703
  89.33 s); the replay's stronger instances run 4–12 s long because her stare's freeze holds them its 4 s where a dive
  ended it after 1.1–1.4 s (`--trace-buff`: +120 frames at the stare). Ending a control early needs an engine action
  (not this round's files): docs/open-problems.md "Tangtang, Last Rite and Kay: what round 31 left".
- **Kay's 2495 values:** her Bottomless Arsenal layer from a touch salvage at 9.95 s (G1; three such in her nine logs:
  scripts/probes/kay/touch-salvages.ts) on every teammate to 42 s; Sweet Deal's listing fits the replay more often
  than the log (twin lanes); her 58.17 s burst is the Stages question's Nature chain.

**Done:** castassembly.ts controlSwaps: in a log where no hit with Stagger names anyone, a logged landing of a kit
trigger only the controlled operator's Final Strike fires names the Final Strike nearest its firing (four frames)
controlled (`zmdlogs control` says which). logcasts.ts realignByValue leaves out the logged hits valuefirings.ts
triggerValueHits takes for a decorated-hit trigger's (logged dive or not); ownStopLoggedFrame logs a world-clock entity
hit launched inside its cast's stop after the stop's end; placeWith's toCome counts an entity landing's own operator's
ultimate stop. Tangtang's kit: stares and plain wave `world` (from their launch), every spout tick tries the
Susceptibility (moves nothing until the freeze ends early). Tests: control-path-and-crits (94e2's Mirage),
value-firings (9c13's and c703's ultimates at their presses, 9c13's last tick its battle skill's).

**Measured** (`measure --base 63aa0c0 --split commits`, at 2bde1af): development plain 83.6 → 83.9%, mean |damage
error| 1.5 → 1.4%, as other kit hit 85 → 69; hold-out unchanged; 94e2 −6.0 → +1.7% (plain 300 → 349, mismatch 1 → 0);
9c13 plain 388 → 404, mismatch 14 → 10, +0.1 → −1.5% (offset undone: its replay-only stares and spouts had offset
Liino's −4.1% and Kay's −1.9% matched); c703 plain 683 → 697, −0.6 → −1.1%; 7910 +1.7 → +2.0% (the stares: Tangtang
+4.6 → +3.8%, Ardelia's matched +1.2 points through Arcane's t1_susceptibility at 65.23 s); 2495, c627 mixed by one or
two hits. The scoreboard (snapshots:update at c837cd0, the same verdicts): development plain 83.6 → 83.9%, matched
93.4 → 93.5%, mean |damage error| 1.5 → 1.4%, within 5% 48 → 49, as other kit hit 85 → 69, |matched| 1.6 → 1.4%;
all but the hold-outs plain 84.1 → 84.3%, mean |damage error| 1.6 → 1.5%; Last Rite plain 67.2 → 71.5%, mean |own
error| 4.2 → 1.4%, own matched 2.9 → 1.1%, own one-sided 2.4 → 1.4%; Tangtang plain 72.4 → 74.6%, as other kit hit
14 → 0, mean |own error| 6.3 → 4.6%, own one-sided 8.6 → 3.9%; Kay unchanged but own matched 2.8 → 2.4%. team-ab:
every team's own fight unchanged; smoke passed.

**Decisions:** the trigger evidence first ran beside the Stagger evidence: Arcane's Gloompurger lasers (held by stops,
off their firing's frame) and teammates' own Final Strikes named Kay, Ardelia and Arcane against it (2ca3, 5082, 9090,
f4d7, f978 worse), so it applies only where no Stagger hit names anyone. Kay's touch salvages stay unmodelled: a
log-driven salvage needs an event step for her salvage trigger alone (open-problems).

**Dead ends:** the spout ticks' Susceptibility alone moves no log (the freeze keeps the stronger instance past the
spouts). 543f's 22.53 s bash cut would give the 30.02 s bash its naives but moves 140 hits.

## 2026-12-02: Improvement round 29: commit-hunks checked, the holds in the measure, shared data

**Goal:** improvement round 29 over four friction reports (round 28's own, the round-30 stages, own-buff holds and
team-buffs reports) and round 28's backlog, plus the lead's theme of a fetch breaking every worktree's skillTypes
test; base main 6662aa0, no network. Summary: docs/friction-done/2026-12-02-round-29.md; the new backlog:
docs/friction/2026-12-02-backlog-after-round-29.md.

**Done:**
- `scripts/commit-hunks.ts` applies the chosen hunks itself by the index's line numbers (git apply --unidiff-zero
  had placed an insertion by its working-tree line, outside its loop, when an import hunk above it stayed behind:
  reproduced at the base), checks that all hunks rebuild the working file and typechecks the staged file (about a
  second) before staging.
- measure: per variant (or against --base) the logs whose hidden holds were placed again, with the run's dropped
  bounds (the worker's HoldsSig); a snapshot run says when the tree moved on since queued; a variant run its replays
  and minutes. `zmdlogs clock --kit-buff … --by-damage` reads an unlisted buff's end from its holder's damage.
- The skillTypes test reads only the files this checkout's tables.json covers; fetch-data prints the node types a
  new glob brings (`--types`). `data-ls --show --local` never fetches.
- Views: both counts of a difference, the record's `bound:` word in `holds --why`, "or a new cast" in `away --casts`,
  a stage's candidate buffs by their blackboard keys, `gamedata stages --params`, `lead-files --split`'s unheld
  replay and placement files; the lock's history splits waits by what ran (`--by-kind`); snapshotCommit says when it
  took a dirty tree.

**Decisions:** the lock's history needed no new record: each run's start and length already give what ran during a
wait. The skillTypes fix is in the test (the files the loader can read) rather than in fetch-data alone, so a fetch
in the main checkout breaks no worktree; fetch-data's line is for the lead's commit. `--requeue-if-stale` wasn't
built: `--live` keeps the queue's place and reads the tree at the start. The holds signature lives in the measure
worker, so every cached answer is recomputed once after the merge.

**Already so at the base (README step 2):** `hits --json` writes only JSON to stdout; `holds --why <regex>` and
`clocks --around break` in the usage; `--plain-from … --trust-plain` across a code change.

**Carried:** the older zmdlogs views into modules, new globs for a held version (the network), a buff's carrier at
import (a re-import), and `zmdlogs holds --against` (the holds under two readings). Parked: the profile list reader.

## 2026-12-01: Rossi's combo crit buff: her own slow-down doesn't hold what she creates in it; 8056 no pause

**Goal** (accuracy round 30, "which holds stretch an operator's own buff"): 802e's Rossi −13.0% (open-problems "The 1.7
log refresh" item 7): her combo crit buff (buff_chr_0028_wulfa_combo_criticalrate, never listed) ran out 50 ms before
her ultimate's slash2 at 59.02 s, and across the logs the replay's end of it was late in some windows and early in
others. Second: whether 8056's 62–68 s is a whole-game pause like 2ca3's.

**Done.** Each window's end read from her crit hits' damage (×(C ± 0.5) / C: the buff's Crit DMG one way or the
other), 32 windows in 13 logs, against rules of what holds it (scripts/probes/rossi/combo-crit-holds.ts). With every
stop holding it (the engine), 6 windows end before the replay's expiry with no hidden hold at all; without the rest of
her combo's own slow-down, which it is created inside at frame 0 (13 frames, 0.43 s), none does (8f32 85.30 s, off by
8 s, is a refresh the replay makes); her ultimate's time stop does hold it. Engine assumption `own-slowdown`, default
`created` (timeline/clock.ts spareOf; actions.ts addBuff passes heldFromNow the buff's owner): a self buff created
inside its caster's own slow-down isn't held by its rest. Checked against the listed buffs
(scripts/probes/buffs/own-slowdowns.ts, 1,751 runs): they barely tell the readings apart (the hidden holds absorb
0.4 s), but the hold placement over the 85 development logs agrees a little better under `created` (355 bounds dropped
against 357) and worse under `spares` (359, 23 s more hold). Measured against `holds`: 802e −10.0 → −0.1%, hold-outs
mismatch 11.9 → 11.4%, mean |damage error| 7.4 → 7.0%; development plain 83.2 → 83.1% (c703, 9555: a hold unit placed
elsewhere). The scoreboard (snapshots:update): development plain 83.2 → 83.1%, mismatch 4.1%, mean |damage error|
1.8 → 1.7% (3 better, 11 worse, 2 mixed: 802e −10.0 → −0.1%; c703 661 → 642, c627 432 → 426 plain); hold-outs plain
73.3 → 73.5%, mismatch 11.9 → 11.4%, mean |damage error| 7.4 → 7.0% (1 better, 2 worse); earlier pending 86.5 →
86.3% (9555 273 → 252). Simulations: team-ab against 13c7fd2, every team's fight the same.

**Decided:** `created`, not `spares` (her own slow-downs holding none of her buffs: the listed own buffs then ask 0.5 s
more hold each and the extra holds moved other clocks: c703's Combustion ticks late, 00ae's Gilberta Susceptibility at
another Vulnerable count, development plain 83.2 → 82.7%), and not a weaker world hold for Rossi's combo (the enemy's
ticks across her combos run late, not early). Dropped and kept in docs/tried: the unlisted buff's damage read as a clock
of the hidden holds (`damage-clocks`, no log better, 9d9b −13 plain).

**8056:** no pause. The two stretched pairs are basic-attack pairings: one pause can't hold Si's hit due at 62.85 s
while Laevatain hits at 63.76 / 63.96 s, and the later reading puts other hits inside the pause; as new casts every
pair fits its kit's frames. `away --all --casts` shows no other several-operator stretch (docs/open-problems.md "Away
stretches").

**Left:** the early windows ask more hidden hold than the placement's least total gives (802e 4.33 s, 9a80 6.83 s), and
why the listed own buffs created inside a combo don't show the same 0.4 s plainly (brackets as wide as the effect).
