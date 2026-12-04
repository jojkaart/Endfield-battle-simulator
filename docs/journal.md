# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 283 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

## 2026-12-04: Round 43 resources: the replay's SP and ultimate energy against the logged casts, Arcane's bar after Gloompurge Arcana

**Goal.** Round 43, agent "resources" (base 7a4a1cb, beside the operator-bias and cast-length agents): do the
engine's resource rules allow the casts players made, and no more? A rule that gives too little keeps a simulated
team from what players cast; one that gives too much lets it cast more often than the game. First a measure per
operator over the development logs, then the largest lacks by mechanism, then the upper bound.

**Done.**
- **The measure.** BuffReplay.ultimates (buffreplay.ts ultimateEnergies): each made ultimate's bar at the press, the
  overflow a full bar lost since its operator's previous ultimate, and the gain by source (`sp` the team's 0.065 per
  natural SP, `hits`, `kit:<trigger>`) from the state's energyGained. `efsim zmdlogs resources <fixture…|--all>`
  (resourcesview.ts): the TOPUP casts per caster and skill kind, the SP income by source, a row per operator (later
  ultimates, short, lacked, least and median ratio of bar plus overflow over the cost, first ultimates apart), the
  short presses, the energy SKIPs and forced casts; `--json` a record per fight. Snapshot keys `energy short` /
  `energy short casts` (describing: accuracy.ts isDescribingKey) and measure's "Ultimate energy the replay lacked"
  line beside the SP one, hold-outs as sums. The probe scripts/probes/resources/ultimates.ts gives one log's detail.
- **Arcane's bar after her second ultimate** (chr_0032_lizhiyan.json `ult2_ends_arcana`): ultimate_skill2's
  FinishBuffAdvanced (finishAll) at frames 0–3 ends buff_chr_0032_lizhiyan_ultimate_skill_listener and its layer, so
  the cast ends Gloompurge Arcana and its energy block; the kit kept the window 10 s, so her gains after the cast
  were lost. fc63's 82.57 s ultimate 56.6 → 100.4 of 100, 6a02's 74.50 s 66.2 → 104.1. In-game test 32 is answered
  by it. tests/resources-arcane.test.ts pins fc63's.

**Numbers.** `zmdlogs resources --all` (100 development fights): later ultimates short 22 / 222 by 672 energy → 13
by 475; Arcane 11 → 2. SP unchanged: 17 TOPUP casts, 290 SP in 11 fights. Measure at 4ad0d94 against 7a4a1cb: no
log's verdicts moved in any group; the energy line (new key, so from 0): development 7 logs / 13 casts / 474,
hold-outs 3 logs / 6 casts / 300. The Arcane commit alone (b7c3263 against 4220696): no verdict moved; energy short development 14
logs / 21 casts / 641 → 7 / 13 / 474, earlier 1 / 1 / 30 → 0, hold-outs 6 logs / 10 casts / 405 → 3 / 6 / 300. team-ab
(the two Arcane teams moved): estella-si-akekuri-arcane sustained +2.25% (full energy) / +3.93% (zero), Arcane's
share 7.0 → 7.8% / 7.5 → 6.9% at seed 1001; typhoeus-arcane-liino-perlica +0.65% / −0.79% (within one sd), its bot
at full energy −8.09% (the bot's own rotation over Arcane's earlier refill; not looked into further); the scenarios' fixed
60 s timelines +0.00%. smoke passed.

**Decisions.**
- A lack counts only at a later ultimate: a first one's start bar is unknown (132 of 327 first ultimates short,
  many pressed at 0 in the first seconds: players start with energy). The upper bound reads the later presses too:
  a first press's ratio bounds nothing while the start is unknown.
- The ratio adds the overflow a full bar lost: a press long after full reads above 1 rather than capped at 1.
- The helpers (energyLack, laterUltimate, ENERGY_LACK_MARGIN 0.5) live beside BuffReplay in buffreplay.ts, so
  snapshotentry.ts and the view read one definition without an import cycle.

**Open.** open-problems "Resources": the Si boss's revival (3f78, 4a64: the whole team short after the ~21 s gap;
the boss's files not fetched), f00d's Laevatain inside Twilight's block, 2ffa's Endministrator (placement),
Wulfgard's least ratio 1.18 (six presses), the start bar and Tower 19's max-energy start (text only, unread). The
team rate is ruled out as generally off: most operators' least ratio is 1.00–1.05.

