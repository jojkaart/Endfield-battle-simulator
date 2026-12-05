# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 301 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

## 2026-12-05: Round 50 Typhoeus's Signs: max_signs undone, no Sign source before seven presses

Goal: in-game test 124, answered by the owner (2026-12-05): "Typhoeus is the DPS for the main team I currently
play, so I can say that her combo never comes up unless something happens that'd trigger an extra sign, even if she
was already at full signs." (How combos show: no button to watch; an on-screen icon per available combo, the single
shared combo key triggering them in the order they became available.) Undo round 49's `max_signs` and find what added
the Sign before each press the ordinary window leaves shut.

Done:

- **max_signs undone** (round 49's kit buff, its triggers' buff actions, max_signs_spent, openCombo's `whileBuff`):
  each Sign added at 8 opens the ordinary window again (arrow_energy makes the 0.2 s combo_trigger_combo then, at 8
  too). Round 49's combo-window-press `kept` and combo-window-cooldown stay. tests/buffreplay-typhoeus.test.ts pins
  the owner's rule on 1d91 (8.6 s open; 28.7 and 70.2 s shut). Test 124 closed in docs/in-game-tests.md.
- **The Sign sources, from the data:** `gamedata who` on her Sign buffers: only her floating shots' Nature
  consumption (floating_attack1/5_01_projhit, buffer_2), any Nature burst on the enemy (the talent's listener,
  buffer_1/3) and the fight start; no teammate's file, not her grounded chain, battle-skill volley or Final Strike.
  The export never lists her Signs (no arrow_energy key in any fixture): "the last Sign at 8" is the replay's.
- **Per press** (her 10 shut ones now; 1 at the base): seven with **no source** in the 6 s before, in the log or the
  replay: 1d91 28.57 and 70.29 s, af7c 50.30 s, fc63 35.24, 55.10 and 78.68 s (her grounded basic chain, 8–20 s after
  the replay's last Sign; five 0.3–1.3 s after its Final Strike, which opens Perlica's and Ardelia's combos) and 9c6e
  26.17 s (the enemy back after a 13 s away stretch, Ardelia's combo at the same ms, hers shut too). 9090 60.63 s: a
  source only if the enemy held Nature at her 57.62 s plain shot (the replay's last stack went at 48.73 s). 9c6e
  53.98 s: the source is there (her 5th shot's burst), the replay holds 7 Signs (two targets). 00ae 53.47 s: inside
  the window from 45.77 s, placed 1.49 s late after Arcane's ultimate. No kit change for any: those presses stay shut.
- Same-ms pairs (for the lead's order brief): 1d91 70.29 s (Ardelia, Typhoeus), fc63 35.24 s (Perlica, Typhoeus),
  9c6e 26.17 s (Ardelia, Typhoeus): the teammate first in the log's cast order each time; the teammate's window opened
  by Typhoeus's Final Strike (Ardelia's at 69.03 s, Perlica's refreshed at 34.30 s), hers shut in the replay.

Measured (against 180812b): no log's verdicts moved, no total, bias, SP or energy line; Time gates' shut combo
windows development 12 → 20 of 1202, hold-outs 10 of 566 (from 9), several targets 5 → 6 of 55: round 49's max_signs
move exactly back. Smoke passed (no example moved). team-ab (32 rules seeds) Typhoeus-Arcane-Liino-Perlica −0.05%
full energy (sd 2,106), +1.61% zero (sd 1,769), against round 49's +0.05% / −1.58%; Estella's team the same.

Decisions: no `ready` for her alone (it would open five of the six grounded presses, each 0.1–4.8 s after her
cooldown's end with a Sign at 8 inside it, but round 49 ruled it out for every other operator and the owner's answer
reads against it); no per-press fudge. Dead end: `zmdlogs raw` tried to fetch the uncached raw detail (a 504; the
round runs offline): friction report point 1.

## 2026-12-05: Round 49 held-back fixes: a finisher as control evidence, Rossi's perfect path after the ring

Goal: apply the round-49 statuses agent's two held-back diffs (its files weren't castassembly.ts or logcasts.ts),
measure each at the current code (main had since merged the missed-hits change, which moves fight totals), keep the
ones that still hold. Base 6b22adc.

Done:
- Both diffs refreshed on 6b22adc (`node scripts/tried.ts refresh`, clean) and measured in one run
  (`measure --variant-patch` ×2, scratch/measure/2026-12-05T20-35-17), each against the plain tree:
  - **A finisher shows its operator controlled** (castassembly.ts controlSwaps, controlledFromLog; buffreplay.ts and
    query.ts pass `data`; ControlEvidence.finisher, `zmdlogs control` prints "a finisher"): a finisher cast's
    (skillSpecification 8) first logged hit is control evidence, Staggered or not, as a basic hit with Stagger is.
    Development c627 plain 451 → 455 (−1.6 → −0.7%), earlier b6aa 264 → 268 (−1.7 → −1.4%), hold-outs 3 better, 0
    worse (plain +12, mismatch −8, fallback −4); bias unchanged. The moves are the cases it was built on (Arcane's
    Finisher-path lasers after Tangtang's and Si's finishers). Kept; tests/control-path-and-crits.test.ts pins c627
    61.56 s (Tangtang controlled, the four lasers land; fails before, verify-at).
  - **Rossi's sequence 2 not perfect before the ring** (logcasts.ts skipNeeds, read by jumpedFirst and
    pathAlternatives): the no-jump start of a conditional jump whose kit condition is `not buffActive B` is allowed
    only from the delay of the operator's own trigger giving B on the previous cast (qte_ring, combo_2 frame 52). A
    rule read from the kit, not a log's: cli-ab --placement moves 3 casts, all Rossi's combo_3 perfect → late, each a
    perfect start before its ring (4a64 57.55 s, 9a80 7.81 s, c7dd 40.04 s). Development 4a64 damage 1 → 0.5% (the
    65.55 s Susceptibility reads 3 Vulnerable stacks as listed), c7dd plain 407 → 408 (hidden holds placed again);
    hold-outs 1 better, 0 worse; development bias +0.01 → +0.00%. Kept; tests/logcasts-landings.test.ts pins 4a64
    57.55 s late and 9.90 s perfect (fails before).
- The adopted diffs deleted (docs/tried/README.md "Adopted later"); open-problems' paragraphs (round 31 Arcane item 6,
  the Avywenna item's 4a64 read) shrunk to a line naming this entry.
- Scoreboard (snapshots:update after merging main, combo-gates included): development plain 87.2 → 87.3%, mean
  |damage error| 0.9 → 0.8%, 3 better 0 worse; hold-outs plain 76.0 → 76.1%, matched 88.3 → 88.4%, mismatch 8.8 →
  8.7%, mean |damage error| 3.5% unchanged, 4 better 0 worse; earlier pending 1 better (b6aa); all but the hold-outs
  plain 87.5 → 87.6%.

Problems:
- `snapshots:update --from-measure` can't take a variant run's tree, so the kept variants cost a second full run
  (friction report point 1). tests/clockview.test.ts pins 9a80's combo_crit instance, which starts with the moved
  7.81 s cast (6.83 → 7.30 s): no verdict of 9a80 moved, so neither the related run nor snapshots:update's fixture
  tests named it, and the first premerge failed on it (point 3). logcasts-landings' d572 test timed out at 60 s
  under load again (45 s alone).

## 2026-12-05: Round 49: missed hits out of the fight totals

Goal: the owner's question (2026-12-05): "do we still count missed hits as errors? ... we should probably not count
as that. Unless there's a serious chance it hides real errors." A logged hit's verdict never counted a replay-only
landing; the fight totals (Mean |damage error|, Within 5%) did. Decide which whiffs can hide a real error, leave the
rest out of the totals, measure it.

Done:
- **Every development whiff row classified** (63 rows in 30 fights at 742795d, `zmdlogs totals --all --json`'s
  `own.verdict`; docs/open-problems.md "Missed hits"): 18 export gaps (Yvonne's ult_layers, Purrchena's
  ult_spell_vulnerable, Mi Fu's normalskill_3: listed in none of their fights), 12 twins (Li Zhiyan's combo booms in
  ten fights, Pogranichnik's Decisive Assault), 10 triggers', 2 of a press the log confirms nowhere (2ffa's
  Endministrator ultimates from buff_common_originum_frozen), 6 a match hides (9d9b's 9-Sunderblade final, c4f3's
  second battle-skill hit, 0c14's lift 0.1 s late, three c627 shots), 1 a roll (ad7f's Rare Fin slam), 14 plausible
  misses (13 Tangtang battle-skill shots, a channel whose logged casts have 1 to 5 shots; abfd's Yvonne combo
  explosion).
- **Two verdict fixes** (onesided.ts ownEffects): a buff the fight never lists is untestable (the export's gap, round
  33's lesson), and no bar step for a Stagger of unknown amount proves nothing (cb92's Si mark burst, 3.75%).
- **totals-whiffs** (replay assumption, default `left-out`): onesided.ts whiffsLeftOut keeps counted a twin, a
  trigger's, an unlogged cast's, one a logged hit of its operator fits better than its own match, and one an undecided
  roll may have made; the rest leave the totals (TotalsComparison.leftOut `whiff`) by a second pass of fightTotals, their
  effects kept. The left-out rows stay in the one-sided list marked `leftOut` (kindShares and the kinds views skip
  them; `totals --whiffs` and measure's whiff line show them). tests/leave-out-examples.test.ts re-runs the cited
  example (c627 4.70 s), as tests/exemption-examples.test.ts does the verdict exemptions'.
- **Measured** (scratch/measure/2026-12-05T15-06-32): hold-outs 4 landings left out in 3 fights, 2 better, none worse,
  mean |damage error| 3.5% unchanged; development 2 better (7910, c703), 3 worse (2495 −2.1 → −2.2%, 6271 −0.3 → −0.8%,
  c627 −1.3 → −1.6%; the last two an offset undone: the shots had offset log-only hits the replay didn't land); earlier
  pending mean 1.2 → 1.1% (abfd 3.5 → 3.2%); no verdict moved. Scoreboard after snapshots:update: mean |damage error| development 0.9% unchanged, hold-out 3.5% unchanged,
  earlier pending 1.2 → 1.1%; replay-only shares development 0.96 → 0.94%, hold-out 3.10 → 3.09%, earlier 0.60 →
  0.59%; plain and mismatch unchanged everywhere.

Decisions:
- The suspects are rules by kind of row, never a fight list (the owner's "never by fight"): each rule names its
  development rows in whiffsLeftOut's comment and open-problems.
- Undecided rows stay counted (0.77% development, 2.83% hold-outs at the base): the replay can't tell a whiff from a
  hit at the wrong time or one too many (Liino's beats, round 38).
- Tangtang's shots are left out although they recur in five fights: the kit already models them as a channel landing
  on an enemy in reach late, and the logs' casts land 1 to 5 shots (19 of 59 all five), so the count is the enemy's
  place. The kit's first frames (27–32 of the channel) are the open point.
- The miscount rule also keeps c627's 54.97 s shots (the logged shot matched 8.8% off, the replay-only one 2.4%): a
  conservative margin, not tuned.

Problems:
- The verdict and the row contexts exist only after the counting loop, so the leave-out is a second fightTotals pass
  (friction report point 1). measure's worker reads leave-outs only through totalsLeaveOuts' spans, so the per-hit
  leave-out is an entry with `perHit` and no frame (point 2).
- Thirteen related test files at load 9 timed out three tests at 60 s; alone they passed.

## 2026-12-05: Round 49: statuses and stacks, the Vulnerable count right, Last Rite's combo energy after its hits, Arcane's lasers by kind

Goal (the statuses agent, base 742795d): the replay's stack counts against the game's (9847 126.09 s, 4a64 65.55 s,
9555 63.07 s), Arcane's one-sided landings split by kind, and the hold-outs' bias, one aggregate.

Done:
- **The Vulnerable count is the game's** wherever the log reads it. scripts/probes/statuses/vulnerable-reads.ts
  decodes each Gilberta field's listed rate into the counts it allows and compares them with the replay's at her
  ultimate: 35 fields, 33 agree, and every Crush and Breach level agrees. So there is no missing cap, refresh or
  consumption rule.
  - 4a64 65.55 s is a placement case. Rossi's 57.55 s sequence 2 is placed on its perfect path 0.46 s before
    sequence 1's ring (the qte_ring trigger the kit jump reads), which gives an extra Vulnerable stack. The fix is
    held back for the lead (docs/tried/2026-12-05-rossi-perfect-before-ring-held-back.diff, logcasts.ts):
    development 2 better, hold-outs 1 better, 0 worse.
  - 9847 126.09 s stays open: the replay's stacks expire 0.73 s of world time early, and no dilation or hold explains
    it.
- **Last Rite's combo energy** (40 + 15 × Cryo stacks at frame 13) now reads the stacks after that frame's hits
  (`afterHits`). In 9555, Arcane's touch lands at the same ms (233 → 248 of 240). No verdict moved; the
  open-problems Resources item is fixed.
- **Arcane's one-sided landings** (5.4% of her total) are timing pairs, not a status or trigger value of hers.
  - Her Cluster Strike and INT lasers are on the world clock, against stops placed elsewhere.
  - In 14 of 162 natural-end explosions, the explosion comes 0.9–1.7 s after the logged tick instead of 14 frames,
    over a team-wide gap: hidden holds.
  - b6aa and c627 come from a teammate's finisher inside a Stagger, where the control spans still name another
    operator controlled. A finisher is the controlled operator's: 99 development finishers, none within 2 s of
    another operator's (scripts/probes/arcane/finisher-control.ts). The fix is held back for the lead
    (docs/tried/2026-12-05-control-finisher-held-back.diff, castassembly.ts): development and earlier 2 better,
    hold-outs 3 better, 0 worse.
- **The hold-outs' bias** stays +1.17% (mean |bias| 2.06%, 21 of 116 beyond ±2%) against development's +0.01%. The
  kept change and both held-back diffs left it unchanged.

Tried and dropped:
- `burst-stops` `ultimates` fits d469's 21.32 s burst but is worse over every log (development 4 better, 7 worse;
  hold-outs 1 better, 1 worse, 3 mixed; their bias +1.20%).
- `others` is worse too (development 2 better, 5 worse; hold-outs 2 worse).

Decisions:
- castassembly.ts and logcasts.ts were nobody's or another agent's files, so both rules went back as measured
  diffs, not commits.
- After merging main: the mismatched-kits round's 9847 Corrosion hold and this round's 126.09 s Vulnerable expiry
  ask the same missing hold on the enemy's status clock; open-problems names one lead in both places.

Checks:
- smoke passed; team-ab against 742795d left every team unchanged.
- Scoreboard (snapshots:update): no verdict moved in any group (development 65 fights, plain 87.2%, mismatch 2.5%,
  mean |damage error| 0.9%; hold-outs 29, 76.0%, 8.8%, 3.5%; verified 79.2%; earlier 89.2%; several targets 85.9%).
  Only the kits digest changed (Last Rite).

## 2026-12-05: Round 49 combo gates: max Signs and presses that keep their window

Goal: the combo windows the replay finds shut at a logged press (82 over the 100 non-hold-out fights after round 47):
in-game test 60's rest (`trigger` against `ready`), Typhoeus's Sign windows, the rest by opener.

Done (docs/open-problems.md "Time gates" item 5):

- **`ready` ruled out for the event triggers, test 60 closed.** A probe (scripts/probes/timing/kept-triggers.ts)
  replays every development log under `shut` and takes each press after a kept trigger whose 6 s ran out inside the
  cooldown, within 6 s of its end: every operator but Typhoeus has 36 pressed after a fresh trigger (a median 2.90 s
  past the cooldown's end, 0.57 s after the trigger) against 4 before any. Under `ready` those buttons were lit for
  seconds. Typhoeus's 7 are the next point.
- **Typhoeus's max Signs hold her window** (kit buff max_signs, openCombo whileBuff, ended at the combo's frame 35
  where it converts the Signs). Her trigger is a state: arrow_energy makes the 0.2 s combo_trigger_combo whenever a
  Sign is added at 8, and her logs press 7–15 s after the last Sign at 8 with no Sign between, with and without a
  cooldown between (fc63 35.24 s, 9c6e 26.17 s: no cooldown, so `ready` can't open them). In-game test 124 asks
  whether the button stays lit. A first form ended the buff on the combo's hits: its Barrage Array ticks are hits of
  the combo skill, and the window closed at 1d91 14.43 s.
- **A press leaves its window open** (engine assumption combo-window-press, default `kept`): 6271's Kay at a 3 s
  Tower 25 cooldown presses again inside the window her previous press ran in, and Wulfgard presses
  twice from one window across a cooldown reset (8056 after Si's ultimate, a7a7; his four P5 presses). The window
  stays open to its end with its count used (1), its source dropped, replaced by the next event; openerAhead treats
  it as shut (a replay function no agent held, one commit). The first form kept the count and source: the hold-outs'
  plain 76.0 → 75.8% (docs/tried/2026-12-05-combo-window-press-count-kept.diff).
- `zmdlogs gates --operator` lists every shut press; `replay --windows` says a press left its window open.

Measured: no verdict, total or bias moved in any group (the presses are placed from the log; the windows feed the
gates and the simulation). Shut presses development 31 → 12 of 1202, hold-outs 23 → 9 of 566, earlier 45 → 43;
over the 100 non-hold-out fights 82 → 60, 37 of them 04d4's enemy-hit combos. team-ab against 742795d (32 rules
seeds): Estella-Si-Akekuri-Arcane +2.88% full energy, +0.97% zero (Si's ultimate resets the team's combos, pressed
again from their windows); Typhoeus-Arcane-Liino-Perlica +0.05% full, −1.58% zero (sd 1,664: max Signs alone, the
same before the press reading). The zhuangfy-solo example's Empyrean combos moved (+1.1% of their damage).

Left by opener: Ardelia 4 (1cd1's opening, 9c6e several targets), Liino 5 (placement inside her own slow-down),
1a77's Si (a Heat absorb the replay lacks: Laevatain's Melting Flame one too many, her 60.46 s battle skill shows no
empowered hit), cb92's Arcane (a second combo the placement made), ten single presses unexamined. Laevatain's combo
lock (test 121) and 9c13's Kay cooldown (slack −0.13 s, the grain): no mechanism showed, untouched.

## 2026-12-05: Round 49 accuracy categories: kit and stage fights

**Goal** (the owner, 2026-12-05): divide the scoreboard's logs into fights whose error is likely the operators' kits'
and fights whose error is likely the stage's mechanics'.

**Done.**
- packages/logs fightcategory.ts `fightCategory(data, fx)`: "stage" when any criterion holds, else "kit", read from
  the fixture's stage (fixtureStageOf) and enemy in its version's data only (its CategoryFixture type has no hits).
  Per criterion over the 100 development fights: a high-difficulty stage (DungeonTable dungeonCategory
  `dungeon_highdifficulty`, the "Agony" stages) 20 (six of them several-targets); a stage rule compiled onto the
  enemy (EnemyData teamBuff, statusRules, breakPhases, numberShield, openingShield, enrage, revival) 36, 27 outside
  the high-difficulty stages (Tower 25 6, Tower 24 7, Tower 19 4, Gloomwald's Rage 1, the Si boss 9); a stage rule a
  loader left out 1 (Hard 31); a stage param no reader takes 4 (Tower 19 at 1.6, also marked by its shield: see
  dead ends); a stage enemy 4 (STAGE_ENEMIES' Hard 33 slug 3, and SCRIPTED_ENEMIES' Ruan Yi 1). Together 48 stage,
  52 kit. Every fight enginecheck.ts stageFight marks (12) is a stage fight (tests/fight-category.test.ts).
- The snapshots' describing key `category stage` (snapshotentry.ts, one statement; accuracy.ts isDescribingKey).
  snapshots:update: keys added only, no log's verdicts moved.
- docs/accuracy.md "By fight category" under By group (whose rows are unchanged): per group but several targets its
  kit and stage fights, the hold-outs only with at least 8 fights in each part (accuracy.ts HOLDOUT_PART_MIN; else
  one row and a sentence why), and every log but the hold-outs and several targets. `--compare` prints the category
  rows both sides have; `--regroup` carries today's categories onto the reference. README's Accuracy table shows the
  rows and what each category means.
- The numbers (the scoreboard at this branch): development kit 36 fights 0.8% mean |damage error|, stage 29 at
  1.0%; the hold-outs split (kit 15, stage 14): kit 1.5% (matched 95.3%, 14 within 5%), stage 5.7% (matched
  83.6%, mismatch 13.5%, 11 within 5%). The kit model holds on fights it was never debugged against about as on
  those it was; the hold-outs' error is mostly the stage fights'.

**Decisions.**
- The brief's candidate marks were half debugging-made: a fixture's stageFactors are written only while debugging a
  development log and the stage status is read from hits, so a rule on them would put every hold-out among the kit
  fights and make the split prove itself. The rule reads only what the game data say of the stage and enemy; Ruan
  Yi's guard, known only from 94e2's stageFactors, enters as an enemy id (SCRIPTED_ENEMIES), so a hold-out against
  her counts as stage too.
- A stage's team SP (Tower 16, 21: 17 fights) and start energy (boss rushes, Tower 19: 31) are no criterion: the
  replay reads them beside the logged casts and they move no hit's damage.
- Level scripts: no criterion; only the scenes tables.json lists are read (the Si boss's), so it would depend on what
  is fetched. Her revival is EnemyData.revival, already a stage rule.
- The several-targets group stays whole (log reconstruction), as the brief asked.

**Dead ends / problems.** stagereads.ts reads the newest DungeonTable against the fight's version's data: 1.6's
compiled Tower 19 opening shield has 5 stacks, the newest table's shieldstack 3, so the four 1.6 Tower 19 fights read
"unread" with their own data (the By stage table passes the newest data and says "-"). Whether the 1.6 replay of
Tower 19 counts 5 opening stacks where the game had 3 is open (docs/friction/2026-12-05-round-49-categories.md point
1).

## 2026-12-05: Round 49 mismatched kits: no kit value in five operators' mismatches

**Goal.** Base 742795d. For Avywenna and Ardelia, then Zhuang Fangyi, Chen Qianyu and Perlica: is an operator's
mismatch share its own kit's (an error every simulation of it repeats) or a teammate's buff, the log's listing, a
placement, one fight?

**Done.** `scripts/probes/kits/mismatch-causes.ts`: each mismatched hit of an operator over its development logs
under the first single cause that reads the logged value within 0.5% (its own kit buff the log's way, a teammate's,
crit, Stagger, n layers more or fewer of a listing-read ATK buff, none), per fight, and the unexplained ones per event
and fight with their median ratio. With the per-kind bias probe and `zmdlogs ramp`, `hits --json` and a scratch
ATK-deficit reading (base ATK per ATK% from Δzone ÷ ΔS), every one of the five operators' shares is carried by a
teammate, the log or one fight (docs/open-problems.md "Mismatched kits"):

- Avywenna (35 of her 37 in 9847): Gilberta's 126.09 s field (0.36 against 0.30), Liino's Medicant listing a layer
  short at 63.04–64.78 s (each hit needs +0.063 ATK%, one layer: round 47's "a smash value" is not it), and 9847's
  Corrosion from 60.77 s one step behind the replay's at 65–74.5 s (`zmdlogs ramp 9847`: hold asked, none placed)
  and still on at 80.4–81.9 s, past the replay's end.
- Ardelia: 1d91's Liino heal reach (117 of 144); 79cc one fight at ×0.987.
- Zhuang Fangyi: bias +0.01%; 2de9's missed first ultimate strike, 9d9b's one extra Sunderblade; ult-range events
  off with opposite signs in different fights.
- Chen Qianyu: f574 (several targets); d4fb's Slashing Edge ends early twice by exactly two layers (+0.160 ATK%), the
  hold placement skipping a layered buff as a clock (a9d7's 169.40 s case).
- Perlica: 9847's Corrosion step; c703's five Electrification reactions ×0.776 at 3 and 4 stacks (e82d's fits).

**Decisions.** No kit node changed: no fix has a mechanism in these kits, and the causes found sit in the hold
placement, the status clocks and the listing (other agents' files, the leads handed back). With no change, measure,
smoke and team-ab had nothing to compare; the scoreboard is the base's.

**Problems.** hitexport.ts layerRows' "implied" layers read base ATK as zone ÷ (1 + ATK%), which takes the panel's
ATK% for base and under-reads layers (9847's "implied 2.70" for a hit one more layer gives exactly); the probe uses
Δzone ÷ ΔS. The bias probe ANDs several `--operator` flags (no operator); `zmdlogs hits --all` ran past 10 min
without saying it would.

## 2026-12-05: Improvement round 48: measure's answers, worker identity and named tests

Goal: round 48's agent A (tools and paperwork), eight points from the round-46-measure, round-46-structure,
round-47-combo-windows, round-47-stage-resources and round-47-statuses-and-bias reports, then the round's paperwork.
A tooling round: no number moves.

Done:
- **measure.ts's answers per log as one record** (a350b1a): SlotAnswers and AnswerSlot replace twelve per-slot maps;
  three measure runs at both commits printed the same summaries.
- **`identity --worker`** (3eb6edb): every job kind's answers at both trees' own workers on the verified logs and one
  several-targets log. At bb5fe81: every kind the same.
- **Every reach takes every hold-out** (89b926e): a kit `--variant-patch` too; docs/design/tests.md says a count of
  hold-outs selected by team is a per-operator split.
- **fetch-data** (ddfa2c4): the main checkout's plain run keeps every live worktree's added globs, `--prune` drops
  them.
- **The bash guard** (d1f3a73) refuses a foreground zmdlogs view that takes the test lock.
- **`test-inputs --related`** (d626515) lists the test files naming a changed declaration first (`--named` alone);
  smoke prints them and says when a timeline/ or assumptions.ts change reaches the whole suite.
- The paperwork: the five reports and round 46's backlog moved to docs/friction-done/ with their outcomes, the round's
  summary docs/friction-done/2026-12-05-round-48.md, the new backlog
  docs/friction/2026-12-05-backlog-after-round-48.md, the roadmap line.

Decisions:
- `measure --enemy` still counts the hold-outs it selects by enemy. It's the same shape as a per-kit count, but
  changing it costs every hold-out's replay on each `--enemy` run: the backlog's point 1, the lead's decision.
- The round-47-combo-windows point 6 got its tool half only. Round 47's six failures named no changed declaration, so
  only smoke's "the whole suite reaches a timeline/ change" line would have flagged them; per-test coverage is the
  round-48-tools report's point 2.
- The round-47-statuses-and-bias point 4's tool half was already so (249bb75).

Problems:
- `changedNames` first matched words in comments (`main` in a doc comment named half the suite); it now reads the
  AST's identifiers.
- A measure run from an at-commit tree needs the pins fetch, which has no network here: the SlotAnswers A/B ran the
  old measure.ts from a temporary copy in the tree instead (the round-48-tools report point 1 asks for a cli-ab
  `--script`).
- The final snapshots:update after main's merge (B's branch included) changed no file: "No log's verdicts moved",
  every group unchanged, the scoreboard the same.

## 2026-12-05: Round 48 friction: views and engine records

Goal: round 48's agent B (views and engine records), nine points from the round-46-structure, round-47-combo-windows,
round-47-statuses-and-bias and round-47-stage-resources reports. Every change preserves behaviour.

Done:
- **What set a ready frame, and a window's opener.** These are recorded in the state: TimelineState.readySets (each
  readyAt setting's frame, skill, from, to and source: cast, group, trigger, rate or revival) and the comboWindow
  entries' `by` (the openCombo trigger). STATE_KEY leaves both out, and identity said "same". `zmdlogs cooldowns` and
  the COOLDOWN decisions read them instead of inferring from holds. 6271's Kay numbers now add up, and Rossi's
  seq2_open windows are named.
- **Gates.** Windows are counted per stretch between presses (gatesview.ts windowStretches): 4bfc's Liino
  148.77–166.43 s is one stretch of six openings. The rows are judged at print time, and `--kept-from` says when a
  record module differs from the tree. scripts/probes/timing/unused-windows.ts lists the stretches.
- **Logged cast events naming a slot.** They are read by one function, logcasts.ts kitSkillOfEvent, pinned by
  tests/cast-event-readers.test.ts. The screen has a "cast events" check.
- **The hitless-press inference.** A refused press says which condition failed: dbae's Liino at 2.95 s.
- **checkLog.** It takes `logReplay`, and a bare BuffReplay is refused by name.
- **`zmdlogs raw --from/--to`** and **`away --events`**.
- **`resources`.** A short ultimate's line names the logged keys its cast was placed from: c703's Endministrator from
  buff_common_originum_frozen. `--by-stage` adds the TOPUP casts by stage kind.
- **`simulate` and `repair`** take `--assume`. `repair --against <ref>` tries each moved step at its start there,
  through scripts/probes/timing/step-starts.ts and at-commit. Against 735acfc it sets round 47's broken Perlica combo
  back to 26 s in one step, where the plain repair moved 16 steps and dropped 9.

Decisions:
- No JOB_FORMATS bump: no worker module changed. The records are keyed by the code.
- The remaining exact-id readers of cast events are left for a measured round. They are choices.ts, logcasts.ts' join
  groups and channel end, and castassembly's duplicate and flush checks. Reading them by slot would move Typhoeus's
  logs.

Problems:
- c77c's replay (77 s) timed out a unit test, so the test moved to dbae.
- tests/slow/pending-costs.json names hold-out paths, and no guard covers it. This is in the friction report,
  docs/friction/2026-12-05-round-48-views-and-records.md.
- Snapshots and the scoreboard are unchanged, and team-ab shows no team's fight changed.

## 2026-12-05: Round 47: combo windows kept through the cooldown

Goal (round 47, "combo windows and cooldowns" agent; open-problems "Time gates" items 4–6 and the backlog's 6a02
entry): when each combo window opens, when each combo is ready again, against the logs.

Done:

- **6a02's moved ready frames are Tower 25's layers, not slow-downs.** Every move the cooldowns view called "at
  others' stops" (134 pairs, all in Tower 25 logs) is a layer of buff_tower_025_combo_cd_down a teammate's combo
  added (rebaseCooldowns); clock.ts's world-clock readyAt shift moved none. The view names a combo-rate buff's start
  or end (a6fa4ea), `decisions --kind COOLDOWN` the rate's layers (2d5b10e).
- **Kay's cooldown cut traced:** Tower 25's layers in c77c and 6271 (32–40 by then; additive 1 + 0.04n fits the
  players' gaps, the compound and a duration cut don't), the ×0.85 gear in 8bca and aff7.
- **Shut windows' openers:** the window trace names the kit triggers that fired (f2ef389) and `gates` a source-less
  window's opener (b824f9a). Fixed: Camille's 13 Hunter Pursuits need no window (6636362); Kay's Nature application
  that forms a reaction opens hers (`reactions`, 76e166d: 2495 19.10 s); Ardelia's window is judged after her Final
  Strike's triggers (9b2cef2: 79cc, Laevatain's absorb of the Heat Infliction).
- **A combo trigger during the cooldown opens the window** (engine assumption combo-window-cooldown, default
  `trigger`, 9766495; in-game test 60 decided by the logs): most remaining shut presses came at or just after an
  event the cooldown kept shut (Arcane 13 of 16, 3f78 19.17 s at the kept event's frame). A window kept from inside
  the cooldown is replaced, not merged, by a later event: merged, Si's finisher read a count from inside her
  cooldown (9c0b, f4d7 worse; docs/tried/2026-12-05-combo-window-cooldown-merged.diff). Measured beside the plain
  tree: shut presses development 92 → 31 of 1202, hold-outs 60 → 23 of 566, plain unchanged; one hold-out worse by
  its totals only, abfd mixed (plain +3, its totals' error up: an offset undone). `ready` (from the cooldown's end)
  closes 8 more but reads two hold-outs' totals worse: kept as a reading.
- Unused windows split by opener: Liino's Cosmovoice windows 0 of about 35 used (d774 shows the game opens one);
  Rossi's source-less ones are her combo 3's.

Smoke: the Typhoeus team's zero-energy example needed Perlica's 25.2 s combo at 26 s (where it started before; the
same total); the unvalued Laevatain search +1.6%; the loop tests pin `shut` (a kept window crosses a round's
boundary at another offset). Smoke missed six more tests that premerge found (batch4-skills S7, burst-applied's
shut-window words, combo-windows' 3f78 lead, policy's Typhoeus dive, the two slow loop CLI tests): each now reads
`shut` or checks both readings; `npx vitest related --run packages/engine/src/timeline/actions.ts` before the first
premerge would have found them. team-ab against 735acfc, sustained DPS: estella-si-akekuri-arcane +11.62% (full
energy) and +8.44% (zero), typhoeus-arcane-liino-perlica +4.21% and +4.05% (a trigger during a combo's cooldown
now leaves a window to press at its end); the scenarios' 60 s timelines are unchanged.

Scoreboard (docs/accuracy.md): development 87.2% plain, 2.5% mismatch, 0.9% damage (unchanged; 2ffa better);
hold-outs 76.0% plain, 8.8% mismatch, 3.5% damage (unchanged; |matched| 1.7%); earlier pending damage 1.1% → 1.2%
(abfd). README's table is unchanged.

Open: `ready` against `trigger` (test 60's rest: 1d91's Typhoeus); Typhoeus's Sign windows the replay lacks (no Sign
in the 6 s before four presses); Liino's and Perlica's unused windows; 9c13's 5.00 s Kay cooldown.
