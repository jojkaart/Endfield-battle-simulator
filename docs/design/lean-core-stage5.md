# Stage 5 of the lean core: can it play the log check? (round 136)

The plan for [the last stage](lean-core.md#the-migration). The question: can a recorded fight be replayed and compared hit
by hit on the lean core, by a driver outside it, so that the old engine goes? **Yes, as far as the fights played for this
plan show: what the core must be told fits in eight inputs, and none of them is a rule.** What is not shown yet is that
the check stays as exact as it is. So the plan is two rounds, a decision with numbers, and only then the rest.

Counts are of the 103 development logs (51,806 hits) at b5028b9b or, for the kept measures, 27ebd449. "Plain" is the share
of hits the check explains exactly; "error" the mean error of a fight's damage; both are [the
scoreboard](../accuracy.md)'s.

## 1. What the check needs of an engine

The weight is what the scoreboard's development row (68 fights: plain 85.0%, error 1.2%) becomes when the old check goes
without the thing, measured one at a time. "Sim" in the second column: a rule that simulations use too is judged by it;
"log": it only rebuilds what happened.

| Need | For | Weight | Where it goes |
|---|---|---|---|
| A cast at its frame, whatever the gates say: early, cooldown not over, SP or energy short, window shut | log | 18,004 casts; 20 before the cooldown, 15 with too little SP (274 SP in 10 fights), 10 with a shut window | core input 1; the core already plays presses without gates |
| Which gate would have refused it | sim: the gates | "Time gates" and `resources`; no hit hangs on it | core, observation: asks gates.rs before the press |
| A landing at the log's frame, critical or not | log: flight, distance, the crit's roll | plain 77.7%, error 4.9% (against 84.6% and 1.4% with tails kept, which goes with it) | core input 1 |
| A tail that never landed, or a cast cut short | log | 502 cuts in 97 logs; plain 84.6%, error 1.4% (hold-outs 2.8 → 3.6%) | inputs 1 ("never") and 2; which ones: the placement |
| A cast that keeps the hits of the one before | log | 0.0% of the hits in the prototype | nowhere |
| Whom the player controls | log | 0.6% of the hits, nearly all in one fight | core input 3 |
| Stagger's start and end as logged | log; the bar itself is sim | plain 77.9%, error 2.7% | core input 4; the core's own bar runs beside it as an observation (`stagger` view) |
| Hidden holds and pauses: stops nobody modelled | log | plain 74.7%, error 2.1%: the heaviest | core input 5; where they lie: holds.ts, outside, reading the core's expiries |
| What a trigger's roll chose (whom a heal or a soundwave reached) | log | 0.3% of the hits; 302 draws in 32 logs stay undecided | core input 6 |
| Kay's salvage picked up | log | 14 logs; about 740 lost hits in the prototype | core input 7: the trigger fires when told |
| The enemy's HP (Chen's bonus below half, Xaihi's at P5) | sim, once a list asks for it | 4 logs, 200 hits | core input 8 |
| A life's end and the boss's revival | log; its refill is sim | 9 logs; without it they play at 17 to 93%, on the old check at 49 to 94% | core input 8, or left out |
| An absent enemy, kill gaps, whiffs | log | plain 85.0%, error 1.3% (hold-outs 2.8 → 4.2%) | driver: such a landing isn't counted |
| Presses without hits, casts only a buff shows | log | plain 83.9%, error 1.3% | driver: they are casts like others |
| Buffs only the log can tell (who was healed) | log | every fight with Liino's lance or Camille | driver: the core's raise is swapped for the log's |
| Stage factors, shields that take or halve a hit, break phases, Tower 25's buff | sim, for a stage | 23 logs, all refused by the core today | driver: damage changes nothing in the core, so a factor is put on outside |
| Tower 24's own status rules | sim, for that stage | 7 logs, 4 of them useless without (14 to 42%, the old check 80 to 92%) | the compiler, as triggers of the enemy, if someone wants the stage; else left out |
| Several targets | log | 6 logs, 1,430 hits; without: plain 86.6 → 63.1%, error 3.2 → 20.7% | nowhere: left out |
| Every modifier of a hit and its zone | both | every verdict | there: a landing's `raises` |
| Enemy statuses, SP, energy, windows, used Links | sim | `statuses`, `resources`, `gates`, Links | there (`suffered`, the gains, [looks](lean-core-stage3.md)); why a trigger didn't fire isn't, and two views and two probes ask |
| Other readings (`--assume`): 34 of the engine, 23 of the replay | sim / log | 7 of the 34 play on the core | a number: the compiler. Two rules at once: only while a round decides between them. The replay's 23 stay with the placement |
| An older version's data | both | 100 of 103 logs | there: the compiler is given that version's tables |
| Order inside one frame | sim | 33 batches in 17 logs | open: the order of the inputs may do |

