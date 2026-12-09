## 2026-12-09: Round 67: teammates' own attacks

Goal (round 67 B): count the teammates' own attacks against the logs, per step
and per hit, with the log's control and free time fixed; find the mechanism
behind round 65's +31% teammate damage in the unaided simulation; fix what the
logs prove.

What was done:

- A count: packages/logs teammatesteps.ts forces the log check's presses at
  their logged frames and lets the engine's teammate model run in each
  operator's free stretches (not controlled, not in its own action, the enemy
  not away), against the logged basic steps there.
  scripts/probes/teammates/teammate-steps.ts prints it per operator, stretch
  length, cause and reach class (`--against` a column per reading,
  `--log-timing` the log's first-step delays and chain gaps); tests in
  tests/teammate-steps.test.ts. Over 94 one-target development fights (7710
  logged steps) the old model made +41.8% steps (+40.9% damage).
- Where it came from: the start more than the pause. The old model attacked on
  the frame a teammate was free (after a swap, after its own skills, at the
  fight's start: +207% there) and into the enemy's away stretches, where the
  logs' teammates wait (a median 2.7 s melee, 1.3 s ranged; 4.8 s at the
  start); test 101's share of free time hid the count, its bins filling as
  soon as a teammate starts.
- The fix, two simulation-only readings (docs/design/assumptions.md):
  `teammate-start` default `reach` (a melee teammate starts 3.5 s after a swap
  or its own action, a ranged or far one 2 s, 4 s more at the fight's start; an
  attack due while the enemy is away waits for its return; `3.5s` one delay,
  `at-once` the old engine) and `teammate-pause` default `6s` (`6.5s` test
  101's, `3.5s`). Fitted on the step count, not the damage: the damage per step
  of a later ranged step is lower in the forced run (a per-hit gap of its own).
  After: +2.0% steps, −4.2% damage; by class melee +7.6%, ranged −3.1%, far
  −0.3%.
- Scoreboard unchanged (both readings are simulation-only; no log's verdicts
  moved). The unaided simulation's teammate steps 12371 → 8808 against the
  logs' 8052, its teammate damage +31.2% → −4.2%; its fight mean −35.0% →
  −36.9% (offset undone: the teammates' surplus had hidden the shortfall of
  the rest, open-problems "The unaided simulation of the logs"). Merged
  with main (round 67 C's windows): steps 12030 → 8306, teammate damage
  +34.1% → −4.6%, the fights' mean −22.4% → −24.2%.
- team-ab against a302c03 (32 seeds, objective across starts): Estella team
  −4.22% ± 0.48, Ink Melt −1.07% ± 0.03, Typhoeus-Kay −1.20% ± 0.03,
  Typhoeus-Perlica −1.11% ± 0.03.
- In-game test 132: Liino as a teammate (her +334% on 50 logged steps reads as
  a teammate that barely attacks).

Dead ends and problems: fitting the damage instead of the count put the pause
near 8 s and broke the ranged chains; a single start delay for every class
overshot the ranged operators' first step by 1.5 s; Liino and the per-operator
spread (Alesh +38%, Rossi −28%) are left open, not tuned per operator.
tests/kit-pogranichnik.test.ts read the hits after a Breach from teammates'
attacks: it now presses an own basic attack.
