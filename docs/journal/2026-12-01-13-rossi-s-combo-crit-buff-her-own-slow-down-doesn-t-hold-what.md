## 2026-12-01: Rossi's combo crit buff: her own slow-down doesn't hold what she creates in it; 8056 no pause

**Goal** (accuracy round 30, "which holds stretch an operator's own buff"): 802e's Rossi −13.0% (open-problems "The 1.7
log refresh" item 7): her combo crit buff (buff_chr_0028_wulfa_combo_criticalrate, never listed) ran out 50 ms before
her ultimate's slash2 at 59.02 s, and across the logs the replay's end of it was late in some windows and early in
others. Second: whether 8056's 62–68 s is a whole-game pause like 2ca3's.

**Done.** Each window's end read from her crit hits' damage (×(C ± 0.5) / C: the buff's Crit DMG one way or the
other), 32 windows in 13 logs, against rules of what holds it (scripts/probes/rossi/combo-crit-holds.ts). With every
stop holding it (the engine), 6 windows end before the replay's expiry with no hidden hold at all; without the rest of
her combo's own slow-down, which it is created inside at frame 0 (13 frames, 0.43 s), none does (8f32 85.30 s, off by
8 s, is a refresh the replay makes); her ultimate's time stop does hold it. Engine assumption `own-slowdown`, default
`created` (timeline/clock.ts spareOf; actions.ts addBuff passes heldFromNow the buff's owner): a self buff created
inside its caster's own slow-down isn't held by its rest. Checked against the listed buffs
(scripts/probes/buffs/own-slowdowns.ts, 1,751 runs): they barely tell the readings apart (the hidden holds absorb
0.4 s), but the hold placement over the 85 development logs agrees a little better under `created` (355 bounds dropped
against 357) and worse under `spares` (359, 23 s more hold). Measured against `holds`: 802e −10.0 → −0.1%, hold-outs
mismatch 11.9 → 11.4%, mean |damage error| 7.4 → 7.0%; development plain 83.2 → 83.1% (c703, 9555: a hold unit placed
elsewhere). The scoreboard (snapshots:update): development plain 83.2 → 83.1%, mismatch 4.1%, mean |damage error|
1.8 → 1.7% (3 better, 11 worse, 2 mixed: 802e −10.0 → −0.1%; c703 661 → 642, c627 432 → 426 plain); hold-outs plain
73.3 → 73.5%, mismatch 11.9 → 11.4%, mean |damage error| 7.4 → 7.0% (1 better, 2 worse); earlier pending 86.5 →
86.3% (9555 273 → 252). Simulations: team-ab against 13c7fd2, every team's fight the same.

**Decided:** `created`, not `spares` (her own slow-downs holding none of her buffs: the listed own buffs then ask 0.5 s
more hold each and the extra holds moved other clocks: c703's Combustion ticks late, 00ae's Gilberta Susceptibility at
another Vulnerable count, development plain 83.2 → 82.7%), and not a weaker world hold for Rossi's combo (the enemy's
ticks across her combos run late, not early). Dropped and kept in docs/tried: the unlisted buff's damage read as a clock
of the hidden holds (`damage-clocks`, no log better, 9d9b −13 plain).

**8056:** no pause. The two stretched pairs are basic-attack pairings: one pause can't hold Si's hit due at 62.85 s
while Laevatain hits at 63.76 / 63.96 s, and the later reading puts other hits inside the pause; as new casts every
pair fits its kit's frames. `away --all --casts` shows no other several-operator stretch (docs/open-problems.md "Away
stretches").

**Left:** the early windows ask more hidden hold than the placement's least total gives (802e 4.33 s, 9a80 6.83 s), and
why the listed own buffs created inside a combo don't show the same 0.4 s plainly (brackets as wide as the effect).
