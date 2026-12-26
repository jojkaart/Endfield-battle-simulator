# Stage 5 of the lean core: can it play the log check? (round 136)

The plan for [the last stage](lean-core.md#the-migration). The question: can a recorded fight be replayed and compared
hit by hit on the lean core, by a driver outside it, so that the old engine goes? **What the core must be told fits in
eight inputs, and none of them is a rule. Whether the check stays as exact as it is isn't shown.** So the plan is one
round, both checks side by side, and a decision by numbers at its end ([section 5](#5-the-round)).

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
| **Which way a cast went**: the jumps it took. The old replay has four sources for it (`landingPathJumps`, `chanceJumps`, `kitJumps`, `eventJumps`) and a rule for a jump the logged hits contradict (JUMPDROP, BOTHPATHS) | log where the kit can't judge (Kay's distance) or the log says otherwise; else sim | 117 dropped jumps in 26 logs, 56 decided in 11; in the prototype 226 of 29,138 hits, in five fights (8f32: 49 → 70%) | core input 1: the jumps, where the logged hits leave one way; else the core judges, as in any fight |
| A landing at the log's frame, critical or not | log: flight, distance, the crit's roll | plain 77.7%, error 4.9% (against 84.6% and 1.4% with tails kept, which goes with it) | core input 1 |
| **The order of hits on one frame** | log here; a finding for sim | 33 batches in 17 logs; in the prototype 363 hits, nearly all in c4f3, 802e and 4bfc | core input 1: the log has it, in the hits' ms and in the Stagger bars written with them; where it says nothing, the core's own rule |
| A tail that never landed, or a cast cut short | log | 502 cuts in 97 logs; plain 84.6%, error 1.4% (hold-outs 2.8 → 3.6%) | core input 2; which ones: the placement |
| A cast that keeps the hits of the one before | log | nothing lost without it | nowhere: a given landing isn't cut |
| A combo placed a few frames before the hit that opens its window | log | 43 in 28 logs; no gain in the prototype | nowhere |
| Whom the player controls | log | 200 hits, all in abfd | core input 3 |
| Stagger's start and end as logged | log; the bar itself is sim | plain 77.9%, error 2.7% | core input 4. The `stagger` view, which judges the bar, plays the fight once more without this input |
| Hidden holds and pauses: stops nobody modelled | log | plain 74.7%, error 2.1%: the heaviest | core input 5; where they lie: holds.ts, outside, reading the core's expiries |
| What a trigger's roll chose (whom a heal or a soundwave reached) | log | 0.3% of the hits; 302 draws in 32 logs stay undecided | core input 6 |
| Kay's salvage picked up | log | 14 logs; her weapon count is off first in 3 of the 59 | core input 7: the trigger fires when told |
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

## 2. The views and probes

33 of the 56 `zmdlogs` views are named in the journal or a friction report since round 77, and five of those read only
the log; some fifteen of the other 23 look at the old replay's insides and would go with it (`stack`, `gating`,
`followups`, `counterfactuals`, `record`, `worldtime`, `kit-lanes`, `listing`, `assumed` and the like). Of the 71
replay probes no journal entry or report has named since round 46, 68 turned out to be the source of a number in a
standing doc, a test or the code and stay: deleted are `combo-hold/buff-runs.ts` and `combo-hold/bursts.ts`;
`targets/inksoul-doubles.ts` stays for the open oddity it found.

## 3. The design

**A fourth player.** The core has a player for rule lists and one for planned presses. Another one, `Watched`, is given a
list of what was seen, by frame, and says it to the fight in that order. It decides nothing and asks no gate.

1. `Cast { skill, by itself, jumps, landings }`: a press. `jumps`: from which frame to which, at most three, or
   nothing: then the core judges. A landing names a hit, its frame, whether it was critical and its place among the
   hits of that frame, each of the last two only if known. The hits it doesn't name keep the kit's times on that path;
   a named one that lies on frames the cast skips is the hit that comes at the same moment after the jump. "By
   itself": a teammate's own attack.
2. `End(operator)`: the running cast is over.
3. `Control(operator)`.
4. `Staggered(by)` and `Calm`; the bar never empties on its own.
5. `Hold(frames, all)`: the world's clock stands still, or everyone's.
6. `Chose(trigger, option)`.
7. `Touched(trigger)`: a pickup.
8. `Enemy(HP share)`, and `NewLife`.

*A landing's frame is the moment the hit does what it does, not the moment its damage shows.* The log has the second:
for a hit whose damage comes later (Typhoeus's arrow bursts, 10 frames) the driver takes the model's delay off.

Back comes what there is today: each landing with its raises, what the enemy suffered, SP, energy, and the gate each
press would have waited for. **Everything else is outside**: which casts there were and when (the placement, as it is
now), which holds, which logged hit is which landing, the damage worked out again from the raises (engine damage.ts,
the formula alone), the log-only buffs, stage factors, verdicts and totals. In this round the casts, holds and choices
come from the old replay, which settled them by playing the old engine; its landings and states are never read.

| Part | Owner |
|---|---|
| `Watched` and its inputs | core, a file of its own (about 100 lines); a due landing carries what was given for it (schedule.rs); the only rules that look at a given thing are the crit, the path and the choice, one line each |
| Placed casts → inputs; the core's landings ↔ the log's hits | one new module in packages/cli/src, beside ruleruns.ts: packages/logs doesn't import the core, or every change of the core would run the pending logs' check again |
| Verdicts, totals, holds, placement | packages/logs, as they are |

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

`Watched` was tried on a copy of the core (190 lines added, inputs 1 to 6) with a driver of some 250 lines, and given the
casts the old placement had made. Kept to be run again:
[docs/tried/2026-12-26-log-check-on-the-lean-core.diff](../tried/2026-12-26-log-check-on-the-lean-core.diff). Hits within
±1 of the log:

| Fight | Hits | Old check | Core |
|---|---|---|---|
| 40d9, the easy one | 57 | 89.5% | 89.5% |
| 458b, among those with the most hits | 1,185 | 93.9% | 93.8% |
| c779 | 441 | 95.5% | 86.6% |
| db87, a stage's shield left to the driver | 253 | 93.3% | 91.7% |
| **the 59 fights with nothing left out** | 29,138 | **89.0%** | **79.4%** (84.1% within 5%) |
| the same, the presses alone | | 65.9%, with little help from the log | 57.7% |
| all 98 that play | 48,454 | 86.2% | 71.1% |

- The first version stood at 73.8%. It moved the hits it was given and took no notice of the way the cast went, so a
  combo that jumps landed its hits and the skipped ones too, and 14 fights were worse than with no landing given
  (d4fb: six slashes for three, twice the banked SP). Now a landing is found on the way the cast takes: d4fb went from
  49 to 78%, d7fb from 43 to 87, 9c13 from 19 to 70. Kay's lost hits, first put down to her pickups, were that. In
  these three the core judges the way rightly by itself; *telling* it the jumps is worth 226 hits in five other fights
  and costs 37 in two (c779 91 → 87%, 802e 85 → 82%), so the driver still names some it shouldn't. The order took 802e
  from 48 to 82.
- A fight's whole damage, counted as the scoreboard does (missing hits and landings nobody logged too), is 5.2% off on the
  59, the old check's 0.9%. In 28 of the 59 (37 of the 98) the plain share is within 5 points of the old check's or above.
- Each input off, over the 59 fights: landings 63.2, holds 71.5, Stagger 73.1, order 78.2, crits 78.5,
  jumps 78.6, control 78.7, cuts 79.0, the delay 79.1, choices 79.1.
- **The two engines' states, side by side** (`--states`, 0.1 to 15 s a fight): at 71% of the 18,698 moments something
  landed they agree on every buff, stack, status and on who is controlled. It names d4fb's first version at once:
  frame 1417, banked SP 75 against none, where the hits part 260 deep and from frame 2600 on. What parts first is a
  short list. Five fights part nowhere; in the other 54 it is energy (10), Liino's `volley_launching` (7), a layer of
  Rossi's sword (6), a Sign of Typhoeus (5), and some twenty others once to three times. That is the round's work
  list, and what makes it one round.
- Not named yet: which engine is right at each. None has asked for a new rule of the core; none is proven not to.
- Time: 6 ms a fight with the core's own checks on, against 1.4 s. Rule lists don't get slower: ×0.99 (0.97 to 1.01) for a
  rule run, ×1.01 for its presses (the first version; the path adds one line to a cast).

## 5. The round

One round, by a fresh agent; its base brings nothing of the prototype but the diff to read. It ends in a decision either
way: there is no second round to look for causes. If the numbers below aren't there at its end, that is the answer.

1. **The core** (about 200 lines, a file `watched.rs`): the eight inputs of section 3, no more. A made-up fight for
   each in tests/lean-rules.test.ts, whose title is what the input means: a given landing isn't cut, held or skipped;
   jumps the kit wouldn't take, and a landing named on frames the cast skips; two hits of a frame in the given order;
   Stagger's end told after a later hold; a pickup; the HP share; a new life. `node scripts/lean.ts break` on each,
   `same --against <base>` (rule lists unchanged, all 546 fights), `speed --against <base>`. A cast's path stays a
   number or a fixed place, never a list made anew for each cast. The ceilings of scripts/lean-sizes.ts go up by what
   it took, with why.
2. **The driver** (about 300 lines, packages/cli/src): from `logBuffReplay`'s placed casts, holds, choices and
   pickups, `loggedStagger` and the fixture to the inputs. It takes from the old replay what the placement decided,
   never what the engine did: no landing, no state. Three rules, each with a test on a log in tests/slow/: the jumps
   (named only if the logged hits leave one way: 8f32; c779 and 802e, where naming them is wrong today, come first),
   the delay (00ae), the order (ms, then the placed landing's `order`, which are the Stagger bars: c4f3 at 7.05 s,
   802e at 34.46 s).
3. **The states before the hits.** The driver's fight cut at a frame against `BuffReplay.stateAt(frame)`, through the
   words packages/lean's comparison.ts already has for both sides (`compareStates`). Looked at wherever something
   landed; a difference counts if it is still there 10 frames later. Left out as meant: the Stagger bar, buffs only
   the log can tell, and SP below zero (the core pays what the old replay tops up).
4. **`zmdlogs core <fixture…|--all>`** prints a line a fight: hits, plain share old and core, damage error old and
   core, and the first thing the two states part on, with its frame and both values. With one fixture also: the same
   by operator, the first hit they part at, and the first difference of each kind (buff, stack, status, control, SP,
   energy). `--all` ends with the totals and the list of first differences, how many fights each comes first in.
   `--json`: a record a fight. Several targets, Si beside Tangtang and Tower 24 print one line with why they don't
   play.
5. **The causes**, from the top of that list: for each, the log says who is right (the hits after it, under either
   state). A wrong rule is mended in the engine that has it, with a test; one in the core also gets `lean.ts match` on
   the example teams, as it changes a number the owner reads. A wrong input is mended in the driver. What stays open
   is an entry of docs/open-problems.md.
6. **The order as a finding.** Where the log gives an order, how often is it the core's own (an operator who uses up
   an infliction first, then by operator)? c4f3 and 802e say no. If the misses share a kind of hit, that is a rule for
   the core; if not, the round says how much of a rule list's damage hangs on it (the example teams under both orders)
   and leaves it.
7. Stage factors in the driver, so that the stage fights count. Then both checks on every development log, and once the
   hold-outs, as aggregates.

**The decision.** Over the development fights that play, all as the scoreboard counts them, missing hits and landings
nobody logged included:

- the plain share within 3 points of the old check's (now 15 on the 98, 10 on the 59);
- a fight's damage error at most 1 point above the old check's;
- no operator's bias more than 1 point from the old check's;
- no rule in the core that only a log needs.

If the plain share isn't there, stop. The round is worth having all the same: `zmdlogs core` stays, and every kept log
then judges the core the lists play on.

**If the two come out equal**, the old engine can go, as one decision and not by stages: moving the check and moving
the rest pay together or not at all. The check's half takes away some 3,900 lines beside views and probes (the replay
half of drivers.ts, replayrun.ts, replaysteps.ts, half of buffreplay.ts and enginecheck.ts); its real work is writing
anew the searches that play the old engine again and again: presses without hits, tail cuts, hidden holds. The other
half has nothing to do with logs: `efsim simulate`, `repair`, the timeline search, `payoffs` and 137 of 459 test files
(25,198 lines) play on the old timeline (9,522 lines) and planning (6,237).

