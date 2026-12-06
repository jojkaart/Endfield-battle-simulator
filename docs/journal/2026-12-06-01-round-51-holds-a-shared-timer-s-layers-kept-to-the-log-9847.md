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
