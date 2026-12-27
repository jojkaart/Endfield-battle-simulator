# Round 148: a lock before its own cast (2026-12-26)

Task: what does an enemy that moves cost each operator, and does it change which team is better? Branch:
worktree-agent-a69010573d3ba1633, merged at 32f4e35b. Nothing was built.

One point.

## 1. `zmdlogs gates` gives a lock 142 frames before the cast that sets it

- **What happened:** the study counts a pause from the frame the kit lets the operator act again, the lock of `gateRows`.
  Rossi came out pausing 22% of the time, everyone else about 15%, and I had drafted it as an oddity for the owner
  before I followed one row back (489c 61.14 s, attack 1 after her battle skill: slack 7.57 s, where the press is 85
  frames after the cast). Counted right she is at 14.5%. It had been in round 137's table too, which I corrected, and
  controlled-idle.ts now steps around it. The view printed the row without a word; its legend even says of such a slack
  that "the kit may allow sooner than the game".
- **Cause:** found only for this report; docs/roadmap-details.md, "Small ones of the old engine", still has my first
  reading ("its jump goes past the frame that frees her"), which is wrong. timing.ts `plannedAction` adds up the jumps
  and ends still due on the cast. Her battle skill has a jump 37 → 215 and, for the path without it, an end at 214. The
  loop leaves out a jump inside a part already skipped, but it treats an end before it asks that, so both are taken: 178 +
  439 frames skipped of a skill 475 long. The lock is then the skill's end at frame −142. buffreplay.ts `replayGate`
  can't mend it: it follows the action only while the lock lies ahead of the state it has.
- **Suggestion:** in `plannedAction`, move the line `if (skips.slice(taken.length).some(…)) continue;` up, right after the
  pinned end's `continue`, so that it judges an end too. And `replayGate` throws where the lock lies before `from`: no
  action frees anyone before it began. A test beside tests/gates-view-locks.test.ts: 489c's attack 1 at 61.14 s has its
  lock 98 frames after the cast. Then the roadmap line goes, and the workaround in controlled-idle.ts (its table should
  hardly move; it needs one run). I tried the moved line on a patched copy, not the throw and not the test. Over ten
  development logs (489c, 3f78, 4a64, 9a80, 6a02, f879, 4e36, 79cc, 4e5e, 0c14) 14 of 1532 locks change, every one after
  this skill. Only the view reads `plannedAction` (through `lockOnSkill`), so no replay and no simulation moves.
- **What it was hiding:** of the six basic attacks after that jump in those logs, four come before the right lock: 13
  frames early in 489c, 24 in 9a80, 20 in 0c14, 33 in 4e5e. Either the kit holds her too long there, which a simulated Rossi
  pays for at every such cast, or the placement has the cast late. I haven't looked into which. It is a lead for an
  accuracy round, not part of this point.
- **Files:** packages/engine/src/timeline/timing.ts (plannedAction), packages/logs/src/buffreplay.ts (replayGate),
  tests/gates-view-locks.test.ts, scripts/probes/enemy/controlled-idle.ts, docs/roadmap-details.md
- **Weight:** 1
- **Why it helps:** two rounds have measured pauses with this number and both first had Rossi wrong. The next probe that counts
  from a lock gets the right one, or an error instead of a plausible table.

Closed by round 149, 91fac514: `plannedAction` judges an end too, `replayGate` throws where a lock comes before its cast,
and tests/gates-view-locks.test.ts holds 489c's at 98 frames after it.

## What worked well

- Round 137's probes: their rows, their Stagger control and their team player were half of this study, exported in
  minutes.
- `at-commit --patch … --run <script>`: a throwaway rule played over a copy, and this point's fix tried, without touching a
  file another agent held.

## Outcome (round 152)

- 1 (`zmdlogs gates` gives a lock 142 frames before the cast that sets it): done by round 149 (91fac514), checked in round 152: the throw, the test and the roadmap's line
