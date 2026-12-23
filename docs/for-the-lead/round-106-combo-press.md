# For the lead: round-106-combo-press

The paragraph on `replay --windows`: a press uses its window up since round
106, and `combo-window-press` is gone.

```
@@@ CLAUDE.md
<<<<<<<
a
press leaves its window open, count 1, `pressed`, which replayrun.ts
openerAhead counts as shut: `combo-window-press`, default `kept`, round
49; a window-timing reading's first check: `node
=======
a
press uses its window up, and an operator's own combo may light it again:
docs/design/timeline.md "A press uses its icon up", round
106; a window-timing reading's first check: `node
>>>>>>>
```

The paragraph on combo-order.ts: the class `pressed` is gone with it.

```
@@@ CLAUDE.md
<<<<<<<
measure's kept gate rows (GateRow.icons `why`, gatesview.ts OLDER_WHY,
which adds `pressed`: an older window a press ran in, no icon in
`--fresh`'s count), `--fresh` replays every log with the full tally; a
=======
measure's kept gate rows (GateRow.icons `why`, gatesview.ts OLDER_WHY),
`--fresh` replays every log with the full tally; a
>>>>>>>
```

The paragraph on `gates`: the mark `forced` in the state is gone; the window
event's kind says it.

```
@@@ CLAUDE.md
<<<<<<<
a window replayCast opened for a press that found it shut carries
TimelineState.comboWindow.forced, a mark STATE_KEY leaves out) and used, judged at print time;
=======
a window replayCast opened for a press that found it shut has the
WindowEvent kind `forced`) and used, judged at print time;
>>>>>>>
```
