## 2026-12-04: Round 42 agent B: per-target landing facts, join rules as a list, the own-stop rule named

**Goal.** Friction round 42, agent B ("structure", base 3abe499, beside agent A, who does the round's paperwork):
the round-41-several-targets report points 1–2, the round-41-tangtang report point 2 and the round-41-si-record
report point 3. Every change had to preserve behaviour.

**Done.**
- **A landing's per-target facts in one record** (landing.ts, state.ts, damage.ts, enginecheck.ts). landHit's
  other-target loop is now `landOnOthers`, which returns a `TargetLanding` per target (its statuses before the
  hit's applications, what they consumed there). `withOtherTargets` joins them to the landing's record by its index in
  TimelineState.hits, which replaces the lookup by identity. damage.ts `TARGET_SITUATION_KEYS` / `TargetSituation`
  name a Situation's per-target fields. enginecheck.ts `atTargetSituation` applies a target's part in one place.
  landHit's doc and docs/design/timeline.md "A landing's phases" list the phases in order.
- **placeWith's join rules as a list** (joins.ts `JOIN_RULES`, modelled on twins.ts): same ultimate, channel,
  cooldown, cooling, own uncuttable, remainder, and the first that holds takes the landing. PlacedJoin.rule names the
  rule and `by` is unchanged. With `--choices`, a cast that opened records the channel rule's failed conditions
  (NotJoined.failed, the same words as before) and every other rule within its reach (NotJoined.rules, "other rules: …").
- **The own-stop rule named** (logcasts.ts heldStart, clock.ts slowDown's comment, tests/placement-cases.test.ts).
  heldStart's doc names how the placement and the timeline disagree. heldStart's new `own` argument gives the
  timeline's answer, but no caller passes it. The test pins both answers at dbae (5.03 s against the replay's
  5.70 s) and the in-turn moves at e82d, fc63 and 1d91.

**Checks.** `identity.ts --base 3abe499`: everything the same, the hold-outs included (a count). `cli-ab 3abe499
--placement --summary`: the placement of every log (100) is the same. team-ab: every team's own fight is the same.
Smoke passed. snapshots:update: "No log's verdicts moved", and the snapshots and docs/accuracy.md didn't change.

**Decisions.** The report's `landOnOthers` before the record would change the order of phases. The other targets
read buffs and stacks that the first target's late phase leaves. So the loop keeps its place, and the record is
completed at its index. The join rules' order puts the channel's rule before the exceptions (cooling, own uncuttable).
With cooling first, every ordinary combo join was credited to the cooling rule while `by` stayed the same, and the
placement summary didn't show it (only `cli-ab -- zmdlogs casts c28e --joins` did).

**Held back.** The situation's `enemy` per target too (the report's wholesale form). On the six several-targets
logs no verdict moved. It is an accuracy change: docs/tried/2026-12-04-target-situation-enemy.diff. One rule for the
placement and the timeline moves the placement, so it goes on the next backlog's accuracy list (round 41's try:
docs/tried/2026-12-04-ultimate-event-press-over-hit.diff).
