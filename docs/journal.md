# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 254 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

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

## 2026-12-02: Si's press after a carried death is no Initial Stroke

**Goal:** the round 34 several-targets agent's held-back diff (docs/tried/2026-12-02-si-death-linkline.diff), applied
by the lead after the round's merges: Si's kit was the hit-stop agent's file that round.

**Done:** Si's kit gains `death_linkline`, a `targetDeath` trigger: when a target carrying her Artful Intent
(buff_chr_0036_jsspsi_xianjing_inkhurteffect) dies and she has no Inksoul yet, she gets the Inksoul. The data:
inkhurteffect's abilityEvent 1 (its target's HP at 0) spawns the ink phantom with her linkline and moves her battle
skill's slot on, so the next press is no Initial Stroke. In 7b54 her 33.15 s press, 0.2 s after the 32.94 s kill,
had been made as Initial Stroke and gave the 47.18 s combo a third Yinglung's Edge layer; it now reads 2.

**Results (snapshots:update):** several targets plain 78.5 → 79.2%, mismatch 10.7 → 9.7%, mean |damage error| 4.9 →
6.3%; all but the hold-outs matched 94.5 → 94.6%, |damage error| 1.5 → 1.6%, within 5% 80 → 79; every other group
unchanged, the hold-outs too. Only 7b54 moved: plain 151 → 160, mismatch 48 → 36, per-hit |error| 5.70 → 4.95%, its
total 2.7 → −9.5%. The total is an offset undone: the replay-only shielded casts no longer cancel 7b54's log-only
landings, which are the next lead (docs/open-problems.md, "Several targets"). team-ab unchanged (no single-target
fight has a death), smoke passed.

## 2026-12-02: Round 34 (several targets): Yinglung's Edge in the slug fights, units by their latest instance

**Goal:** round 34's several-targets leads (docs/open-problems.md "Several targets: the one-sided landings ranked by
cause", "Hard 33's Woodcraft Slugs"): (1) 7b54's Yinglung's Edge layers (3 at the 15.13 s combo, 1 implied at the
31.89 s one where the replay counts 3; the 47 s twins), tested across every log with Si; (2) 9c6e's slug split after
round 33's 5th-shot start (122/37 where it was 144/16). Base main b0fcc51, beside the hit-stop and Kay agents.

**Found (Edge):**
- Si's strokes count: battle-sub-skills `main-only` against the default over every development log
  (scripts/probes/edge/layer-combos.ts on `zmdlogs hits --all --layers chr_0036_jsspsi:suit_atk02.edge`) breaks 8
  combos that fit (c83c 9.50, 36.25, 82.80 s; 0c14 122.5; e989 7.39; c779 65.41; 8056 143.5; f4d7 116.9) and fixes
  only 7b54 47.18 s.
- 7b54 47.18 s has 2 layers: the third was Si's 33.15 s press made as Initial Stroke, 0.2 s after the kill (32.94 s)
  of the slug her Artful Intent was on. The data (inkhurteffect at the death with no Inksoul yet: the ink phantom
  takes her linkline, the slot moves on to Final Stroke) says it is none; 6339's 10.91 s press after its 10.35 s kill
  is the same case. A `targetDeath` trigger in Si's kit giving her the Inksoul fits it (24 of 28 slashes plain).
- 7b54 31.89 s stays open: 1 layer with Jade Vessel's next-combo DMG (on from the logged 29.50 s Immobilization) is
  the same value as 3 without it. A press past 20 s of the battle skill's hit read as the ending press (the 2026-11-23
  timing: Initial Strokes 1.6–19.4 s after the hit, mark-ending presses 20.6–33.7 s) was built and dropped: 7b54's
  24.81 s stroke took the Link stack its 29.50 s battle skill lacks without it, and 8056's strokes past 20 s across the
  boss's phase pause are real. Camille's move counted or not decides no verdict (7b54 2.7 → 2.5% without it): kept.

