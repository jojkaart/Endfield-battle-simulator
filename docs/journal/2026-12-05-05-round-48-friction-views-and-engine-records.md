## 2026-12-05: Round 48 friction: views and engine records

Goal: round 48's agent B (views and engine records), nine points from the round-46-structure, round-47-combo-windows,
round-47-statuses-and-bias and round-47-stage-resources reports. Every change preserves behaviour.

Done:
- **What set a ready frame, and a window's opener.** These are recorded in the state: TimelineState.readySets (each
  readyAt setting's frame, skill, from, to and source: cast, group, trigger, rate or revival) and the comboWindow
  entries' `by` (the openCombo trigger). STATE_KEY leaves both out, and identity said "same". `zmdlogs cooldowns` and
  the COOLDOWN decisions read them instead of inferring from holds. 6271's Kay numbers now add up, and Rossi's
  seq2_open windows are named.
- **Gates.** Windows are counted per stretch between presses (gatesview.ts windowStretches): 4bfc's Liino
  148.77–166.43 s is one stretch of six openings. The rows are judged at print time, and `--kept-from` says when a
  record module differs from the tree. scripts/probes/timing/unused-windows.ts lists the stretches.
- **Logged cast events naming a slot.** They are read by one function, logcasts.ts kitSkillOfEvent, pinned by
  tests/cast-event-readers.test.ts. The screen has a "cast events" check.
- **The hitless-press inference.** A refused press says which condition failed: dbae's Liino at 2.95 s.
- **checkLog.** It takes `logReplay`, and a bare BuffReplay is refused by name.
- **`zmdlogs raw --from/--to`** and **`away --events`**.
- **`resources`.** A short ultimate's line names the logged keys its cast was placed from: c703's Endministrator from
  buff_common_originum_frozen. `--by-stage` adds the TOPUP casts by stage kind.
- **`simulate` and `repair`** take `--assume`. `repair --against <ref>` tries each moved step at its start there,
  through scripts/probes/timing/step-starts.ts and at-commit. Against 735acfc it sets round 47's broken Perlica combo
  back to 26 s in one step, where the plain repair moved 16 steps and dropped 9.

Decisions:
- No JOB_FORMATS bump: no worker module changed. The records are keyed by the code.
- The remaining exact-id readers of cast events are left for a measured round. They are choices.ts, logcasts.ts' join
  groups and channel end, and castassembly's duplicate and flush checks. Reading them by slot would move Typhoeus's
  logs.

Problems:
- c77c's replay (77 s) timed out a unit test, so the test moved to dbae.
- tests/slow/pending-costs.json names hold-out paths, and no guard covers it. This is in the friction report,
  docs/friction/2026-12-05-round-48-views-and-records.md.
- Snapshots and the scoreboard are unchanged, and team-ab shows no team's fight changed.
