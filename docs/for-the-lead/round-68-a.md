# For the lead: round-68-a

Round 68 agent A (the unaided simulation and its log rules). The diagnosis views' `zmdlogs unaided` entry: the
pre-fight press is the check's own helper now, the opener has a class, and the new `--windows` and forced teammate
count.

```
@@@ CLAUDE.md
<<<<<<<
logs"; round 67: −23%, with the replay's pre-fight presses made at frame
0, a window only an enemy's attack opens forced at its logged combo,
and a combo the icon queue holds behind an older icon pressed after
that icon's press; UnaidedPress.opener `forced`, `ahead` or `none` is
the window neither side opens, a forced reaction's words aren't); a
=======
logs"; round 67: −23%, with the replay's pre-fight presses made, a
window only an enemy's attack opens forced at its logged combo, and a
combo the icon queue holds behind an older icon pressed after that
icon's press; round 68: the pre-fight press, the forced window and the
enemy-only opener are the check's own (replayrun.ts withCastBeforeLog,
drivers.ts forceComboWindow, model.ts enemyOnlyOpener), never a copy;
a count of held combos reads UnaidedPress.openerClass (`check-event`,
`forced`, `ahead`, `none`), never the opener's words; `--windows <op>`
on one fixture: why the simulation itself shut that operator's
windows, the check's opener followed back press by press
(unaided.ts openerChain); its teammate lines carry the forced run's
count, teammatesteps.ts, beside their own); a
>>>>>>>
```

The pauses paragraph: a fixture's clock holds have one source.

```
@@@ CLAUDE.md
<<<<<<<
simulation applies it too (unaided.ts stepTo; `zmdlogs unaided --holds
=======
simulation applies it too (a fixture's clock holds are replaysteps.ts
logClockHolds, which the replay's steps and unaided.ts unaidedHolds
read: tests/log-clock-holds.test.ts keeps `fx.pauses` read nowhere else,
round 68; the unaided run hands them to the engine as
TimelineScenario.clockHolds, unaided.ts unaidedClockHolds; `zmdlogs unaided --holds
>>>>>>>
```
