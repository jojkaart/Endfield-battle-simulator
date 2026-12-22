# Journal

<!-- Built by `npm run journal` from docs/journal/*.md: edit the entry files, not this file. -->

A concise record of each working session: what was attempted, decisions and
their reasons, dead ends, and anything a future session should know. Newest
entry first; this page shows the last 10. All 427 entries: [journal/README.md](journal/README.md).
Each entry is a file under docs/journal/; add one with
`npm run journal:new -- "Title"`, then `npm run journal` (CLAUDE.md "Journal and roadmap").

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

## 2026-12-22: Round 89: Rossi's ring and hit-stops, jumps under a hold, the icon behind a buff's window

**Goal.** Four engine leads by what they do to a team comparison: Rossi's
sequence 2 (perfect 46 of 53 times in the log check, 4 of 43 in the unaided
simulation), a jump under a running hold, an Arts Burst on a Combustion's
last frame, three stale lines of the assumptions `simulate` prints.

**Rossi's sequence 2.** Both sides were off. The ring is right (sequence 1's
frames 52 to 64, the data's 0.5 s and 0.4 s).
- The check read the perfect hit at frame 29 of its cast. The data stops her
  0.4 s at frame 27 of that path (a HitStopAction, 10 frames held), so the
  hit comes 39 frames after the press, and every logged press was placed 10
  frames late: 60 to 76 frames after sequence 1, past the ring. The
  simulation pressed there and landed late. The logs alone show it
  (scripts/probes/rossi/sequence2.ts): 33 of 53 hits come 1.91 to 2.34 s
  after sequence 1's first afterhit, the ring plus 39 frames being 1.93 to
  2.30; the presses that missed (7) are all but one before the ring. Sequence
  1 has its own, 7 frames, while she's controlled (its two hits 203–244 ms
  apart in one group of casts, 416–460 in another).
- A `timeDilation` action now reads a skill's HitStopAction
  (kits.ts hitStopAsDilation), and a hit its own cast's stop holds carries it
  for the placement (KitHit.ownHeld).
- A hit-stop no longer holds its operator's buffs: held, Rossi's Wolven
  Blood outlasted the log's (8f32 plain 448 → 401); run on, that is gone and
  five Typhoeus logs gain. The target's part holds nothing (802e 442 → 366
  with it).
- The rule driver's 0.3 s player pressed 5 to 13 frames after the icon,
  always before the ring. It now waits for it (KitSkill.pressRing, buttons.ts
  pressRing), and a player profile misses a share (ringMiss). The example
  with Rossi gains nothing measurable (−0.18% ± 0.98): the perfect hit has
  the late one's multiplier, and nobody there consumes the extra Vulnerable
  stack. Mi Fu does: her unaided error went −52.7 → −35.3%.

**The others.**
- A jump on the frame a hold starts (a hit there breaks the Stagger bar):
  takeJump reads the hold from the action's playhead. No example fight in 80
  met it, no log moved.
- The burst: the game's Combustion ticks on a buff of its own of 11 s, so
  nothing at 10 s takes the tenth tick; the logs can't say (one series of
  303 reaches nine ticks). 2 of 2384 bursts in 80 fights met it.
- The assumptions a result carries come from the registry's words for the
  run's own readings.

**Found on the way.** A combo behind Rossi's sequence 2 icon waited for good
in earliestStart (its window has no end but a buff's), and under Tower 25's
combo rate the unaided run of 6a02 never came back: it waits for the buff's
end now.

**Decisions.**
- Kept though the hold-outs lose 15 plain hits (74.8 → 74.7%; mismatch 10.4%
  and damage 2.5% the same; 2 better, 3 worse, 1 mixed). What the
  development logs lose is Corrosion's ramp a step off for some hits (6a02
  16, 3f78 and 4a64 one), her combo's slow-down 10 frames earlier and the
  hidden holds placed anew around it; the cause is in the data and in the
  logs' timing apart from the check.
- Held back: a perfect start past the ring's end as a late press
  (docs/tried/2026-12-22-ring-end-late-path.diff).

**Checks.** Development plain 85.1 → 85.0%, 7 better, 5 worse; the times the
replay had to drop her late path's jump for a logged perfect hit 40 → 18
(`zmdlogs decisions --all --kind JUMPDROP`), the kit's own ring agreeing in
the others; the unaided
runs' mean −25.6 → −25.2% (d572 −40 → −29, 99fb −39 → −23, 2fd9 −56 → −46,
c7dd −37 → −23%; 802e −26 → −52%: her perfect hit at 34.47 s, half a second
after the late one's, finds no infliction to consume, so no Lift, no
Vulnerable for the next battle skill's wolves and no Razor Clawmark under
her ultimate). The lean core
agrees with the engine over 32 seeds; its Rust port isn't updated.

**Left.** The large one: every melee basic attack has such a stop on its
attacker, which the engine leaves out, and the logs' chains are 10–20%
slower for it (open-problems "Known model errors" 5): a bias between a melee
and a ranged operator in control, −1.8% on the Si team by a first try.

## 2026-12-22: Round 86: Akekuri's team as the example, and who takes Mimino's slot

**Goal** (the owner, 2026-12-21): "consider the Si, Mimino, Rossi, Endmin
team replaced with Si, Mimino, Rossi, Akekuri team from now on. Also, run
a sweep to see if Mimino is the best option for her slot in the team."

**Done.**
- Akekuri's gear: the owner confirmed the Frontiers set and full upgrades,
  the pieces not; "most likely" datafield.cc's set, now worn in place of
  the placeholder (−0.46% ± 0.86 on the same list: noise).
- The reference: five guided searches at a larger budget (each operator in
  slot 1, two starting lists) kept nothing over round 80's list; Si,
  Akekuri or Rossi first tie, Mimino first no better. Akekuri's battle
  skill rule dropped (+0.39% ± 0.52), her ultimate's rule moved above
  Rossi's (the same play).
- The sweep: 26 candidates in Mimino's slot, three to four starting lists
  each (8 seeds), one search at round 80's budget, 32 seeds from 1001; the
  top five at the reference's budget, 48 seeds from 2001, tight and casual.
- The team promoted to examples/, the Endministrator's three files to
  examples/variants/ with the tests that pin that team; Gilberta's team
  kept as examples/variants/si-gilberta-rossi-akekuri.*; page
  docs/teams/si-mimino-rossi-akekuri.md.

**Result.** Mimino isn't the best: Gilberta +25.91% ± 0.73 (casual +10.88%
± 0.96 on her plain list; in Mimino's own gear +17 to +25%, casual +9.6%),
Arcane +8.50% ± 0.73 (casual +7.69%), Pogranichnik +8.91%, Perlica +7.28%,
Liino +4.31% (these three about 0 played casually); the Endministrator ties
Mimino (+0.15% ± 1.04). Mimino's battle skill takes a net 50 SP 15 times a
fight from Rossi, and Rossi's own Lifts keep the Vulnerable her Ambrage
needs (37.4 of 38.4 battle skills with Gilberta). The new example team is
+11.5% over the Endministrator's (casual +10.3%).

**Decisions.** The candidates' lists were found under the tight player: for
Gilberta the longer the search, the worse the casual player did (+10.9,
+9.1, +7.8%), so the page gives the owner the plain list first. The sweep
ran on one tree (932a3b8d with the gear); main was merged after it, and the
rows the old example checks had touched (Mimino first, Pogranichnik's long
list) were played again there.

**Problems.**
- Ardelia's ultimate threw ("13 landings of 11 planned"): a jump during a
  hold skips too little (docs/open-problems.md, "A jump under a running
  hold skips too little"). An engine fix moves logs, so it is left; her row
  was played in a copy with that throw off.
- The lock's queue: up to 65 min of wait per ticket. Resumable batch
  scripts that read their inputs when their turn comes kept the waits to
  one per phase, but one held the main lane 24 min past its estimate and
  was stopped for the lead's premerge.

**Left.** The owner's gear for Gilberta and `efsim gear-loop` on that team;
lists searched under the casual player for the top two; the controlled
operator on the new team.

## 2026-12-22: Friction round 84: the paperwork

Goal: round 84's paperwork (docs/friction/README.md step 5), from main at d1a7307e, after its four branches (base
bc557a4d) had merged.

- **The new backlog**, docs/friction/2026-12-22-backlog-after-round-84.md. Round 84 read 69 points (rounds 73 to 81;
  round 73's backlog had none): the commits and the four journal entries name 44, all done whole. Each of the other 25
  was checked in the code at d1a7307e: one was done before the round (the owner's gear scenario, committed by round 76),
  24 still hold and are carried as 20 points, where several reports ask for one text (the speed rules, two doc
  comments, two lines for the lead).
- **Brought back from the parked list**: round 5's "Status and Stagger modifiers identified by their `source` text",
  which round 75's contribution report hit again. Nothing newly parked: every carried point is a first carry.
- **The accuracy list had stale entries**: the Si boss's revival was modelled in round 47 (44c69e39) and is dropped;
  the staged rule search (round 81), a cut tail's own actions and one rule for what a jump skips (both round 55) now say
  what was built and what is left. Nothing in the paperwork checks that list against the code; an accuracy round that
  works on an entry should close it there.
- **The outcomes, the summary** (docs/friction-done/2026-12-22-round-84.md) and the move of the nineteen files to
  docs/friction-done/; the roadmap's friction line points at the new backlog.
- **Problem**: the brief had no final-checks lines, as in round 73, and the agents' worktrees were gone. The suites'
  results per commit are in premerge's step records (efsim-premerge-steps.jsonl beside the test lock, in the git
  folder), which filled the summary; whether agent C ran snapshots:update is in no record.
- **The next round** has 56 points (80 weighted): the backlog and the reports of rounds 82, 83, 84 (A
  to D) and 87. That is two rounds of up to four agents: the tools first (guard and lint, the lock and test-inputs, the
  rules tools, small views and docs), then the engine, the log replay and kits, once nothing else is changing them.

Documentation only: no code changed and no snapshots:update was needed.

## 2026-12-21: Round 85: rollouts from the rule lists' own fights

**Goal** (the owner): "The tree search could find the rotations that
improve the DPS and then the system could try to match what rules could
produce that result or close to it." The tree search and the guided rule
search had never talked to each other, and round 81 had found every
example list at the guided search's own optimum.

**Done.**
- Engine planning/rollout.ts: a rule list's fight forked at its own
  decisions (policy.ts playRules goes on from a PolicyFork), another
  decision made there, the list playing on; planning/ruleproposals.ts reads
  the deviations for guards, new rules, sequences and drops. The probe
  scripts/probes/planning/rollouts.ts collects, reports, explains, plays
  whole improved fights and searches; cli rolloutedits.ts is the source of
  candidates for a search.
- Stage 1, the headroom: whole fights in which the better decision is made
  at every moment, each picked on futures the fight never plays: +16.5% ±
  2.6 on the Akekuri team, +8.8% ± 3.4 on the Kay team. The beam's best 8 s
  wins its stretch and loses twice as much by the next minute; six sevenths
  of a hindsight pick's gain at 60 s is the seed's future.
- Stage 2, the rules: from the committed Akekuri list (932a3b8d) the guided
  search keeps nothing (385 s of CPU), rollout edits alone +5.3% ± 0.8 (544
  s); on the Endministrator's team +4.95% ± 0.7, on Kay's nothing. Both
  Si teams' lists pressed Rossi's ultimate the moment the gauge filled; it
  belongs after Rossi's second combo, whose crit buff it reads.
- Stage 3, in the guided search (`--rollouts stuck|every|none`, default
  `stuck`: in the round after one that kept nothing). guided-ab over three
  teams' example and weakened lists: +5.8%, +6.7% and +3.8% on three of six
  where the search without them had stopped, the other three the same, for
  2.7 times the CPU. At the command's defaults: the Akekuri team +11.2% ±
  0.8, the Endministrator's +9.8% ± 0.8, Estella's +4.7% ± 0.3 on fresh
  seeds, all passing the example checks; the lists are
  examples/variants/<team>-rollouts.rules.json, the examples unchanged.
  On round 86's Akekuri example (its gear, its list, which eight long
  rounds had kept nothing over): +9.1% ± 0.8 precise, +4.5% ± 1.2 casual.
- docs/design/rules.md "Rollouts from the list's own fight (round 85)" has
  the tables.

**Decisions.** The gear is the variant files' as committed at 932a3b8d
(round 86 changes Akekuri's). The condition of an edit is judged over many
moments with one future each: never picked per moment, it can't see the
future. A candidate is judged by whole fights, not by rollouts: the paired
noise of 300 s stops growing while an edit's gain adds up.

**Problems.**
- The precise player's best list is worse for a casual one (−2.1% ± 1.0):
  a Lift is over before they see it. Searched under `--player casual` the
  rollouts find another edit (Akekuri's ultimate no longer waiting for
  Rossi's: +3.6% ± 0.9 casual, −2.2% ± 0.8 tight).
- First-order estimates mislead: two edits in three lose when played, a
  battle skill on the shared SP pool the worst (−38%).
- The example checks refused most of the found lists until round 84 C's
  fix came with the merge (false cuts of Rossi's `ult_crit_damage`); the
  `since` guards they had asked for would have cost all of the gain.
- An engine error, found and not followed: an Ardelia ultimate lands 13 of
  its 11 planned hits ("…|sheep|323: 13 landings of 11 planned",
  moments.ts hitsMoments; `simulate` replays it): the Ink Melt example
  from zero energy, seed 5001, Ardelia's ultimate pressed at frame 3784. A
  rule run that meets it fails, and the guided search drops such a
  candidate in silence. A rollout no longer works out moments.

**Left.** A round of rollouts is the search's dearest part (about 150 s of
CPU): round 87's lean core would make it nearly free, and `every` round and
three-cue conditions affordable. The new lists were searched for the 0.3 s
player; the owner's own list wants `--player casual` (the Akekuri one gains
+2.4% ± 0.9 there, on the example's gear +4.5% ± 1.2). The headroom left
after the found lists wasn't measured. Ink Melt's and the Perlica team's
searches weren't run with rollouts.
