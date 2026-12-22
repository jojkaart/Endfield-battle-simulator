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
   one rule stands on being one.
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

**When players swap back** hardly shows: of 27 such ultimates against one
target, 25 are their player's main operator's, who stays controlled. The
other two are one player's (abfd, Yvonne from Si): one ends with the fight,
the other has every attack of the state, one plain attack, then Si
(scripts/probes/player/take-control.ts). So: not before the state ends, and
at once then, the simplest that fits.

**The unaided simulation** moves away from the logs under `shut`: mean
−26.2 → −27.4%, held combos 434 → 399, dropped 323 → 394. A trigger the
simulation makes a little too early now loses the whole window instead of
opening it late: its own timing errors cost more, which is no evidence
against the rule (round 94's presses decide that), but the next thing to
look at there.

**Not explained:** 4d60's Arcane, an 18 s combo twice within 17.28 s: no
teammate's combo runs at that press, so it isn't point 5.

**Next:** the review, `team-ab` of the unchanged lists, then every list
searched again (phase 2), Laevatain's rows of the slot sweeps included.