## 2. The views and probes

Of the 56 `zmdlogs` views, 33 are named in the journal or a friction report since round 77, 23 in none (counted by name in
152 texts). Used most: `unaided`, `hits`, `totals`, `decisions`, `gates`, `holds`, `statuses`; and those that read only
the log (`list`, `screen`, `events`, `raw`, `fixture`), which need no engine. About fifteen of the 23 look at the old
replay's insides: `stack`, `gating`, `followups`, `counterfactuals`, `record`, `worldtime`, `kit-lanes`, `listing`,
`assumed` and the like. They go with it; a question that comes back gets its view back, on the core's record. Of 226
probes, 111 (10,089 lines) read the replay: 24 have been named since round 77, and 71 (4,662 lines) not once since round
46: those can go at once.

## 3. The design

**A fourth player.** The core has a player for rule lists and one for planned presses. Another one, `Watched`, is given a
list of what was seen, by frame, and says it to the fight in that order. It decides nothing and asks no gate.

1. `Cast { skill, by itself, landings }`: a press. Each landing it names has its frame (or never) and whether it was critical;
   the rest keep the kit's times. "By itself": a teammate's own attack.
2. `End(operator)`: the running cast is over.
3. `Control(operator)`.
4. `Staggered(by)` and `Calm`; the bar never empties on its own.
5. `Hold(frames, all)`: the world's clock stands still, or everyone's.
6. `Chose(trigger, option)`.
7. `Touched(trigger)`: a pickup.
8. `Enemy(HP share)`, and `NewLife`.

Back comes what there is today: each landing with its raises, what the enemy suffered, SP, energy, and the gate each press
would have waited for. **Everything else is outside**, in packages/logs: which casts there were and when (the placement,
as it is now), which holds, which logged hit is which landing, the damage worked out again from the raises (engine
damage.ts, the formula alone), the log-only buffs, stage factors, verdicts and totals.

| Part | Owner |
|---|---|
| `Watched` and its inputs | core, a file of its own (about 100 lines); a due landing carries what was given for it (schedule.rs); the only rules that look at a given thing are the crit and the choice, one line each |
| Placed casts → inputs; the core's landings ↔ the log's hits | packages/logs, one new module |
| Verdicts, totals, holds, placement | packages/logs, as they are, reading a landing's record instead of an engine state |

*What it replaces:* `replayCast`, `replayEvent`, forced windows, SP top-ups, launch and jump exceptions (drivers.ts), the
step machine of replayrun.ts and replaysteps.ts, and the second evaluation of each hit in enginecheck.ts.

*Simpler versions looked at.* Presses alone, which the core can play today, with no change: 57.7% of the hits instead of
89.0%, as one Stagger at the wrong time spoils whatever follows. Baking each log's landing times into the model, a skill
for every cast: no change in the core either, but every trigger that names a skill would have to know the copies. A driver
that stops the core at each frame and moves its schedule: the same eight things, and the core's insides open to the
outside.

*What stays unsupported, and its price.* Several targets (6 fights, their own row of the scoreboard; no simulation has
several). Si beside Tangtang (5 fights) until her first list needs it. Tower 24 (4 fights that count) unless someone wants
it. Together 15 of 103 fights. They would leave the scoreboard by name, with a line saying so; the hold-outs lose theirs
by the same rule.

## 4. The proof

`Watched` was tried on a copy of the core (+183 lines, inputs 1 to 6) with a driver of 200 lines, and given the casts the
old placement had made. Kept to be run again:
[docs/tried/2026-12-26-log-check-on-the-lean-core.diff](../tried/2026-12-26-log-check-on-the-lean-core.diff). Hits within
±1 of the log:

| Fight | Hits | Old check | Core |
|---|---|---|---|
| 40d9, the easy one | 57 | 89.5% | 89.5% |
| 458b, among those with the most hits | 1,185 | 93.9% | 93.6% |
| c779 | 441 | 95.5% | 91.4% |
| db87, a stage's shield left to the driver | 253 | 93.3% | 91.7% |
| **the 59 fights with nothing left out** | 29,138 | **89.0%** | **73.8%** (82.5% within 5%) |
| the same, the presses alone | | 65.9%, with little help from the log | 57.7% |
| all 98 that play | 48,454 | 86.2% | 67.6% |

