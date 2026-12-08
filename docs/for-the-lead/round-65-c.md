# For the lead: round-65-c

Round 65's agent C, the suites' time review (docs/design/tests.md "The suites' time", its round-65 entry).

The "Tests:" paragraph's review sentence: round 65's result beside round 57's, and what `--replays` now sums (a
fixture's replays made again under other readings or placements, and its first replay made in several workers: the
part no memo can share, the next review's lead).

```
@@@ CLAUDE.md
<<<<<<<
docs/test-times.json committed; round 57: the default suite ×0.69; the
=======
docs/test-times.json committed; round 57: the default suite ×0.69; round
65: ×0.79 (CPU ×0.83), `--replays`' "by fixture alone" sums the next lead; the
>>>>>>>
```

The shared memo's sentence: a kept replay keeps the placement it was keyed by (replaymemo.ts, round 65), so a test
reading a placement and then its replay doesn't make the placement again after 16 other answers.

```
@@@ CLAUDE.md
<<<<<<<
(packages/logs replaymemo.ts, turned on by tests/setup-shared-data.ts,
=======
(packages/logs replaymemo.ts, turned on by tests/setup-shared-data.ts; a
kept replay keeps its placement, round 65;
>>>>>>>
```
