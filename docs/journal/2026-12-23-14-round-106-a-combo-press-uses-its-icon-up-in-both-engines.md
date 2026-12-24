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

**The lists** (step 4). Every list of the example teams and of Mimino's slot
was searched again on the lean core, chosen on one set of seeds, confirmed on a
second and reported on a third (128 seeds from 40001, both starts, paired):

| Team, player | the old rule | its list, new rule | new list |
|---|---|---|---|
| Kay, precise | 86,716 | 78,543 | 81,514 (+3.8% ± 0.2) |
| Kay, casual | 65,518 | 63,877 | kept |
| Perlica, precise | 70,956 | 69,166 | 74,168 (+7.2% ± 0.3) |
| Perlica, casual | 50,514 | 49,917 | 55,573 (+11.3% ± 0.8) |
| Arcane in INT mode, precise | 56,975 | 56,975 | 73,087 (+28.3% ± 0.3) |
| Arcane in INT mode, casual | 46,986 | 46,986 | 55,629 (+18.4% ± 0.7) |
| Si and Mimino, precise | 76,052 | 73,192 | 74,683 (+2.0% ± 0.3) |
| Si and Mimino, casual | 58,777 | 58,297 | kept |
| Si and Gilberta, precise | 100,760 | 95,385 | 97,752 (+2.5% ± 0.2) |
| Si and Gilberta, casual | 69,063 | 68,460 | kept |
| Si and Perlica, precise | 81,584 | 79,486 | 81,668 (+2.8% ± 0.3) |
| Si and Perlica, casual | 62,015 | 61,628 | kept |
| Si and Pogranichnik, precise | 88,154 | 84,542 | kept |
| Si and Pogranichnik, casual | 63,433 | 63,033 | kept |
| Si and Arcane, precise | 74,905 | 72,652 | kept |
| Si and Arcane, casual | 60,148 | 59,188 | kept |
| Estella, precise | 50,091 | 48,955 | 51,240 (+4.7% ± 0.2) |
| Estella, casual | 40,373 | 40,092 | 39,634 (−1.1% ± 0.5) |
| Ink Melt, precise | 59,691 | 59,779 | 60,729 (+1.6% ± 0.3) |
| Ink Melt, casual | 48,754 | 49,180 | 48,140 (−2.1% ± 0.5) |

- **Why the precise lists had lost.** Kay's combo went from 42 presses a fight
  to 31 and Liino's from 12 to 8: the window that stayed up had let one icon be
  pressed twice. Making Arcane light Kay's icon again loses 3 to 10%.
- **The Perlica team's gain came from the INT list**, which had Arcane's battle
  skill before Perlica's combo since November. Searches from the team's own
  list hadn't found it: try the lists of a team's variants on it first.
- **The INT list passes the example checks**: her combo waits 12 s after her
  ultimate. A 10 s wait is worth more and still cuts the Amp in 5 of 60 runs.
  The known failure of tests/policy-checks.test.ts is gone.
- **Two losses are kept on purpose.** Estella's and Ink Melt's lists are the
  precise player's gain; their small casual losses were not there on the seeds
  that confirmed them (+0.2% ± 0.6 and +0.2% ± 0.7). Ink Melt's plainer form
  costs the precise player 0.7% on the report's seeds, which the choice hadn't
  shown; the choice stands, since those seeds may not make it.
- **One correction after the report's seeds were read**: three Si lists had
  lost the condition that Akekuri's combo waits for her own ultimate's end, and
  failed the example checks for the casual player. It went back in.
- Two fixed timelines follow the new lists: Estella's with full energy
  3,683,900 → 3,878,864, Perlica's 4,994,780 → 5,412,799. The others' own are
  still the better ones.
- The variants of the old team (the Endministrator, Arcane and Perlica in
  Akekuri's slot) were not searched.
