## 2026-12-19: Round 72 D: a log-timed enemy action, known model errors, gates --earliest, the own-channel probe

Goal: friction round 72, agent D, four points (base 1f85bb17).

- **A log-timed enemy action** (the round-71-versions-casts-leadfiles report point 1). EnemyActionSpec.logTimed
  pins the action's scheduled item at its frame (ScheduledHeader.pinned, which schedule.ts shiftClock already leaves
  alone): no new TimelineState field, the pinned header is in STATE_KEY. unaidedScenario sets it on the revival and
  the break phase. context.ts enemyActionsOf and drivers.ts init carry the flag (a line each, files no agent held).
  `npm run measure -- --base 1f85bb17 --unaided`: no log's verdicts moved; the unaided simulation's 97 fights
  −26.1 → −26.2% mean: c6d8 −75.9 → −81.8%, 8bca −77.2 → −80.1%, c627 −84.9 → −85.1% (the ×0.1 phase now
  covers the 0.7–1.9 s the enemy clock left out), de6a −37.9 → −37.6% (the Si boss's revival). Identity against
  the base: same (every replay record and the compiled data). docs/open-problems.md's unaided item 1 says so.
- **Known model errors** (the round-71-unaided-views report point 3). The lead's round-71 section in
  docs/open-problems.md becomes the standing "Known model errors" section (kept there, not roadmap-details:
  lead-status.ts reads open-problems). A test pinning one cites it in a comment by its bold words; check-links.ts
  knownErrorCitations checks each citation in packages/, scripts/ and tests/ (tests/known-model-errors.test.ts, a
  `// scans:` header) and notes an entry no test cites (the Estella list's, today). tests/engine-assumptions.test.ts
  (A's registry test) names the new scan for a tests/ change.
- **`zmdlogs gates --earliest`** (the round-71-player-model report point 3): the calibration probe's walk back is
  gatesview.ts earliestRows / earliestGates / earliestClass; the view prints per cue class and operator the delays'
  quartiles and with `--list n` the longest. Not kept by measure: a stateAt walk per press would cost every measure
  a few replays, so the view replays and refuses `--kept-from`. The probe keeps its fit on the moved code.
- **scripts/probes/timing/own-channel.ts** (the round-71-rossi-combo-ultimate report point 2), rewritten (round 71's
  scratch scripts were gone): each ultimate's next own cast against its channel, and the windows lit under a channel
  that ran out, by the next press. Part 2's first version took only run-outs under the channel or the uncuttable
  frames and missed round 71's d572 128.00 s (Rossi's window ran out 0.43 s after her channel); it now takes the
  frames `held` would add, and finds d572, 8555 53.70 s and f879 77.17 s as the presses `held` explains (of 148).

A container restart killed the first identity and measure; both ran again at HEAD.
