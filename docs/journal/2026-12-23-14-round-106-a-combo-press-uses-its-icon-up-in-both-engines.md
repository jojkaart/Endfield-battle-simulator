## 2026-12-23: Round 106: a combo press uses its icon up, in both engines

Goal: the plan of round 102 (the logs say that a used combo icon is gone, and
that an operator's own combo can light it again), built in both engines at
once, and the example teams' lists searched again under it.

**The rule.** A press takes its combo's window away. The window an own combo
opens is an ordinary one, where the cooldown lets it. The reading
`combo-window-press` is gone, `kept` with it
([its diff](../tried/2026-12-23-press-uses-icon-up-the-kept-window.diff)), and
so are the ban on own combos in both engines, the class `pressed` of the older
icons, and the opening "again" of the lean core, which only a second press in
one window could read. The plan would have ended the core's window and kept it
for that reader; without the reader the press simply takes it.

- The packages lose more lines than they gain (engine −25, lean −20, logs
  −19), and the lean core has 15 lines of code and one state field fewer.
- [timeline.md](../design/timeline.md) "A press uses its icon up" has the rule
  and its evidence, engine-rules.md K18 and K20 the short form.

**The one measure** (93b22be5 against the change, every log, the unaided runs
too). No log's verdicts moved, nor a total, a bias or a resource. The presses
the replay finds without an icon are the ones round 102 had counted: 98 → 110
in the development logs, 12 → 29 in the hold-outs. The older icons up at a
press fall from 204 to 136, in the hold-outs from 87 to 41. The unaided
simulation of the logs comes closer, −26.1 → −25.4% on the mean fight.

**A combo just before the operator's own ultimate.** The new rule showed four
presses of Wulfgard's without an icon. The placement had put the combo before
each inside his own ultimate, because its hit comes only when the ultimate's
stop ends. It now goes before the ultimate where the log's cast event says so
([data.md](../design/data.md) "A combo just before the operator's own
ultimate"; logcasts.ts `beforeOwnUltimate`). It moves ten casts of three
operators in 7 of 103 logs. A first version without the event as witness moved
four more, all wrong, and one that took another cast's event moved b7b3's.
The presses without an icon go from 110 to 107 in the development logs and
from 29 to 30 in the hold-outs; that one stands, as the rule stands on what
the log says of each press and not on the count.

**What an operator has thrown waits for their own ultimate's stop.** That is
why those combos' hits come after it: 119 of 121 such hits in the logs do, as
far apart as they would have been. Both engines let them land inside the stop.
It is a round of its own ([open-problems.md](../open-problems.md) "Time gates"
item 11, scripts/probes/timing/own-throws.ts).

**The code review** found the rule and the placement right and asked for small
things: the core gave a press on a run-out window no opener where the engine
gives one, tests for three lines nothing held, and the `forced` mark, which
nothing read any more.

**Both engines agree** on the example lists, on 120 random lists and 1,200
made-up fights, but for two fights with made-up triggers that apply something
to the enemy, which differ at the base as well.

**Examples.** Four fixed timelines pressed used icons and stopped playing. Two
Estella timelines and the Perlica one from zero were repaired; the Perlica one
with full energy lost up to 41% to every repair, so it is now one fight of the
team's rule list, written down by a new probe
(scripts/probes/planning/timeline-from-list.ts).
