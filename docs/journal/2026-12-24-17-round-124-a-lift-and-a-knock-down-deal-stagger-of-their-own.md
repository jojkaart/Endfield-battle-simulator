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
- 205 of 236 Lifts and Knock Downs leave nothing once the hit's and the
  rule's are taken off, at AI 0 to 107.6. Without a Shatter Lift 159 of
  175, Knock Down 16 of 27; with one 27 of 31; forced ones 86 of 91.
- 24 of the 31 others have a cause that needs no other rule (most of them
  the review's finding): 8 are Tower 22's "5 additional Stagger" per Skill
  DMG (2523, 9238; not modelled; Lifeng's three 15s are his battle skill's
  three hits); 9 miss by 0.4 to 0.8 because the replay's Arts Intensity is
  off by 8, 14 or 16 (4aa7, a9d7, 99fb, c4f3; Fervent Morale's layers in
  4aa7); 4 are Ember's guard (`extrapoise` 10 × her efficiency; inferred,
  no log says she was hit); 2 are interrupted weaknesses (4a64 59.71, de6a
  91.52 s); 1 is a Lift the replay has elsewhere (0c14 66.27 s).
- 7 are open: 04d4 102.99, 131.17, 515.46 s, 0c14 58.09, a9d7 154.03, ad7f
  38.17, de6a 36.13 s (docs/open-problems.md).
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
  a Lift's 10 and the Swordmancer hit's 12). But from 70% HP until his
  phase change any damage ends his Stagger at once (in-game test 100, his
  data), which the engine hasn't: the simulation's lasts 11.7 s with few
  hits in it. 00ae (−31.6 →
  −40.6%): its bar, ahead of the log's before too, breaks at 47.2 instead
  of 53.5 s, the log's at 56.0; its Lifts themselves are exact.
- Example teams (32 seeds, both starts): the Estella team −1.2% ± 0.5, the
  Si, Mimino, Rossi, Akekuri team −0.6% ± 0.5, the others the same. Their
  lists were searched with a bar that broke later: search them again.
  Two of the Estella team's timelines were repaired: four steps later, one
  last attack dropped (`repair` had put a dive there, which the core plays
  without its jump: tests/rules-cli.test.ts found the two engines apart).

**The review** (a fresh agent's; the rule and both engines held). The bar a
Lift starts from was the last listed line's, not the lowest of the group
before (4aa7 16.21 s leaves 248.6, 248.6, 253.6): fixed. The interrupts
the unaided run reads from a log's bar (`loggedInterrupts`) now count each
landing's Stagger once, at the nearest logged moment, and there only what
its lines don't account for (`landedStaggerByMoment`): the first form left
out a listed hit's too. So 7e19 has no interrupted charge: 6.32 and 25.81 s
are Ember's guard beside a Knock Down, and Rhodagn's rate falls from one in
84 to one in 126 s, a lower bound no rhythm is set by.

**What the slow suite found** (the made-up fights, 3 of 400): where a Lift
breaks the bar, the hit behind it had the ×1.3 in both engines, but a kit
effect for a Staggered enemy (`enemyStaggered`) only in the core. The old
engine now reads both as the damage is computed.

**Left.** What takes the 5s and 15s (Arcane's battle skill 26 of 103 times
+5, Si's fifth attack 18 of 104, Last Rite's fourth 4 of 9); 5082's and
ad7f's bars still never break.
