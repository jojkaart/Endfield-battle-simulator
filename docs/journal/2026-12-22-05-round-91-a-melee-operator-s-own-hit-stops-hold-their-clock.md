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