**Dead ends and problems.** `zmdlogs resources --all` replays every fight (about 40 min under the lock's queue); a
run started before the kit change was stopped and run again at HEAD. The boss's data needs a network fetch, which
this round had none of.

## 2026-12-04: Round 43 operator bias: the signed bias measure and what it ranks

**Goal.** Round 43's "operator bias" question (base 7a4a1cb): which operators the engine gets consistently high or
low on the hits it matches, and why. The scoreboard's |damage error| and "own matched" share are unsigned: a +2% in
every fight and ±2% noise read the same, but only the first skews a team comparison.

**Done.**

- **The measure** (packages/logs bias.ts `operatorBias`): per operator and fight, counted ÷ logged − 1 over its
  matched landings, in total and per skill kind (basic, battle, combo, ultimate, trigger, status). Left out, and
  counted per operator: a hit whose crit the log doesn't give (TotalsCrit "expected"), a capped kill, a several-targets
  twin (a landing counted on two targets, or two parts on one logged hit; only parts with a `target`, so a volley's
  projectiles sharing skill, hit and frame aren't twins: the first version called 123 of 0c14's Rossi and Si hits
  twins). A recorded burst counts at its own share.
  - The snapshots' describing key `bias operator <id>` (snapshotentry.ts operatorBiasKey; scripts/accuracy.ts
    `isDescribingKey`, and `isHoldoutOmittedKey`: never in a hold-out's entry).
  - docs/accuracy.md's By operator table: Bias mean, median, spread, beyond ±2%, and a line over every
    operator-fight.
  - measure's "Operator bias" lines (measure-worker Shares.bias): per group operator-fights, mean, mean |bias|,
    beyond ±2%, and the development operators whose mean moved; the hold-outs one aggregate
    (tests/holdout-blindness.test.ts: a hold-out-only operator in its fixture would fail a leak).
  - `node scripts/probes/bias/operator-bias.ts --fights`: per operator ranked by |mean| × share, per kind and per
    fight, the hits left out.
- **At the base:** development 260 operator-fights, mean −0.16%, mean |bias| 1.01%, 34 beyond ±2%; the hold-outs
  116, mean +1.60%, mean |bias| 2.58%, 21 beyond. The ranking: Avywenna (−1.51%, two fights), Ember (−2.23%, median
  −1.75%), the Endministrator (c703 −4.0%), Chen (f574), Typhoeus (three fights), then Arcane: 71 fights, mean
  −1.20%, median −0.44%, her status kind −2.19% (pooled −2.09%).
- **Fixed: burst-made weapon debuffs missed the bursting hit.** wpn_funnel_0008's (Detonation Unit), wpn_funnel_0016's
  WILL burst and wpn_funnel_0020's triggers (abilityEvent 127, the wielder applies an Arts Burst) act before the
  burst's damage (`beforeDamage`), as wpn_funnel_0019's did: d774's first bursts read ×1.144 off, the debuff's value
  at its skill level 4, 85b2's and 1cd1's ×1.252 at level 9; 543f's Nature bursts plain with 0020's layer. Measured
  one at a time against the plain tree: 0008 development 6 better, 0 worse, hold-outs 2 better; 0016 development 19
  better, 1 worse, hold-outs 12 better, 0 worse; 0020 543f plain 260 → 264. Arcane −1.20 → −0.4% (median −0.4 → +0.0%, beyond ±2% 15 → 6 of 71 fights).
- **Scoreboard** (snapshots:update against the snapshots at 7a4a1cb):
  - verified plain 78.9 → 79.2%, |damage error| 1.5 → 1.4% (2 better, 1 mixed);
  - development plain 87.0 → 87.1%, mismatch 2.6%, |damage error| 0.9% (25 better, 0 worse, 9 mixed);
  - hold-out plain 75.9 → 76.0%, mismatch 8.8%, |damage error| 3.5% (14 better, 0 worse, 3 mixed);
  - earlier plain 86.8 → 86.9% (5 better); several targets plain 85.4 → 85.9%, |damage error| 3.2 → 3.5% (7b54
    4.9 → 6.8%: within ±5% 5 → 4 of 6);
  - bias: every operator-fight (no hold-out) mean −0.3 → −0.1%, mean |bias| 1.2 → 1.0%, beyond ±2% 68 → 58; the
    hold-outs' aggregate +1.60 → +1.67%, mean |bias| 2.58%, 21 beyond (measure).
  - the snapshots gained `bias operator <id>` (keys added only in 46 logs, 183 keys); tests/hitexport.test.ts
    allows a burst's hit a difference (0eef 3.73 s reads plain with the WILL burst debuff the log doesn't list).
- **team-ab** (--base 7a4a1cb): two teams moved, each by a few hundredths: estella-si-akekuri-arcane sustained DPS +0.01% (full and zero energy; its 60 s timeline +0.06% / +0.03%), typhoeus-arcane-liino-perlica +0.02% (timeline +0.02% / +0.03%). Both carry Solemn Phalanx: its WILL burst debuff now on each burst's own hit; Arcane's share stays about 7%.

**Not changed, and why** (docs/open-problems.md "Operator bias").

- Avywenna's 9847 stretch and Ember's talent layers are the log check's (a listing that lags, layers the totals take
  from the listing where the verdict assumes more), not their kits; Ember's layers come from the enemy's hits.
