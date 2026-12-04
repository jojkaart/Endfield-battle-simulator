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
