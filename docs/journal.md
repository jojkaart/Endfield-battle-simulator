# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 240 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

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
87.2%, Typhoeus 81.5 → 83.8%. team-ab: every team's own fight unchanged; smoke passed.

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

**After merging main** (the Stages and Holds rounds; snapshots:update against main's snapshots): development plain
83.1 → 83.6%, mismatch 4.1 → 3.9%, mean |damage error| 1.6 → 1.5%, within 5% 47 → 48, as other kit hit 200 → 85;
hold-out plain 73.5 → 73.3%, matched 85.7%, mismatch 11.4%, mean |damage error| 7.0% (unchanged but plain); all but
the hold-outs plain 83.8 → 84.1%, mean |damage error| 1.7 → 1.6%; Tangtang plain 65.4 → 72.4%, as other kit hit 129 →
14; 2495 −6.0 → −4.2%, c627 −4.7 → −1.0%, c703 plain 642 → 683.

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