**Found (9c6e):** neither split. Every target of a fight that ends in a kill dies of capped damage, so its hits sum to
its HP (scripts/probes/targets/target-hp.ts; total over kills): nine Wanderers of 369,801; at b0fcc51 the "T10"
(58.90–63.34 s, 78,903) and T4's hits before 58.90 s (290,277) are one target, and the pair killed at 79.85 s
(505,590 / 230,830) should be ~369.8k each. Why 0.29 s moved it: the earlier 5th shot gave Arcane's 58.90 s burst its
landing, so Detonation Unit's Arts DMG Taken ran 58.97–80.20 s in the first replay; the assignment named a unit by its
earliest live instance, so the 70–77 s hits read without it decided it off on both slugs, and the 77.46 s bursts and
78.46 s sheep, ×1.225 with the newer 76.53 s instance, fitted no target and went to the one hit last. 6339's two
19.91 s Inksoul bursts (no landing the check reads) sat on one slug, +60,940 over its HP.

**Done:** targets.ts unitsAt names a unit by its latest live instance (9c6e's 63.34 s slug one target again, −2,870 of
its HP; tests/target-statuses.test.ts's bound back to 1); suit_atk02's note. Held back for Si's kit (the hit-stop agent's file):
docs/tried/2026-12-02-si-death-linkline.diff. Dropped: docs/tried/2026-12-02-pull-within-20s.diff and docs/tried/2026-12-02-unread-twins.diff (landing-less twins
on two targets: 6339 exact to its HPs, no verdict, but the twin's new target took an id no landing names and 28 hits
left their landing's target; found by premerge). Probes
scripts/probes/edge/layer-combos.ts, scripts/probes/targets/target-hp.ts.

**Measured** (`measure --split commits --base b0fcc51`, then `--several-targets` and `--logs 6339,7b54,f574`): unitsAt
9c6e plain 313 → 318, per-hit 4.70 → 3.49%, total 4.7 → 4.8% (offset undone: replay-only bursts no longer offset its
log-only), aff7 plain 259 → 269, mismatch 17 → 14, −1.9 → +1.1%; development, verified
and hold-outs unchanged. The held-back diff: 7b54 plain 151 → 171, mismatch 46 → 36, per-hit 5.70 → 4.70%, total
2.5 → −9.7% (offset undone); shielded-targets `casts` on top of it 7b54 −9.7 → −11.4%, so `none` stays. Scoreboard
(snapshots:update, docs/accuracy.md): several targets plain 77.2 → 78.5%, matched 88.4 → 88.6%, mismatch 10.6 →
10.3%, |damage error| 5.0 → 4.9% (9c6e mixed, aff7 better); all but the hold-outs plain 85.7 → 85.8%, |damage error|
1.6 → 1.5%; development, verified, earlier and hold-outs unchanged. After merging main (round 34 Kay and hit-stop),
against main's: several targets plain 77.2 → 78.5%, matched 88.4 → 88.6%, mismatch 10.9 → 10.7%, |damage error| 5.0
→ 4.9%; every other group as main's (the hit-stop merge's own snapshots: no verdict of mine moved). No smoke or team-ab: no engine timing or kit
behaviour changed (the kit edit is a note).

**Left:** the 79.85 s pair's split (the assignment's tie-break is the target hit last, not its HP left) and an HP
check in the assignment; 7b54's 31.89 s Jade Vessel; the held-back diff, then 7b54's log-only landings it uncovers.

## 2026-12-02: Round 34: a hit-stop holds its hitter's clock (Typhoeus's 5th arrow, her next press)

**Goal:** round 34's hit-stop lead: model a kit's own hit-stop once (round 33 left "no kit action holds its own
operator's clock": simulations played Typhoeus's follow-up to her 5th shot 8 frames early), across the data's three
hitstop buffs. Base main b0fcc51, beside the Kay and several-targets agents.

**Found:**
- **Only Typhoeus's is a hit-stop on the hitter.** buff_chr_0034_typhoea_normal_skill_hitstop: created on her by
  floating_attack5_01_projhit (clip [0–3], after the damage clip, controlled only), layer 0, 0.35 s at ×0.135 easing
  to 1, effectTargets its source (her) and the context's target (10 frames, 7.6 held). Si's
  (buff_chr_0036_jsspsi_normal_skill_hitstop) is her Immobilization: layer 1, scale 0, on the enemy alone, already the
  freeze (clock.ts freezeEnemy). Last Rite's combo's (buff_chr_0026_lastrite_combo_skill_hitstop): layer 1, scale 0 on
  her target group for the buff's 2 s, not a control; unmodelled.
- **Her next press is held (the logs).** scripts/probes/hitstop/next-press.ts, 27 controlled 5th shots: her next
  grounded attack's first arrow 25–36 frames after the burst in 15 of 19, 27–31 in nine, never under 25 (unheld it
  could come 18–22 after it, held 26–30); 45–53 frames after an early-logged arrow (unheld ≥ 40, held ≥ 48).
