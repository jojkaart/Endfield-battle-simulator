## 2026-12-22: Round 93: the player notices things, not rules

**Goal.** Round 88 found that saying every rule of a list twice is worth
+14 to +18% to the casual player with the play unchanged: a reaction delay
was drawn per rule. A `shows` filter had no delay at all. Wanted: numbers
that depend on what the player does and sees, not on how the list words it.

**The rule** (engine planning/noticing.ts; docs/design/rules.md
"Noticing"). Each condition a rule reads is a thing, and so is the button it
presses; a change of it is noticed a delay later, by its cue class. A press is
called for while one of its rules holds; one draw, taken as that begins, says
how attentive the player is until the press. The press is made once some rule
for it holds by what the player has noticed. `tight` keeps its whole-cue mode:
its numbers are those of before for every list that names each press once.

**How it got there.** The plan went to the lead first. The first version kept
per press what the player takes each thing for, with a draw per glance. The
code review (a fresh agent, docs/review.md) broke it twice: any press made
everything still being noticed known (the basic attack as a last rule: +5.4%
on Estella's list), and a condition that says nothing new changed the delay.
Its simpler design replaced the first one: belief follows from when a thing
last changed and one draw, so nothing is kept that a wording could touch. Its
second look found two gaps: a range that came and went unnoticed (now its two
thresholds), and `not combo X` while X's icon waits behind an older one.
Everything measured before the rewrite was thrown away.

**Results** (docs/design/rules.md "What a wording is worth", "What moved"):

- Eleven rewordings of the Akekuri list are worth +0.0% ± 0.0 to the casual
  player (8 seeds, both starts); "each rule twice" had been +22%.
- `tight`: a rule said twice exactly 0, split in two within the noise (12
  seeds); leaving the SP out of a cue still changes the play (−11.4%): its
  free presses, open. Unmoved for the lists that name each press once. Of the five that
  name one twice, Estella's moves +1.1% ± 0.3, the others within the noise.
- Casual, 32 seeds, both starts: most lists −2 to −6% (likely the look at
  the buttons), the Typhoeus-Kay list +8.3% ± 1.4, Typhoeus-Perlica +2.7% ± 1.2.
- Mimino's slot, casual, 48 seeds: Gilberta +17.8% ± 1.3, Perlica +10.5% ±
  1.1, Pogranichnik +7.1% ± 1.1, Arcane +2.9% ± 1.1: the ranking holds. The
  precise order doesn't since round 91 (Pogranichnik +15.9%, Perlica +14.8%,
  Gilberta +11.1% with round 88's lists): the engine's doing, not this
  round's.
- CPU of a rule run: ×1.00 (bench, 3 pairs, 95% ×0.94 to ×1.07: undecided).

Not measured, by the lead's decision (every list is searched again on the
next engine): `tight` as a plain profile under the final rule, and the
wordings on more teams. The one casual guided search allowed ran on the
first version of the rule: two rounds, nothing kept.

**Decisions.**

- `tight` as a plain profile (every button costs its look) is measured, not
  taken: the example lists are tuned to the free presses. The lead's: a round
  of its own that searches every list again, with `shut`.
- A wait counted in the head ends when the player's own count does, without
  the timer class's delay on top.
- The Robustness line plays the bot on every seed (round 88's friction
  report, point 8).

**Dead ends.** The slowest class of the rule for its one draw; a new rule
waiting for its own conditions (a rule split by the enemy's infliction lost
23%); looking at the SP before asking whether a battle skill can be used, for
speed (no gain in 7 alternating runs).

**Still open.** A cue the player's own press makes predictable (the owner:
experienced players anticipate) has its class's delay like any other; the
roadmap's "Anticipation in the player model". packages/lean plays the 0.3 s
player only and needs nothing.
