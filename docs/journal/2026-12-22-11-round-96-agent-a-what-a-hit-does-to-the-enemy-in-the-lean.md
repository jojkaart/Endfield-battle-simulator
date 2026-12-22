## 2026-12-22: Round 96, agent A: what a hit does to the enemy, in the lean core

Goal: set A of [stage 2's map](../design/lean-core.md#stage-2s-map): what a hit does to the enemy, as far as the kits need
it, so that they play on the lean core and give the old engine's fight.

**Done.** All rows of the set: hits under a condition and branches; Electrification, Corrosion and what a kit makes of
them; the four physical statuses and the Shatter; hits computed in their own way (another base, a burst's, a base made of
DEF that buffs raise); inflictions used up, in part or as a value of the fight says; what a trigger applies; a combo that
repeats what opened its window; controls, and enemies immune to them. The map says how each is built.

**Decisions.**
- The physical statuses are one procedure and a table of two answers (does it use up Vulnerable, does it land before its
  hit), not four rules.
- What statuses change of a hit's zones is one function (`statuses.rs`, `raise`). Leaving it out makes no measurable
  difference to a landing.
- A control and the stop it puts on the enemy are two things: a buff given as kits give theirs waits for a stop that
  runs, a control doesn't. A form with one buff an operator for both was dropped for that.
- What a trigger applies acts as what a hit applies, for every status; the old engine did so for Combustion alone.

**Found on the way.**
- The core's player pressed all of a frame's skills before the first had landed, so an ultimate filled by the skill before
  it came a frame late. Random teams found it, twice: the first fix let the press come after the landing, but judged it
  before. One step after each press is both shorter and right.
- A trigger on an infliction that also hears the reaction it becomes has to act before that reaction's own damage. Going
  by the event alone broke Si with Long Heritage, which only `builds` showed; it now runs before every push that touches
  the core.
- One error of the old engine besides the trigger's applications above: a reaction made during a stop, with by chance the
  times and level of the one it replaces, isn't held by it ([Changes on their way](../design/lean-core.md)).
- The review found what `builds` and random teams hadn't: what Corrosion's own damage sees, a use-up of 0 stacks, and a
  hit's strength read too late. Its reviewer had written a generator of fights with made-up kits, which shows each in a
  few fights. It is `node scripts/lean.ts random --made-up` now: real kits meet in too few ways to try the rules.

**Doubts carried over,** each ported as the old engine has it (open-problems): a forced Electrification on a stronger one,
whether a reaction's Electrification raises all damage or Arts alone, how long a Solidification lasts, a Shatter as a
reaction used up, Breach's lengths. Another one, not in the list there: how a Corrosion made inside a stop grows when a
second stop overlaps the first.

**For the removing round:** what a status's own damage sees of its status is written in five cases, and one rule would need
the logs to allow it. (A hit's `extra` multiplier, the other idea, went into its strength with the review.)
