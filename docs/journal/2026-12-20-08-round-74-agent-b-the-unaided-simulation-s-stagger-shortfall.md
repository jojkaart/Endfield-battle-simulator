## 2026-12-20: Round 74 agent B: the unaided simulation's Stagger shortfall

**Goal.** Why the unaided simulation's Stagger falls short: Hard 11's three fights (c6d8 −81.8%, 8bca −80.1%, c627
−85.1%) never left the boss's ×0.1 break phase, and "Staggered" was the census's largest key (+12.20 M; the simulation
never Staggered in 12 of its 74 fights where the log did). How much is the cascade of dropped and held presses, how
much a Stagger rule?

**What was done.**
- A probe, scripts/probes/stagger/unaided-poise.ts: per fight, the kit Stagger the check's replay and the unaided
  run land up to the log's first break, by class, and the log's bar drops no kit Stagger explains. Over the 12 fights
  the simulation never broke: bars 5780, the check's kit 3685, the simulation's 3275: 410 of the 2505 short is the
  cascade, 2095 unlisted drops, 1800 of them Hard 11's (four drops of exactly 150 a fight inside the phase).
- Rule 1, an interrupted weakness deals Stagger: a boss skill's SetWeaknessAction creates, when interrupted, a buff
  whose DamageAction deals `poise_value` (Hard 11 100, ×1.5 in the phase; Rodin 20; Si boss 15, 20; babyents 10).
  EnemyData.weaknessPoise (stageRules.ts loadWeaknessPoise), an enemy action `interrupt` (resources.ts
  interruptPoise), placed by the unaided run at the log's bar drops it explains (stage.ts loggedInterrupts).
- Rule 2, Hard 11's calm state: State_Normal_hdg010's PoiseDamageTakenScalar formulaItem 4 × 0.2 outside the phase
  (EnemyBreakPhase.calmPoiseTaken), which the logs' Stagger before the phase shows; only where the scenario plays
  the phase, so the log check's replay is untouched.

**Results** (`npm run measure -- --base 63499072 --unaided`): no log's verdict moved; the unaided 97 fights' mean
−26.2 → −25.6% (|·| 26.5 → 25.7%): c6d8 −81.8 → −32.7%, 8bca −80.1 → −39.4%, c627 unchanged (74 Stagger short: its
cascade), d774 +9.0 → +1.8%, 1a77 −22.2 → −16.2%; worse 7e19 −19.3 → −35.5% (a break hold now pushes Chen Qianyu's
final ultimate hit past the log's end: the Rodin's phase-move refill the simulation lacks) and 8056 −35.1 → −42.6%
(offset undone: the base broke the Si boss inside her revival's burst, where the log didn't).

**Decisions.** The interrupts are the log's (frame, count), not the AI's: when a boss is interrupted is the player's
and the AI's, which no data gives; a simulation without the actions deals none. The calm factor is gated on a played
phase, as the enrage is (stagerules.ts enrageCast), so the check's replay keeps ×1.

**Still open.** Si's combo slashes' Stagger (about 30 a combo in the bars, none in the kit; agent D's kit), Tower 15's
Hammer Bear drops of 24–31, the interrupt's exact frame, the Rodin's refill. docs/open-problems.md, the unaided
section's point 1.
