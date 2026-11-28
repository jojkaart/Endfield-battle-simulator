## 2026-11-28: Factor stretches and element masks

**Goal:** two accuracy leads of the round-24 backlog: the fight-wide factor stretches no fixture holds (`zmdlogs
offsets --all`, last section), and log-only buffs applied to elements their game buff doesn't reach (207f's special
case, enginecheck.ts stageElements).

**Element masks (done).** BuffData's damage modifiers carry element conditions the reader ignored:
CheckDamageTypeMask (damageTypeMask bits 1 << n) and CheckDamageType (damageType n), n as skillCompile.ts reads a
DamageAction's element (0 physical, 2 Heat, 3 Electric, 4 Cryo, 6 Nature). buffData.ts damageModifierElements reads
them into RawBuffFile.damageElements: per modifier the intersection, over the modifiers the union; a modifier whose
CompareFloat fails on a key of the buff's own blackboard that nothing else names is left out (the stage
Electrification's physical modifier, `if_contain_physicdamage` = 1, never set: tests/buffdata-elements.test.ts checks
every such key against every SkillData and BuffData file). logeffects.ts effectElements: a log effect listed without
an element acts on those elements, in the engine check and the plain log check alike; stageElements is gone. 30
listed buff files have element-limited modifiers; in the development logs the element-less ones on physical hits are
Arcane's Solemn Phalanx WILL buffs (funnel_0016 will_atk / will_dmg), two funnels' Arts DMG Taken (0008, 0013) and
the Electrification. Scoreboard (docs/accuracy.md): development mismatch 4.5 → 4.4%, matched 93.1 → 93.2%; hold-out
unchanged (82.8% plain, 5.1% mismatch; one log better by counts); earlier pending 4.4% (3aa6, 4bfc, 4e36 better).
Better: 489c (mismatch 6 → 0), 9a80 (20 → 15). Worse: 4a64 0 → 1, an exposure: ten Rossi hits whose log reading
couldn't be read (unquantified) now read, one of them (17.69 s, a Lift's physical hit, ×1.084) a mismatch; the
replay's prediction is unchanged. No simulated fight moves (only packages/logs reads the field; team-ab against c29f857: both teams the same).

**Stretches (none a stage factor, no stageFactors entry).** At c29f857 six were left in four logs (7b54's, 9c6e's
and 3f78's had gone with the several-targets round). 4e5e ×1.083 was Rossi's crit-unknown ultimate stabs, each
matched by its assumed reading: factorStretches now also reads a hit against its verdict's reading where that isn't a
mismatch. fc63 (three, 89.9–110 s) is `window-reaction`: under `consumed` a Corrosion level 2 the log has no
reaction for; under `applied` a replay-only Arcane Nature burst at 88.53 s keeps her WILL burst buff on past the
log's 93.72 s end (108 of 119 off hits exact without it), where the game's Nature stacks fed Typhoeus's Power Shots.
`applied` measured again as a variant: fc63 mismatch 179 → 95, 9a80 15 → 27; not the default. 1d91 is Arcane's ATK
steps (Liino's layers), 9847 Gilberta's Susceptibility value: both open leads already. docs/open-problems.md
"Fight-wide factor stretches and element-less log buffs"; the counterfactual tally is
scripts/probes/factors/cf-tally.ts.

**Problems:** the test lock's queue (40+ minutes per job behind other agents' premerges) set the pace.