- In 30 of the 98 fights the core is within 5 points of the old check or above it. In 49 of the 59 the damage of the hits
  found is within 5% of the log's, on average 3.8% off (the old check's: 0.3%).
- Each input off, over the 59 fights: holds 66.9%, Stagger 67.9%, landings 72.1%, crits 73.2%, control 73.2%, cuts 73.4%,
  choices 73.5%.
- What the 15 points are, over the 5,398 hits that only the old check explains. Named: Kay's pickups (most likely some 740
  hits, her weapon's ATK among them) and Chen's half HP (200), inputs 7 and 8, which weren't built. Not named yet: a buff
  there with another amount, or missing for a while (some 3,000, in runs: one missed firing colours a hundred hits), and
  1,477 with the same buffs, where a status has another strength (d4fb: Breach 0.431 for the log's 0.426, 0.3% on 260
  hits). Order inside a frame is the first suspect. None has asked for a new rule of the core; none is proven not to.
- Time: 6 ms a fight with the core's own checks on, against 1.4 s. Rule lists don't get slower: ×0.99 (0.97 to 1.01) for a
  rule run, ×1.01 for its presses.

## 5. The road

| Stage | What | Deleted | Size |
|---|---|---|---|
| **A. A second opinion** | `Watched` with its eight inputs, the driver, and `zmdlogs core <fixture…>`: the old check's row and the core's side by side, by operator and with the first hit they part at | the 71 probes nobody has named since round 46 (4,662 lines) | core +200 lines, driver 300, tests 300; one round |
| **B. The causes** | each run of hits where they part gets its cause; a wrong rule is mended in the engine that has it; stage factors in the driver | what of the old replay turns out to be offsetting its own errors | one or two rounds |
| *Decision* | *see below* | | |
| **C. The check moves** | verdicts, totals, holds and `unaided` read the core's record; snapshots switch once, with the change of every row explained | the replay half of drivers.ts, replayrun.ts, replaysteps.ts, half of buffreplay.ts and enginecheck.ts, the unused views and their probes: some 10,000 lines | two or three rounds |
| **D. The rest of the old engine** | `efsim simulate`, `repair`, the timeline search and `payoffs` on the core, and the tests: 137 of 459 files (25,198 lines) call the old timeline, mostly kits' | timeline/ (9,522 lines), most of planning/ (6,237), the comparison (478) | three to five rounds |

The sizes rest on the prototype (A), on what the core's rounds since 22 December changed (some 1,000 lines each) and on
line counts (C, D). D has nothing to do with logs, and without it the old engine doesn't go.

**When to stop.** After B, over the development fights that play: the mean error of the damage of the matched hits under
1% (now 3.8%, the old check 0.3%), the plain share within 3 points of the old check's, no operator's bias off by more than
1 point without a cause we can name, and no rule in the core that only a log needs. If one fails, stop: A and B are still
worth having, since every kept log then judges the core that the lists play on, and D can be weighed on its own.

**How it is proven.** A: `lean.ts same` over 546 fights (rule lists unchanged), a made-up fight per input, `lean.ts break`
on each. B and C: both checks on every development log, per operator; hold-outs as aggregates, once at the end of B and of
C.

**The alternative: keep the old engine for the check.** From 22 to 26 December 47 commits touched its timeline, 19 of them
the core too: 475 lines there beside 1,052 in the core and its compiler, so a rule written twice costs about half as much
again. To that come the comparison and its tests, the list of [meant
differences](lean-core.md#meant-differences-from-the-old-engine), and that whoever changes a rule has to know two designs.
This is bearable: C and D are five to eight rounds, and they'd take a long time to come back in work saved. What it
doesn't give is the point of it: the engine that ranks teams would be tested against the other engine, and only that one
against the game. Stage A alone mends most of this.

## 6. In a player's words

We have two copies of the game's rules. The new one plays the rotations and ranks the teams; the old one is the only one
held against recorded fights. I tried the new one on 98 of our 103 recordings. Given the same button presses and the few
things only a recording can know (when a hit flew home, when the boss went into Stagger, which moments the game stood
still), it plays them, without any special rule. In a third of the fights it is about as exact as the old one; in the
others some buff goes missing or stays too long, and I haven't found every reason. **My advice: spend two or three rounds
on having the new one play every recording beside the old one, and on finding those reasons**, because each is an error
either in the numbers you use or in our reading of the recording. Then look again. Only if the two are about equally exact
do we throw the old one away, which is another five to eight rounds of work that change no number for you, but leave a
single set of rules to keep right.