- The data has 105 enabled targeted dilations (scratch scan): most are layer-1 self-dilations at an ultimate's first
  frame, and the physical statuses' attacker freezes (buff_physical_do_crushed and kin: 0.1–0.65 s at scale 0 on the
  enemy and the source), none modelled.

**Done:** TriggerAction `timeDilation` (events.ts): the kit names the buff and on whom it's created; the loader
(kits.ts `dilationOf`) reads its one TimeDilationAction's curve (sampled mid-frame as a slow-down's) and its
effectTargets (targetSource 4 the holder, 1 the source, 0 the target); clock.ts `dilateClocks` holds the owner's
clock (shiftOperator: its current action, hits on the way, delayed actions; and the buffs only it holds; not its Arts
Bursts), as a perfect dodge holds the dodger, and the enemy's (holdEnemy, freezeEnemy's body now shared: timers,
statuses per freeze-ramp, debuffs, stagger-freeze), what a running freeze holds counted once, a control-immune enemy
held too. Typhoeus: `fifth_arrow_hitstop` (on her 5th shot's arrow, controlled); end_5 back to the data's frame 15 (one
trigger instead of two), the burst's enemyDelay back to 10. The trigger runs after the frame's hits (`afterHits` with
`delay` 0, which the loader now allows): run at the arrow's hit it came before the burst's landing (a second hit of
the skill at the same frame) and missed its damage. The log check's placement read enemyDelay as the logged delay,
so a delayed hit carries the hit-stop's held frames (KitHit.enemyHeld, derived by the loader; logcasts.ts
`loggedFrames` adds them): without it every late-logged 5th shot was placed 8 frames late (fc63 46.82 s).
tests/timeline-hitstop.test.ts (a hand-made hit-stop on Laevatain: next press +8, the target's infliction +8; Typhoeus's
curve, hover end 23, burst 18, off-field 15).

**Measured** (`measure --base b0fcc51`): development plain 85.9 → 86.0%, as other kit hit 71 → 68, 4 better (543f
+5, 8bca +3, af7b +10, af7c +17 plain), 2 worse (1d91 mismatch 195 → 198: Li Zhiyan's 56.56 s attack 2 assumed →
mismatch at the same ×0.930; fc63 −1 plain), 3 mixed (00ae, 2ca3, 9090): the moves are the hidden holds placed again,
the enemy's 8-frame holds taking part of what they held (00ae 4.60 → 4.06 s, 9090 5.03 → 4.46 s, fc63 4.04 → 3.78 s);
hold-outs 2 mixed (plain +12, aggregates only). Last Rite's combo freeze as a 2 s hold of the enemy's clock
(`measure --logs`): 9555 plain 252 → 226, c3c7 340 → 308, 94e2 −5, b6aa mixed: dropped
(docs/tried/2026-12-02-lastrite-combo-freeze-holds.diff). Scoreboard (snapshots:update, docs/accuracy.md): development
plain 85.9 → 86.0% (matched 94.1%, mismatch 3.7%, |damage error| 1.4%); all but the hold-outs plain 85.7 → 85.8%
(94.5%, 1.6%); hold-outs plain 76.0 → 76.1%, |damage error| 6.8 → 6.9% (matched 86.9%, mismatch 10.3%); after
merging main (round 34 Kay) the same development move, all but the hold-outs 85.8%, 94.5%, 1.5%, hold-outs 76.1%,
86.9%, 10.4%, 6.9%. team-ab
(against b0fcc51, 32 seeds): the owner's team unchanged (its own fight the same); Typhoeus's team full −2.07% (57,604 →
56,413, sd 1,741 / 2,224), zero −1.67% (58,351 → 57,376, sd 2,194 / 2,713), within one sd (her follow-ups 8 frames
later). smoke: the three Typhoeus examples moved (snapshots regenerated), the rest passed.

**Left:** Last Rite's dilation (ends at once? animation only?); the other targeted dilations (the physical statuses'
attacker freezes, ultimates' layer-1 self-dilations); whether a layer-1 dilation on an operator holds her clock as
this layer-0 one does; views.ts's slot-frame line still subtracts enemyDelay alone (a view, prints the 5th shot's
burst slot 8 frames off; not this branch's file).

## 2026-12-02: Round 34, Kay: a capped kill judged by its uncapped value, a kept cast's jumps

