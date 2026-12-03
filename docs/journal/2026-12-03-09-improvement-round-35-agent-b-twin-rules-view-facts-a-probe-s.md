## 2026-12-03: Improvement round 35, agent B: twin rules, view facts, a probe's order

Goal: agent B's half of improvement round 35 (base 60404b2), beside agent A
(scripts/, the CLI's structure, the paperwork). Six points from the
round-37 reports and the backlog after round 34. None of them may move a
number.

Done:

- **Twin rules** (the round-37-several-targets report point 1). The twin
  stage of logcasts.ts placeWith moved to packages/logs/src/twins.ts, as
  ten `TwinRule`s, each a list of named conditions, in `TWIN_RULES`
  order. `placeHits(…, { explainTwins: true })` records a hit's
  `twinMiss`: the rules whose "reach" conditions held, and the conditions
  that failed. `zmdlogs casts --choices` prints it as "not a twin of the
  X s landing: rule (failed: …)". `node scripts/identity.ts --base
  60404b2` reported "a move" (0 of 100 development logs differ; hold-outs
  0 of 29, a count). tests/twins.test.ts.
- **One-sided rows' stop** (the round-37-one-sided report point 2). A
  stop-flagged row gets `stop {start, end, owner, kind, skill?, at}`, and
  its twin gets `stopAt`.
- **spview** (the round-37-stage report point 3). A stage's SP grant at a
  cast prints as a grant line, after the cast's spend.
- **Windows view** (the round-37-stage report point 4). A press line says
  "opened N frames before the press by <event>", plus the reaction's
  consumed infliction and its element where there was one.
- **HitTarget.applied** (the backlog-after-round-34 point 3). The hits
  the applier rule moved are now printed by `zmdlogs targets` and marked
  by `--against` and the hit export. This is its own field because
  enginecheck.ts reads `how === "fits"`.
- **orderAt** (the backlog-after-round-34 point 2). `ReplayOptions.orderAt`
  is passed on to `TimelineScenario.orderAt`. schedule.ts dueBefore reads
  it after the logged ms and the bars, and before the operator ID.
  scripts/probes/order/flip-batches.ts now flips with it, unpinned
  landings included, on worker threads. On 00ae, frame 801, the flipped
  order really changes which landing comes first. With the field unset:
  - smoke passed;
  - team-ab against 60404b2 was "unchanged";
  - identity was the same.

Checks: `snapshots:update` reported "No log's verdicts moved", and the
scoreboard is unchanged.

Decisions:

- The twin miss lists only the rules whose reach conditions held:
  - at its ms / within a flush / within the slack;
  - used or not used;
  - both kills.

  Without this filter, every hit within a second listed all ten rules.
- The logcasts↔twins import cycle is allowed (`--allow-cycle`), as
  holds.ts already does, because only function bodies read the shared
  names.

Problems: a probe field runs through four files' `Pick`s. split-module
edits scripts/lead-files.ts, which this brief kept out of bounds. Both
are in docs/friction/2026-12-03-round-35-friction-b.md.
