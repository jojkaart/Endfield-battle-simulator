## 2026-12-08: Round 61 agent B: Arcane's one-sided landings by class, her bias spread, ultimate 2's Amp

**Goal:** accuracy round 61, agent B (base 9ddd7e3): Arcane, in both of the owner's teams and the most-logged
operator (71 development fights). Her one-sided landings by class, her bias spread, and a fix wherever a class is a
mechanism a simulation reads.

**Found** (docs/open-problems.md "Arcane, round 61"):

- **One-sided landings by class** (`zmdlogs totals --all --operator Arcane --json`, `followups --all --operator
  Arcane`): bursts, INT lasers, Cluster Strike lasers, explosions and basic attacks each net within 0.1% of her
  logged total but the INT lasers' held finals (−0.48%: 00ae, a7a7). Cluster Strike: 349 landings, 283 paired at
  |Δ| 0.06 s; the replay-only and log-only lasers pair by fight (holds the placement puts after the lasers); the
  strikes the log lacks altogether are Final Strikes 0.4–0.7 s before the kill (bb80, d469, e30b) and c77c's
  replay-only floating attack 5. Explosions: 148 of 169 paired; the rest held by stops placed a frame after the
  boom (cb92 54.57 against Last Rite's stop at 54.60 s) or round 49's team-wide gap. No count, pace, status tick or
  value of hers is off.
- **Bias spread** (`operator-bias.ts --fights --operator Arcane`, `mismatch-causes.ts Arcane`): scatter by fight;
  every kind's median +0.00%; the pooled basic −0.87% is 2495's Tower 24 stretch. The fights beyond ±2% are a stage,
  Liino's listing and Medicant layers, Ardelia's Susceptibility, one burst cluster and c77c.
- **Resources and gates** (`--kept-from 9ddd7e3`): energy, SP and cooldowns right (1 later ultimate short by 1
  energy, 6 COOLDOWN lines, Tower 25 and Empyrean rates).

**Done:**

- **Ultimate 2's INT Amp ends at her next combo** (kit ult2_amp_end on basic and combo casts; c065691): c77c 72.64
  and 130.44 s, the combo after the ultimate and everything after it ×0.856 the replay's with the Amp; a battle
  skill right after keeps it (a7a7, c77c). tests/arcane-int-logs.test.ts. measure --base 9ddd7e3: c77c mixed (plain
  842 → 857, mean |per-hit error| 1.49 → 1.26%, damage −0.1 → −1%: the Amp's excess had hidden other undercounts),
  everything else unchanged, hold-outs unchanged; development operator bias beyond ±2% 30 → 29. team-ab against
  9ddd7e3: every team's own fight the same (the owner's teams play Arcane in WILL).
- The kit's finisher-strike note corrected from the data: the path shares the Final Strike path's 0.4 s marker and
  gives one strike per Stagger break (is_power_attacked, reset at abilityEvent 21); not modelled, no log case.

**Left** (open-problems): her INT battle skill pressed during ultimate 2 before its window (three presses, the hit
within 0.13 s of the ultimate's own); 6271's logged explosions without an Imprisonment tick in the replay; c77c
78.04 s's final INT laser ×1.62.

**Scoreboard** (snapshots:update): development plain 87.4% unchanged, mismatch 2.5%, mean |damage error| 0.8 →
0.9% (c77c's offset undone); development stage fights plain 85.6 → 85.7%; hold-outs, verified, earlier and several
targets unchanged. Arcane's row: plain 89.3 → 89.4%, beyond ±2% 7 → 6 of 71; every operator-fight beyond ±2%
54 → 53.
