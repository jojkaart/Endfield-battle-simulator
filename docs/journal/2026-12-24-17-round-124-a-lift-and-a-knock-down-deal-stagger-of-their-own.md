## 2026-12-24: Round 124: a Lift and a Knock Down deal Stagger of their own

**Goal.** The logs' presses played as a simulation come out about 25%
below the logs. Which gates refuse presses real players made, and is one
of them wrong? (docs/open-problems.md "The unaided simulation of the
logs")

**How it was found.** `unaidedRun`'s new option `waive` makes a refused
press at its logged frame all the same, so each refusal left is a first
cause and the hits' errors are no longer about late presses
(`scripts/probes/unaided/first-causes.ts`; `modifier-census.ts
--on-time`). With every press on time 52 kit fights were still −9.5%
(from −24.4%), and the largest thing those hits lacked was the Staggered
×1.3: the bar broke late or never. Between two lines of a log it falls by
more than its hits exactly where a Lift or a Knock Down lands.

**The rule.** One that lands takes the `poise` of its buff's second damage
unit (10) × (1 + its applier's AI ÷ 200) × their Stagger efficiency × what
the enemy takes, beside the hit's own. A refused one takes none; Crush,
Breach, Shatter and the reactions have no such unit and take none on the
bar either. In both engines, the value read from the data
(docs/combat-mechanics.md §5; engine-rules P6, S3, S4).

**Why it had been settled the other way** (2026-11-11): that check read
the Stagger each log line *lists*, and a Lift's line repeats the applying
hit's. The *bar* on the same lines falls by both. Its one "exception",
4e5e 12.219 s, is two operators' Lifts, 10.00 and 17.92, to 0.0005.

**The evidence**, scripts/probes/stagger/status-stagger.ts, 73 one-target
fights:
- 203 of 236 Lifts and Knock Downs leave nothing once the hit's and the
  rule's are taken off, at AI 0 to 107.6. Lift 157 of 175,
  Knock Down 16 of 27; forced 63 of 67; with a Shatter 27 of 31.
- No second population: what the 33 others leave is mostly 5, 10, 15 or
  20, and statuses without a Stagger of their own leave the same (Arcane's
  Corrosion hits 5 in ten cases, 04d4's Shatters 20). 27 of the 33 are
  over, so something else takes more from the bar now and then: an enemy
  attack's interrupt, a hit the replay has elsewhere. Lifeng (11 of 17)
  and Ember (9 of 16) leave some most often; Ember's guard
  (`extrapoise` 10) explains two.
- Refused ones: 26 of 31 leave nothing, the other five 5 or 15.
- No log has one on an enemy with a Stagger resistance, so the enemy's
  attribute 24 there is the hits' own rule, not measured.
- The order (the buff's file and the logs): the status's damage, its
  Stagger, what it sets off (a27b 18.45 s: the Lift's 13.61 is off the
  bar before the Swordmancer hit's 12), the hit's damage, the hit's
  Stagger. 10 of the 11 Lifts seen to break a bar raise the hit behind
  them × 1.3 and not themselves; 0c14 80.48 s has both.

**What moved.**
- The log check hardly: its replay follows the log's bar. Development
  plain 84.8%, hold-outs 74.7 → 74.8%, |damage error| 1.2% and 2.5%
  unchanged; the several-targets fights 3.8 → 3.4% (f574 −3.0 → −0.5%).
  Lifeng's bias −1.70 → −0.20%, Chen Qianyu's −0.75 → +0.17%.
- The unaided mean over 97 fights −24.7 → −23.9%: the 35 with a Lift or a
  Knock Down −26.5 → −24.3%, the 62 without unchanged. In those 35 the
  Staggered time a fight 12.2 → 16.3 s against the check's 21.0, off by
  10.2 → 6.0 s, the damage inside 17.0 → 27.9% against 43.1%, and 2
  fights instead of 5 never break a bar the log broke.
- Two got worse. 4e5e (−16.5 → −29.3%): its bar now breaks at 29.5 s, as
  the log's does, which had looked like Rhodagn refilling it (21.12 left,
  a Lift's 10 and the Swordmancer hit's 12). But below 70% HP any damage
  ends his Stagger at once (in-game test 100, his data), which the engine
  hasn't: the simulation's lasts 11.7 s with few hits in it. 00ae (−31.6 →
  −40.6%): its bar, ahead of the log's before too, breaks at 47.2 instead
  of 53.5 s, the log's at 56.0; its Lifts themselves are exact.
- Example teams (32 seeds, both starts): the Estella team −1.2% ± 0.5, the
  Si, Mimino, Rossi, Akekuri team −0.6% ± 0.5, the others the same. Their
  lists were searched with a bar that broke later: search them again.
  Two of the Estella team's timelines were repaired (5 steps moved).

**Left.** What takes the 5s and 15s (Arcane's battle skill 26 of 103 times
+5, Si's fifth attack 18 of 104, Last Rite's fourth 4 of 9); 5082's and
ad7f's bars still never break.
