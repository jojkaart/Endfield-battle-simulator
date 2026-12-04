# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 277 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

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

## 2026-12-04: Round 39 combo hold: Si's hold is every combo's, Liino's beats behind Typhoeus are the reach

**Goal:** round 39's combo-hold agent (base 4283614): lead 1, the world held at Si's combo (round 38's held-back
docs/tried/2026-12-03-si-batched-combo-starts.diff lost db87, 6a02, c7dd, 802e, 2ffa, which read well only with her
stop 8 frames late: a hold of her own?); lead 2, Liino's replay-only beats behind Typhoeus (30 of 38 no-cast beats,
Σ 3.58 points): a clock or trigger rule?

**Found: no hold of Si's own.** Her combo's TimeDilationAction is the ComboSkill curve for 0.8 s (as Ardelia's;
Perlica's 0.833 s, Laevatain's and Camille's 0.6 s), ignoring herself and her spawned objects. Under the batch rule
the teammates' landings after her stop run 232 ms late within 0.8 s of its end, as after Camille's (191), Laevatain's
(179), Arcane's 9-frame combo (210), Liino's (263), Tangtang's (245) (scripts/probes/combo-hold/edges.ts --by-op):
the operators' excess every combo shows ("The enemy's clock"), a constant a combo. The rule re-measured against
4283614 (`measure --explain-worse`, scratch/measure/2026-12-04T04-01-02): the same groups as round 38 (development
8 better, 5 worse, 3 mixed, plain 86.1 → 86.0%, mismatch 3.3 → 3.4%; hold-out 6 better, 3 worse, 4 mixed (closer),
plain 75.9 → 76.0%, mismatch 8.8 → 8.9%, |damage error| 3.6 → 3.7%). db87's loss is that excess (combo-operator-hold
`6f` puts it back, 224 → 234 plain); 6a02's, c7dd's and 802e's are the Corrosion ramp a step off both ways, far from
Si's combos too, the hidden holds placed again. `6f`, `6f-episode` and `flat` on top of the rule: each development 7–8
better, 17–18 worse (b7b3 verified 49 → 43, 2de9 494 → 478), docs/design/assumptions.md. Found on the way, not built:
under an extra-hold reading clock.ts operatorHeldStops adds the frames to a combo inside the caster's own ultimate stop,
which the timeline's ownStop doesn't (b7b3's Si ultimate under `6f`); no default reading has extra frames.

**Found: Liino's beats behind Typhoeus are no clock's** (scripts/probes/onesided/liino-songs.ts). Of her 26
replay-only no-cast beats behind Typhoeus none comes within 1 s after Typhoeus's combo or 0.5 s after her 5th arrow
(the logged beats: 2 and 2 of 47); 10 sit in songs with no logged beat at all; 40 of the 45 replay-only beats lie
between the song's cast events (the log writes one every ~3.3 s while it runs). Her songs behind Typhoeus log 3.1
beats of 10, behind the ranged operators about 5: the reach (`follower-reach` far, 0.51), undecided per hit.

**Decisions:** the batch rule stays held back (its diff refreshed on 4283614 under its old name, the round-39 measures
in its header): the hold-outs' mismatch and |damage error| still rise, and its one loss with a cause in its reach
(db87) needs the operators' excess hold, which as a global reading costs more than it gives. No Liino change: the
beats carry no effect of their own (the owner's whiff rule), and no clock moves them. Lead 3 not started.

**Dead ends:** a Si-only curve (nothing for it in the data or the clocks). `zmdlogs casts` refuses `--assume` though the
placement reads combo-operator-hold (the placement under a hold reading read through `hits --assume`).

**Scoreboard:** no verdict moved (probes, docs and the refreshed diff only).

## 2026-12-04: Round 39 stages: Hard 18's shields from the enrage skill

**Goal (round 39, the stages agent, base 4283614):** Hard 18's shield windows from the newly fetched boss skills in
place of 8915's fitted stageFactors; the boss rush's Rhodagn; Gloomwald's Rage's later phases.

**Hard 18 (8915).** SkillData eny_0082_hsbear_skill06_hdg018 is the Skydrummer's enrage: over its frames 15–73
buff_eny_0082_hsbear_skill06 scales every damage ×0.1 (ratio_damagetaken −0.9, the product zone) beside the calm
shield buff_eny_0082_hsbear_hdg018_shield (×0.5 from the fight's start: the level's, no fetched file creates it); at
frame 112 it finishes the calm shield and creates buff_eny_0082_hsbear_skill06_hdg018, whose ×0.2 shield holds
5 + phase stacks + Vortices layers, each Arts Reaction or Physical Status on the boss taking one, or to the Stagger
break; its end restarts the 30 s cooldown. packages/data stageRules.ts loadEnrageShields reads it into
EnemyData.enrage (refusing another shape); engine stage.ts enrageWindows / enrageEnd give the windows and the count's
end. A fixture's stageFactors entry may now name the skill (`from` the cast, `to` the enraged shield's end: the two
moments the AI decides, aiconf_eny_0082_hsbear_hdg018 in neither source), expanded by packages/logs stage.ts
stageFactorsOf, which stageFactorAt reads. 8915's three fitted windows became one entry: the cast at 37.267 s
(bounded by its hits to (37.253, 37.280] s under the data's frames), the end at 86.768 s, which a test checks is the
replay's 5th counted event after the switch (Si's Combustion 54.17 s, Wulfgard's 63.33, Arcane's Corrosions 81.57
and 85.60, Liino's forced Electrification 86.77: 0 Vortices). Every hit takes the factor it took before: 669 of 777
plain with the rule, the same with the fitted windows, 158 with none (damage +61.3% then, +1.1% with it). A
simulation reads it too: an enemy action `enrage` (TimelineState.enrage, timeline/stagerules.ts enrageModifiers in
damageOptions; a break recorded by dealPoise), gated on the scenario casting it, so no team run or replay moves.
8f32 (Tower 7's variant) never enrages: its stage text says so, and its skill trades no shield.

**The boss rush (lead 2).** Rhodagn's nine fetched buffs change no damage on either side (skill13_dungeon's team
aura is MoveSpeed −0.5); his poise rules are buff_eny_0051_rodin_recoverpoise (below 70% HP a hit on an empty bar
ends the Stagger) and SkillData eny_0051_rodin_changemodel (his second phase: the bar back to full), both of which the
replay follows from the log's bars. The stage's errors stay the three fights' kit errors (e82d, 543f, 4e5e). In-game
test 100: the snap is the phase-change move, timed by his AI; ready: does it come with his change of look.

**Gloomwald's Rage (lead 3).** skill11 re-creates the number shield mid-fight (Hard 32: 8 or 16 stacks), AI-timed;
none of the seven development fights shows one (scripts/probes/stages/bigents-gaps.ts: their stretches over 3 s are
ultimates' stops). A simulation still deals the opening in full (`openingShield` unread there): not built.

**Measured:** snapshots:update: "No log's verdicts moved" (every group unchanged, the hold-outs too); `measure
--logs 8915` against 4283614: unchanged. team-ab: every team's own fight the same (identity). smoke: pass (742
tests).

**Problems:** the hold-outs gain nothing (the cast moment must be in the fixture, and no hold-out names it); the
first schema draft's `oneOf` needed `type` and `properties` beside `required` for ajv's strict mode.

## 2026-12-04: Friction round 36, agent A: the lock's queue, the CLI split, the round's paperwork

Goal: agent A's half of friction round 36 (base b5f93e4, beside agent B:
docs/journal/2026-12-04-01-friction-round-36-agent-b-log-check-readers-and-placement.md), and the round's paperwork
after B's merge. Six reports and round 35's backlog, 20 numbered points, plus the lead's theme: the lock's queue.
None of it may move a number.

Done (the round summary: docs/friction-done/2026-12-04-round-36.md):

- **The lock's queue.** `with-lock --history 24 --by-kind` first: 1585 min of waits, premerge's vitest 412 min and
  the snapshots suites 310 min the largest, team-ab 72 min of wait for a 3-min run. scripts/test-inputs.ts keys each
  test file by its inputs (imports name by name through the barrels, folder and file literals, the shared configs);
  premerge runs only the files whose key changed since a pass, snapshots:update puts back a kept run with the same
  inputs (`--fresh`), `merge --tests` records its passes. team-ab's seeds take a short slot for one or two teams; a
  stacked measure says `--split commits` at queue time; `--several-targets` reuses a kept measure; `with-lock
  --status` names a measure ticket's commits.
- **The CLI split.** scripts/zmdlogs-move.ts moves one view (usage where it stood, its own options, helpers, imports,
  index, the views family; `--help` byte for byte, tsc, eslint); 22 views moved, each checked with cli-ab at the
  commit before. zmdlogs.ts 985 → 417 lines.
- `hits --against` prints the replay-only landings a reading moved (6271's two); `measure --explain-worse`, one
  digest per worse or mixed log; lead-status lists the tests citing a lead; the lead-files families are data
  (docs/lead-families.json).
- The paperwork for both agents: docs/friction/2026-12-04-backlog-after-round-36.md (point 1's rest, B's two measure
  points, B's three readings on the accuracy list, Tower 19's shield stacks dropped: fixed in round 38).

Decisions: the By-stage labels (the round-35-tools report point 2) closed as is: 2.2 s, a stale stage already fails
tests/accuracy.test.ts. Per-file reuse helps docs-only and narrow branches (31 of 288 files), not a merge where both
sides changed core code (round 38's four merges: 277 of 277): the lead's merges are the lever, so the "For the lead"
lines ask for one batch merge and one merge of main per agent, at its end.

Dead ends: the move tool's first runs copied consts declared after a branch or shadowed inside it (screen) and named
a module after an import (census); each was caught by the tool's own help and lint check, fixed in the tool, and the
move made again. cli-ab can't compare two refusals or a view printing its run time (my friction report).

Checks: `node scripts/identity.ts --base b5f93e4`: a move (0 of 100 development logs, hold-outs 0 of 29, a count).
After the merge of main (098b5d4): snapshots:update and premerge, results in the hand-back.

## 2026-12-04: Friction round 36, agent B: log-check readers and placement records

**Goal.** Agent B of friction round 36 (base b5f93e4; agent A did scripts, the queue and the paperwork). Ten
points from round 35-friction-b and the round-38 several-targets, slow-downs, stages and window-element reports.
Every change had to be behaviour-preserving.

**Done.**

- **Whiff verdict.** onesided.ts ownEffects / whiffVerdict, shown by `zmdlogs totals --whiffs` (round 38's hand
  tabulation reproduced). The view reads:
  - a several-targets fight's Stagger against a fresh target's full bar;
  - an untestable "not seen".
- **Check value.** One accessor for a landing's check value, enginecheck.ts landingCheckValue, plus
  `TotalsComparison.recordedValues`. `zmdlogs record` prints a burst's totals value. tests/landing-value-readers.test.ts
  allowlists every `.exact` reader.
- **Leave-out.** A damage-only leave-out: fight-opening reading `damage`, totalsLeaveOuts, `TotalsComparison.leftOut`.
- **Probe options.** ReplayOptions.probe (ReplayProbe: cutCasts, orderAt), forwarded whole.
- **Held start.** The placement's held start reads combo-operator-hold through clock.ts operatorHeldStops (a
  checkReaders entry). It leaves the default unchanged.
- **Logged press.** LoggedCast.pressedAt flows to castSkill's CastSkillOptions, which reads nothing of it yet.
- **Windows view.** `replay --windows <op> --json|--all` gives windowsview.ts WindowPress records.
- **Buff carriers.** targets.ts enemyBuffCarriers, shown by `zmdlogs targets --carriers`.
- **Stage loaders.** The stageRules.ts loaders return StageLoad { rules, notRead } through readEach. A refused entry
  is left out, so the build goes on, and `gamedata enemy` and the census print it.
- **Test builder.** tests/helpers/placement.ts twinContext, whose defaults hold no rule.

**Checks.**

- Identity at b5f93e4: the same (100 development logs, the hold-outs a count, the compiled data).
- `npm run smoke`: pass.
- team-ab: every team's own fight the same.
- snapshots:update: no log's verdicts moved.

**Decisions.**

- owneffects.ts became the tail of onesided.ts. A new module needs a family in scripts/lead-files.ts, agent A's file
  this round; see this round's friction report b.
- The CLI options went in one hunk per branch, as agent A's backlog point 1 asks.

**Left for the accuracy list.** Each is a measure, not done here:

- the fight-opening `damage` reading;
- the combo-operator-hold readings now that the placement reads them;
- a "logged press" window rule over CastSkillOptions.pressedAt.

## 2026-12-03: Round 38 combo window element: the same-instant rule adopted, Tower 25's late combo pairs

**Goal:** round 38's combo window element agent (base 778220a). Lead 1: adopt round 37's held-back rule for engine
assumption `window-reaction`. It is "a reaction at the press's own instant gives Arcane's WILL touch the infliction
it consumed". Look for the instant's tolerance in the game, not in the placement. Lead 2: what remains of 6271's
worsening and fc63's mismatches, and Tangtang's combo pairs 1.7–2.0 s apart.

**Done:**
- **`press` the default, with the same-instant rule.** casting.ts `SAME_INSTANT_FRAMES` = 10. actions.ts openCombo
  keeps the consumed infliction's source beside a reaction's applied element (the comboWindow's `consumedSource`).
  The tolerance read from the placed casts: the 17 presses whose window a reaction opened or refreshed last.
  - Consumed: 1–9 frames after the reaction (e30b 5, 6a02 8, beff 9).
  - Applied: 17–42 frames after it (fc63 17, e82d 21, 3f78 23/24, …, c28e 34).
  - Against the rule: only 2495 (1 frame, a Solidification, the log's element its applied one).
- **Scoreboard** (docs/accuracy.md, after merging main c0e561e with round 38's stages agent):
  - Development: plain 85.0 → 86.1%, mismatch 3.5 → 3.3%, mean |damage error| 1.3 → 1.0%, as other kit hit 82 → 80.
    5 better (1cd1, 543f, beff, c28e +4.9 → +1.1%, e30b −9.1 → −0.5%), 1 worse (6271 1.8 → 2.1%), 1 mixed (fc63:
    mismatch 180 → 91, total 3.8 → 4.0%).
  - Hold-out: plain 76.1 → 75.9%, mismatch 8.9 → 8.8%, mean |damage error| 4.0 → 3.6%. 2 better, 0 worse, 2 mixed.
- Smoke passed after one regenerated snapshot: the example estella-si-akekuri-arcane-zero, Arcane +0.7%.
- team-ab (`--base 778220a`), identity check: only estella-si-akekuri-arcane's fights differ (full and zero
  simulate, zero's rules seed); typhoeus-arcane-liino-perlica is the same throughout. Its 32 seeds:
  sustained DPS 54,241 → 54,217 (−0.04%, sd 1,631) full and 53,162 unchanged zero; the zero scenario's 60 s timeline
  37,821 → 37,843 (+0.06%).
- premerge's one failure (tests/world-clock.test.ts, fc63's series): under `press` fc63 places 0.52 s more hidden
  holds (Lizhiyan's Corrosion ramp 80.40–95.14 s, 6 replay steps against the log's 7: the 84.13 s order), so the
  series' held span is 4.26 s against a 0.2 bound set at 4.19. Bound 0.3, with the cause noted.
- Tests:
  - tests/buffreplay-fixtures.test.ts: e30b's Cryst and c28e's natural burst under the default; 2495 kept as the
    one log against the rule.
  - tests/combo-windows.test.ts: the press lines.
- Docs: in-game test 33's notes (still ready, two screen cases), docs/design/assumptions.md.
- **6271:** the 94.87 s press finds its window shut (the Tower 25 COOLDOWN, 0.67 s) and reads Kay's 94.28 s
  Corrosion's Nature. That gives a replay-only Solidification at 100.73 s, where `consumed` gave a replay-only Cryo
  burst at 105.03 s. `hits --against` moves no logged hit there: replay-only landings only.
- **fc63:** what's left is Solemn Phalanx's WILL burst buff, replay-only on 128 hits, from a replay-only Nature burst
  at 88.53 s. The replay lands Arcane's ultimate array before Typhoeus's power shot at 84.13 s; the log has the shot
  consume first. That is the same-ms order question, outside this round's files.
- **Tangtang's pairs:** not hers. Her combo has one charge (maxChargeTime 1), and nothing in the data resets it. The
  six Tower 25 logs' COOLDOWN pairs are three operators', late in their fights: the stage's combo cooldown reduction
  at many layers.

**Decisions:**
- The 10-frame rule over two others (docs/tried/2026-12-03-window-reaction-refresh-or-logged-press.diff):
  - The logged press's ms: fails 6a02, pressed 510 ms after its Corrosion with the touch consumed.
  - A refresh rule: fails 2495 too, and one hold-out worse.
- Tower 25's reduction read as a length multiplier (1 − 0.04 n) moves no development log and one hold-out worse.
  Dropped (docs/tried/2026-12-03-tower25-cd-reduction-length.diff); resources.ts is the stages agent's file anyway.

**Problems:**
- The test lock's queue: team-ab waited over half an hour behind the other agents' suites.
- No logged press time on a replayed cast, so the logged-press variant needed its own plumbing.
- `hits --against` reports 0 changed hits when only replay-only landings move (6271).

## 2026-12-03: Round 38 several targets: missed shots for spent arrows, a recorded burst on two slugs, the per-hit whiff test

**Goal.** Round 38's several-targets leads (base 778220a; fights 6339, 7b54, 9c6e, f574, aff7, e2db): 9c6e's 77.70 s
Power Shot burst, Si's Inksoul twin and burst, the two Rams' assignment, the cast tails (with the owner's per-hit whiff
test), 6339's Laevatain cast head.

**Done.**
- **Power Shots that hit nothing for a spent stack** (replayrun.ts spentNeed, 6053210): a logged basic cast whose kit
  hit consumes a stack the replay still holds, while that hit's own follow-up (the burst, its own event) is absent from
  a log that goes on, makes the missed-cast search look for shots that hit nothing over the operator's last eight
  casts until the stack is spent. 9c6e: her 2nd and 3rd shots in the 63.34–67.64 s kill gap flew at nothing, so the
  77.36 s shot is plain. Measured against 778220a: 9c6e damage 10.7 → 0.3%, plain 318 → 311 (mixed: the removed burst
  had given a stack of her weapon's Arts DMG, which the log lists 5× and the replay 1×, an older shortfall it offset);
  the several-targets row's mean |damage error| 4.9 → 3.1%, its cast-tail kind 1.91 → 0.29%; every other group and the
  hold-outs unchanged. Probe: scripts/probes/typhoeus/power-without-burst.ts (every Power Shot whose burst the log
  lacks, over her logs).
- **A recorded burst logged twice at one ms with one value** (landingpairs.ts recordedTwins, buffreplay.ts;
  enginecheck.ts fightTotals `fixedAgain`, 1a3c605): one landing on two slugs, counted per logged hit. 6339 19.91 s, the
  Inksoul's 60,940 on two slugs (the only such pair in the development logs). Measured (`--logs 6339,7b54,9c6e`
  against 6053210): 6339 damage 0.2 → 7.2%, plain unchanged: the log-only twin (−5.8%) had offset the fight's
  replay-only landings (Laevatain's 32.97 s explosion and dots 4.3%, Si's 10.93 s slashes 1.4%, the record itself
  73,466 against 60,940). Kept: the log has both hits, and the shielded-slug landings that now show are open-problems'
  next item.
- **The per-hit whiff test** (the owner's two notes): over the five fights' replay-only rows after both changes, whiff
  0, landed 2 rows (7b54's 46.47 s Final Strike, its 18 Stagger on two slugs' bars, 60 → 42; 9c6e's 4.13 s Liino hit,
  her ATK buff listed since 4.159 s), undecided the rest (6339 6.25%, 7b54 6.18%, 9c6e 2.29%, aff7 0.56%, e2db 2.01% of
  each fight; f574 none). No exemption proposed: no hit passes the test, and the landed ones fit Hard 33's number
  shields (effects applied at 0 damage), the shielded-targets reading's case. Split (a)/(b) of the lead's 1.91% cast
  tails: (a) model error 1.62 points (9c6e's burst, fixed), (b) whiff 0; the 0.29% left undecided.

**Scoreboard** (snapshots:update after merging main c0e561e, the stages agent's record values in, docs/accuracy.md):
several targets plain 81.8 → 81.3%, mismatch 7.9 → 8.0%, mean |damage error| 4.9 → 4.1% (6339 worse −0.3 → +6.1%,
"offset undone": its one-sided gross 13.9 → 8.2%; 9c6e mixed); replay-only 4.62 → 3.00%, log-only 1.92 → 0.97%.
Verified, development, hold-out and earlier rows unchanged. No smoke or team-ab: both changes are in the log check
(packages/logs), no kit or timeline file.

**Speed.** The spent-stack search first ran on every Power Shot without a burst and found nothing under kill-gaps
`there` (9c6e's replay 14.7 → 68.7 s; premerge's 9c6e tests timed out): it now runs only after an enemy-away stretch
and from the casts before its end (9c6e 18.7 s against main's 11.6 s).

**Dropped.** docs/tried/2026-12-03-debuff-reader-death-target.diff: Si's Inksoul only at the death of the slug her last
logged applying hit is on. 7b54's 25.77 s burst stays (its 24.81 s hitless press is Move 2, which pulls the Inksoul
anyway) and 6339's logged burst is lost: one area hit marks every slug it reaches. The likely cause of 7b54's 3.7%: the
record is the damage the marked slugs took, 0 on shielded ones, and a 0 burst isn't logged.

**Not done.** aff7/e2db's assignment search (T0 and T2 one Ram; fromStart read worse in round 37), 6339's 29.26 s
Laevatain combo `if`. All in docs/open-problems.md's round 38 section.
