# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 431 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

## 2026-12-23: Round 96, agent B: what a kit remembers and gives, in the lean core

Goal: set B of [stage 2's map](design/lean-core.md#stage-2s-map): buffs, stacks, energy, SP and the values a kit's numbers
are read from, as far as the kits need them, so that they play on the lean core and give the old engine's fight.

**Done.** All rows of the set, and no kit lacks anything of it: modifiers under a condition; stacks; ultimate energy given,
taken, blocked; buffs on attributes; how a buff is given (its length, its layers, to whom, until when); Links a kit gives;
costs and cooldowns that buffs change; food. The map says how the less plain parts are built.

**Decisions.**
- A stack is a number with a limit. As a buff without effects it was tried first, over every kit that has one, and can't
  say three things that kits do (the map names them).
- How long a buff lasts and how many layers come at once belong to what gives it, not to the buff.
- What the compiler can turn into something the core knows, it does: a buff given to one operator alone is as many buffs as
  there are operators, a Link is a buff of the team's, a skill's block on energy is a buff.
- A modifier's condition is judged where the hit reads the modifier, in the hottest loop. Counted, it is 0.01% of a run of a
  team that has one, and the loop itself 0.6% more of a team that has none: judging it at events would save next to nothing.

**Found on the way.**
- *Of several of a buff that count as one, the weakest goes at their limit.* The core dropped the oldest, and Mi Fu lost her
  stronger Amaranthine Cleave to two weaker ones. `builds` (205 equal), random teams and made-up fights had not shown it:
  the made-up kits had no such buff. An example's rotation did
  (`node scripts/probes/timing/lean-rotations.ts`), and the made-up kits have such buffs now.
- What a buff had left is read as it ends, not when a trigger hears of it: the slow-down of the skill that ended it had
  held its clock by then (Ink Melt's team, frame 819; set C found the cause).
- *The stage had made a landing dearer,* 28,433 → 32,396 instructions on the example team, all of it one line of set A's:
  each judged press looked through every buff that is on for one that changes the attack button. The operator's buttons
  name those buffs now: 28,468. `node scripts/probes/speed/lean-instructions.ts` counts this exactly, whatever else the
  machine does; CPU time waits for the stage's last speed run.
- The engine's own: a Corrosion applied inside a stop, and a new reaction taken for the one it replaces
  ([Changes on their way](design/lean-core.md)). With the first mended in a copy, two more of the examples' rotations are
  equal (Si, Laevatain, Liino, Gilberta; Typhoeus, Arcane, Liino, Perlica).

**What still differs, and what isn't known.**
- Of 2,038 made-up fights three differ, each as the reaction taken for another one would have it.
- The examples' lists, two seeds: Typhoeus's teams with Arcane parted ways at frames 1198 (Kay) and 1893 (Perlica), and so
  did the rotation of Estella, Si, Akekuri and Arcane from zero (3 frames). All three were one thing: the core played the
  reset of Arcane's combo 9 frames into it, as a step of the cast, where the engine works it out at the cast. With that
  alone moved in a copy of the old core (and a combo pressed in between slowed only until the reset) all three are equal.
  Set C had mended it by then. The guess here before, that the engine gives back too much, was wrong for these: with
  nothing given back to whom a slow-down spares they stayed as they were.
- Three examples need the enemy's attacks at frames of their own and weren't compared: Catcher's, Ember's, Purrchena's.
- Random teams' fights differ in about one of twenty since main's new player of the rule lists is in the engine: the core
  still has the one before. With the engine's old player files put back in a copy, 250 of 250 are equal, 60 of them with
  Arcane.

**The review** (at f5678021) found no kit that plays wrong: 18 fights with Arcane's two touches in one window, which this
round had never played, are equal. Mended after it: a status of no stacks or more than 4 is refused, or stops the fight
with a name; unknown fields beside three more conditions and values are refused; what no kit needed is gone from the core
and refused by the compiler.
- *Dead end:* one of those refusals was at first any stack group whose buff ticks as it is given, and refused Liino, whose
  ticks only heal. The border test then called an exemption unneeded, because her kit was no longer among those it
  tries. A refusal is checked with `lean.ts census` before anything else is believed.

## 2026-12-22: Round 97: who may act when, as the logs have it

**Goal.** The engine's rules of who may act when brought to what the logs
decided, before every example list is searched once more on them (phase 2,
not in this entry).

**Done**, the engine, and the lean core for the first four:

1. *A combo trigger during that combo's cooldown is lost*
   (`combo-window-cooldown`, default `shut`; round 94's evidence), for every
   operator: Typhoeus's kit assumption `typhoeus-combo-kept` and the
   openCombo field `onCooldown` made for it are gone. Seven of the 44
   examples stopped playing; `efsim repair` made them play, no more.
2. *A hit-stop inside a longer one* no longer ends the operator's wait early
   (clock.ts `stoppedUntil`). No log moves.
3. *A status a trigger applies lands as one a hit applies does*
   (landing.ts `landTriggerStatuses`): the triggers before its damage act
   first for each of them. Combustion had been apart because the first log
   that asked was one, not because another said no; no log moves, so the
   one rule stands on being one. All of it acts inside the trigger's action,
   before its next one, so a loop there is counted apart from the queue's.
4. *A slow-down later than its cast's start is the cast's own*
   (state.ts `PendingStop`): scheduled with the cast as its hits are. It had
   been applied at the press, so whatever came between (the enemy's next
   attack, a buff, a status, a combo window) wasn't held, and a cast cut
   short before it still stopped the world. Logs: hold-outs 2 better;
   earlier pending 1 better (d572, 4 mismatches fewer); development 1
   better, 2 worse, 1 mixed. The worse db87 is one step of a Corrosion's
   ramp, 2 hits right that were wrong and 4 the other way.
5. *Arcane's combo gives time back only to what the slow-down it ends had
   held* (clock.ts `resetSlowdowns`): not to a skill pressed inside it, her
   own combo first of all, nor to an operator it spared. The logs: from her
   cast event to her touch 6.9 frames (median) alone, 12.9 inside a
   teammate's combo, the earliest twentieth 3.8 in both; the old rule would
   have it up to 5 frames sooner there
   (scripts/probes/timing/reset-touch.ts). One log better, none worse. The
   owner's team (Typhoeus, Arcane, Liino, Kay): nothing changes. The lean
   core's side is set C's.
6. *The rule player's attack button is whoever is controlled* (policy.ts):
   a teammate Laevatain's or Yvonne's ultimate has the player make its
   attacks, count its Final Strikes and swap back the frame they are over.
   Before, no basic attack for the rest of the fight.
7. *A frame's next press is judged after what the press before it landed at
   once* (drivers.ts `applyAt`), its SP, a hit-stop and what a kit wants
   too. In `apply`, not in the rule player alone: there `simulate`'s replay
   of the same run and the frame-by-frame stepping pressed a frame later.
   Only the two Typhoeus lists play differently; two of their packed example
   rotations stopped playing and were repaired with reordering.

**The review** (a fresh agent, after point 6) found two errors no test had:
a teammate's next press judged before a slow-down still to come was up to 5
frames early (point 4's new kind of scheduled item was missing where a
running action may still move, timing.ts `mayMove`), and a trigger on an
infliction that applies one ran out of stack instead of naming the loop.
Both have a test that failed first. It also asked whether point 5 is right
for what was made inside a slow-down and belongs to no cast: right for
buffs, statuses and bursts, which its rest had held as they were made; not
for combo windows, inflictions and triggers' own hits, which it hadn't. No
one condition covers the three (they don't say when they were made), so it
is written down, not changed.

**When players swap back** hardly shows: of 27 such ultimates against one
target, 25 are their player's main operator's, who stays controlled. The
other two are one player's (abfd, Yvonne from Si): one ends with the fight,
the other has every attack of the state, one plain attack, then Si
(scripts/probes/player/take-control.ts). So: not before the state ends, and
at once then, the simplest that fits.

**The unaided simulation** moves away from the logs under `shut`: mean
−26.2 → −27.4%, held combos 434 → 401, dropped 323 → 393. A trigger the
simulation makes a little too early now loses the whole window instead of
opening it late: its own timing errors cost more, which is no evidence
against the rule (round 94's presses decide that), but the next thing to
look at there.

**The logs, all points together:** hold-outs 2 better, 28 unchanged
(mismatch 10.4 → 10.3%); development 2 better, 3 worse by 1 or 2 hits, 1
mixed and closer per hit; earlier pending 1 better. 42 development combo
presses find their window shut now (21 → 57 of 1263), which is the price of
`shut` the logs were weighed with in round 94.

**The unchanged lists** (`team-ab`, 32 seeds, 300 s, both starts; with round
93 merged, which alone moved Estella's by +1%), sustained DPS: Estella
−9.3% ± 0.5, Ink Melt −7.5% ± 0.7, Si-Mimino-Rossi-Akekuri −10.7% ± 0.6,
Typhoeus-Kay −14.3% ± 0.4, Typhoeus-Perlica −6.1% ± 1.0. They were tuned to
windows that no longer open, so this is no comparison between the teams.

**Not explained:** 4d60's Arcane, an 18 s combo twice within 17.28 s: no
teammate's combo runs at that press, so it isn't point 5.

**Next:** every list searched again on these rules (round 98), Laevatain's
rows of the slot sweeps included.

## 2026-12-22: Round 96, agent A: what a hit does to the enemy, in the lean core

Goal: set A of [stage 2's map](design/lean-core.md#stage-2s-map): what a hit does to the enemy, as far as the kits need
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
  times and level of the one it replaces, isn't held by it ([Changes on their way](design/lean-core.md)).
- The review found what `builds` and random teams hadn't: what Corrosion's own damage sees, a use-up of 0 stacks, and a
  hit's strength read too late. Its reviewer had written a generator of fights with made-up kits, which shows each in a
  few fights. It is `node scripts/lean.ts random --made-up` now: real kits meet in too few ways to try the rules.

**Doubts carried over,** each ported as the old engine has it (open-problems): a forced Electrification on a stronger one,
whether a reaction's Electrification raises all damage or Arts alone, how long a Solidification lasts, a Shatter as a
reaction used up, Breach's lengths. Another one, not in the list there: how a Corrosion made inside a stop grows when a
second stop overlaps the first.

**For the removing round:** what a status's own damage sees of its status is written in five cases, and one rule would need
the logs to allow it. (A hit's `extra` multiplier, the other idea, went into its strength with the review.)

## 2026-12-22: Round 95: combo cooldowns end when the game's do, but in Tower 25

**Goal.** Round 94 found combos pressed before our cooldown's end, by up to
2 s. Before `shut` becomes the default and every list is searched again: is
that an error a simulation makes (a clock, a start, a rate, a cut)?

**Result.** In Tower 25, yes: its layers' rate was wrong. Elsewhere no error
found: after a first press with no teammate's stop around it, 2 of 475 next
presses come before our end, each with a cause of its own; with a stop around
it, 11 of 604. By elimination that is the log's first press, which the
placement puts where its landing came through and a simulation never meets;
one case (4d60) is unexplained.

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

**Decisions.** One layer's ×0.96 is the stage's text, "Combo Skill Cooldown
Reduction +4%", in Chinese too the term gear has, whose +15% is ×0.85; that
layers compound is the logs', which reject the sum and 1 − 0.04n and like
0.96^n best of the forms tried, but on the same six logs, and don't rule out
1 + 0.05n to 0.06n or 1.035^n to 1.045^n. The data doesn't settle it:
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
logs (−3.4 and +13.9): recorded, not built. 4d60 Arcane, at most 17.28 s
between two casts of an 18 s cooldown, is explained by no stop. In Tower 25,
8 of 35 presses at 30–40 layers have no trigger since the cooldown's end.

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

## 2026-12-22: Round 94: the logs drop a combo trigger that comes during the combo's cooldown

**Goal.** Engine assumption combo-window-cooldown moves simulated teams more
than any other open reading: is a trigger inside the cooldown kept
(`trigger`, the default since round 47) or lost (`shut`)? 87 logged presses
said lost, 47 said kept, and the in-game test can't be done by hand. Find
what tells the two apart, from the logs alone.

**Done.**
- scripts/probes/timing/cooldown-triggers.ts replays each development log
  once and keeps every window opening, ready frame, cast and combo press;
  cooldown-triggers-report.ts lays each option's icons over all 1715 presses
  (offline `shut` turns 50 presses shut, the real replay 50).
- Sixteen options: kept, lost, counted from the cooldown's end, kept in the
  last n seconds, kept while the condition still holds, queued from the
  trigger, shorter cooldowns. Fitted on half the logs, judged on the other;
  the hold-outs only through measure's sums.
- `shut` measured over every log, the unaided simulation and the teams.

**Result.** Lost. The difference between the two groups is the time before
the cooldown's end, and the pressed ones follow the trigger: a median 0.72 s
after it, as after any ordinary trigger (0.77 s), and 0.00 s after our
cooldown's end, 19 of 35 before it. In the game those cooldowns were over;
ours end late. Of the 78 icons only `trigger` puts ahead of a pressed one,
none was ever pressed. Against `shut` the log-likelihood on the unfitted
half is −248 for `trigger`, −473 for `ready`, −60 for "still true", −12 for
the last second, −2 for the last half second (not decided, and it hardly
matters). The owner's rule that an icon blocks everyone while its operator
is in her ultimate: 8 presses against it under `trigger`, 2 under `shut`.
On the hold-outs `shut` explains 33 presses past an older icon for 12 more
shut ones; no verdict of theirs moves.

**The price.** Teams −7 to −15% with lists tuned under `trigger` (Estella
−10.3%, Ink Melt −9.7%, Si-Mimino −13.7%, Typhoeus-Kay −14.6%,
Typhoeus-Perlica −7.4%); three example scenarios stop playing; the unaided
simulation −25.2 → −27.1%, because it plays logged presses behind
cooldowns that end late.

**Decisions.** No new reading: the right one exists. The default is left for
the lead, since the examples, the lists and packages/lean's accepted default
move with it. Tests 60 and 128 are closed by the logs. Test 140 (a window
under its operator's ultimate) is "later": it arises in 1 of 573 ultimates.

**Dead ends.** The game data has no field for it (the trigger actions carry
no cooldown condition, the rest is native code). A state still true at the
end splits neither group: 35 of the 78 passed, 35 of the 51 pressed.

**Open.** Why some cooldowns end up to 2 s late in the engine (open-problems
"Time gates" 9); Typhoeus, who uses her combo after its cooldown with no
new Sign in 12 of 16 cases, now an oddity for the owner's ideas
(docs/tried/2026-12-22-typhoeus-kept-under-shut.diff keeps her apart until
then).

## 2026-12-22: Round 92: the lean core made ready for three agents at once

Goal: the preparation of [stage 2's map](design/lean-core.md#stage-2s-map), so that three agents can add the features
the kits still lack side by side, without waiting for each other or meeting in the same function.

**Seams.** What a trigger does and what a kit's action compiles to are a list, a line a kind, each a call into its
subsystem's file. The four steps of applying statuses left landing.rs for a file of their own (status_damage.rs) and ask
for no hit, so a trigger can call them. Lists everyone adds to have an entry a line, sorted. Not done as the map had it:
an empty function of statuses.rs in `zones()`; it would be code nothing uses until set A writes its first status there.

**Tests.** The player's rules one by one, the rule list's entries among the mutations, 60 rule lists made at random and
followed by both engines, SP by source and energy by operator compared. The random lists look for the first landing that
differs only once a list disagrees. The mutation test takes under half the time it did.

**Two refusals became rules**, since the rule was no longer than its refusal:

- A finisher waits until no enhanced basic attack has the attack button (Laevatain, Yvonne, Zhuang Fangyi, Typhoeus). The
  compiler writes it into the finisher's condition; the core needed nothing.
- A jump among the frames another one skips is never reached (eight kits). Only what the next press waits for had it wrong.

**Features all three sets need.** Crit mode `expected`, where every landing is the mean and no crit is ever rolled, and
triggers on events by the kind of skill behind them. And the cues round 88's list reads: an infliction, how full the
Stagger bar and an ultimate's gauge are. 70 of 145 kits play now (75 as the census counted before the review, each kit
alone; 64 before this round, counted the same way).

**Ceilings**, for the whole stage (the lead agreed): 4300 lines, 110 kinds, 130 state fields, from what each set's
features should take; and down to 300 lines a file, since the largest has about 210.

**Two doubts found** while comparing, both rules the engine has too, left on the
[list](design/lean-core.md#settled-rules) with what a log would have to show: the player's cue reads the Stagger bar as
full between a Stagger's end and the next blow, and a teammate asked before a jump counts the frames it will skip.

**The review's findings** (a fresh agent's, at 1fa14b9c: 876 random fights agree but for the first) and what came of them:

- The player's cue read a Stagger bar at exactly 20% as 0.1999…, so "at least 20%" failed. Fixed: percent, worked out as
  the engine does; the random lists now draw every 5% step.
- A feature needs a kit that plays, and most kits need features of two or three sets, so no set could have committed
  alone. In stage 2 the rules' made-up kits count as users; the map says which kits wait for which two sets.
- Three rules no test held (a jump inside another's frames, a reaction made in a stop, when a reaction's DMG bonus is
  read) have one each, seen failing with its rule broken.
- Enemies were missing from the map: the example team is refused against 145 of 451. Ranks and control immunity are set
  A's, what a stage gives its enemies a round of its own after the sets; an enemy without a Stagger bar or without
  attributes at the fight's level is refused by name.
- Weapons nobody in the team can wear were never compared; the first operator wears them now. Trying them showed that the
  census was wrong: alone, a weapon that waits for a teammate's heal seems to play. It puts each kit into the team now,
  and 70 kits play, not 75.

**Many copies at once** (the owner's requirement): four processes started at a core nobody had built yet all came to the
same whole file, and four at a built one play the same fight at once; a principle and a test say so.

**Round 91's hit-stops ported.** An operator's own hit-stop is the scale of each of its frames, a curve like a
slow-down's: what the running skill still has to do comes later by what the stop has held by then, the buffs that end with
the cast move with it, and only an ultimate starts inside it. Every comparison test plays the real kits again. 59 lines of
the core, 3 kinds and one state field; the estimate had been 40, 0 and 1. The part it missed is that a hit's launch can be
unknown (the end of the cast doesn't stop it, and nothing says from when it is on its way): the engine moves those with
the stop, so the core has to tell them from launched ones.

**`combo-window-cooldown`** will move to `shut` (round 94). Tried in the core: a few lines, equal to the engine; they are in
the document's "Changes on their way", for the round that moves the default.

## 2026-12-22: Round 88: Gilberta or Mimino beside Si, Rossi and Akekuri, and round 85's lists promoted

**Goal.** Round 86 ranked Gilberta 26% over Mimino in the owner's team;
round 85's rollouts then improved Mimino's list by 9% alone. Rank the slot
again with one search for all, under the precise and the casual player,
and promote the lists that search found.

**Done.**
- Five candidates (Mimino, Gilberta, Perlica, Pogranichnik, Arcane), each
  the same starting shapes screened on 8 and 24 seeds, a guided search with
  rollouts from the best one (default budget) for the precise player and
  from the best one or two for the casual one, then every edit any search
  kept tried on all five teams, twice. Final lists on 48 seeds from
  11001, after merging main with round 89 (Rossi's ring and hit-stop).
- examples/si-mimino-rossi-akekuri.rules.json is one list for both
  players: +13.1% ± 0.7 precise, +3.9% ± 0.9 casual over the old one.
  Gilberta's team has a casual list (no timer, no gauge) and a -precise one.
- Estella's and the Endministrator's -rollouts lists measured under the
  casual player for the first time and promoted: +5.0% ± 0.2 and +8.7% ±
  0.6 precise, both 0 casual. Estella's -casual variant has no timer.
- docs/teams/si-mimino-rossi-akekuri.md rewritten: both rotations in plain
  words, the new table; round 86's sweep kept for the other operators.

**Result.** Against Mimino's best list, precise / casual: Gilberta +14.6%
± 0.6 / +14.2% ± 1.1, Perlica +12.2% ± 0.5 / +9.0% ± 0.9, Pogranichnik
+11.1% ± 0.5 / +8.8% ± 1.0 (Thermite Cutter without dupes; +18.0% / +14.8%
with the five round 86 had assumed), Arcane −0.3% ± 0.6 / +2.5% ± 0.7.

**The player model's hole.** It draws a reaction delay per rule. A press
named by two rules is noticed twice, so every rule said twice is worth +14
to +18% to the casual player with the play unchanged (0 to the precise
one). The casual guided searches had found it: Gilberta's kept three edits
"worth" 8.7%, most of it gone with each press named once. Found
because a redundant last rule (Rossi's battle skill at 200 SP behind the
same press at 100) gained on every team. The lists here name each press
once; the fix is the lead's call (docs/design/rules.md "What a second rule
for one press buys (round 88)").

**Dead ends.**
- Rossi's battle skill first on a Vulnerable enemy: −7 to −17% precise.
- Rollout proposals for Akekuri's combo lacked the "not in the ultimate"
  guard and failed the checks; with it by hand, nothing gained.
- Seven more operators on the found shapes (8 seeds): none near the top.

**Cut.** Everybody's second precise start and Arcane's second casual one;
the casual searches of the two Typhoeus teams (they were queued behind
other work, and a casual search's gain isn't trustworthy until the hole
is closed).

**Merged with round 90.** The lean core plays the example team, whose new
list reads three cues it refuses (an infliction, the Stagger bar, a partly
full gauge): scripts/lean.ts and its tests keep the old list, now a fixed
one (tests/helpers/rules/akekuri-plain.rules.json), until it has them.

**Problems.** The searches took 15 to 33 min each behind the shared lock; a
background task's 2 h limit counts the queue, which ended two chains. `efsim
rules`' "Robustness" line plays one seed without rolled crits, so on a
team with crit triggers its 0 s and 0.6 s figures sit 30% below the 0.3 s
one beside them.

## 2026-12-22: Round 91: a melee operator's own hit-stops hold their clock; one derived mechanism for every kit

**Goal.** "Known model errors" 5: a melee operator in control attacked 10 to
20% faster than in the game and gained more SP and energy; a ranged one
didn't. A bias between teams.

**The data.** The compiler finds 294 enabled HitStopActions on an attacker
over the kept operators' skills (skillCompile.ts CompiledSkill.hitStops):
the frame, the seconds, the curve and the conditions around it. Nearly every
basic attack's, dive's and finisher's asks for the main character; most
battle skills', combos' and ultimates' ask for nothing. The logs agree with
both: two hits of one cast lie further apart by the stop between them
(scripts/probes/hitstop/held-share.ts), Last Rite's attack 2 by 2.1 frames in
control and −0.2 as a teammate, while Pogranichnik's battle skill holds a
teammate 4.3 of 4.5 frames, Arclight's combo 4.0 and 4.6 of 4.

**The curves.** A direct curve is in the data; a named one isn't, so its
time scale comes from the logs' gaps (frames held ÷ length):

| Curve | Read as | The logs |
|---|---|---|
| `char_normal_attack` | ×0, all held | 1.16 ± 0.04 (a stop under 2 frames reads long; the longer ones 0.96 to 1.22) |
| `char_hard_stop` | ×0.2 | 0.80 ± 0.03 |
| `common` | ×0.05 | 0.95 ± 0.20, 7 gaps, all Kay's ultimate |
| `endminf_stone` | ×0, all held | 1.7 ± 0.5, taken as at most its length |
| nine more | ×0.05 (`char_hard_zero` ×0) | none: assumed (skillData.ts ASSUMED_HIT_STOPS) |

Another curve is refused by name.

**What changed.** One mechanism, round 89's `timeDilation` action:
- The loader derives a trigger on the skill's cast per stop (kits.ts
  hitStopTriggers), so no kit names one; Rossi's hand-written sequence 1 is
  gone. Two stay in kits because the compiler can't say their condition (the
  Endministrator's combo, within 5 m; Rossi's perfect path).
- A stop keeps its scale in each frame: what falls inside it comes later by
  what it has held by then (Last Rite's attack 3 hits a frame after its stop
  starts: 4 frames, the logs 3.9 to 5.8, where the whole stop is 10).
- It holds what the running cast still has to do, not a projectile or entity
  already out (Tangtang's spouts), and a buff that ends with the cast ends as
  much later (Laevatain's Twilight waits for her whole battle skill). It does
  nothing while the enemy is away: it sits under the hit's target search.
- While stopped, the operator starts no basic attack, battle skill or combo.
  The logs: 4 of 87 own battle skills and none of 68 own combos start inside
  a stop of 4 frames or more, but behind one stop of Laevatain's
  (open-problems). An ultimate and a dodge are assumed free.
- A press judged at the cast waits for the stops still to come (timing.ts
  mayMove): Da Pan's fourth attack was let through 8 frames early.
- The placement adds, landing by landing, what the cast's own stops hold it
  (KitHit.ownHeld), and the chain views shift a window by them.
- Apart, a commit of its own: a cut tail no longer waits on a status's tick
  (replayrun.ts tailCuts); a Combustion tick is no landing of the cut cast
  (0c14 35.40 s).

**The chains.** The next basic attack's start less the frame the engine
first lets it, in frames, over the logs' own hits
(scripts/probes/hitstop/chain-offsets.ts; a player's delay makes a ranged
operator's +1):

| In control | pairs | median without → with stops | within ±2.5 |
|---|---|---|---|
| Arcane (ranged; attack 5 stops) | 380 | 1.4 → 1.1 | 64 → 66% |
| Si | 350 | 4.6 → 1.3 | 30 → 62% |
| Laevatain | 345 | 3.5 → 1.5 | 28 → 66% |
| Rossi | 205 | 2.7 → 0.4 | 40 → 64% |
| Chen Qianyu | 143 | 1.0 → 0.8 | 70 → 72% |
| Ember | 109 | 5.5 → −0.3 | 6 → 80% |
| Endministrator (f / m) | 95 / 89 | 4.8 → 1.1 / 5.8 → 1.1 | 19 → 61 / 16 → 63% |
| Mi Fu | 54 | 5.8 → 1.9 | 9 → 48% |
| Last Rite | 28 | 7.9 → 2.4 | 4 → 46% |

Estella has no logged pair in control: her team's change rests on the data
and the others' curves. On the unaided runs' view, 1382 → 1989 of 3949
logged pairs start −1 to +2 frames from their window.

**The logs.** The check counts its hits from the logged presses, so it moves
little and says little: 15 development logs (6 better, 4 worse) and 4
hold-outs (1 better, 3 worse) moved, verified unchanged; development mismatch
5.0 → 5.1%, every group's plain share as before. Worse:
- 4aa7 (−1 plain): Lifeng's battle slam, replay-only there, lands 6 frames
  later, and his Susceptibility misses one hit.
- 9090 (−1) and fc63 (−4, mismatch +3): Typhoeus's floating ultimate's ticks,
  already out, are no longer held by her 5th arrow's stop; fc63's hidden hold
  moves from 98.40 to 95.26 s.
- d572 (−1): Rossi's finisher 2 frames later against a bleed tick.
- 9238 read 6.1% for a while instead of 7.9%: the kept stop below had cut an
  ultimate's unlisted hits. Without that fault it is as before the round.
- The unaided runs' mean error goes −25.2 → −26.1%: a logged press a few
  frames before its window now waits for it, as a ranged operator's always
  did, and the rest of the chain with it (basic attacks logged before the
  engine's lock: 1333 → 1434 of 9802).

**489c, round 89's 752 → 747.** Rossi's crit buff from sequence 2 starts 10
frames sooner since then, with her press, and ends 10 frames too soon. The
logs' ends fit the reading own-slowdown `holds` (489c back to 752 and 3
mismatches), which over every log reads worse (hold-out mismatch 10.4 →
11.2%). Left at the default; the evidence is in open-problems ("Rossi's combo
Crit DMG window").

**The example teams** (`node scripts/team-ab.ts --base 8c7445e0`, round 88's
lists on both sides, 32 paired seeds, both starts, 300 s, the 0.3 s player):

| Team | In control | Before → after | Change |
|---|---|---|---|
| Typhoeus, Arcane, Liino, Kay | Typhoeus, ranged | 95,299 → 94,942 | −0.4% ± 0.6 |
| Si, Mimino, Rossi, Akekuri | Si, melee | 89,030 → 81,712 | −8.2% ± 0.6 |
| Ink Melt | Laevatain, melee | 70,331 → 57,970 | −17.6% ± 0.7 |
| Typhoeus, Arcane, Liino, Perlica | Typhoeus, ranged | 69,870 → 68,496 | −2.0% ± 0.7 |
| Estella, Si, Akekuri, Arcane | Estella, melee | 62,693 → 57,428 | −8.4% ± 0.4 |

So a melee team loses 8 to 18% against a ranged one: Ink Melt was level with
Typhoeus's Perlica team and is now 15% behind it.

**Ink Melt, its list searched again on both codes** (`efsim rules --guided`).
Before: 69,878 → 71,958 on 32 fresh seeds, confirmed. After: 57,255 → 58,843,
+0.7% ± 0.6 on the 48 check seeds, not confirmed, so the list stays. Found
against found that is −18%, so a guided search doesn't win the loss back
(both started from the list tuned to the faster chain: another list may still
do better). Much of it is a step: her enhanced chain takes 111 frames instead
of 93 where nothing interrupts it, and a Twilight ends four of them where it
ended five. In the development logs, of the 12 Twilights over 20 s six end
four chains and none five (scripts/probes/hitstop/twilights.ts), which fits,
though a player who presses late would show the same. Estella's list, searched
again after: +0.5% ± 0.4, not confirmed, unchanged.

A bug on the way: the rule driver's event stepping didn't wake at a stop's
end (timeline/wake.ts), so a press waiting for it came at the next event.
tests/policy-stepping.test.ts found it against the frame-by-frame run.

**What the premerge caught.** Two real faults:
- The log replay kept a replaced cast's stop where it keeps that cast's hits,
  and the stop held the cast after it: Zhuang Fangyi's ultimate in 4bfc, 7
  frames (tests/slow/log-cases.test.ts, unchanged). casting.ts now drops it
  with the follow-ups. A simulation cancels the cut cast's stops anyway.
- The loop search called a round an exact replay after dropping a finisher
  from it (planning/loop.ts; older than this round, first shown by it).

Moved numbers, each explained before its test changed:
- tests/search.test.ts, Laevatain alone in 30 s: 1,278,921 → 1,066,156
  (−17%). Not the narrow beam: 8, 24 and 48 find the same, and without the
  stops the old total comes back to the bit. One enhanced chain and one
  Twilight battle skill fewer fit. Not held twice either: from first hit to
  first hit, on the logs' raw times, her four enhanced attacks take 16.8,
  30.4, 31.1 and 32.4 frames (medians; 9, 13, 14 and 5 gaps); the engine now
  17, 30, 31 and 33, before 15, 26, 27 and 25.
- tests/leave-out-examples.test.ts: the same cast of Tangtang's in c627, whose
  third shot now comes at 4.80 s. Her shots lie 0, 3, 7, 10 and 13 frames
  apart from the first, the logs' 0, 3.1, 6.2 to 6.9, 10 and 13.2 to 13.8.
- tests/views-replay.test.ts: 9c0b's INSIDE is a battle skill 4 frames before
  her finisher's stop ends, one of the presses inside a stop above; the view
  now names the stop.
- The loop tests play Laevatain without the stops, as they already leave out
  three readings: with them she settles into no exact loop in 12 rounds.

**Examples.** Nine timelines stopped playing. Repaired: Lifeng alone, Mimino
with Chen, both of Typhoeus and Perlica. Searched again: Ink Melt 4,371,597
(3,331,596 before, a repaired rotation), Estella 3,957,707
(3,488,163) and 2,811,785 from zero (2,139,485), Si with Laevatain 2,642,084
(2,581,190), Ink Melt from zero 2,054,884 at beam 10 (2,605,171; beam 24 ran
out of memory). All are lower bounds, so none measures the change.

**The lean core** (packages/lean, round 90) refuses an operator's own hit-stop
until these rules are ported; its tests play the kits without them
(tests/helpers/lean.ts fightWithoutHitStops) and say so in their names.
docs/design/lean-core.md "Stage 2's map" lists what the port adds.

**Reviewed** (code, by a fresh agent): the stops' scales were first summed
into whole frames (a hit inside a stop came the whole stop late), presses
could start inside a stop, and Laevatain's Twilight ran out during her own
battle skill; all three are fixed above.

**Open** (open-problems "Known model errors" 5): Laevatain's 20-frame stop
reads as about 16; twelve of Rossi's 34 logged restarts come before even an
unheld one; ultimates and dodges inside a stop; the assumed curves.

**Tests.** tests/hit-stops.test.ts holds the mechanism. The kit tests that
assert SkillData frames read kits without the derived stops
(tests/helpers/rotation.ts withoutHitStops).

## 2026-12-22: Round 90: the lean core's foundation

Goal: stage 1 of [the lean core's migration](design/lean-core.md#the-migration): the round-87 prototype becomes the
package `packages/lean`, its kit compiler in TypeScript and its core in Rust (the owner, this round), written so a person
who knows the game can check it, with tests that hold the principles. The engine keeps playing everything.

### The plan

**For whom.** Stage 2's three agents, who add kit features side by side, and whoever checks a rule by reading it. The
prototype is the specification and the test oracle, not the text.

**Written afresh, not ported file by file.** Carving up the working port needs both hand-overs at once for as long as it
lasts, everything numbered twice. The engine and the TypeScript prototype judge every step instead.

**The border is one text each way.** The compiler returns a plain nested object (`skills`, `hits`, `buffs`, conditions as
`{ all: [{ buff: 3 }, …] }`), which crosses as JSON; `model.rs` and `listeners.rs` are its one description, and what they
don't know, or miss, is refused at load by its path. `core.ts` refuses `undefined` and numbers that aren't finite, which
JSON would turn into "none". One call plays a list of fights and answers with their statistics; every landing and the last
state only on request. A panic's text reaches Node, and the instance goes.

**The core** (`packages/lean/core/src/`): `Model` is read-only; `Fight` is the state, a struct of each subsystem's struct
with private fields. A rule is a function of `(&Model, &mut Fight, …)`. Each file uses only those above it, but for
triggers and landings, which set each other off.

| files | what they hold |
|---|---|
| `ids`, `time`, `listeners`, `model` | numbers of things; frames and clocks that stand still; the compiled fight |
| `events` | what happened, one queue; whoever adds events has them heard |
| `acting`, `buffs`, `resources`, `schedule`, `stagger`, `statuses`, `stops`, `windows`, `random` | the state, a subsystem each: its timers and what holds them |
| `statistics` | what the rules tell and no rule reads |
| `fight` | the state together |
| `conditions`, `damage`, `holds` | what the rules read; a hit's number; whose timers a stop holds |
| `afflict`, `giving`, `landing`, `triggers` | statuses, buffs, a landing's phases, what a trigger does |
| `casts`, `teammates`, `play`, `border` | a press and its path; a teammate's own attacks; the loop; what Node calls |

**Folded by the compiler**: a zone's start (the whole ATK behind the enemy's defence, resistance, Arts Intensity), each
modifier's worth in its class, a status's strength by level, Stagger with the operator's strength and what the enemy takes,
energy's efficiency, who hears each event. What a class's and a hit's numbers were made of stays in Node beside the names
(`folded.ts`: the number is always worked out from its recorded parts, so they can't differ), for a report.

**Libraries**: `serde` and `serde_json` read and write the text, `serde_path_to_error` says where a mismatch sits.

### The plan review's points

First set: (1) proof from the first step: see "Written afresh"; the files were ordered so that a fight's border, state and
hits stood before the rest. (2) Files split by what they know: stops and the event queue low, holding and hearing high; the
one circle is triggers ↔ landing. (3) No clock table: each owner holds its own timers (`hold` beside them), `holds.rs` calls
them. (4) The player without `nextChange` first, measured. (5) `features.ts` goes: each part takes a kit's object apart and
refuses the rest; one list of describing fields. (6) Listeners come compiled; one enumerator in TypeScript, one match in
Rust. (7) The comparison reports named end-state numbers per owner. (8) One condition language for kits and cues. (9) An ATK
buff's effect is its share times its value, folded per class. (10) Combo windows in a file of their own; no sums kept so far.

Second set: serde, not a reader of our own; statistics come back, landings on request, a list of seeds a call; a rule's
test is a synthetic kit through the compiler, played on both sides; listeners are nested lists; port or afresh: above.

### What came of it

- **The package**: [lean-core.md "What there is"](design/lean-core.md#what-there-is). 3361 lines of Rust in files of at
  most 213, about 2000 of TypeScript. 64 of 145 kits play, 121 features are missing and refused by name.
- **Equal to the engine**: the example team from both starts, by presses and by its rule list, and all its builds the
  compiler takes (another weapon, gear set or controlled operator, about 100 of 175), in every landing's frame, hit, cast
  and crit, damage within 7e-16, and the state in between and at the end.
- **Speed**: a rule run 19.4 ms against the prototype's 20.2 with one team, 18.4 against 24.0 with four in turn (one
  process, taking turns, a loaded machine). Statistics cost less than the measurement can tell.
- **No kept sums.** The prototype's largest gain; here under a tenth of a rule run, so not worth a table of what makes
  them stale and a mode to check them.
- **Found on the way**: a fight shorter than a minute reported no damage for its first minute (a rule's own small test
  showed it, no whole fight did).
- **The tests** hold the principles, 36 rules one by one, the refusals, the whole fights, and that every kind of entry of
  the compiled fight matters or is on a list with why not.
- **A changed .rs file** re-runs the tests that build the core and no other: before, scripts/test-inputs.ts had it among
  the inputs of every test.

**Decided on the way.** The core in Rust from the start, one WebAssembly build, serde at the border (the owner). Statistics
in the core, contribution's data on request (the owner). Not equal to the old engine where it is wrong (the owner): nothing
of that kind met a rule this stage has. A settled rule with no reason found is listed, with whether to remove it from the
engine first ([lean-core.md "Settled rules"](design/lean-core.md#settled-rules)); none was removed.

**The code reviews.** The first, of the rules: buffs whose giver was missed, words the core lacked, events by name rather
than by number, statuses no longer welded to a hit, tuples and bare numbers named, comments with the game's reason. All
answered in commit aac5f8d2 but two: `met` stays a plain element until a forced reaction needs none (principle 2), and the
statistics stay inside `Fight`, since taking them out adds a parameter to some 25 functions. The final one, of the player,
the gates and those answers: 900 random rule lists on both engines without a real difference. Fixed: a list's `filler`
was never read and four mistakes in a list went unsaid (now refused by name), the comparison called an infliction that
had run out a difference, presses out of order turned the clock back (now refused), and a file saved while cargo ran
could keep a wrong core. The rest is the [preparation of stage 2](design/lean-core.md#stage-2s-map).