**Goal:** accuracy round 34's Kay lead (base main b0fcc51, beside the hit-stop and several-targets agents): (1) 2495's
capped killing blow, (2) 543f's Nature chain and a kept cast's pending jumps, (3) Kay's remaining error ranked.

**Found:**
- **A capped kill's uncapped value is the hit's own damage.** Over every development log's capped hits
  (scripts/probes/kay/capped-kills.ts) 54 of the 63 single-target killing blows with a primary reading are plain at
  their uncapped value, 3 more match by the log's listing; 4e5e's 261,745, which logcheck.ts cited as the proof of "the
  log's overkill estimate" (×13 the prediction then), is exact now. So the check's exemption had no ground: 2495's
  64.18 s Kay bash (×1.543, 55.7% of her non-plain error) and Arcane's Nature burst at the same ms (×2.045) are Hot
  Work's Nature DMG after the 52.07 s Corrosion, both plain under `window-reaction` `press` (test 33).
- **543f's Nature chain fits under `press` with one more rule:** Arcane's 31.57 s press found the replay's window shut
  (last opened at 11.73 s; her cooldown, ready 31.47 s, kept out the 30.03 s Cryst and Kay's Corrosion). Reading the
  latest event the cooldown kept out, within a window's length, gives the Corrosion's applied Nature: her 35.46 s burst
  and Kay's 41.81 s land as logged. Under `consumed` the same rule gives Cryst and a Corrosion the log hasn't.
- **"A window opens while the cooldown runs" is no general rule:** of 143 presses the replay finds shut in the
  single-target development logs, 53 had an event kept out before them, 29 within 6 s, 90 none.
- **Kay's remaining runs are teammates':** Liino's Bedazzling Night Debut layers (2495's Combustion ticks ×1.060: each
  tick has the layers the log lists at the tick before it, 8 of 8; d7fb's 21.37 s burst at the buff's boundary),
  Tangtang's spout Susceptibility (9c13), Typhoeus's Barrage Array (543f 21.82 s), 2ca3's opening ultimates.

**Done:**
- casting.ts endCurrentSkill: a cast kept by the next (replayCast keepPrevious) takes its pending jumps and ends on
  its kept items at once (keptJumps), as plannedLandings foresees them; before, a jump ran only while its cast was
  current, so a kept cast landed its hits past a jump as if it had none (tests/buffreplay.test.ts, failing at the base
  by verify-at).
- logcheck.ts killingBlows: a capped kill is judged by its uncapped value like any hit (a mismatch where no reading
  fits, no longer "unquantified"); a stage-scaled kill's last hits without one stay unjudged above their value.
- landing.ts windowSourceAt (may touch, committed alone): under `press`, a press found shut reads the latest event the
  cooldown kept out within a window's length; tests/buffreplay-fixtures.test.ts pins 543f's 35.46 s burst under it.
- docs/tried/2026-12-02-window-shut-seen-consumed.diff (the rule under `consumed`); open-problems "Kay: what round 34
  left"; the backlog's two accuracy items closed; in-game test 33's note.

**Measured:** the kept cast's jumps (`measure --base b0fcc51`): d572 1.4 → 1.1%, nothing else moved (543f's case
was already drivers.ts's by its landings). The press-shut rule (`measure --variant`, each against the same tree):
`press` with it against `press` without: 1cd1 (−2.2 → +1.0%), 543f (plain 249 → 257, −5.2 → +1.4%) and one hold-out
(plain +37, mismatch −24) better, none worse; `press` against `consumed` now: development mismatch 3.7 → 3.3%, |damage
error| 1.4 → 1.5% (e30b −9.1 → −19.1%), hold-out plain 76.0 → 75.6%, |damage error| 6.8 → 6.4% (2 better, 2 mixed):
not the default. The rule under `consumed`: 543f plain 249 → 170, one hold-out +37: dropped. The kill
reclassification (`--split commits`): mismatch +1 in 2495, 2de9, c627, fc63, d572, aff7, f574 and +2 in 7b54, hold-outs
7 worse by "mismatch +7, unquantified −7" (aggregates only), no prediction moved. Scoreboard (snapshots:update,
docs/accuracy.md): hold-out mismatch 10.3 → 10.4%, several targets mismatch 10.6 → 10.9%, all but the hold-outs mean
|damage error| 1.6 → 1.5% (d572); every other group's numbers unchanged (development plain 85.9%, mismatch 3.7%, 1.4%;
hold-out plain 76.0%, 6.8%). team-ab: unchanged (every team's own fight the same; keepPrevious is the replay's only).
smoke passed.

