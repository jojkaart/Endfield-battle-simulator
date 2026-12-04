## 2026-12-04: Round 40 friction agent B: every zmdlogs view a module, casts --assume, totals --parts

Goal: improvement round 40's agent B (base a3b8288). It took the CLI split and the round-39 reports' tool points.

Done, one commit per point:
- **The CLI split (the backlog-after-round-36 point 1; the round-36-agent-a report point 2).** scripts/zmdlogs-move.ts
  gained `--split-shared <view>`, which gives each view its own copy of a branch two views shared. The tool now also
  trims positionals nothing reads, names a reserved word's module const `<name>View`, and prints "none left" on
  `--list`. Every remaining view moved one per commit: casts, replay, totals, scales, find-scales, refresh,
  reactions, check and import. zmdlogs.ts now holds only dispatch, shared options and refusals. cli-ab against
  a3b8288 gave identical output for every moved view, the refusals' messages included; only the help's new lines
  differ.
- **`zmdlogs casts --assume` (the round-39-combo-hold report point 3).** A `placement` subcommand flag and the PLACING
  set. The run is traced with traceReadings, and a given reading the placement never read is refused, naming the
  readings it did read.
- **`clocks --fit --by operator` (point 4 of that report).** Prints the per-combo-operator fit lines.
- **`totals --parts` (the round-39-several-targets report point 1).** Shows the matched parts by |counted − logged|,
  per operator, then the largest. TotalPart now carries the landing's target. It describes only.
- **A recording buff's link to its instance (point 2 of that report).** Added buffEnded `recordedFrom` and
  TriggerFiring `fromBuff`. recordedBurstRuns takes the carrier by them, so a replay-only burst names the
  application it consumed.
- **"missed" renamed to "unlogged" (point 3 of that report).** UnloggedCast `hits: "none" | "landed"`. Names only;
  the views still print MISSED. Three probes are held back in docs/tried/2026-12-04-probes-unlogged-rename.diff
  because scripts/ was agent A's.
- **STATE_KEY (the round-39-stages report point 2).** Added a doc line and tests/state-key.test.ts.
- **stageFactors readers (point 3 of that report).** Every reader goes through stage.ts. The new stageSkillEntries
  covers reads of the raw entries. StageSkillEntry lost its placeholder fields, and tests/stage-factor-readers.test.ts
  now refuses any read of the field except its count.

Checks: identity against a3b8288 reported "a move", 0 of 100 development logs and 0 of 29 hold-outs differ. team-ab
found every team unchanged. smoke passed. snapshots:update said "No log's verdicts moved".

Problems:
- Running the replay move over an uncommitted casts move.
- cli-ab skipping a command that fails at the ref.
- A unit test pinning buffEnded's shape, which identity can't see.

The friction report covers all three: docs/friction/2026-12-04-round-40-friction-b.md.
