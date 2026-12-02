## 2026-12-02: Round 33 (stages): Hard 11's phase start stays the log's, Hard 33's slug shield decides test 119

**Goal:** the two questions round 32 left for want of game files
(docs/journal/2026-12-02-06-round-32-stages-hard-11-s-phase-ends-at-the-break-hard-33-s.md), now fetched
(docs/journal/2026-12-02-09-hard-11-s-boss-skills-and-hard-33-s-slug-shield-fetched.md): where Hard 11's ×0.1 phase
starts, and which Hard 33 unshielding gives the 20 SP; then the Hard 11 leftovers (base eb6ed78).

**Found (Hard 11):** buff_eny_0090_wgabyss_State_Cold_hdg010 has one creator, the boss's skill
eny_0090_wgabyss_skill01_hdg010 at its frame 0 (skill01_end_hdg010 ends it and makes State_Normal); the skill is cast
when the boss's AI decides, and aiconf_eny_0090_wgabyss_hdg010 is in neither source (`node scripts/data-ls.ts
aiconf_eny_0090`: no file), nor do the logs record a boss action (the raw logs' lanes are the team's skills and buffs
only). Ruled out as the start: a fixed time (8bca's phase starts after 12.398 s, c627's at or before it, c6d8's at
14.46–15.75 s; the files are the same in 1.6, c6d8's version, and 1.7); State_Normal's HP_Aim (its HP at its start −
0.15) for the first phase (the damage logged by each start is 157–174k, 157k and 238k of the fight's 2.48M, 6–10%); one
damage threshold with a fixed lag (c627 0.7 s after 156.5k, c6d8 3.1 s or more after the same). So the fixtures'
stageFactors `from` stays the log's (their `why` now name the skill).

**Found (Hard 33, in-game test 119 decided by the data):** the slug's own buffs (buff_eny_0129_slwood_*):
showhp_hdg033 creates the count numshield_hdg033 at 3 stacks; four is-hit paths take 1 each (the controlled operator's
every hit, a teammate's skill once per cast id, Typhoeus's floating hits, an attacker's tag) and at 0 create
buff_common_enemy_numshield_zero (20 SP, the −9999 buff ended); signal_hdg033 (a burrow) sets 3 again, so one slug can
give the SP again. The stage's slug (noshield_hdg033) passes it on at its death by finishing another living slug's
count, which creates no zero buff: no SP at the start or after that kill (the `_zero_first` variant round 32 named is
the story slug's, eny_0129_slwood_first). The replay's rule (a target's first logged hit while another lives) is the
data's chain in all three logs: 6339's and f574's "stage" targets are the chain exactly, and 7b54's first slug, with no
capped kill, died no earlier than 37.19 s by the logged damage (n deaths need n slugs of 1.2 Max HP logged by then and
at every capped kill after), after every other target's first hit, so its seven breaks stand.

**Found (the leftovers):** at a Stagger break's ms the other hits read ×1 where the replay has them Staggered at 13
logs' breaks (19 hits, −23.1%) and ×1.3 where it hasn't at others (12), the same operator and event either way (c627's
and 7910's Tangtang ultimate hits, both listed after the breaking hit): neither the log's order nor the event tells, so
the check's two-sided reading stays; no hit in the 600 ms after a break is off by ×1.3. State_Cold_hdg010's Stagger
×1.5 stays unapplied (the replay follows the logged bars; a simulation of Hard 11 has no phase, its start being the
AI's).

**Done:** packages/data stageRules.ts `loadNumberShieldRules` and `NUMBER_SHIELD_BUFFS` (the slug's own buffs read and
checked: a stage unshielding or a count's finish that made the zero buff, or a decrement without it, is refused);
`gamedata enemy` prints them and a break phase's starting skill with its AI; targets.ts shieldBreaks' docstring
corrected; tests/shield-sp.test.ts reads the rules; docs/in-game-tests.md test 119 answered by the data, off the
queue; probes scripts/probes/stages/slug-chain.ts (the chain against shieldBreaks) and break-ms-hits.ts.

**Measured:** no replay or compiled-data change (`node scripts/identity.ts --base eb6ed78`: 0 of 85 development
logs' replays differ, hold-outs 0 of 21, compiled data and kits the same); snapshots:update: "No log's verdicts
moved", every group unchanged (the fixtures' `why` text only). README's Status and Accuracy table unchanged.

**Decisions:** the SP rule kept as it is: the data confirms both its readings, and the cases it could get wrong (a slug
broken again after a burrow, +20; the stage's next picked among unhit slugs and first hit while a broken one lives)
show in no log, and no logged cast is short of SP. The rules read as a check (a test and the view), not into
EnemyData: nothing in the replay reads the stack count yet.

**Dead ends / problems:** the boss's start can't come from the data without its AI. For the lead: tables.json glob
`Json/SkillData/eny_0129_slwood_*` (the slug's burrow, skill05_hdg033: the re-breaks' timing); the AIConfig files of
both bosses are in neither source.