**Decisions:** the default touch reading stays `consumed` (e30b's first touch and two mixed hold-outs; test 33
decides), the shut-press rule only inside `press`. The kill reclassification is a check change, not an accuracy one:
the hits it turns into mismatches were wrong before too.

**Left:** test 33 (now also 543f's and 2495's kill); Liino's weapon layers on Kay's ticks (a listing lag on ticks, or
a snapshot retaken each tick); 543f's 19.40 s combo before the cooldown; 2ca3's opening ultimates.

## 2026-12-02: Improvement round 32: a listing read by damage, hold-out guard, identity under readings

**Goal:** friction round 32 over round 31's own report, the round-33 Arcane, stages and Typhoeus reports and the
backlog after round 31 (base main 7746d55, every file free, no network). Summary with each point's outcome:
docs/friction-done/2026-12-02-round-32.md.

**Done:**
- A listing read by damage: `replay --against-lanes`' ENDS DIFFER line reads the disputed span by the holder's damage
  (00ae's Solemn Phalanx INT buff: 129 on, 0 off past the listing); `zmdlogs kit-lanes --kit-buff owner:id
  <fixture…|--all>` (the same over many fights, ~7 s a fight); `zmdlogs listing <fixture…|--all>` (engine-only kit
  buffs at hits read by damage, the 10 s stretches where the export's listing thins); `zmdlogs casts --gaps <op>`
  (each landing against its own cast and the previous one: fc63's 5th-shot burst at 1.56 s from the 4th shot);
  docs/open-problems.md's header: check a buff by damage before calling it absent.
- Hold-outs: scripts/bash-guard.ts refuses a command naming the raw-detail cache, fixtures/holdout or the verdict
  snapshot (an excluding pathspec, `git add`, a quiet commit and a checkout pass); `zmdlogs raw --lanes`; `raw` in a
  module.
- Cross-log views: `zmdlogs hits --at-breaks <ms>` (the break-ms probe as a view, from the cache); `hits --help` names
  the --json record's fields.
- Checks: identity.ts `--assume`, `--kit-readings changed|all|<ops>` and a data line per section and kit ("notes
  only"); scripts/kit-edit.ts (structural kit edits in the file's own style); docs/design/timeline.md "Which triggers
  see a trigger's events" with a synthetic-kit test.
- Names and lists: PlacedHit.frame / Slot.frame say a delayed hit's frame is its logged one (and `casts` prints the
  sum); every packages/logs/src and timeline/ file is in a lead-files family (ultimateevent.ts in placement), and
  split-module.ts adds a split's new files to their source's families; instances' null near an end documented.

**Decisions:** no rename of PlacedHit.frame (many readers; the doc and the casts line say it where a rule's author
reads); kit-lanes runs in one process, not on worker threads (the replay views have no pool; `listing --what` answers
a cross-fight buff question from the hit records' cache); no canonical kit format (the kits' styles differ per file,
so kit-edit keeps each node's own); the identity worker's default calls stay as they were, so ANSWER_FORMAT stays and
the kept answers stand (the data parts are a new job). Round 31's moved Combustion tick under Tangtang's `dive` isn't
traced to one of the two differences the new timeline paragraph names; it says so.

**Checked:** see the summary's "How behaviour was checked" (identity, snapshots:update, premerge).

## 2026-12-02: Hard 33's slug skills fetched

**Goal:** the round 33 stages agent's follow-up
(docs/journal/2026-12-02-11-round-33-stages-hard-11-s-phase-start-stays-the-log-s-hard.md): the slug's own skills,
whose burrow (`eny_0129_slwood_skill05_hdg033`) restores its shield count and so times a re-break's 20 SP.

**Done:** packages/data/tables.json gains `Json/SkillData/eny_0129_slwood_*`; skillTypes.ts lists the two node types
it brings (GetAITransDataAction, a value read from the enemy's AI; FinishAngryOnEnd, the AI's rage state's end).

**Checked:** `node scripts/identity.ts --base HEAD`: nothing reads the files yet, so no replay may differ. No logged
cast is short of SP in a Hard 33 fight, so the re-breaks decide no verdict yet; the next stage round reads them.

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
