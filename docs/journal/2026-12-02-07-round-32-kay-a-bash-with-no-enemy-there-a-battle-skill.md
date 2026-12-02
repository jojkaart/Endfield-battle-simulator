## 2026-12-02: Round 32, Kay: a bash with no enemy there, a battle skill placed by its Stagger, touch salvages from the log

**Goal:** accuracy round 32's Kay lead (9 fights, plain 83.2%, own one-sided 6.4%): her touch salvages (G1), 543f's
22.53 s bash and 19.40 s combo, af7c's missing Nature stack, Sweet Deal's counts. Base main 94e5426, beside the stages
and controls agents.

**Ranked:** `zmdlogs totals` puts most of her error in 543f (matched −2.6, replay-only +7.0, log-only −3.8 points of
the fight) and 2495 (replay-only +3.1: a Nature burst at 58.17 s). `groups --runs`' top run (9c13 62.88 s, 41.8%) is a
capped killing blow (uncapped +7.6%; friction report point 1).

**Found:**
- **543f's 22.53 s bash had no enemy to hit.** Its leap hit and three salvages are logged (22.62–23.13 s), then no
  hit of anyone 23.19–28.04 s; the 30.02 s bash's 60954, its Corrosion (56329) and Combustion ticks need the three
  naives, so the frame-48 bash took none (no target: the sequence's InterruptAction has no `alwaysNext`, or the cast
  was cut; the replay's result is the same). The replay kept the tail (TAILKEPT `no-enemy`); cut at its last logged
  landing it lost the salvages too, hence round 31's "140 hits move".
- **af7c's Nature stack before Arcane's 4.28 s battle skill** is Kay's first bash: logged at 1.72 s with Stagger 10 and
  ×4 the leap's value, placed on the leap's slot, so her 2.73 s combo cut it with its Nature Infliction. Kay's forced
  burst leaving a stack is ruled out (2495: no burst from her 54.70 s bash after the 53.41 s forced burst).
- **Touch salvages:** the thrown weapon's aura skill (combo_skill_weapon_leave_abilityrange) gives, on the controlled
  operator, a weapon, a naive and an Arsenal layer, no SP. 2495's touch at 9.95 s is also what lets its 27.48 s combo
  have a weapon.
- **Sweet Deal's counts:** the damage implies the cap (ATK: listed 4, implied 3 on 357 of 392 hits; Arts DMG implied 1
  on 368 of 432 at one listed instance); the log lists expired or duplicate instances; the log reading already caps.
- **543f 19.40 s COOLDOWN:** unchanged, no new evidence. 9c13's ×1.10 on Kay's ultimate is Tangtang's weaker spout
  Susceptibility (the controls lead).

**Done:** replayrun.ts tailCuts cuts a tail with no logged hit of anyone within 1.5 s after its first landing the frame
before that landing (not undone by `needed`: NO_ENEMY_NEEDED; the guard `no-enemy` is gone); logcasts.ts: a new cast's
first landing with the log's Stagger takes the first slot that deals Stagger, when no other landing of its key follows
within the skill's action (a first version without that moved Si's combo in 9a80); Kay's kit trigger `touch_salvage`
on the aura skill's hit, which no cast lands, and choices.ts loggedPickups / loggedPickupEvents firing it where an
Arsenal layer starts with no battle skill of hers within 1.5 s (2495 9.95 s; 2ca3 37.69, 50.09 s). Tests:
tests/kit-kay-log.test.ts (split from kit-kay.test.ts), tail-cuts' guard list.

**Measured:** the no-enemy cut (`measure --base 94e5426 --split commits`): development plain 83.9 → 84.3%, mean
|damage error| 1.4 → 1.5%; hold-out plain 73.3 → 74.5%, mismatch 11.4 → 10.3%, |damage error| 7.0 → 6.8%; 543f plain
167 → 249, mismatch 17 → 6, 0 → −5.2% (offset undone: the tail's replay-only reaction and ticks had offset the Nature
chain's log-only bursts), 04d4 −0.3 → −1.3% (offset undone). The Stagger rule, restricted (`--base 43dba74 --split
files`): af7c plain 354 → 396, −2.2 → −0.6%, one hold-out better, d572 plain 1058 → 1056. The touch salvages (`--base
e51bdf4`): 2495 plain 140 → 329, −4.2 → −3.7%; 2ca3 plain 115 → 179, mismatch 5 → 0, +3.1 → +3.3% (per hit closer,
6.80 → 6.04%); a hold-out plain +153, fallback −163.

**Scoreboard** (snapshots:update at the final code): development plain 83.9 → 85.3%, matched 93.5 → 93.8%, mismatch
3.9 → 3.8%, mean |damage error| 1.4 → 1.5%, within 5% 49 → 48 (543f), as other kit hit 69 → 70; hold-out plain 73.3 →
76.0%, matched 85.7 → 87.0%, mismatch 11.4 → 10.2%, |damage error| 7.0 → 6.8%; all but the hold-outs plain 84.3 →
85.3%, matched 94.1 → 94.4%, |damage error| 1.5 → 1.6%. Kay plain 83.2 → 86.8%, mismatch 4.5 → 4.0%, own matched 2.4
→ 0.8%, own one-sided 6.4 → 2.5%, mean |own error| 2.0 → 2.4% (543f); Tangtang plain 74.6 → 81.2%, Arcane 85.2 →
87.2%, Typhoeus 81.5 → 83.8%. After merging main at 53d2f28 (the stages and controls branches), against main:
development plain 84.4 → 85.9%, matched 93.7 → 94.0%, mismatch 3.8 → 3.7%, mean |damage error| 1.4 → 1.4%, within 5%
49 → 48; hold-out as above; Kay plain 87.2 → 90.8%, mismatch 2.8 → 2.3%, own matched 2.0 → 0.4%, own one-sided 6.5
→ 2.5%, mean |own error| 2.1 → 2.6% (543f). team-ab: every team's own fight unchanged; smoke passed.

**Decisions:** the no-enemy cut isn't undone by `needed` (docs/tried/2026-12-02-no-enemy-needed.diff: only 543f moves,
back to plain 167): a tail with no enemy landed nothing, so the landing its cut loses (Arcane's 35.46 s burst) is
another error, the Nature stack her 32.18 s WILL touch would give under another element reading (test 33). The touch
is a log-driven pickup only; a simulation has none (the owner's notes: weapons picked up when not using the battle
skill, after three combos: a reading would need a rule for when).

**Dead ends / problems:** the first Stagger placement rule (Si's combo, 9a80 plain 294 → 282, 7b54, d572 and a
hold-out worse); measures queued 7–25 min each behind the other agents'.
