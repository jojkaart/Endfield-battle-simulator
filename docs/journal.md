# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 237 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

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
