## 2026-12-24: What the lean core refuses of a fight, and that no list meets it

**Goal:** round 116, stage 3's step 5: what the lean core still refuses, so that rule lists no longer need the old engine.
This is its first part; the fallback itself goes in the second, after round 115.

**Done:**

- *A table of every refusal*, who meets it and until when ([lean-core.md](../design/lean-core.md), "What is refused").
  Most of it nobody meets with a list, so it stays refused.
- *Three compiler lines*, no rule of the core and no state: the scenario's own share of the hits that follow the
  controlled operator; a stage enemy's shields and break phases, which no simulation of a list ever had; an attribute
  buff alone in its stack group (Farsight's, beside Catcher). 415 of the 451 enemies play now, 409 before.
- *A test names each remaining refusal* (tests/lean-border.test.ts).
- *All 23 lists of the examples and their variants play*, from both starts and as three players: 138 fights, none refused.
- *A simulation against an enemy without a rank plays on the old engine too*: 26 enemies have none in the data, and Rossi's
  ultimate, which asks for one, threw. A log's replay still stops there and names what is missing. Identity over every log:
  0 of 103 differ, 0 of 30 hold-outs. Hard 11's boss, one of the 26, is equal on both engines.

**Corrected in the docs:** `--dodge` doesn't play on the core; "changing gear is never refused" was wrong for three meetings
of kits, 200 of 9,000 random teams in random weapons and sets.

**Known and left:** an opening shield, a shield that counts hits and a break phase cost a player damage that neither engine
takes off in a simulation of a list. The table's section says so, the report doesn't.

**On the way:** the stack group's line first looked only at how many buffs share the group. Several instances of one buff
are ranked too, so it asks for one instance as well.
