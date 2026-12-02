## 2026-12-02: Hard 33's slug skills fetched

**Goal:** the round 33 stages agent's follow-up
(docs/journal/2026-12-02-11-round-33-stages-hard-11-s-phase-start-stays-the-log-s-hard.md): the slug's own skills,
whose burrow (`eny_0129_slwood_skill05_hdg033`) restores its shield count and so times a re-break's 20 SP.

**Done:** packages/data/tables.json gains `Json/SkillData/eny_0129_slwood_*`; skillTypes.ts lists the two node types
it brings (GetAITransDataAction, a value read from the enemy's AI; FinishAngryOnEnd, the AI's rage state's end).

**Checked:** `node scripts/identity.ts --base HEAD`: nothing reads the files yet, so no replay may differ. No logged
cast is short of SP in a Hard 33 fight, so the re-breaks decide no verdict yet; the next stage round reads them.
