## 2026-12-03: Friction round 33: the lock's second slot, readings' readers, data readers, records that say what they cover

**Goal:** friction round 33 over round 32's own report, the round-34 hitstop, Kay and several-targets reports, the
round-35 freezes, order and several-targets reports and the backlog after round 32 (base main bdb2683, every file
free, no network). Summary with each point's outcome: docs/friction-done/2026-12-03-round-33.md.

**Done:**
- The lock and the queue: a second side-lane slot (testlock.ts `short2`): a short job runs beside one short job past
  3× its estimate and 6 minutes, never beside two (601 of 1754 minutes of recorded waits were short behind short);
  measure names a narrower form after 10 minutes, with the last measure's moved logs.
- Readings: `npm run measure -- --variants-read-by <logs>` (every other reading of what those logs' plain run read,
  one plain run; 6339's run: 46 readings, 86 variants); EngineAssumption.checkReaders and `efsim assumptions
  --readers` (the four simulation readings the check reads on its own path), held both ways by
  tests/assumption-readers.test.ts; tests/exemption-examples.test.ts re-runs each verdict exemption's example.
- Data readers: JOB_FORMATS (an answer format per job kind); buffData.ts actionsOfType / buffActions; `gamedata curve`
  reading an unknown named curve's inline keys, `gamedata dilations --targeted` (105 targeted dilations); `zmdlogs
  hits`' `<kind> stacks n`; `zmdlogs buffs`' "reads:" and "data:" lines (Camille's talent1_atkup: attribute 51,
  damageBonus fire).
- Records: model.ts loggedDelay; `hits --layers`' "listing n" (2495's ticks: listing 4, implied 4.00) and `--by-cast`;
  MadeCast.rule on the MADE lines (Si's strokes `as`, Typhoeus's hover attacks `chain-state`); `zmdlogs targets
  --against <id>=<r>` (targets matched by kill and span); the traced fields' and BuffReplay.landing's docs; IN_FRAME's
  comment on a trigger inside its event's step.
- Tools: split-module.ts `--copy` and a cycle refused without `--allow-cycle`; `tried.ts new --commits`; the
  `cli-ab … --trace-trigger` check in timeline.md and kit-process.md; `buffs` in a zmdlogs module.

**Decisions:** the round-35-order report's `orderAt` tie-break is carried: it reads in every dueBefore call, an engine
timing change that wants its own smoke and team-ab, where the round kept to behaviour-preserving tools. HitTarget's
`how: "applied"` is carried too (it changes the check's assignment record); `targets --against` covers the
question's rest. JOB_FORMATS keys a job by its format only above 1, so every kept answer stands. The lock's second
slot waits on an estimate (3×, 6 min floor) instead of a kind of its own: a probe of unknown length can't declare one.
`zmdlogs buffs` prints the zones rather than the `hits --json` listed entries carrying them: one call answers.

**Problems:** one shell `for` loop slipped into a command early on (refused forms are listed in CLAUDE.md); the
--variants-read-by test run on 6339 read `break-hold=12f`, `break-hold=none` and `totals-crits=expected` better:
one log's verdicts, on the backlog's accuracy list for a run over every log.

**Checked:** see the summary's "How behaviour was checked" (identity, team-ab, snapshots:update, premerge).
