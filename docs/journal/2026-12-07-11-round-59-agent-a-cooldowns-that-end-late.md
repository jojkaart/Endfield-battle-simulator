## 2026-12-07: Round 59 agent A: cooldowns that end late

**Goal:** which combo cooldowns end late in the replay, by how much, and why (round 58: 41 presses of
`gates --windows-in-cooldown` before the replay's ready frame, 18 of the 56 presses combo-window-cooldown `shut`
turns shut); fix what the simulation reads, then re-read how many presses `shut` still closes.

**Done** (docs/open-problems.md "Time gates" items 4 and 9):

- **The view's own error.** 15 of the 41 were another combo's press matched to a window (Rossi's combo 3, Camille's
  Hunter Pursuit): gatesview.ts gateRows matches only the window's own combos (windowSkillsOf).
- **The cases.** 36 COOLDOWN lines at 1ce3b19 by what set each ready frame: Wulfgard's P5 combos inside his own
  ultimate 4 (log reconstruction, known), Tower 25's rate 9, Zhuang Fangyi's Empyrean 1, Rossi's seq2_timeout 1,
  first casts inside a teammate's ultimate stop 5, inside a combo slow-down 3, and a scatter under 0.5 s. No
  operator's table is too long (the smallest slacks sit at +0.3–0.9 s per operator).
- **Zhuang Fangyi's one-way cooldown group** (a simulation change): ult_base's ChangeSkillAction takes the plain
  combo's progress into combo_skill_ult (`inheritOriginSkillCdProgress`), the swap back none. KitSkill
  `cooldownGroupSets: false` (model, kits.ts, schema; resources.ts castCooldowns): the Empyrean combo reads the
  group and sets only its own. 4bfc 98.23 s (5.17 s early) is gone; no team has her.
- **A combo pressed inside a teammate's ultimate stop** (log replay only): the placement backs its start out of the
  first hit after the stop, the operator frozen, so the cooldown started 0.1–0.8 s before the stop's end. Replay
  reading `combo-press-in-stop` `press` (replayrun.ts heldPress → drivers.ts ReplayCastOptions.cooldownFrom →
  casting.ts CastSkillOptions.cooldownFrom): the cooldown runs from the stop's start, its window's opening or its
  ready frame, whichever is latest. 906 combo pairs (scripts/probes/timing/combo-in-stop.ts): early 17 → 13, the
  five firsts inside an ultimate stop all at or past their ready frame; of 41 seconds inside one only d7fb's
  Typhoeus would turn early (−0.53 s), so the reading is the first cast's alone.

**Measured** (1ce3b19 → 89ecf01, every log): no verdict, total or bias moved (the casts are placed from the log);
time gates' cooldown early development 33 → 30 of 1048, hold-outs 32 → 27 of 476 (aggregate), earlier 2 → 0; `decisions --all --kind COOLDOWN` 36 → 31 lines.
`shut` now closes 41 of the development group's presses (was 47); over the 100 development logs 56 → 48, of them 14
pressed before the ready frame (was 18; 8 within 0.4 s) and 33 after it: a window question, so in-game test 128
still decides `trigger` against `shut`. team-ab: every team's fight the same (no 32-seed run needed). Smoke's one
failure was the Zhuang Fangyi kit test pinning the two-way group (updated).

**Left** (item 4's Still possible): Tower 25's high-n rate pairs (up to 4.8 s, cb92), Rossi's seq2_timeout (207f
2.10 s, one case), first casts inside a combo slow-down (Arcane 3f78, 4d60; Avywenna 4360; a press at a combo
slow-down's start would make second casts early, not built), c4f3's Estella 0.63 s with no stop.

**Decisions:** the press reading stays out of the simulation (a simulated combo's cast frame is its press);
one-way group as a kit field read from the swap's data, not an engine rule on swaps.
