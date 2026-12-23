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