- The Endministrator's c703 bursts read only Staggered: a Stagger timing question.
- Purrchena's 04d4 is a build offset (fit-build: two attribute nodes, weapon level 87), the fixture's.
- Chen's Swordmancer hit takes the layer her skill hit makes in the replay, not in the game: 1% of her damage.
- The brief's other candidates (Laevatain, Perlica, Estella, Yvonne, Ardelia) have medians within ±0.5%: their
  unsigned "own matched" share counted crit-expected hits and mismatches.
- wpn_funnel_0014's combo burst: no log has it (docs/tried/2026-12-04-funnel-0014-combo-burst-before-damage.diff).

## 2026-12-04: Round 42 friction agent A: the lock's workers and repoint, record summary, probes checked

**Goal.** Friction round 42, agent A ("tools", base 3abe499, beside agent B): the lock queue (the round-41-si-record
report point 2, the round-41-tangtang report point 1, the round-41-several-targets report point 5), every recorded
burst at once (the round-41-si-record report point 1), the probes' help and checks (the round-41-several-targets
report point 3, the backlog-after-round-40 point 6), measure's digests (backlog points 1, 2), cli-ab, zmdlogs-move
and identity (backlog points 3–5), and the round's paperwork. Nothing could move a number.

**Done.**
- **The lock** (testlock.ts, with-lock.ts, measure.ts). `with-lock --workers <n>`: a job of n threads is a single
  job weighing n of the three single slots (weightOf, singlesToEnd), so single jobs run on the cores left. A holder
  past its expected time reads "overdue by m min" in `--status` and the heartbeat, and its waiters say their
  estimate is a floor. `npm run measure -- --repoint [<pid>]` writes a `.repoint` file beside this worktree's
  waiting measure ticket; the waiter takes it before it may go, so the run reads a new snapshot from the same place
  in the queue (refused once started, for `--at` / `--live`, or a `--split` after HEAD moved).
