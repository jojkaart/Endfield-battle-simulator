## 2026-12-08: Round 64 agent C: the log views

Goal: friction round 64's log-view points (the round-62-views-kit-checks
report points 2, 4 and 5, the round-63-estella-akekuri report points 1, 3
and 5, the round-63-laevatain-wulfgard report point 3), behaviour-preserving.

Done:
- `zmdlogs totals --whiffs` / `--json`: each replay-only row of a cast
  carries `siblings` (the same hit in the skill's other casts of the fight:
  "other casts: 3 of 5 land it"; onesided.ts OneSidedSiblings), and
  `totals --all --whiffs` counts per operator and skill kind the rows whose
  siblings all land.
- `zmdlogs hits --layers <owner:id> --by-cast --sources`: per consuming cast
  each instance's applying replay step, its age at the press and the step
  that ended it (a replay traced on the kit buff), then those that ended
  since the previous consuming cast.
- `zmdlogs counterfactuals --pairs`: per off hit no single explains, pairs of
  its singles composed from their two readings (two zones multiplied, one
  additive zone added), ranked by the hits they explain together.
- Two describing records in measure's kept answers (scripts/measured-records.ts
  recordsOf; no JOB_FORMATS bump): `matched` (the totals' matched parts by
  operator and logged event), read by `totals --all --by event` for each
  row's counted − logged error (matchedError), and `kitWindows` (the replay's
  kit-buff windows), read by `hits --layers`' "kit k" column (`--kept-from`,
  `--fresh`). After a two-log measure, `hits --layers` printed the same
  lines from the kept records as from its own replays.
- tests/helpers/landings.ts hasKitBuff / kitBuffValue (kitBuffKey's spec, the
  owner checked); three tests that matched `kitBuff?.id` by hand use them.
- choices.ts: reachSetup and chooseDecisions say to pass the effective kit.

Decisions: the pairs are a composition of the cached singles, not new
readings (no replay, no change to the hit records); a record reader lives in
the CLI, since packages/logs' views never import the answer cache.

Carried: `clock --kit-buff --by-damage` and `kit-lanes` read a damage side of
the replay beyond the windows (damageSides, hit places), so the kitWindows
record alone doesn't spare their replay.
