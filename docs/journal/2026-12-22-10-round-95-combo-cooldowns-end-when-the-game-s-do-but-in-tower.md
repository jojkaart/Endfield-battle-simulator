## 2026-12-22: Round 95: combo cooldowns end when the game's do, but in Tower 25

**Goal.** Round 94 found combos pressed before our cooldown's end, by up to
2 s. Before `shut` becomes the default and every list is searched again: is
that an error a simulation makes (a clock, a start, a rate, a cut)?

**Result.** Outside Tower 25, no. After a first press with no teammate's stop
around it, 2 of 486 next presses come before our end, each with a cause of
its own; with a stop around it, 12 of 618. The late one is the log's first
press, which the placement puts where its landing came through, and a
simulation never meets that. In Tower 25, yes: its layers' rate was wrong.

**Done.**
- Round 94's report took only a cooldown's first setting and missed later
  cuts: the group pressed after a trigger 0.5–2 s before our end is 28
  presses, not 35, and 14 of them before the end, not 19. `shut`'s case
  holds.
- scripts/probes/timing/cooldown-ends.ts: every combo cooldown by what lies
  around the press that set it, other clocks and rates, the cast event as a
  second clock. tower25-rate.ts: the forms of Tower 25's rate.
- Tower 25: each layer multiplies a combo cooldown's length by 0.96
  (resources.ts comboRate) instead of adding 4 points to its rate. The next
  press comes before our end 0 times of 194, 7 of 191 before. Casts before
  their cooldown over all logs: development 30 → 22 of 1123, hold-outs, not
  used for the form, 27 → 8 of 496. No verdict or total moved, and no example
  team's fight.

**Decisions.** The form follows the stage's text, "Combo Skill Cooldown
Reduction +4%", in Chinese too the term gear has, whose +15% is ×0.85. The
logs reject the sum and like ×0.96 best of the forms tried, but on the same
six logs, and don't rule out 1 + 0.05n to 0.06n. The data doesn't settle it:
the multiplying slot stores 0.04 where gear stores 0.85. Round 47 had chosen
the sum because compounding left the players idle; that idle time is the wait
for a trigger. No assumption entry: a plain rule with its evidence.

**What got worse, and why.** Under `trigger` more older icons are up
(development 180 → 196, hold-outs 91 → 114) and two unaided fights lose
ground (c28e −25.5 → −33.6%, 6271 −11.1 → −13.6%): combos freed from the
cooldown queue behind icons that only `trigger` keeps. Under `shut` the six
Tower 25 fights go from −33.2 to −29.5%, the combos dropped by the cooldown
from 22 to 11.

**Dead ends.** Cooldowns running through ultimates' or combos' stops, a
shorter cooldown and another start frame all fit the clean cases worse. A cut
we lack by operator, weapon or gear: none shows.

**Open** (docs/open-problems.md "Time gates" 9). Moving the first press by
its cast event's missing lag fits best (+10.5), but only on one half of the
logs (−3.5 and +14.0): recorded, not built. 4d60 Arcane, at most 17.28 s
between two casts of an 18 s cooldown, is explained by no stop.
