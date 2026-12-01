## 2026-12-01: Stages: Tower 24's status rules, Hard 11's and Ruan Yi's phase factors, Tower 24's guard (Tower 21's SP regeneration dropped)

**Goal:** the stage mechanics the 1.7 logs expose (open-problems "The 1.7 log refresh" items 1–3): Tower 24's stage
buff and c703's missing Crushes (the hold-outs' largest error kind), Hard 11's ×0.1 phase, Ruan Yi's ×0.05 stretches;
base main 5c1e78e.

**Done:**
- **Tower 24's status rules** (the Siege File stages, born buff `buff_tower_023_no_guard_on_consume_inflict_enemy`,
  no BuffData in either source, named only in EnemyTable): `EnemyData.statusRules`, read by packages/data
  `stageRules.ts` from the stage text (written once per buff, tests/stage-rules.test.ts checks it) and the stages'
  paramList (atb1, atb2: 10 SP each); engine `stage.ts` `applyStageRules` after every application to the enemy, the
  timeline's hook `timeline/stagerules.ts` where landing.ts and actions.ts called applyToEnemy; the fight's first Arts
  element as TimelineState `stageElement`. Each infliction stack a reaction consumes or a hit absorbs adds a
  Vulnerable stack; each Vulnerable stack a Crush or Breach consumes applies the first element's infliction, one at a
  time, by the consumer. c703: all 11 replayed Crushes now land where the log's do at the log's values (6 of them
  were Vulnerable stacks of their own), the Endministrator's n − 1 Cryo bursts after each match the log's values,
  its SP shortfall 501 → 0. 2495's 45.47 s Shatter (the stage's stacks on a fresh Solidification) at the log's value.
- **stageFactors:** 8bca and c627 Hard 11's ×0.1 to its Stagger break (as c6d8's); 94e2 Ruan Yi's ×0.05 guard until
  a mini Stagger break (her data's buff_common_mini_poise_break_ruanyi creates the weakness that ends it); f4d7 Tower
  24's boss guarding, ×0.2 on the hits it blocks (three stretches, 6% of its total). Kay's attribute nodes 2 in 8bca
  and c627 by fit-build (74 of 77, 38 of 40), exposed once the phase factor was in.
- **Tower 21's SP regeneration −30%** (the Dominance File's "SP Regen Rate: {atb:0%}", read where the text says so):
  measured and dropped (docs/tried/2026-12-01-tower21-sp-regen.diff): no verdict moved, the logged casts' SP
  shortfall 96 → 229 SP, six fights newly short. The enemy view prints a stage's modelled status rules.
- Measured (`measure --split commits`, base 5c1e78e): development mean |damage error| 5.9 → 2.1%, plain 75.0 → 80.0%,
  mismatch 10.5 → 6.4%; the status rules alone 5.9 → 5.0% (c703 −48.6 → −2.3%, 2495 −7.2 → −6.3%) and one hold-out
  better (hold-out |damage error| 8.3 → 7.4%, plain 73.1 → 73.3%); the fixtures 8bca +101.7 → +13.1%, c627 +61.3 →
  −4.5%, f4d7 +8.4 → +1.4%, 94e2 +1.4 → −6.6% (an offset undone: Tangtang's 38.8–45.7 s hits ×1.11–1.18, open).
  In-game test 117 made ready (Tower 24's guard from behind).

**Decisions:** the rule follows the enemy's born buff, not a fixture, so a simulation against that enemy has it too;
its numbers from the stage params (they agree across the three variants), its shape from the text, since the buff's
data isn't in either source. The stage's SP as returned SP (open). f4d7's guard as stageFactors although a few hits
inside read ×1 (a guard by where the hit comes from, which the replay can't place): the established form for a
window every operator's hits share, its exceptions named; the other Tower 24 logs' 5–11 guarded hits left unwritten.

**Dead ends / problems:** the submodule's unfetched BuffData can't be checked from a worktree (`git -C` into the
main checkout's submodule is refused), so "no BuffData" rests on the fetched tree and `gamedata who`; readLogFixture
renames chr_0003_endminf to chr_0002_endminm (a test's operator id). Friction: docs/friction/2026-12-01-stages.md.