- **measure.** `--explain-worse` names the top three counted parts per worse or mixed development log, each with its
  value before (the worker's part rows carry the logged value). Answers name their describing extras
  (WORKER_EXTRAS), and a kept answer without one prints "N of M answers predate …: --fresh". The plain run's
  decisions carry `ORDER:meets` / `ORDER:tiered` (scripts/order-meets.ts), so an order rule's variant runs with
  `--only-decided ORDER:tiered`.
- **`zmdlogs record --summary` / `--json`** over fixtures or `--all` (recordview.ts recordRows), development logs
  only.
- **Probes.** Every one of the 136 answers `--help` from its header before any work, and tsconfig.json and
  eslint.config.js now cover scripts/probes/**. tests/script-help.test.ts checks them, and lint:changed runs the
  typecheck when a probe changed.
- **zmdlogs-move.ts / split-module.ts** refuse to write over files that differ from HEAD (`--dirty`). identity
  prints the changed engine sources' `test-inputs --related` line after "the same". cli-ab's `--allow-fail` (round
  40) already compared a refusal, so the backlog-after-round-40 point 3 is closed as already so, with the output.
- **Paperwork.** The outcomes, the reports in docs/friction-done/ with docs/friction-done/2026-12-04-round-42.md,
  and docs/friction/2026-12-04-backlog-after-round-42.md. The backlog has no numbered point; two accuracy entries
  come from agent B's held-back parts.

**Checks.** `identity.ts --base 3abe499`: "Everything hashed is the same" (0 of 100 development logs, 0 of 29
hold-outs, a count). The related test files and lint:changed pass. The final snapshots:update and premerge after
the merge of main are in the hand-back.

**Decisions.**
- ORDER:meets alone reached 16 of 20 sampled logs, which would hardly narrow a run. The tiered count (a consumption
  or forced reaction at the meeting frame, the orders that can change a value) reached 10 of 20, so it is the one
  the docs name.
- A kept answer without the ORDER detail counts as reached: it is never silently left out.
- The probes' lint block relaxes five rules their style uses (non-null assertions, `any`, unused expressions,
  useless assignments, loss of precision) instead of rewriting them, because a probe may change only its `--help`
  and its types. eslint.config.js is no agent's file; the commit names it.

**Dead ends.**
- The first related-tests run had logcasts-landings time out at load 9; it passed alone in 115 s.
- holdout-blindness and landing-value-readers each needed a new export listed (engineSourcesLine; recordRows's
  landing value, labelled as the landing's own).

## 2026-12-04: Round 42 agent B: per-target landing facts, join rules as a list, the own-stop rule named

**Goal.** Friction round 42, agent B ("structure", base 3abe499, beside agent A, who does the round's paperwork):
the round-41-several-targets report points 1–2, the round-41-tangtang report point 2 and the round-41-si-record
report point 3. Every change had to preserve behaviour.

**Done.**
- **A landing's per-target facts in one record** (landing.ts, state.ts, damage.ts, enginecheck.ts). landHit's
  other-target loop is now `landOnOthers`, which returns a `TargetLanding` per target (its statuses before the
  hit's applications, what they consumed there). `withOtherTargets` joins them to the landing's record by its index in
  TimelineState.hits, which replaces the lookup by identity. damage.ts `TARGET_SITUATION_KEYS` / `TargetSituation`
  name a Situation's per-target fields. enginecheck.ts `atTargetSituation` applies a target's part in one place.
  landHit's doc and docs/design/timeline.md "A landing's phases" list the phases in order.
- **placeWith's join rules as a list** (joins.ts `JOIN_RULES`, modelled on twins.ts): same ultimate, channel,
  cooldown, cooling, own uncuttable, remainder, and the first that holds takes the landing. PlacedJoin.rule names the
  rule and `by` is unchanged. With `--choices`, a cast that opened records the channel rule's failed conditions
  (NotJoined.failed, the same words as before) and every other rule within its reach (NotJoined.rules, "other rules: …").
- **The own-stop rule named** (logcasts.ts heldStart, clock.ts slowDown's comment, tests/placement-cases.test.ts).
  heldStart's doc names how the placement and the timeline disagree. heldStart's new `own` argument gives the
  timeline's answer, but no caller passes it. The test pins both answers at dbae (5.03 s against the replay's
  5.70 s) and the in-turn moves at e82d, fc63 and 1d91.

**Checks.** `identity.ts --base 3abe499`: everything the same, the hold-outs included (a count). `cli-ab 3abe499
--placement --summary`: the placement of every log (100) is the same. team-ab: every team's own fight is the same.
Smoke passed. snapshots:update: "No log's verdicts moved", and the snapshots and docs/accuracy.md didn't change.

**Decisions.** The report's `landOnOthers` before the record would change the order of phases. The other targets
read buffs and stacks that the first target's late phase leaves. So the loop keeps its place, and the record is
completed at its index. The join rules' order puts the channel's rule before the exceptions (cooling, own uncuttable).
With cooling first, every ordinary combo join was credited to the cooling rule while `by` stayed the same, and the
placement summary didn't show it (only `cli-ab -- zmdlogs casts c28e --joins` did).

**Held back.** The situation's `enemy` per target too (the report's wholesale form). On the six several-targets
logs no verdict moved. It is an accuracy change: docs/tried/2026-12-04-target-situation-enemy.diff. One rule for the
placement and the timeline moves the placement, so it goes on the next backlog's accuracy list (round 41's try:
docs/tried/2026-12-04-ultimate-event-press-over-hit.diff).

## 2026-12-04: Round 41 several targets: f574's slots, kill twin and other targets' triggers; a consumption per target

**Goal.** Round 41's several-targets leads (base d8505f7, beside the Si's record and Tangtang / Pogranichnik agents):
(1) f574 (−7.8%, the worst development fight): kill caps, shields or weakness behind the counted values; (2) 6339's
Combustion on the shielded slug (29.26 s, Laevatain's combo `if` on T5); (3) the batch order's next rule ("forced
reaction first"), kept only if it beats round 39's consumer rule on the development and hold-out aggregates; (4)
9c6e's 94.32 s burst on T7, if time allows.

**Done.**
- **f574: three causes, none a cap or a shield.** Its enemy is Woodcraft Slugs (eny_0129_slwood_hdg033), not the
  babyents the brief named. (a) A landing's other targets run the before-damage triggers of the statuses it put there
  (timeline/landing.ts, 28d7d72): 34.69 s, Lifeng's slam's Knock Down on a fresh slug is a first Vulnerable stack, and
  its turbid_susceptibility, which the log lists from 34.687 s, ran only on the first target (which had a stack). f574
  −7.8 → −6.2%, plain 72 → 83. (b) A cast's lone landing of a key takes the slot its value fits against the group's
  other casts (logcasts.ts realignByValue's lone-landing pass, f16b913): Mi Fu's attack 4 on its first slot (×0.35)
  for the second's. −6.2 → −3.5%. (c) A used-up cast's landing a flush after its last landing's kill, nearer that
  landing's value than a new cast's first hit's, is the same landing on the next target (twins.ts killLaterRule,
  7e5f229): 31.75 s, Mi Fu's attack 3 after its final killed a slug. −3.5 → −3.0%.
- **A consumption per target** (lead 4; landing.ts 68aef6c, enginecheck.ts atItsTarget 21d0bed): a landing on several
  targets records what its applications consumed on each other target (a delayed hit's damage through
  PendingHit.deferred.others), and the check reads a twin's hit with its own target's. 9c6e 94.32 s: the Power Shot's
  burst on the Wanderer without Nature, 89,125 against its twin's 115,862 (the ×1.3 of the consumption), plain; 9c6e
  +1.6 → +0.8%. e2db −0.2 → −2.6%, an offset undone: the assignment opens a third target at the 32.60 s kill for the
  Ram it called T1 until then, and the replay's "T2" has no Nature (open-problems).
- **Forced reaction first: measured, dropped** (lead 3; schedule.ts FIRST_IN_FRAME, ec0525e, the consumer rule the
  default). The flip probe at d8505f7 (466 frames, 57 decided): forced reaction first right 11, wrong 3. As variants
  (measure --set): `forced` development plain 86.5 → 86.1%, 9 better / 13 worse (fc63 685 → 574: round 39's fix
  undone); `forced-consumer` 9 / 11; `consumer-forced` 86.4%, 7 / 8; the hold-outs level each time.
  docs/tried/2026-12-04-first-in-frame-forced.diff, …-consumer-forced.diff.
- The order probes answer `--help` (6b09142): flip-batches.ts started a full run on it.
- Measured, the batch (`--split commits --base d8505f7`): only the several-targets row moved, plain 84.5 → 85.4%,
  mean |damage error| 3.7 → 3.2%; f574 better, 9c6e better, e2db worse; every other group and the hold-outs unchanged.
  The scoreboard (docs/accuracy.md): the several-targets row plain 84.5 → 85.4%, mean |damage error| 3.7 → 3.2%,
  within ±5% 4 → 5, as other kit hit 17 → 14; all but the hold-outs mean |damage error| 1.2 → 1.1%, within ±5% 97 →
  98. Smoke passed; team-ab: every team's own fight the same as at d8505f7.

**Decisions.** Lead 2 isn't decidable from the local data: the slug number shield's buff (buff_common_eny_numshield)
has a −9999 ProdCalcZone damage modifier and seven applyTags whose meaning is in
Json/GameplayConfig/GameplayTagPredefineTable and ForbidByGameplayTagTable (not fetched). The per-target consumption
is kept with e2db's loss: 9c6e's two bursts are the mechanism's direct evidence (each target's value its own arrow's),
and e2db's loss is the assignment's third target (T1 350,773 with no kill, then T2 from the kill on, one Ram).
`fromStart` on e2db would fix it (+2.1%) but costs aff7 plain 270 → 148, so it isn't the rule; not kept.

**Dead ends.** e2db/aff7 `fromStart` (above). Chen's f574 hits ×0.94 from 39.9 s: the replay holds Slashing Edge and
Æthertech layers the listing doesn't show; `clock --by-damage` decides no end (open-problems).

## 2026-12-04: Round 41: Si's record (e82d's final, the combo excess by cast kind)

Goal (round 41 brief, Si's record agent): e82d's −8.7% (Si's combo final at 9.12 s, 941,872 counted against
1,135,323), every other Si recorded burst for one rule, and the combo's "operators' excess" hold split by the delayed
cast's kind.

Done, all findings, no engine change kept:

- **e82d's final is no recorded burst** (the brief's premise): a fallback with its crit unknown, counted at the
  expected crit; crit and no Arcane Doubles fits the logged value to 0.002%. The recorded burst is the capped 11.11 s
  killing blow. Ruled out: a second touch inside a seal ending the second Doubles (cb92 125.41 s keeps it), Si's
  Initial Stroke pulling the Inksoul with or without a second seal (`scripts/probes/kits/si-press-doubles.ts`: 123
  press-run pairs over 36 logs keep the Doubles past the pull). Open-problems' e82d paragraph has what is still
  possible (e82d alone: the first seal 0.89 s old, the second combo pressed in Si's combo event's ms).
- **Every Si recorded burst** (`zmdlogs record`, 88 bursts): the log's own record fits within 0.2% for 76; the rest are
  the log's window (458b, a7a7, f4d7, 8915, 9c0b, 6339's two slugs) or no logged applier. A counted burst's error is
  its window's landings' errors × the rate, except 8056's 74.80 s (−37%): Artful Intent ran out 0.46 s before the log's
  end, its record missing Si's combo final. The next step is a hidden-hold bound from that logged end (not tried: one
  burst, 0.3% of the fight, every hidden hold moves).
- **The combo excess by cast kind** (`scripts/probes/combo-hold/edges.ts --by-kind`): every kind runs late after a
  combo's end (within 0.8 s, median basic 235 ms, battle 236, combo 274, trigger 215; ultimate 40 over six casts,
  undecided), controlled or not; so no per-kind rule and no re-measure of the held-back batched-combo-starts diff.
- **dbae's Xaihi Amp 1.32 s late**: her ultimate read at its stop's end where a press at the event would stop the world
  over others' logged hits (ultimateevent.ts). Measured and dropped: no group moved, dbae mixed (heldStart then moves
  Liino's stop through Xaihi's), f00d mixed, 458b worse (docs/tried/2026-12-04-ultimate-event-press-over-hit.diff).

Problems: the test lock's queue cost about 55 min per locked job (a scratch survey, a measure and a view sweep each
waited behind another agent's flip-batches probe). A scratch survey matched the burst's logged hit by the
operator and ms only and took a combo slash at 458b's 131.44 s; `zmdlogs record` was right.

## 2026-12-04: Round 41: Tangtang, a detached series' remainder joins its cast

**Goal.** Round 41's Tangtang and Pogranichnik leads (base d8505f7): Tangtang's one-sided landings (own one-sided
9.1%, matched 1.6%, ten fights), Pogranichnik's (7.9%, matched 0.5%), Arcane's if time was left.

**Done.**

- **A detached series' remainder joins its running cast** (logcasts.ts placeWith, PlacedJoin `remainder`;
  placementwords.ts; tests/placement-remainder.test.ts). A logged landing past its running cast's span, where that
  cast has only detached slots left, joins it instead of opening a new cast of its key when:
  - the new cast's own (not detached) landings are unlogged around it;
  - the running cast's slots to come hold the key's logged landings still to place;
  - its value fits the running cast's next slot against the cast's last landing (fitsNextSlot, keptByValue's first
    test).

  The cases: 6271's twelfth riot spout at 69.16 s (no hit 68.03–69.16 s) had opened a battle skill at 68.40 s with no
  logged shot, which spent her Whirlpool, so the 72.13 s battle skill made spout2 where the log has projhit_2; cb92's
  112.28 s battle skill's last 14 spouts, logged at 122.49–124.78 s across three ultimates' stops, had opened one at
  121.72 s; c28e's twelve riot spouts after her combo's stop (60.14–60.76 s) had taken the battle skill's spout2
  slots, a path it never took. The value test came after a first version also joined Laevatain's Magma Fragment
  explosions (6339 31.62 s, 8555 133.12 s: ×11 the tick before) to earlier casts as ticks.
- **Measured** (snapshots:update against d8505f7):
  - development plain 86.5 → 87.0%, mismatch 3.1 → 2.6%, |damage error| 0.9% unchanged;
  - 3 better, 0 worse: 6271 plain 604 → 761 and mismatch 187 → 24, c28e 833 → 839, cb92 823 → 836 and mismatch 19 → 5;
  - hold-out, earlier and several-targets unchanged; `cli-ab --placement`: only those three logs' placements moved.
- **Tangtang** on the scoreboard: own one-sided 9.1 → 4.2%, mismatch 7.3 → 3.1%.

**Not changed, and why.**

- **Riot spouts after a logged dive** land at their kit frames, 0.3–5 s before the log's (6271, c703, c28e). These are
  the combo slow-down hold of trigger hits (round 37 item 2, the hold agents' files). Pinning them as valuefirings.ts
  pins a value firing's would hide the timing.
- **Pogranichnik's Decisive Assault**, 0.4–0.7 s late: nothing new in the data. A frame of 11 or 18 is a fit with no
  mechanism, so the variant measure was stopped unread and nothing went to docs/tried/. His early harass twins are the
  same hold.
- **a8fc's Cryst bursts**, held past his ultimate's stop: the ultimate's start, a placement question in the hold
  agents' files.
- **Arcane** (lead 3): her largest rows in eight of her logs are bursts beside stops (2495), the same hold question.
  No change.

Open points: docs/open-problems.md "Tangtang's and Pogranichnik's one-sided landings: what round 41 left".

## 2026-12-04: Round 40 friction agent A: measure's answers carry over, refusals compared, the paperwork

Goal: improvement round 40's agent A (base a3b8288, no network): measure, the answer cache and scripts/, beside
agent B's CLI split; then the round's paperwork for both agents. The round's summary:
docs/friction-done/2026-12-04-round-40.md.

Done, one commit per point (each names its report point):
- **measure `--hits` a second pass** (487b393): plain jobs first, the moved development logs' hit rows after, so a
  base or plain tree measured without `--hits` comes from the answer cache; a queued run prints the cache's
  coverage at the code and the base.
- **The whiff and leave-out shares** (3ac5d4e): describing extras of the worker (WORKER_BLOB only); measure prints
  them per group, hold-outs as means and counts only (tests/holdout-blindness.test.ts lists both printers).
- **cli-ab `--allow-fail`, `--ignore-times`, `--ignore`** (73f1a61); **`tried.ts refresh --commits`** (7f458e6);
  **`edit.ts --status`** (0c7eef3).
- **test-inputs `--merge` / `--merges`** (0c7179d) and the source-scan tests keyed by the trees they scan (a6d2e5d):
  round 39's six merges ran 0, 147, 0, 0, 297, 297 files again; fixture-data now comes up in `--related` for a
  packages/logs change.
- **lead-families `defaults`** (699b951): a new module falls into its directory's family.
- **`#test-N` anchors** (0d54fbf): docs/in-game-tests.md's 120 test headings; check-links refuses a heading's slug
  where it carries its own id, names the nearest anchor, `--fix`.
- **The order probes' status-record side** (373580e): fc63's 84.13 s frame (a trigger's consumption, no kit
  `applies`) now counted; fc63 11 → 16 frames.

Decisions: no file under packages/ (B's this round), so no identity run of A's own: nothing it hashes could move.
The two agents' own round-40 reports are carried whole into docs/friction/2026-12-04-backlog-after-round-40.md (the
coordinator's call), A's point 2 and B's point 4 as one point (the probes' checks); B's cli-ab point is carried with
a note that A's `--allow-fail` may already close it. The coordinator's measure digest of `totals --parts` (the top
three parts per mixed or worse development log, hold-outs aggregate only) is the backlog's point 1, not built.

Problems: a kept answer predating a describing extra printed no line (`--fresh` needed to see the new ones: the new
backlog's point 2); `npx eslint` refuses scripts/probes/ (ignored), only typecheck-scratch checks a probe (point 6).

Checks after merging main (08dc5f7): the touched tests passed; snapshots:update "No log's verdicts moved" (every group unchanged, no file rewritten); premerge at the final commit (the handback says its result).

## 2026-12-04: Round 40 friction agent B: every zmdlogs view a module, casts --assume, totals --parts

Goal: improvement round 40's agent B (base a3b8288). It took the CLI split and the round-39 reports' tool points.

Done, one commit per point:
- **The CLI split (the backlog-after-round-36 point 1; the round-36-agent-a report point 2).** scripts/zmdlogs-move.ts
  gained `--split-shared <view>`, which gives each view its own copy of a branch two views shared. The tool now also
  trims positionals nothing reads, names a reserved word's module const `<name>View`, and prints "none left" on
  `--list`. Every remaining view moved one per commit: casts, replay, totals, scales, find-scales, refresh,
  reactions, check and import. zmdlogs.ts now holds only dispatch, shared options and refusals. cli-ab against
  a3b8288 gave identical output for every moved view, the refusals' messages included; only the help's new lines
  differ.
- **`zmdlogs casts --assume` (the round-39-combo-hold report point 3).** A `placement` subcommand flag and the PLACING
  set. The run is traced with traceReadings, and a given reading the placement never read is refused, naming the
  readings it did read.
- **`clocks --fit --by operator` (point 4 of that report).** Prints the per-combo-operator fit lines.
- **`totals --parts` (the round-39-several-targets report point 1).** Shows the matched parts by |counted − logged|,
  per operator, then the largest. TotalPart now carries the landing's target. It describes only.
- **A recording buff's link to its instance (point 2 of that report).** Added buffEnded `recordedFrom` and
  TriggerFiring `fromBuff`. recordedBurstRuns takes the carrier by them, so a replay-only burst names the
  application it consumed.
- **"missed" renamed to "unlogged" (point 3 of that report).** UnloggedCast `hits: "none" | "landed"`. Names only;
  the views still print MISSED. Three probes are held back in docs/tried/2026-12-04-probes-unlogged-rename.diff
  because scripts/ was agent A's.
- **STATE_KEY (the round-39-stages report point 2).** Added a doc line and tests/state-key.test.ts.
- **stageFactors readers (point 3 of that report).** Every reader goes through stage.ts. The new stageSkillEntries
  covers reads of the raw entries. StageSkillEntry lost its placeholder fields, and tests/stage-factor-readers.test.ts
  now refuses any read of the field except its count.

Checks: identity against a3b8288 reported "a move", 0 of 100 development logs and 0 of 29 hold-outs differ. team-ab
found every team unchanged. smoke passed. snapshots:update said "No log's verdicts moved".

Problems:
- Running the replay move over an uncommitted casts move.
- cli-ab skipping a command that fails at the ref.
- A unit test pinning buffEnded's shape, which identity can't see.

The friction report covers all three: docs/friction/2026-12-04-round-40-friction-b.md.

## 2026-12-04: Round 39 several targets: a record on its carriers, shots that hit a target the log left out

**Goal.** Round 39's several-targets leads (base 4283614, beside the combo-hold and stages agents): (1) statuses on
shielded targets (6339 29.26 s, Laevatain's combo `if` on T5) and Si's Inksoul record per marked target (7b54
25.77 s, 6339); (2) 9c6e Typhoeus's Windform stacks (her 78.88–94.97 s hits 11–18% low), then the fractional arrows;
(3) fc63's same-ms order at 84.13 s; (4) aff7/e2db's assignment search, only if time.

**Done.**
- **A recorded burst's record on its carriers** (targets.ts onRecordCarriers, enginecheck.ts recordedBurstRuns;
  afc3ff2, 3d1e2cb): in a fight read per target, the record holds only the landings on the targets the Artful
  Intent's applying landing reached (enemyBuffCarriers), moving at each carrier's death to the next landing's first
  live target; a replay-only burst (found by its kit hit, its mark the latest instance before it) is valued too.
  7b54 25.77 s: Si's 3.40 s hit marked shielded slugs, the record 0, the burst counted 0 (`zmdlogs totals`). Measured
  against 4283614: 7b54 damage +8.6 → +4.9%, nothing else moved, hold-outs unchanged.
- **Shots in a kill gap with a target left land** (targets.ts gapsWithTargetsLeft with the assignment, 8c8b4a1;
  enginecheck.ts keptGaps, 9a561c6; replayrun.ts spent `landed`, 5b4c36a): a kill gap a target of the second
  replay's assignment spans (hit before the kill and at or after the gap's end, no kill inside) is kept, and the
  spent-stack search's shots there land, each at its first frame, the hover's remaining shots after them (HOVER_MAX
  5); the totals leave them out with the gap. The evidence: her weapon's Arts DMG layers listed from 64.71, 65.65,
  66.28 and 67.53 s, inside 9c6e's 63.34–67.64 s gap (the owner's per-hit rule: her effects present, so the shots
  landed). 73.95 s now reads four layers, the 77.70 s combo 8 Signs (6). Measured against 3d1e2cb: 9c6e plain 311 →
  356, mismatch 39 → 19, mean |per-hit error| 3.96 → 2.14%, damage +0.3 → +1.6%, an offset undone (her low hits had
  offset the 94.32 s burst on T7, counted 115,862 against 89,125: its ×1.3 consumption bonus where T7 had no Nature;
  found with a scratch ranking of the totals' parts); the row plain 81.3 → 84.5%, mismatch 8.0 → 6.6%; the other
  groups and the hold-outs unchanged.
- **An operator consuming an infliction first in a frame's hits** (schedule.ts consumerOperators, advance.ts nextDue;
  see the commit after 5b4c36a): after the logged ms, the bars and a probe's order, the hits of an operator with a
  hit there that consumes an infliction run before other operators', then the ID. fc63 84.13 s: Typhoeus's Power
  Shot consumed the touch's Nature before Arcane's array, whose infliction of the enemy's element then found none;
  by ID the array came first and burst at 88.53 s, refreshing Solemn Phalanx's WILL buff (128 hits). A hit-level
  first form measured as a variant: fc63 plain 574 → 685, mismatch 91 → 16, damage +4.0 → +0.8%; 00ae and af7b (round
  35's two flips, Typhoeus before Arcane both times), 2de9, 0c14 better; hold-outs 2 better, 0 worse; but 4bfc lost
  6 plain (Zhuang Fangyi's combo moved before her own ultimate's final through a third operator's hit: a
  non-transitive comparison), so the rule is by operator (4bfc identical by `cli-ab … zmdlogs hits 4bfc`). Measured
  against 5b4c36a: development plain 86.1 → 86.5%, mismatch 3.3 → 3.1%, |damage error| 1.0 → 0.9%; 5 better (fc63
  plain 574 → 685, mismatch 91 → 16, damage +4.0 → +0.7%; 00ae, af7b, 2de9, 2ffa), 3 worse by one plain or 0.1% (1d91,
  af7c, c77c), 0c14 better; hold-outs 2 better, 0 worse (|damage error| 3.6 → 3.5%). team-ab: Typhoeus's team
  −0.04% (full) and −0.13% (zero), inside a seed's sd; smoke: only the three Typhoeus examples' snapshots moved.

**Not built.**
- 6339 29.26 s: a Combustion on the shielded T5. Against it: 6339 logs no Combustion tick at all, while T5 was hit
  24.55–29.26 s; Burning snapshots ATK only, so a shield reads at the tick and a 0 tick isn't logged. Possible only as
  one whose ticks the shield zeroed; the slugs' data (`buff_eny_0128_babyents*`, `buff_cc_eny_0128_babyents*`, SkillData
  `eny_0128*`) is not fetched.
- The fractional arrows: 9c6e 53.47 s and 543f 43.17 s still have 7 Signs.
- Lead 4 (aff7/e2db's assignment search): no time.

**Scoreboard** (snapshots:update after merging main, docs/accuracy.md): development plain 86.1 → 86.5%, mismatch
3.3 → 3.1%, mean |damage error| 1.0 → 0.9% (5 better, 3 worse by one plain or 0.1%); hold-outs |damage error| 3.6 →
3.5%, within 5% 24 → 25 (2 better, 0 worse); several targets plain 81.3 → 84.5%, mismatch 8.0 → 6.6%, |damage error|
4.1 → 3.7% (7b54 better, 9c6e mixed: an offset undone), replay-only 3.00 → 2.42%; all but the hold-outs 1.3 → 1.2%.
Verified and earlier rows unchanged but 0c14 (+1 plain).

**Probe.** scripts/probes/order/flip-batches.ts re-run over the development logs at 5b4c36a (before the order rule),
its first run with unpinned frames: 439 frames, the ID order better at 36, the other at 26; flip-rules: consumer first
6 right and 6 wrong, forced reaction first 13 of 16. So the consumer rule is no proven static order (round 35's
bar): it was kept on the measure, which fc63's frame (not among the probe's) carries; forced reaction first is the
next rule to measure.

**Speed.** The first form built the frame's consumers on every nextDue call; the full measure read 9c6e's replay at
43.7 s against 16.9 s (under the probe's load too). Read lazily and cached per item: CPU ×1.03 on the 9c6e and fc63
replays (`npm run bench`).
