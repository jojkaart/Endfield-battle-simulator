## 2026-12-08: Round 62 agent C: the log views and kit checks

Goal: the friction round's log-view and kit-check points (the
round-61-arcane report points 1, 2, 4 and 5, the round-61-liino report
points 1 to 3, the backlog-after-round-60 point 4), behaviour-preserving.

Done:
- `zmdlogs totals --all|<fixture…> --operator <op> --by event [--match
  <regex>=<label>]`: an operator's matched, replay-only and log-only hits
  by logged event or by a class of her kit's keys, summed over the fights
  from the cached one-sided rows (onesided.ts oneSidedByEvent).
- `followups --json`: a record each (followupsview.ts FollowUpRecord).
- `clock --kit-buff --by-damage` names the holder's cast or trigger at
  each bracket (damageclock.ts castOfHit), with a count by cast kind.
- `zmdlogs fixture --help` lists the fixture's, hits', casts' and effects'
  fields (FIXTURE_FIELDS, checked against the types with `satisfies`).
- `hits --layers` adds "kit k": the replay's kit windows of the buff at
  each hit (hitexport.ts withKitLayers). bdf2's Medicant runs one layer
  above the listing at the median.
- The combo window's opener event ("event: inflicted cryst by Si") in
  `replay --windows`, `gates` (a per-operator "windows by opening event"
  line, `--windows-in-cooldown`) and `decisions`' OPENER lines.
- choices.ts chooseDecisions: each kit choose decided by the log's `cast`
  or `tick`, or `rolls`; `efsim kit <op>` prints it, `--chooses` alone,
  and `npm run lint:changed` names a changed kit's rolling chooses. Liino's
  cosmovoice_beat and first_beat_heal chooses roll in the log check; her
  stance_song tick choose is log-decided only with a healer's weapon worn.
- kits.ts's stale-dataOverride message now says why a duration wasn't
  compared (a `choose` on its trigger) instead of calling it stale.

identity.ts at the final code against 75a0885: everything the same
(0 of 100 development logs, hold-outs a count, 0 of 29); snapshots:update:
no log's verdicts moved. CLAUDE.md lines for the new options:
docs/for-the-lead/round-62-c.md.

Decision: `--by event` over many fights reads only the caches (no
replay), so it gives matched counts and logged damage, not a matched
hit's damage error; that stays the one-fight `--by event`'s.
