# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 305 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

## 2026-12-06: Round 51 combo queue: the shared key's order is an open reading, the logs against the owner's

Goal: the owner's description of the shared combo key (2026-12-05: icons in the order they became available, one press
fires the oldest) checked against every development log's presses, then modelled for simulations behind an engine
assumption, and its cost per team.

Done (base fe7c1b7):

- The logs (scripts/probes/timing/combo-order.ts; `zmdlogs gates` per-operator "order:" lines and an "All operators"
  line, GateRow.icons; `zmdlogs replay --windows` names the other icons up at each press): of 1708 combo presses, 603
  had another operator's icon up, 937 none, 108 shut, 60 again from a window a press ran in. With an icon's place its
  window's latest opening or refresh (or its combo's ready frame if later): 254 ties only, 236 with an older icon up
  (against oldest-first), 122 with a newer one (against newest-first, 23 of them only Liino's or Rossi's windows). For
  93 of the 236 the older combo was pressed 0.1–0.6 s later from the same window, no refresh between: two presses in
  a row, newest first (Arclight then Perlica or Zhuang Fangyi 14 times, Liino then Perlica or Zhuang Fangyi 11). Under
  `combo-window-cooldown=shut`: 127 against 74, shut presses 108 → 170. With a refresh keeping the icon's place
  (`--first`): 292 against 172, so a refresh moves the icon. Second presses without a new trigger exist (20 outside
  Rossi's sequences): a used icon comes back at its combo's cooldown end.
- Engine assumption `combo-queue` (assumptions.ts, docs/design/assumptions.md, in-game test 126): `free` (default,
  the engine until now), `queue` (oldest first), `stack` (newest first). timeline/timing.ts `queueFrame` (an icon's
  place), `iconQueue` (the icons up at a frame), `windowsAhead` (the other operators' icons that come first);
  gatesFrom waits a windowed combo until those windows shut. An operator's own windows don't queue; a tie is no order.
- Where it matters in planning: gatesFrom serves earliestStart, so the search's apply and the rule driver's
  startsNow/canStartAt both see it; a combo held back is pressed after the windows ahead shut, or not at all. No new
  TimelineState field (the order reads comboWindow and readyAt), so no STATE_KEY rule. The replay places its casts
  through replayCast, not gatesFrom: no log moves under any reading (measure: "No log's verdicts moved").
- Team cost, the team pages' rules runs at bcaf4da (32 seeds from 1001, `--assume combo-queue=…`):

| Team | Energy | free | queue | stack |
|---|---|---|---|---|
| Estella-Si-Akekuri-Arcane | full | 63,663 (sd 1,309) | −0.20% | −0.14% |
| Estella-Si-Akekuri-Arcane | zero | 60,505 (sd 1,468) | +0.00% | +0.16% |
| Typhoeus-Arcane-Liino-Perlica | full | 59,158 (sd 2,106) | −1.33% | +0.15% |
| Typhoeus-Arcane-Liino-Perlica | zero | 59,169 (sd 1,769) | −1.53% | −0.47% |

  The typhoeus example's rotation stops playing under `queue` and `stack` (its floating combo at frame 256 waits
  behind an older icon until her hover has ended).

Decisions: the default stays `free`. The owner's order is contradicted by 236 presses, and newest-first fits better
but not cleanly, so test 126 decides; then the default, the examples (`repair`) and the team pages follow.

Measures: `npm run measure -- --base fe7c1b7` no verdict moved (scoreboard unchanged: development |error| 0.9%,
holdout 3.5%); `npm run smoke` passed.

Problems: team-ab takes no `--assume` and its identity step fails once an example stops playing under a reading, so
the team cost came from a scratch loop over `efsim rules --assume` under with-lock. A view reading a replay's
windows needs the timeline's kits and own-window skills, which BuffReplay doesn't expose (gatesview.ts
queueContextOf rebuilds them).

## 2026-12-06: Round 51 holds: a shared timer's layers kept to the log, 9847's ramp in the Stagger

Goal: the hidden holds treat no layered kit buff as a clock (d4fb's Chen Qianyu Slashing Edge out at 19.37 and 96.27 s
in the replay, her hits at 19.46–26.99 s and 97.05–100.34 s reading two layers; a9d7's 169.40 s); 9847's Corrosion
ramp asks for a hold the placement never makes (60.77–74.56 s, its late end at 80.4–81.9 s, the Vulnerable expiry at
126.09 s). Base fe7c1b7.

Done:

- **A layered buff on one shared timer is decided for its whole stack by the log** (holds.ts sharedTimerClock:
  KitBuff.sharedTimer, BuffData stackingType 8 / 10, nothing else in NOT_A_CLOCK; holdinputs.ts sharedTimerEnd and
  syncSharedTimers under hidden-holds' `log`). The export lists such a buff as one run from its first layer, its
  `since` kept through the refreshes (d4fb's Slashing Edge from 78.34 to 113.92 s through every layer), so a run
  listed past the replay's expiry is the game's timer still on: every layer is pinned to the listing's end (by the
  stack's newest layer, LoggedLaneEnds `listedRuns`), and a later layer puts the pinned older ones back on its timer
  (buffs.ts withBuff refreshes their ends but keeps `pinned`). No new reading: a part of `log`
  (docs/design/assumptions.md). tests/shared-timer-ends.test.ts pins d4fb (two layers and plain at 19.46 s and
  97.05 s, three and four at 22.82 and 25.98 s).
- **Measured** (`npm run measure -- --base fe7c1b7`, the two parts as variants): development 8 better (2de9, 4d60,
  9847, 9d9b, a27b, a9d7 395 → 399 with −1.4 → −1.2%, c4f3, c703), none worse, 2 mixed (4a64, c7dd: the per-hit
  error closer in both); earlier pending 3 better (4bfc, abfd, d4fb plain 883 → 899, mismatch 10 → 2, −0.3 →
  −0.1%); the hold-outs one mixed (plain +8, assumed +1, fallback −9, the per-hit error closer), 28 unchanged.
  Operator bias: development mean |bias| 0.92 → 0.91%; Chen Qianyu −1.10 → −0.96% (the bias probe: d4fb −0.76 →
  −0.25%, its combo −4.85 → −3.65%; a9d7 −0.92 → −0.68%), Perlica −0.29 → −0.17%, Yvonne −0.30 → −0.40% (abfd's
  −0.61%, her basic chain: open).
- **Dropped: the same timer's episodes as hold bounds** (sharedTimerBounds: each run of the timer against the log's
  run, from its last layer): alone d4fb 883 → 880 (−1.0%), de6a 324 → 322, 9d9b worse; on top of the ends d4fb 899 →
  896, 9d9b, c4f3, de6a worse. The bounds move every coupled clock more than the ends leave to fix
  (docs/tried/2026-12-06-shared-timer-bounds.diff).
- **9847's ramp:** every bound asking in 60.77–81.92 s (the ramp's, Gilberta's field run from 60.77 s, Avywenna's
  vuln_pulse and weapon runs) lies inside the Stagger 58.46–83.17 s and is dropped against the holds' flatness there
  (`stagger-holds` `none`), not against another bound, so `holds --dropped` names no conflict; under `combos-full`
  only the 74.56 s step is kept (no combo stop in 60.77–73.73 s). The 126.10 s Corrosion's further 0.23 s is in the
  second Stagger; the 126.09 s Vulnerable expiry is outside both and no lane bounds it. No single hold explains the
  three. The 0.30 s asked at 64.75 and 135.25 s matches Avywenna's EX-lance recall dilation (0.4 s, interrupt_weakness,
  layer 1), which `freeze-ramp` `statuses`, round 35's layer-1 ruling and the missing SkillData dilation loader keep
  out; a variant with a substitute hit-stop buff couldn't test it. In-game test 125 asks the screen.

Problems: the lock's queue (a `holds --dropped --all` waited 25 min behind premerges and was stopped unread); the
measure log's hold-out heading can't be grepped (the guard), the round's friction report.

## 2026-12-05: Improvement round 50: one lock ticket, view-gated variants, coverage and the paperwork

Goal: friction round 50's agent A, on 180812b: the tools, the lock and the paperwork for seven reports and round 48's
backlog (27 points, 30 by the new weighting). Agent B took the views, records and data readers
(docs/journal/2026-12-05-13-round-50-agent-b-views-records-and-data-readers.md). Summary:
docs/friction-done/2026-12-05-round-50.md.

Done (A):
- `measure --with-smoke` and `--with-team-ab <ref>`: one lock ticket at one pinned code; `smoke --at`; `with-lock
  --status` names a redundant ticket.
- `measure --variant-patch <diff> --logs-moved-by <view>`: the view at both trees on the development logs before
  queueing (scripts/measure-gate.ts). None moved: it stops. At most three: outside the lock. Otherwise the moved logs
  and every hold-out.
- `cli-ab --script`, vitest-progress's TIMEOUT, pending-costs.json keyed by a hash for a hold-out, `lead-files
  --command` and the brief's paste line, `zmdlogs fixture`, a cached view's estimate and its guard, the hold-out
  classification sentence, `friction.ts size` weighting an engine state point as two.
- scripts/test-coverage.ts: each test file's functions through V8 precise coverage (vitest.coverage.config.ts,
  tests/helpers/coverage-setup.ts), read by `test-inputs --related --covered`. Cost measured first with `npm run
  bench`: CPU ×1.40, wall ×1.67, so it is a recorded run, not the default suite.
- The paperwork: docs/friction/2026-12-05-backlog-after-round-50.md (four points: `measure --enemy`'s hold-out count
  waiting on the owner, B's three), the outcomes, the reports moved, the roadmap line.

Decisions:
- `--logs-moved-by` never runs its view on a hold-out. The variant runs on every hold-out whatever the view said, so
  nothing selects or counts hold-outs by what a view saw.
- Coverage is a separate config, not a reporter on the default suite: V8's counters reset on each take, and the
  suite runs with isolate:false, so the setup file takes coverage per test file in its own hooks.
- The merge of main had one conflict, the zmdlogs SUBCOMMANDS line (B's `events`, A's `fixture`): both kept. The
  round-50-tools report point 2 suggests building that list from the directory.

Checks: `node scripts/identity.ts --base 180812b`: "Everything hashed is the same: a move" (0 of 100 development logs,
0 of 29 hold-outs; data the same). No engine change, so no team-ab. After main's merge (B's branch included), the final
snapshots:update rewrote no file ("No log's verdicts moved", every group unchanged) and the premerge at e4fceb0
passed every step (journal, typecheck, lint, test, logs, tools; 72 min with the lock's queue).

Problem: pending-costs.json's old commits still name hold-outs in their removed lines. Nothing refuses a `git diff`
over the file (the round-50-tools report point 1).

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

## 2026-12-05: Round 50 agent B: views, records and data readers

Goal: friction round 50's agent B covered fourteen points of the round-48 and round-49 reports on views, records and
data readers. Every change had to be behaviour-preserving.

Done: eleven points.
- stagereads.ts and fightcategory.ts read DungeonTable at the log's version, through `readTableCached` (sources.ts,
  on versionCache). This answers the 1.6 Tower 19 question: 1.6's table says shieldstack 5, and the compiled data
  holds 5 there. Only 1.7 says 3. The note is in docs/open-problems.md.
- fightTotals is split into totalsContext, countedLandings, sumLandings and totalsOf.
- The whiff leave-out is a per-landing decision in countedLandings. It is no longer a `perHit` span.
- The snapshot entry carries `leftOut`, and measure's worker reads it.
- `efsim kit` marks a world-clock hit as an entity's ticks (a `hit` trigger fires on each). The kit schema and
  kit-process.md say so too.
- Several `--operator` flags in operator-bias.ts take the union of logs.
- New `simulate --readings`.
- New `zmdlogs list --costs` (measuredrecords.ts keptReplaySeconds).
- layerRows reads its implied layers from the fight's own ATK% step (hitexport.ts atkSteps).
- `groups --operator` files a teammate's buff and the listing's layers before own.
- New `zmdlogs events` view (eventsview.ts).

Carried:
- The window events need a TimelineState field and its STATE_KEY rule.
- The trigger refusals need ReplayProbe, which is in buffreplay.ts.
- Decoding a listed value needs a KitBuff evaluation and a schema field.

Checks:
- `npm run measure -- --base 180812b` after the totals points: "No log's verdicts moved".
- snapshots:update at the final code: unchanged, no file rewritten.

Problem: keptReplaySeconds first sat in a module of its own. The answer-cache test refuses that, because a module that
reads the answer cache must be in KEY_LEFT_OUT. It moved into measuredrecords.ts.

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
