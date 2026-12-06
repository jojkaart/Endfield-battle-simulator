## 2026-12-06: Round 54, views and records (agent B)

Goal: agent B's nine points of friction round 54 (views and records), beside agent A (tools and paperwork). Only
changes that preserve behaviour.

Done, one commit each:
- `zmdlogs stack` rows that changed nothing name the changes on the next cast's frame. This tells a late use-up from
  a lost one (round-53-laevatain point 5).
- tests/helpers evalContextFor (round-52-views-records point 5).
- `gamedata find --count` is now listed as the census (point 1). The friction README's Suggestion line asks a data
  claim for one; that line is agent A's file, committed apart.
- StackDef.gameBuff, checked against the BuffData, on 13 stacks in 9 kits. `kit` and the events view read it instead
  of the note text. data's rawKitFile replaces kit.ts's own file reads (point 2).
- `zmdlogs raw --lanes <fixture>` compares the buff lanes with the listing (point 3). Over the 84 cached development
  logs the lanes equal the listing except 28 keys in 6 buffs, so a fixture field for the lanes was dropped.
- TimelineState.comboWindow `forced`, a mark only: STATE_KEY leaves it out, and TracedWindow and kept-triggers read
  it (round-53-combo-windows point 5).
- gates' window stretches come from BuffReplay.windowHistory (GateWindow.stretch): a window gives one record per
  opening, and the source is "forced" or the trigger, not "?" (backlog point 2).
- `gates --openers` adds the log's side per openCombo trigger (loggedevents.ts; backlog point 3).
- A `zmdlogs gating` view with ReplayProbe.buffSeconds for `--long` (round-53-laevatain point 4). 1a77's Twilight
  falls in (6.03, 15.40] s, with the kit's 15 s inside. f00d's first window under --long gives (12.80, 13.93] s.

Checks:
- identity at the last code commit: replay records 0 of 100 differ, hold-outs 0 of 29. Compiled data differs only in
  the kits' stacks, which is the gameBuff field.
- smoke passed. team-ab: every team the same.
- snapshots:update: no log's verdicts moved.

Problems: see docs/friction/2026-12-06-round-54-views-records.md (kitWindows' key form, BuffTrace's free-text step).