**The alternative: keep the old engine for the check.** From 22 to 26 December 47 commits touched its timeline, 19 of
them the core too: 475 lines there beside 1,052 in the core and its compiler, so a rule written twice costs about half
as much again. To that come the comparison, the list of
[meant differences](lean-core.md#meant-differences-from-the-old-engine), and that whoever changes a rule has to know
two designs. This is bearable. Nor is the core untested against the game today: `lean.ts match` holds it to the old
engine, which the logs judge, and the logs' presses play as simulations. But both reach only the states a simulation's
timing reaches. What the round adds are those only a log's timing does: a hit that flew longer, a cast that went
another way, two hits on one frame.

## 6. In a player's words

We have two copies of the game's rules. The new one plays the rotations and ranks the teams; the old one is the only
one held against recorded fights. I let the new one play 98 of our 103 recordings, with the same button presses and
the few things only a recording can know. In a good third it is about as exact as the old one; in the others some buff
goes missing or comes too early, usually from one small moment on, and we can now find that moment by itself. **My
advice: one round of work in which the new one plays every recording beside the old one and those moments are looked
at**, because each is an error either in the numbers you use or in our reading of the recording. If the two are then
about equally exact, we can talk about throwing the old one away; if not, we keep both and have a second check of the
numbers you see.
