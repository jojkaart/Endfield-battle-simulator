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
