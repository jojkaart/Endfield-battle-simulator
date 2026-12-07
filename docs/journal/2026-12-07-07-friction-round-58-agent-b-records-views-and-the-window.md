## 2026-12-07: Friction round 58, agent B: records, views and the window question

Goal: the friction points on views, records and measure's jobs (round 57's combo-windows report points 1–3 and
5, round 56's cli-paperwork 1 and 3 and engine-records 3, the backlog's totals-only job). Base 37962eb, tooling
only: no verdict moved (measure 38b780b against the base; identity at 9d7d02f "the same: a move"; smoke passed).

Done:
- engine `windowCombos(kit)`: the combo skills a window gates, read by gatesview and the timing probes.
- `zmdlogs gates --windows-in-cooldown` from the kept gate windows (GateWindow.ready, `pressed`;
  gatesview.ts cooldownStretches): a window question over every log without a replay, `--kept-from <ref>`.
- replayclock.ts `worldFramesBetween(replay, a, b)` from BuffReplay.appliedStops (TimelineState.slowdowns is a
  working list that drops ended stops: a last state's list overcounts world time).
- `efsim assumptions`: the evidence error names where a round's line goes; `--cheapest <id> [--n]`: the cheapest
  development logs whose kept plain run read a reading (KeptCost.read).
- engine `landedTotal` / `totalAt`: simulate.ts and gear.ts no longer read `.exact` themselves (two
  landing-value-readers lines gone).
- GateRow.key (gateRowKey), made in the view; measure's shutPressKey removed.
- Time gates item 9 over every development log (scripts/probes/timing/shut-presses.ts at 38b780b): `shut` turns
  56 presses shut (the development group's 47), their last opening a median 0.93 s before the replay's ready
  frame, 18 of 55 pressed before it: a cooldown error there whatever the reading.

Carried: the totals-only measure job (the seam is snapshotentry.ts snapshotEntry: composeCheck, then the entry
from the check; the variant worker needs the diff's reach and a JOB_FORMATS kind): the friction report
docs/friction/2026-12-07-round-58-records-views.md point 2.

Problems: every edit under packages/ moves the answer cache's code key, so a view over kept answers reads a
measured commit (`--kept-from`) while one works; the report's point 1 asks keptLine to name the newest one.
