# Tried and dropped changes

A change an agent measured and reverted (a placement rule, a replay rule, a kit reading) keeps its diff here, so it
can be measured again once whatever blocked it is fixed, instead of living on as a paragraph only (fight totals 2
report point 4: fc63's second placement fix failed only because of another bug; combined with a control check both
worked, found by reading 80 lines of prose).

## How

- **Look first:** before measuring a rule change, `node scripts/tried.ts --touching <file>[:<function>]` (or a
  function, a reading id, a constant: a word of the headers) lists the diffs here that touch it, with each header's
  first line; `node scripts/tried.ts index` every diff's files and functions (round 20, the Liino report point 2: a
  tail-cut diff tried hours earlier was derived again and measured twice).
- **Keep it:** before reverting, `node scripts/tried.ts new <slug> -- <files>` (writes
  `docs/tried/YYYY-MM-DD-<slug>.diff` from `git diff -- <files>` under a header skeleton; it refuses a name that
  exists: a plain `git diff > …` over another round's file overwrote it once), or copy the `scratch/measure/patches/`
  file a `measure --patch` run made under a new name. Then fill in its header above the first `diff --git` line (git
  apply skips text before it): what it does, the measure it got (the summary's lines, development and hold-out), why
  it was dropped, and what would have to change for it to work. Link it below and name the file in its
  [open-problems.md](../open-problems.md) paragraph ("tried: docs/tried/<file>"). tests/tried.test.ts checks every
  diff has a header and a link here.
- **Re-measure it:** `npm run measure -- --patch docs/tried/<file>.diff` on the current code (`--base HEAD` for the
  patch's own effect). A patch that no longer applies says so; port it by hand and keep the new diff in its place.
- **Adopted later:** `node scripts/tried.ts adopt docs/tried/<file>.diff` in the commit that adopts the change: it
  refuses unless the diff's hunks are in the working tree (a partial adoption shows), removes the file (`git rm`) and
  its entry here, and prints every other tracked mention (probe headers, open-problems, roadmap-details; the journal
  is history) to rewrite, its open-problems paragraph among them (round 52, the round-49-held-back report point 2).

## Files

Three of 2026-11-26 (damage-factors round) were held back, not dropped: changes in files another agent held. All
three are gone now: the check's loggedEntries matching an unjudged buff's entry only against its own game buff was
adopted by the lead on 2026-11-26; the 0c14 away-press measurement (Si's away-stretch press making nothing, her next,
hitless, her battle skill by Jade Vessel's listing; 0c14 plain 172 → 293) and the life-end landings (Rossi's slash2
extras at a fight's or a life's last hit uncounted; mixed and too broad) were superseded on 2026-11-26 (away and
presses round) by general rules: the replay's enemy away (engine assumption enemy-away `absent`), a hitless press
inferred from the listing (`hitless-presses` `inferred`), the totals' leaving frame and a kill read from the last
life's damage ([open-problems.md](../open-problems.md), "The damage factors"). Their diffs are deleted.

- [2026-11-27-sub-skill-events.diff](2026-11-27-sub-skill-events.diff): a logged cast event at a hit of a key the
  kit lacks, named after the skill, read as a sub-skill's cast, no press (Camille's Vesperwings moving to the next
  slug: 6339, 7b54); 6339 plain 115 → 103, −10.3 → −15.2%: the press it replaced stood in for the move's landing
  (damage, Susceptibility, Heat), which has no kit hit yet.
- [2026-11-27-tail-own-landing.diff](2026-11-27-tail-own-landing.diff): tailCuts' "logged hit no other cast holds"
  guard not passing the cast's own last landing logged at its frame (6339's 21.60 s Laevatain hit_2, +10.2%);
  development plain 84.3 → 83.7% (c4f3 −66, 9847 −21), hold-out |damage error| 5.8 → 5.9%: more cut tails whose
  effects later hits needed. Found again by the Liino round (0eef's combo hit2 at 8.80 s, +57.8% of Liino's total
  there, kept by this guard and by the 1.5 s fight's-end guard): the same lines, and 0eef 2.3 → 1.3% with a 0.5 s
  end guard on top (its header). Superseded by round 21's tail test (its header).
- [2026-11-27-opening-away.diff](2026-11-27-opening-away.diff) (held back for the lead: enginecheck.ts was another
  agent's): a fight's opening before its first logged hit as an away stretch for the totals and the replay's enemy
  (Liino's pre-fight stance presses, 1cd1 23.2 → 15.0%); hold-outs unchanged, three development totals 0.1–0.4
  points worse where the opening's landings covered a low matched part, 9c0b better.
- [2026-11-27-break-window-start.diff](2026-11-27-break-window-start.diff): the replay's Stagger window recorded from
  its break, not 14 frames later (replayrecord.ts, after engine assumption break-hold); hold-outs 2 better without it
  (plain +8, mismatch −5), development mixed: the late start lets a hidden hold top up the break's 14 frames.
- [2026-11-27-jump-launched-landings.diff](2026-11-27-jump-launched-landings.diff): the replay's JUMPDROP leaving out
  a logged landing launched before the jump (KitHit.launch: f879's Magma Fragment ticks across Laevatain's empowered
  jump 30 → 80); no development log moves, one hold-out −23 plain: not explained without opening it.
- [2026-11-27-break-ultimate-stop-end.diff](2026-11-27-break-ultimate-stop-end.diff): no hold at a Stagger break
  on an ultimate stop's end frame (engine timeline/clock.ts breakHold, holds.ts breakStops: 4d60's 56.29 s break,
  the clocks on time after it); under break-hold-place `moments` development unchanged, one hold-out mixed (plain −1):
  one log's case, the replay right there already, and an engine change for nothing.
- The two placement diffs of 2026-11-27's break round (break-held-cast-starts, placement-break-stops) are gone:
  engine assumption break-held-starts `held` is their rule as a reading (logcasts.ts heldBreaks, castStart; the
  placement takes the run's readings), measured with `--variant break-held-starts=held`.
- [2026-11-27-status-value-fit-10.diff](2026-11-27-status-value-fit-10.diff): the status pairing's value fit at 10%
  instead of 1% (statuspairs.ts STATUS_VALUE_FIT), so a burst a buff's edge put off by ×1.1 pairs beyond 16 frames;
  1 log better, 2 worse, 1 mixed (Combustion ticks of one value trading places): mixed.
- [2026-11-27-unknown-crit-slots.diff](2026-11-27-unknown-crit-slots.diff) (its case, 9a80's 36.10 s final, is on the
  final's slot since logcasts.ts nextByValue, 2026-11-27): realignByValue letting a value of unknown
  crit fit a slot up to ×3 above its scale (9a80's Si combo final at 36.10 s, 495,353, ×16.25 the slashes, on a
  slash's slot); 9a80 plain 277 → 278, one hold-out's total worse (hold-out mean |damage error| 6.3 → 6.8%, "kind
  combo, time to kill"): not explained without opening it.
- [2026-11-26-boundary-ends-before.diff](2026-11-26-boundary-ends-before.diff): a buff run whose lane ends at a hit's
  ms taken as ending before that hit (engine assumption `boundary-ends` `before`), for the hidden holds' bounds and
  the log's ends; c4f3's Wolven Blood finals right (plain 223 → 233), but development |damage error| 6.3 → 6.4% (4360,
  9555 worse): only where the end-boundary hit's value decides it.
- [2026-11-26-chance-path-buffs-decided.diff](2026-11-26-chance-path-buffs-decided.diff): Alesh's P3 (a buff only a
  chance path gives) judged by the replay where the listing decided every cast's path; 0c14 mismatch 12 → 9, one
  hold-out log −47 plain (hold-out 81.0 → 80.2%): P3 stays the log's.
- [2026-11-26-combo-curve-flat.diff](2026-11-26-combo-curve-flat.diff): the ComboSkill slow-down curve at 0.01 for
  its whole duration (the clocks run late across combos by more than the guessed curve holds); verified plain 78.0 →
  73.0%, development 69.0 → 68.0%, hold-out 79.0 → 76.7%; a middle curve worse too.
- [2026-11-25-third-placement-pass.diff](2026-11-25-third-placement-pass.diff): pass 2 and the in-turn rule run once
  more (settleCheck's third pass as the placement); 2-cycles, not a fixed point: development plain 68.1 → 67.8%
  (9090 −42, 4a64 −10, fc63 +10).
- [2026-11-25-in-turn-chains.diff](2026-11-25-in-turn-chains.diff): the in-turn rule with a 3-frame tolerance against
  a third ultimate's stop and a reach counting teammates' combo slow-downs (3 of the 14 overlapping pairs resolved);
  d9e5 plain 86 → 50, b6aa mixed.
- [2026-11-24-same-ms-cast-order.diff](2026-11-24-same-ms-cast-order.diff): two operators' landings at one logged ms
  in their casts' order (Estella before Chen Qianyu); mixed: batched landings at a stop's end moved the other way.
- [2026-11-24-travelling-landings-only.diff](2026-11-24-travelling-landings-only.diff): the placement's event rule
  for travelling first landings only (KitHit.travels), without its contradiction check; the same for every projectile
  ultimate, 3aa6 +1 plain, but b7b3 47 → 45 plain (Tangtang's stare, an ability entity, needs the event).
- [2026-11-24-unseen-ultimates-without-energy.diff](2026-11-24-unseen-ultimates-without-energy.diff): every unseen
  ultimate press made whatever the replay's energy (not only before the log's first hit); 1cd1 −7.2 → −19.5%,
  hold-out mean |damage error| 8.5 → 9.2%.
- [2026-11-27-channel-decision-line.diff](2026-11-27-channel-decision-line.diff): held back for the lead, applied after the merge (e93f971):
  `zmdlogs casts --choices` prints the channel-end rule's new casts (LoggedCast.pastChannel) on their CAST line
  (views.ts was another agent's file in round 22).
- [2026-11-28-barrage-array-channel-end.diff](2026-11-28-barrage-array-channel-end.diff): Typhoeus's Barrage Array
  with the data's channel end (frame 215): its 18 ticks run past it in the logs; 00ae 1.1 → 3.9%, fc63 3.2 → 5.9%,
  hold-out plain −6. Superseded 2026-11-28: the end on the array's world clock.
- [2026-11-28-opener-landed-at-press.diff](2026-11-28-opener-landed-at-press.diff): a combo's window opener logged
  inside its own slow-down landed at the press (replayrun.ts openerFirst): hold-outs plain 82.6 → 80.9%, 9a80 −27
  plain; the moved landings lose the logged facts keyed to their frame and the combo's cast-time effects. Kept
  instead: the press takes the window the opener opens (openerAhead), the landings unmoved.
- [2026-11-28-ult-event-stop-end-held-back.diff](2026-11-28-ult-event-stop-end-held-back.diff): held back (castassembly.ts
  was the placement agent's file), applied after that agent's merge (the break-combo branch, 2026-11-28): an
  ultimate's hitless cast event read at its stop's end
  when another's hit falls inside the stop a start at it would make (458b 84.37 s, Akekuri: her combo's INSIDE
  gone, her weapon's team ATK layers start at the ultimate's SP frames); earlier pending 84.7% either way (458b −3,
  04d4 +2, 3aa6 mixed), the rest unchanged.
- [2026-11-28-cooling-series.diff](2026-11-28-cooling-series.diff): a landing past a combo's last slot, going on with
  its detached series within the combo's cooldown, joined that cast (9c6e's Typhoeus array ticks 19–20); 9a80 −12
  plain (Si's next combo's slashes joined, her cooldown cut by her own Patronage), the extra ticks landed nowhere.
- [2026-11-28-entity-events.diff](2026-11-28-entity-events.diff): an event within its skill's cooldown at a hit of
  the operator's that isn't the skill's own taken for an entity's, not made (Purrchena's second combo and ultimate
  events); 99fb 190 → 160 plain (her second ultimate's buffs are what the log lists), Arcane's tick events unmoved.
  Superseded 2026-12-01: a narrower rule applied (entityevents.ts) once her chance outcomes come from the log (the
  loss was seed 1's rolls re-dealt).
- [2026-11-28-trigger-hits-at-once.diff](2026-11-28-trigger-hits-at-once.diff): every trigger's hits at its event's
  frame landed as it acts (actions.ts runActions, the general `now`); held back (the timing agent's file) and not
  adopted: Rossi's logs better, as with her kit's `now` alone, but 7910, 04d4, d4fb, d9e5, 00ae, 4d60 worse.
- [2026-12-01-kay-salvage-at-run.diff](2026-12-01-kay-salvage-at-run.diff): Kay's salvages judged when they run
  (only the weapons thrown, not three whenever one is); held back: af7c and 543f worse, because the replay never
  throws the weapon of a combo landed on its jumped path (projhit_2, G3), which the cast-time condition hid. Applied
  2026-12-01 once her combo's paths were in the kit (Kay's combo paths round): no log's verdicts moved (measure
  --logs af7c,2ca3,543f).
- [2026-12-01-landing-paths-every-jump.diff](2026-12-01-landing-paths-every-jump.diff): the replay deciding every
  conditional jump a kit leaves out by its landings (and the placement reading such a first landing from the press),
  not only a kit's reading jumps; dropped: ten other logs moved, 3f78 plain 159 → 123 and a hold-out worse.
- [2026-12-01-casts-from-sp-buffs.diff](2026-12-01-casts-from-sp-buffs.diff): a cast shown only by the runs of the
  buffs its SP grants give (f574's Akekuri combo on a shielded slug); held back (castassembly.ts, another lead's
  file): f574 −27.4 → −15.7%, plain 33 → 72, nothing else moved. Applied 2026-12-01 (the Purrchena round, measured
  again on its branch: the same, the several-targets row 9.0 → 6.1%).
- [2026-12-01-tail-guard-twins.diff](2026-12-01-tail-guard-twins.diff): the tail cut's free-hit guards leave a
  several-targets twin out; not adopted: 9c6e −6.9 → −7.5% (its 77.70 s burst is a trigger's, not the tail's).
- [2026-12-01-typhoeus-ultimate-idle.diff](2026-12-01-typhoeus-ultimate-idle.diff): Typhoeus's ultimate starts her
  idle hover 5 s after its frame 89 (a stand-in for a longer idle after an ultimate): 2ca3 plain 59 → 63, damage −8.5 →
  −5.6%, d9e5 and 00ae unchanged; no data reading gives it. Superseded the same day: 2ca3's long hover was a
  whole-game pause (LogFixture.pauses: plain 59 → 115, −8.5 → +3.3%), in-game test 116 decided by the logs.
- [2026-12-01-typhoeus-land-at-14.diff](2026-12-01-typhoeus-land-at-14.diff): Typhoeus's idle hover ends at
  floating_end's frame 14, not 8: bb80 +0.7 → +0.1%, nothing else moved; dropped (a window's instant action runs at
  its start: the 5th shot's ends the hover at its frame 15 by the logs' listings).
- [2026-12-01-battle-skill-event-floor.diff](2026-12-01-battle-skill-event-floor.diff): a battle skill not placed
  before its own cast event (within 150 ms): bb80 +0.7 → +0.1%, 2de9 and 4d60 better, but d774 plain 409 → 395
  (mismatch 6 → 17), 1cd1, 9090 and 9c6e one or two worse; dropped.
- [2026-12-01-no-purge-at-kills.diff](2026-12-01-no-purge-at-kills.diff): in a fight read per target, no purge at a
  logged kill; not adopted: 6339 −4.5 → +5.3% (the dead slug's statuses kept); Si's Artful Intent alone carried past
  the death instead (targets.ts carriedPastKills: 6339 −4.5 → +0.2%).
- [2026-12-01-tower21-sp-regen.diff](2026-12-01-tower21-sp-regen.diff): Tower 21's "SP Regen Rate: {atb:0%}" read as
  regeneration × 0.7; dropped: no verdict moved, the logged casts' SP shortfall 96 → 229 SP (six fights newly short).
- [2026-12-01-damage-clocks.diff](2026-12-01-damage-clocks.diff): an unlisted own buff's end read from its holder's
  hits' damage as a clock of the hidden holds (Rossi's combo crit buff); dropped: no development log better, 9d9b −13
  plain (another team's unlisted buffs bounding the holds).
- [2026-12-02-follower-landings-from-log.diff](2026-12-02-follower-landings-from-log.diff) (held back for the lead:
  enginecheck.ts and the readings' registry were other agents' files): a replay-only landing of a followsControlled
  hit (Liino's beats and finale) left out of the totals, the log deciding its reach; development 9 better, 2 worse
  (offsets undone), mean |damage error| 1.5 → 1.4%, hold-outs 1 better, 1 worse; fits the log by construction.
- [2026-12-02-window-reaction-first.diff](2026-12-02-window-reaction-first.diff): Arcane's WILL touch from her window's
  first opener (engine reading `window-reaction` `first`); dropped: 489c and c627 (windows refreshed by a later
  Cryst, the touch Cryst) worse, e30b −9.3 → −0.6%.
- [2026-12-02-burst-stops-every.diff](2026-12-02-burst-stops-every.diff): an Arts Burst held by its own operator's
  combo slow-down too (engine reading `burst-stops` `every`); dropped: one burst each way (2495 better, e82d worse),
  2495's 48.83 s burst still before Liino's stop.
- [2026-12-02-no-enemy-needed.diff](2026-12-02-no-enemy-needed.diff): a cut of a tail no enemy was there for undone
  by `needed` (replayrun.ts NO_ENEMY_NEEDED true); dropped: only 543f moves, its right cut undone (plain 249 → 167),
  the loss is Arcane's touch element (test 33).
- [2026-12-02-si-immobilization-holds-nothing.diff](2026-12-02-si-immobilization-holds-nothing.diff): Si's
  Immobilization without its freeze (as Tangtang's stare, round 32); dropped: development plain +0.2 but the
  hold-out's |damage error| 7.0 → 7.4%, 7b54 and 1b17 worse.
- [2026-12-02-solemn-int-once.diff](2026-12-02-solemn-int-once.diff): Solemn Phalanx's INT triggers once per fight
  (`maxCount` 1, round 31's reading of its listener's maxTriggerCnt 1); dropped: the three "once" fights worse too
  (00ae plain 705 → 574): their damage has the buffs, the export stops listing them; hold-out 6.8 → 7.9%.
- [2026-12-02-pull-within-20s.diff](2026-12-02-pull-within-20s.diff): a Si press past 20 s of her battle skill's hit is
  Artful Intent's ending press, no Initial Stroke (castassembly.ts PULL_WITHIN_MS, replayrun.ts replayedSkill's unseen
  press); dropped: 7b54 2.7 → −17.8% (its 24.81 s stroke took the Link stack the 29.50 s hit lacks without it), 8056
  plain 518 → 504 (strokes past 20 s across the boss's phase pause).
- [2026-12-02-si-death-linkline.diff](2026-12-02-si-death-linkline.diff) (held back for the lead: Si's kit was the
  hit-stop agent's file in round 34): the Inksoul at a death that carries her Artful Intent (inkhurteffect's linkline),
  so the next press is no Initial Stroke; 7b54 plain 151 → 171, mismatch 46 → 36, its 47 s combo 2 layers; total
  2.5 → −9.7% (an offset undone). Apply after the merge.
- [2026-12-02-unread-twins.diff](2026-12-02-unread-twins.diff): landing-less hits of one key, ms and value on two
  targets (6339's 19.91 s Inksoul bursts, one slug +60,940 over its HP); dropped: no verdict moved, and the twin's new
  target takes an id no landing names, so 6339's next 28 hits leave their landing's target (tests/target-statuses).
- [2026-12-02-lastrite-combo-freeze-holds.diff](2026-12-02-lastrite-combo-freeze-holds.diff): Last Rite's combo's
  2 s enemy dilation (buff_chr_0026_lastrite_combo_skill_hitstop) as a timeDilation trigger holding the enemy's clock
  and debuffs: all four of her logs that move read worse (9555 plain 252 → 226); dropped (round 34's hit-stop branch).
- [2026-12-02-window-shut-seen-consumed.diff](2026-12-02-window-shut-seen-consumed.diff): a press found its window
  shut reads the event the cooldown kept out, under the default `window-reaction` `consumed` too (round 34; adopted
  under `press`); dropped: 543f plain 249 → 170 (the touch Cryst, not the Nature its chain needs), though 1cd1 and one
  hold-out (plain +37) better.
- [2026-12-02-hp-check-assignment.diff](2026-12-02-hp-check-assignment.diff): the several-targets assignment holds
  each target's damage to the fixture's HP (as a filter or a tie-break) and moves a buff's applying hit to the target
  that had it (round 35); dropped: the sums near the HP but no verdict better (filter: f574 −15.7 → −18.7%; tie-break:
  7b54's total by a replay-only burst).
- [2026-12-02-physical-freeze-holds.diff](2026-12-02-physical-freeze-holds.diff): a Crush's, Breach's or Shatter's
  own layer-1 dilation (2–14 frames by the stacks consumed) holding the enemy's clock (`enemy`) or the attacker's too
  (`both`), as engine assumption `physical-freeze`: `enemy` mixed to worse (d572 plain 1056 → 1046: Mi Fu's combo
  Susceptibility held past its logged end by her own Crushes), `both` worse; dropped (round 35's freezes branch).
- [2026-12-02-batch-tiebreak-reverse.diff](2026-12-02-batch-tiebreak-reverse.diff): two operators' hits at one logged
  ms the Stagger bars don't order land the higher operator ID first (schedule.ts TIEBREAK); dropped: 13 better, 19
  worse, 13 mixed (00ae plain 706 → 728, but 1b17 orders one pair both ways: no static order fits; round 35 order).
- [2026-12-03-tail-end-zero.diff](2026-12-03-tail-end-zero.diff): tailCuts' `fight-end` guard off (TAIL_END_MS 0);
  dropped: the hold-outs' cast-tail kind unmoved, one hold-out and 92b4 worse (round 36 error kinds).
- [2026-12-03-window-reaction-same-instant.diff](2026-12-03-window-reaction-same-instant.diff) (held back for the
  lead: actions.ts and casting.ts were the one-sided agent's): `window-reaction` defaults to `press`, and a reaction at
  the combo press's own instant (within 10 frames of the placed cast) gives the infliction it consumed; development
  plain 84.9 → 86.0%, |damage error| 1.4 → 1.1% (c28e +5.6 → +1.7%, e30b −9.1 → −0.5%, beff −0.2 → +0.1%), hold-out
  mismatch 9.0 → 8.9%, |damage error| 4.1 → 3.7%, plain 75.9 → 75.6% (2 better, 2 mixed). Applied in round 38
  (combo window element): the default since.
- [2026-12-03-window-reaction-refresh-or-logged-press.diff](2026-12-03-window-reaction-refresh-or-logged-press.diff):
  the same-instant rule's bound from the game's side: a reaction refreshing an open window, or one at the combo's
  logged press; dropped: "refresh" ties the 10 frames on the development logs and one hold-out is worse, "logged"
  loses 6a02 (its press logged 510 ms after the Corrosion, the touch Cryst) (round 38 combo window element).
- [2026-12-03-tower25-cd-reduction-length.diff](2026-12-03-tower25-cd-reduction-length.diff): Tower 25's combo
  cooldown reduction as a length multiplier (1 − 0.04 n, none from 25 layers) in place of the 1 + 0.04 n recovery
  rate; dropped: the six development Tower 25 logs unmoved (the late COOLDOWN pairs are records only), one hold-out
  worse (round 38 combo window element, lead 2; resources.ts is the stages agent's file).
- [2026-12-03-si-batched-combo-starts.diff](2026-12-03-si-batched-combo-starts.diff): a combo's first landings
  batched inside its own slow-down date its start by the batch's latest slot (Si's combos 8 frames earlier, −5 ms
  against their later slashes); dropped: on main at f3b624c development plain 86.1 → 86.0%, hold-out mismatch 8.8 →
  8.9%, |damage error| 3.6 → 3.7% (db87's Laevatain press, 6a02's and c7dd's Corrosion read well only with the late
  stop: the world held longer at Si's combo than the curve says) (round 38 slow-downs, lead 1). Refreshed on 4283614
  and measured again by round 39's combo-hold agent: the same groups; no hold of Si's own (her teammates' excess after
  her combo is every combo's), db87 wants combo-operator-hold `6f`, which costs more elsewhere, 6a02, c7dd and 802e
  are the hidden holds re-placed.
- [2026-12-04-ultimate-event-press-over-hit.diff](2026-12-04-ultimate-event-press-over-hit.diff): a hitless
  ultimate inside another's stop, a press at its event over another operator's logged hit, read at its stop's end
  (dbae's Xaihi Amp 1.32 s late); dropped: no group moved, dbae mixed (−3.0 → +2.7%, Liino's stop then moved by
  heldStart), f00d mixed (one-sided +7%), 458b worse (round 41 Si's record).
- [2026-12-03-debuff-reader-death-target.diff](2026-12-03-debuff-reader-death-target.diff): Si's Inksoul (a
  targetDeath trigger reading her Artful Intent on the enemy) only at the death of the target her last logged applying
  hit is on; not measured, dropped from the replay view: 7b54's 25.77 s burst stays (the 24.81 s press pulls the
  Inksoul), 6339's logged 19.91 s burst is lost (the assignment puts her 4.53 s hit on another slug: one hit marks every
  slug it reaches). Needs the Artful Intent per target and its record per marked slug (round 38 several targets).
- [2026-12-04-probes-unlogged-rename.diff](2026-12-04-probes-unlogged-rename.diff): applied by the lead after the merge (round 40,
  agent B: scripts/ was agent A's): three probes' `m.cast.missed` as `m.cast.unlogged`, the rename of the
  round-39-several-targets report point 3; scripts/probes isn't typechecked, so the stale field reads as undefined.
- [2026-12-04-target-situation-enemy.diff](2026-12-04-target-situation-enemy.diff): round 42 agent B, held back: a
  twin's hit read with its own target's statuses in its Situation's `enemy` too (atTargetSituation); no verdict moved
  on the six several-targets logs.
- [2026-12-04-first-in-frame-forced.diff](2026-12-04-first-in-frame-forced.diff): round 41 several targets, lead 3:
  a forced reaction first in a frame's hits (schedule.ts FIRST_IN_FRAME `forced`, the flip probe's 11 of 14) in place
  of round 39's consumer; development plain 86.5 → 86.1%, 9 better / 13 worse (fc63 685 → 574), hold-out level.
  `forced-consumer` alike (9 / 11).
- [2026-12-04-first-in-frame-consumer-forced.diff](2026-12-04-first-in-frame-consumer-forced.diff): round 41 several
  targets, lead 3: the consumer first, then a forced reaction; development 86.5 → 86.4%, 7 / 8, hold-out level: not
  better than the consumer rule alone.
- [2026-12-04-funnel-0014-combo-burst-before-damage.diff](2026-12-04-funnel-0014-combo-burst-before-damage.diff): round
  43 operator bias: OBJ Arts Identifier's combo-burst team buff before the burst's damage, as wpn_funnel_0008's,
  0016's and 0020's were made; no log has the weapon, and its buff's note reads the other way.
- [2026-12-04-detached-hit-keeps-jump.diff](2026-12-04-detached-hit-keeps-jump.diff): round 43 (time gates): a
  detached hit launched before a kit jump doesn't drop it (replayCast's JUMPDROP check); development unchanged
  (f879's Laevatain lock only), hold-out 1 worse (plain 75.9 → 75.7%).
- [2026-12-05-combo-window-cooldown-merged.diff](2026-12-05-combo-window-cooldown-merged.diff): round 47 (combo
  windows): a combo trigger during the cooldown opens the window and merges with a later event's; shut presses
  development 108 → 44, but 9c0b and f4d7 worse (Si's finisher read a count kept from inside her cooldown); kept as
  combo-window-cooldown with the kept window replaced, not merged.
- [2026-12-05-combo-window-press-count-kept.diff](2026-12-05-combo-window-press-count-kept.diff): round 49 (combo
  gates): combo-window-press `kept` leaving the pressed window's count and source as they were; hold-outs plain
  76.0 → 75.8% (a stale count, the opener's window not taken); kept with the count used and the window replaced by
  the next event.
- [2026-12-05-revival-level-answer-at-return.diff](2026-12-05-revival-level-answer-at-return.diff): round 47 (stage
  events): the Si boss's level answer (SP set to its start) at the boss's return instead of the frame after its life's
  end; no verdict moved, SP short development 4 / 4 / 65 → 7 / 9 / 250 (3f78, 4a64, a9d7), earlier +2 logs (3aa6,
  d774), hold-out level: the team's presses inside the stretch put the cutscene's exit early.
- [2026-12-06-natural-sp-first.diff](2026-12-06-natural-sp-first.diff): round 51 (energy): a cast spends natural SP
  before returned SP; no verdict moved, energy short development 6 casts / 225 → 4 / 220, hold-outs 5 / 250 → 5 /
  245, earlier +1 (04d4, 2 energy): no data decides the order, the gain is a few energy.

- [2026-12-06-shared-timer-bounds.diff](2026-12-06-shared-timer-bounds.diff): round 51 (holds): a layered buff on one
  shared timer's episodes as hidden-hold bounds (holdinputs.ts sharedTimerBounds), beside the log ends kept
  (sharedTimerEnd); on top of the ends d4fb 899 → 896, de6a 324 → 322, 9d9b and c4f3 worse, hold-outs unchanged: the
  holds it places move other clocks more than the log ends leave to fix.
- [2026-12-06-leaving-edge-wide.diff](2026-12-06-leaving-edge-wide.diff): round 53 (stage): an away stretch's
  leaving edge 0.5 s before its last logged hit (enginecheck.ts LEAVING_EDGE_MS; kept 0.15 s): hold-out stage fights
  3.5 → 2.8%, 94e2 better, nothing worse, but a landing a step before the leaving hit is a whiff by position, which
  the owner's rule keeps undecided without an effect of its own.
- [2026-12-06-launched-landing-no-jumpdrop.diff](2026-12-06-launched-landing-no-jumpdrop.diff): round 53
  (Laevatain): a logged landing launched before a jump drops no jump (drivers.ts replayCast, by castBound as
  jumpCast); 96 of the development logs' 139 JUMPDROP lines gone, no verdict moved there, one hold-out mixed (plain
  −25): held back until her Melting Flame is right through a tail cut (1a77's lost use-up). Round 55 remade it on
  schedule.ts skippedBy and measured it again, alone (the same) and with the whiffed tail below (hold-outs worse):
  held back again.
- [2026-12-06-tail-whiff-cast-bound.diff](2026-12-06-tail-whiff-cast-bound.diff): round 55 (Laevatain): a cut
  unlogged tail whiffs (ReplayCastOptions.whiffFrom: its landings find nothing, its cast plays on, its use-ups
  apply) unless a landing the cut would stop had the enemy there (replayrun.ts TAIL_WHIFF), on top of the JUMPDROP
  diff above; development plain 87.3 → 87.4% (1a77's Melting Flame used up, plain 305 → 316), hold-outs plain
  76.1 → 75.3%, stage fights 67.4 → 66.2% (`no-enemy` alone: the same hold-outs, no development log moved).
- [2026-12-06-typhoeus-combo-shut.diff](2026-12-06-typhoeus-combo-shut.diff): round 55 (Typhoeus): her window
  triggers' openCombo `onCooldown: "shut"` (test 127's strict reading: a Sign during the cooldown opens nothing). No
  verdict moved, and her shut presses went 9 → 18: nine logged presses (00ae 75.23, c77c 47.63, fc63 99.03 among
  them) need the Sign from the cooldown that `trigger` keeps.
- [2026-12-07-situation-getter-literal.diff](2026-12-07-situation-getter-literal.diff): round 57 (speed): a lazy
  situationAt as an object literal of own getters (spread-safe); slower (a literal with getters costs ~2 µs to make,
  against 31 ns eager and 8.5 ns for a class with prototype getters).
- [2026-12-07-ink-melt-bare-combos.diff](2026-12-07-ink-melt-bare-combos.diff): round 59 (rule driver): Ink Melt's
  list with a bare Wulfgard and Ardelia combo after their sequences, under the combo cue that reads the queue:
  −6.54% ± 0.82 (32 fresh seeds, both starts; Wulfgard's alone −6.74% ± 0.78): the combos go out without their
  setup.
- [2026-12-08-operatorbuff-entry-cache.diff](2026-12-08-operatorbuff-entry-cache.diff): round 65 agent B (speed): a
  situation's operatorBuffs entries kept per ActiveBuff in a WeakMap; the lookup cost what the allocation had, replaced
  by listing the ActiveBuffs themselves.
- [2026-12-08-fixture-packed-shards.diff](2026-12-08-fixture-packed-shards.diff): round 66 agent C (the suites'
  time): the default suite as three single-worker vitest processes with their files packed by fixture
  (scripts/packed-shards.ts); one paired bench: wall 595 → 585 s, CPU 1885 → 1840 s (×0.98), 3785 tests both sides:
  no win beyond noise for a second way to run the suite.
- [2026-12-08-controlled-combo-unqueued.diff](2026-12-08-controlled-combo-unqueued.diff): round 67 agent A: the
  controlled operator's own combo (Typhoeus's floating combo) outside the icon queue; the unaided simulation's
  Typhoeus −44.7% → −31.8%; held back for in-game test 131 (and timing.ts was agent C's).
- [2026-12-09-forced-reaction-icon-first.diff](2026-12-09-forced-reaction-icon-first.diff): round 69 agent B: a combo
  icon a forced reaction lit fires before icons lit on the same frame (the logs: 19 of 19); the unaided simulation's
  10 main-team fights −19.9% → −21.4%, Liino's presses fit better; held back for in-game test 134 (timing.ts no one's).
- [2026-12-09-unaided-stagger-recover.diff](2026-12-09-unaided-stagger-recover.diff): round 69 agent D: the
  enemy's own Stagger refills the log shows (Rodin's phase move) as unaided enemy actions `recover`; 10 of the 12
  fights it moved worse (4e5e −10.3 → −27.2%): the simulation's Stagger deficit, and refillPoise ends a running Stagger.
- [2026-12-09-teammate-enhanced-chain-head.diff](2026-12-09-teammate-enhanced-chain-head.diff): round 69 agent D: a
  teammate's chain head is the enhanced basic attack its state maps the input to (Laevatain in Twilight swapped out);
  no log decides it (no enhanced attack in the logs is a teammate's), two examples moved.
- [2026-12-09-laevatain-battle-skill-change-timer.diff](2026-12-09-laevatain-battle-skill-change-timer.diff): round 69
  agent C: Laevatain's battle-skill button on its own 15 s (the ring's ChangeSkillAction), the enhanced basic attacks
  on Twilight; the log check's FORCED battle skills 3 → 8 (2 plain ones unforced, 7 enhanced ones past 15 s forced).
- [2026-12-20-teammate-start-short.diff](2026-12-20-teammate-start-short.diff): round 74 agent A: the teammates'
  start delays shorter (melee 1.5 s, ranged and far 1 s) with a 6, 7 or 8 s pause; the forced run's teammate steps
  overfill every stretch of 2–8 s (+75 to +103% in 2–4 s), the per-operator spread no smaller.
- [2026-12-20-unaided-typhoeus-no-lock.diff](2026-12-20-unaided-typhoeus-no-lock.diff): round 74 agent C, a bound:
  Typhoeus's casts hold none of her presses in the unaided simulation; her mean −30.3% → −30.8% (fights swing both
  ways by her combo and hover cascades): her cast locks are not her deficit.
- [2026-12-20-unaided-typhoeus-forced-combo-windows.diff](2026-12-20-unaided-typhoeus-forced-combo-windows.diff): round
  74 agent C, a bound: Typhoeus's combo window forced at each logged combo in the unaided run; her mean −30.3% →
  −24.5% (1d91 −49.8 → −4.8%, af7c, 00ae): the Signs the simulation doesn't make, 8 of them the check's own forced
  windows.
- [2026-12-21-check-run-chain-sharing.diff](2026-12-21-check-run-chain-sharing.diff): round 78 agent B, speed:
  checkRuleRun's run without a press shared by its 2 s check and readAfter; the verdicts the same, no CPU gain (readAfter
  runs on few presses).
- [2026-12-21-guide-quiet-frames.diff](2026-12-21-guide-quiet-frames.diff): round 78 agent B, speed: the guided
  search's analysis copying its cues' answers over the frames the rule driver didn't visit; the same records, no CPU
  gain (the driver visits most frames).
- [2026-12-21-guided-confirm-first.diff](2026-12-21-guided-confirm-first.diff): round 81 agent C, speed: the guided
  search's confirm seeds in two stages as its screen; no candidate sent on was below the bar after twice the screen
  seeds (0 of 13 in three censuses), so no run saved.
- [2026-12-21-state-copy-literal.diff](2026-12-21-state-copy-literal.diff): round 79, speed: a TimelineState copied
  as one eager literal of every field (copyState) at the five hottest state spread sites, in place of the
  spread of the 34-key state; the digests the same, CPU ×0.98–×0.99 within the noise: the state's copies cost about
  2% of a rule run and 1% of a log replay (scripts/probes/speed/spreads.ts), so no state-sharing redesign was kept.
- [2026-12-22-ring-end-late-path.diff](2026-12-22-ring-end-late-path.diff): round 89 (Rossi): the placement gives a
  sequence 2 whose perfect start lies past the ring's end the late path (logcasts.ts skipNeeds' `until`): 6 of 53
  casts, each across several teammates' stops; 6a02 plain 569 → 559, no log better by more than a hit: held back.
- [2026-12-22-typhoeus-kept-under-shut.diff](2026-12-22-typhoeus-kept-under-shut.diff): round 94: Typhoeus's four window
  triggers name `onCooldown: "trigger"` themselves, so the engine's combo-window-cooldown default can move to `shut` without
  her; no change under today's default. Held back with that default, for the lead. Superseded in round 99: her icon comes
  up at the cooldown's end with 8 Signs (docs/design/assumptions.md combo-window-cooldown).

- [2026-12-23-guided-wait-combo.diff](2026-12-23-guided-wait-combo.diff): round 98: a guided-search edit that lets a
  press wait for a combo whose window its trigger loses to the cooldown (`shut`): of 22 on six lists none gained beyond
  the noise, eight lost by over twice it, up to 18%.
- [2026-12-24-guided-ultimate-pairs.diff](2026-12-24-guided-ultimate-pairs.diff): round 113: a guided-search edit that
  presses two ultimates together once both are ready, in place of their own rules. The four of 35 searches that kept one end
  +1.89 ± 1.62% better than without it.
- [2026-12-23-hitless-presses-played.diff](2026-12-23-hitless-presses-played.diff): round 102: a logged battle skill, combo or
  ultimate with no hit is played unless the log contradicts it: 240 of 312 can't start, and of the rest two logs got better,
  three worse, the hold-outs 0 against 2; the SP the replay lacks at logged casts 65 → 166 (development).
- [2026-12-23-unaided-icon-run-out-tolerance.diff](2026-12-23-unaided-icon-run-out-tolerance.diff): round 102: the unaided
  simulation makes a combo whose icon ran out up to 5 frames before its press: two of 97 fights move, the mean doesn't.
- [2026-12-23-press-uses-icon-up-the-kept-window.diff](2026-12-23-press-uses-icon-up-the-kept-window.diff): round 106's change, in
  reverse what it dropped: a combo window left open by its press for a second one (`kept`), and an own combo that lights no icon.

- [2026-12-24-gear-screen-every-proposal.diff](2026-12-24-gear-screen-every-proposal.diff): round 108: the gear step plays
  every loadout it proposes on 4 seeds and races the best eight on both starts: behind round 104's way on one team of
  five (−2.2% ± 0.8), level on three, and dearer.
- [2026-12-24-expected-combo-icons.diff](2026-12-24-expected-combo-icons.diff): round 117: a profile's own delay for
  combo icons an own skill lit, and a combo's delay counted from the last press: −2 to +2% as the logs have it, no
  team's or list's place changed beyond its error.
- [2026-12-24-sp-alone-at-a-glance.diff](2026-12-24-sp-alone-at-a-glance.diff): round 119's plan: SP alone is seen at a
  glance, not a visible buff or the stacks, and a ready ultimate takes the attention: two wordings of one sign up to 2.4%
  apart, and the player kept from the gauges for a fifth of the fight.
- [2026-12-24-when-sp-is-seen-at-a-glance.diff](2026-12-24-when-sp-is-seen-at-a-glance.diff): round 119's prototype, a
  mode each: only where SP is the last thing missing (no better), what was seen stays seen (−2 to +4%), no delay of the
  gauge's own as the longest (some lists −30 to −55%).
- [2026-12-24-one-running-core.diff](2026-12-24-one-running-core.diff): rounds 109 and 115: one running lean core for all
  fights of a process, loaded anew when another plays: a gear step ×0.97 and ×0.99, a guided search and a candidate
  undecided.
- [2026-12-25-search-waiting-ultimate.diff](2026-12-25-search-waiting-ultimate.diff): round 124: the timeline search
  offers an ultimate that waits for another's cinematic beside what can start now: a single width moves both ways, the
  10 s case it was for doesn't.
- [2026-12-25-zhuangfy-attack2-flight.diff](2026-12-25-zhuangfy-attack2-flight.diff): round 128, held back: Zhuang Fangyi's
  attack 2 lands its swords a measured flight after their launch; the hold-outs get worse by it, and no development log
  shows why.
- [2026-12-25-tail-cut-outlives-cast.diff](2026-12-25-tail-cut-outlives-cast.diff): round 128: a replay's tail cut that
  still drops the cast's throws once an ultimate has ended the cast; no log needs it.
- [2026-12-25-tail-guards-unheld.diff](2026-12-25-tail-guards-unheld.diff): round 128: the tail guards ask for a throw's
  frame without its own operator's ultimate's stop; two development fights and one hold-out worse, none better.
- [2026-12-26-log-check-on-the-lean-core.diff](2026-12-26-log-check-on-the-lean-core.diff): round 136: a logged fight's
  placed casts played on the lean core, a sketch for [round 138](../design/lean-core-stage5.md): 79.4% of
  the hits within ±1 on 59 fights, the old check 89.0%; `--states` says where the two engines' states first part.
- [2026-12-26-knocked-down.diff](2026-12-26-knocked-down.diff): round 137's experiment: an enemy's attack puts the
  controlled operator down for a while; 2% of a team's DPS for each such hit a minute, 3 to 4% with Laevatain
  ([failed-dodge.md](../design/failed-dodge.md)).
- [2026-12-26-due-by-what-was-held.diff](2026-12-26-due-by-what-was-held.diff): round 139's prototype in the core: what
  falls due inside a slow-down comes by what it has held until then, not by all it takes; five teams −0.27 to +0.30%
  under the fast player, and the logs can't tell ([open-problems.md](../open-problems.md) "Known model errors" 10).
- [2026-12-26-core-check-inputs-off.diff](2026-12-26-core-check-inputs-off.diff): round 138's measurement: a logged fight
  on the lean core counted as the scoreboard counts it, with each thing it is told left out in turn
  ([the numbers](../design/lean-core-stage5.md)).
- [2026-12-26-status-crits-heard.diff](2026-12-26-status-crits-heard.diff): round 138, held back for round 142: a status's
  own crit is drawn and heard by the triggers on crits, in both engines ([open-problems.md](../open-problems.md) "Known
  model errors" 12).
