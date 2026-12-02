## 2026-12-02: Improvement round 30: the join stage's refusals, a reading's variant on the logs that read it, a view's own help

**Goal:** friction round 30 over the four open reports (round 29's own, round 31's Arcane, Liino and Tangtang / Last
Rite / Kay) and round 29's backlog, on main at 42654f4, every file free, no network.

**Done** (summary: docs/friction-done/2026-12-02-round-30.md):
- Records the views print: why a landing opened a cast instead of joining its key's running cast (LoggedCast.notJoined,
  `casts --choices`), where the replay's control comes from (`replay`'s header; `screen`'s control check), a LAND
  line's other crit reading in a crit-unknown log, an EVENT line paired with its own skip (ReplayedCast.event),
  `--against-starts`' refreshes the log kept or not, `--windows`' logged press and the hits at its ms.
- Measure: a `--variant` of readings alone replays only the logs whose plain run read one of them (the worker traces
  each run's reads, MeasureAnswer.read); the answer cache keyed by scripts/measure-format.ts ANSWER_FORMAT, not the
  worker's text.
- The CLI: `efsim zmdlogs <view> --help` prints that view's usage blocks, an unknown option's refusal names the
  nearest ones, the unread warning names the views that take it; `holds` a module with `--against <id>=<r>`.
- scripts/kit-appliers.ts (in lint:changed), `runstate --rerun`, `friction.ts outcomes --commits`.

**Decisions:** the reading reach is automatic (no flag): it is exact, not a guess, as long as every reader goes through
readingOf, which tests/assumption-readers.test.ts holds, and a test runs 6339 under an unread reading and gets the same
entry. The answer format is bumped by hand, with a test pinning the worker's text that names the choice; the per-extra
lazy fill wasn't built (an extra needs the replay, the costly part). The control's fallback and the crit reading are
words on existing lines, not new records the check reads. The backlog's carrier at import is parked (its re-import may
move verdicts: an accuracy round's).

**Checked:** see the summary's "How behaviour was checked" (identity against 42654f4, snapshots:update, premerge).

**Dead ends / problems:** three quoted commands had moved since their reports (round 31's own fixes); the structural
causes were built anyway and their outcomes say what the base printed. `friction.ts outcomes --commits` also matched
the convention's own example in its commit message (two outcomes corrected by hand).
