## 2026-12-05: Round 46 friction: measure's answers kept and reached, and the paperwork

**Goal.** Friction round 46's agent A, on 85b8119. Its theme was measure's answers and the views that read them,
plus the round's paperwork for both agents. The round summary is docs/friction-done/2026-12-05-round-46.md.

**What was done.**
- **The answer cache is an @efsim/logs module** (answercache.ts, with the records' reader in measuredrecords.ts).
  The code key leaves both modules out, so every earlier answer still hits.
- **The measure worker is a dispatcher over scripts/measure-jobs/**, one module per job kind. WORKER_FILES (each
  module's blob and the job kinds it decides) replaces WORKER_BLOB.
- **The gates' combo windows are kept.** The check measure already makes traces them, and tracing only records:
  the entry and the time are the same.
- **`zmdlogs gates|resources --kept-from <ref>`** read another commit's kept records, replaying nothing.
- **A queued measure says its own work and minutes first.**
- **A plain `--base` run of a kit-only change** measures the code on its kits' development logs and every hold-out,
  and takes the base's entries for the rest.
- **`zmdlogs resources --by-stage`.** From the records kept at df7954d: bossrush stages start full and 98 of 103
  first ultimates are short at a start at 0; Tower 19 (full) 15 of 16; high difficulty 2 of 39, both in
  indie_hard032_s (a lead, not followed).

**Decisions.**
- **The kit-only reach never reads a hold-out's team.** The first version printed how many hold-outs field the
  changed kit. That is a count of hold-outs by operator, and tests/holdout-blindness.test.ts can't see a count. Now
  every hold-out is measured at the code (7 more replays than the reach needs in the df7954d case).
- **The traced windows come from the entry job's own check**, not a second replay. A bench on four logs showed the
  trace costs nothing measurable, so every development log keeps them.

**Dead ends and problems.**
- The context was summarized during the worker split. Committing each point before the next made the restart clean.
- The round's base had no kept entry answers (2 of 100), so `--kept-from 85b8119` reads little until a
  `measure --at 85b8119`. df7954d's 100 of 100 showed the view.

**Paperwork.**
- All 17 points of the five reports and round 44's backlog are done (B's nine, A's six, d72417c's one, and one
  point that is two reports' same point).
- The new backlog (docs/friction/2026-12-05-backlog-after-round-46.md) has no point. Its accuracy list adds B's two
  items: the Si boss's revival (ResetComboSkill, and SP set back to its start) and 6a02's combo ready frames moved by
  a teammate's slow-down.
- The roadmap's friction line is updated.

**Final checks.** After merging main (agent B's branch included), `npm run snapshots:update` reported every group
unchanged, "No log's verdicts moved", and no snapshot file changed. The related tests of A's changes passed after the
merge (15 files). The premerge after the merge covers both branches; its result is in the round's hand-back.
