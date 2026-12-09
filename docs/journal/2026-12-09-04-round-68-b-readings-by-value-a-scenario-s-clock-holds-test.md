## 2026-12-09: Round 68 B: readings by value, a scenario's clock holds, test helpers, the data cache

Friction round 68, agent B (base 72f4768): seven points of round 66's engine report and round 67's teammates and
world-hold reports, all behaviour-preserving.

- **Numeric readings** (the round-67-teammates report point 1): EngineAssumption.numeric `{unit, min, max, what}`;
  assumptions.ts isReading checks a reading (createContext, the CLI's parseAssume), readingFrames gives the reader
  the number on the reading engineReading returned (so tests/assumption-readers.test.ts still traces it).
  teammate-pause (0–12 s) and teammate-start (0–10 s) take it: `--assume teammate-pause=5.2s` with no registry
  edit. Every named teammate-pause reading parses to the frames it had, so no default moved. measure.ts and
  measure-worker.ts (agent C's) still check named readings only: held back as
  docs/tried/2026-12-09-numeric-readings-in-measure.diff.
- **TimelineScenario.clockHolds** (the round-67-world-hold report point 2): `{frame, frames, clocks: "all" |
  "world"}`, applied by advance.ts advanceHeld once an advance reaches a hold's frame (after what is due there,
  before a press there), so earliestStart's look-ahead and the rule driver see it; wake.ts marks the next hold. A
  scenario field, no state field (a state has applied every hold up to its frame), so no STATE_KEY rule. The test
  checks it against the unaided run's manual pauseHold / holdWorld stepping. The unaided run's switch to it
  (unaided.ts runHolds, stepTo) is agent A's, after this is on main: A's file was being rewritten beside me.
- **Tests**: tests/helpers/state.ts cloneState (structuredClone loses a HitLog's prototype) and the landings'
  readers re-exported; playRotation `{ teammates: "off" }` (kit-pogranichnik's Breach test reads its own hits);
  tests/repair.test.ts builds its readings lines from the registry.
- **The game-data cache** (the round-66-engine report point 3): cache.ts strips comments before its import scans; a
  failed trace carries `untraced` (the file and import that ended it), is an input of its own, and the rebuild's
  line names it.
- **Views**: `zmdlogs gates --by skill` and `combo-order.ts --by skill` (gatesview.ts skillOrders: Typhoeus's
  aerial combo 35 presses, 13 with an older icon up, her ground one 26 and 3, at the base's kept rows);
  teammate-steps.ts `--rows` / `--from` (the tables again from a rows file, byte-identical to the run's).

Decisions: the clock holds run in advance itself rather than as a scheduled item, so no Scheduled kind, IN_FRAME
rank or key rule; the loop is named advanceHeld and the old loop keeps the name advanceFrom, which
readingsites.ts's combustion-snapshot reader line names. A numeric reading's value goes through the existing
readingOf / engineReading call and a pure conversion, so the reading-site scanner needed no change.

Problems: the container restarted while the first measure (smoke, team-ab, identity, rule-runs) waited in the
lock's queue; it was queued again.
