## 2026-12-02: Hard 11's boss skills and Hard 33's slug shield fetched

**Goal:** the round 32 stages agent's follow-up
(docs/journal/2026-12-02-06-round-32-stages-hard-11-s-phase-ends-at-the-break-hard-33-s.md):
the game files it couldn't read, fetched for the next stage round.

**Done:** packages/data/tables.json gains `Json/SkillData/eny_0090_wgabyss_*` (the Hard 11 boss's skills, 52 files a
version: the one that starts State_Cold_hdg010 decides the ×0.1 phase's start, which the fixtures still take from the
log) and `Json/BuffData/buff_eny_0129_slwood_*` (the Hard 33 slug's 12 shield buffs: numshield, numshield_first,
numshield_destory, noshield_hdg033, …, which say which unshielding gives the 20 SP). skillTypes.ts lists the nine node
types they bring (CheckHasDamageSkillCastId undecided; the rest presentation, movement, targeting, saved values and
enemy AI).

**Checked:** `node scripts/identity.ts --base HEAD~1`: 0 of 85 development logs' replays differ, hold-outs 0 of 21,
compiled data and kits the same. Nothing reads the files yet: the next stage round does.
