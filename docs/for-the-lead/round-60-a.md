# For the lead: round-60-a

Round 60 agent A ("measure's kept records"). Four edits to CLAUDE.md's
"Correctness" paragraph (the diagnosis views), all in the long list of views.

`--kept-from` now also reads `decisions`' lines, and a view at a tree whose
code kept nothing names the commit whose code did (the round-58-records-views
report point 1, the round-59-cooldowns report point 3):

```
@@@ CLAUDE.md
<<<<<<<
placed from, flagged when not its own hits'; `--kept-from <ref>` here and in `gates`:
that commit's kept records, nothing replayed, no lock, after `npm run
measure -- --at <ref>`;
=======
placed from, flagged when not its own hits'; `--kept-from <ref>` here, in `gates`
and in `decisions` (round 60): that commit's kept records, nothing replayed, no
lock, after `npm run measure -- --at <ref>`; a view at a tree whose code kept
none names the newest commit among HEAD and its 29 ancestors whose code did
(measuredrecords.ts keptElsewhere), before the lock's queue too;
>>>>>>>
```

combo-order.ts reads measure's kept gate rows by default (the
round-59-combo-windows report point 1):

```
@@@ CLAUDE.md
<<<<<<<
scripts/probes/timing/combo-order.ts [--first] [--assume …]` (each press
against the icons up, oldest-first and newest-first; each press with an
older icon up classed: inside this press's slow-down (the placement's
order inside one stop, which the log's cast events decide, never a
window: round 57, 27 of 28 pairs put the older press first or
together), opened inside its cooldown, or other; a combo-window rule is
judged on the second class only),
=======
scripts/probes/timing/combo-order.ts [--kept-from <ref>] [--fresh
[--first]] [--assume …]` (each press with an older icon up classed:
inside this press's slow-down (the placement's order inside one stop,
which the log's cast events decide, never a window: round 57, 27 of 28
pairs put the older press first or together), opened inside its
cooldown, or other, each class by the older icon's operator; from
measure's kept gate rows (GateRow.icons `why`, gatesview.ts OLDER_WHY,
which adds `pressed`: an older window a press ran in, no icon in
`--fresh`'s count), `--fresh` replays every log with the full tally; a
combo-window rule is judged on the second class only; measure's Time
gates line sums the classes per group, "older icon up", and lists the
development older icons by class and operator that moved),
>>>>>>>
```

The counters a time-gate round quotes are four different ones (the
round-59-cooldowns report point 2):

```
@@@ CLAUDE.md
<<<<<<<
an operator act as soon as the game lets it? measure's "Time gates"
line sums it per group, and the development combo presses whose window
turned shut or open follow it, from the kept gates records;
=======
an operator act as soon as the game lets it? measure's "Time gates"
line sums it per group, and the development combo presses whose window
turned shut or open follow it, from the kept gates records; which
counter counts what (cooldown early, window shut, older icon up,
stretches opened inside the cooldown, presses `shut` turns, COOLDOWN
lines): docs/design/tests.md "The time-gate counters", and a brief
that quotes one names its command;
>>>>>>>
```

The totals-only measure's seam (the backlog-after-round-58 point 2, carried):

```
@@@ CLAUDE.md
<<<<<<<
`--split files|commits|hunks` for which part of a batch moved which log
=======
(a totals-only rule's variant still replays every log: snapshotentry.ts
entryOfCheck takes a check, and scripts/probes/totals/cross-tree-entry.ts
showed a variant tree's entryOfCheck on the plain tree's check gives the
variant's own entry; the worker job is carried),
`--split files|commits|hunks` for which part of a batch moved which log
>>>>>>>
```
