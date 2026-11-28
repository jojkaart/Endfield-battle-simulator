## 2026-11-28: Logged crits no landing takes: the landings take their paired hits' crits

**Goal:** the backlog's accuracy entry "Logged crits no landing takes" (docs/friction/2026-11-28-backlog-after-round-24.md):
round 24's 1027 LOST lines, landings a trigger made 2 or more frames from their logged hit (or at its frame under
another key) that took no logged crit, so the triggers on crits there read the replay's own. Base main at d3efc26.

**Found** (scripts/probes/crits/lost-crits.ts at d3efc26): 529 trigger-made landings, 484 status landings, 9 a
cast's, 5 pinned; 445 of them 2–4 frames off, 100 within a frame under another key or among twins that disagree. Only
88 fed a trigger on crits of the team, all Rossi's (Wolven Blood and the gear set's on-crit: her bleed ticks, their
Seething Blood extras, her Combustion ticks). 51 were Si's Inksoul burst, Fixed DMG that never crits (60 of 60 logged
false). The offsets are shared by kind (Rossi's bleed ticks +2 frames in 25 of 54, Liino's projectiles, Combustion
ticks, Arcane's lasers): timing leads, handed back, not fixed here.

**Done:**
- Engine TimelineScenario.pairedCrits (landing.ts loggedCritAt, before the nearest-frame lookup): a landing of an
  operator's skill and hit id (a status landing: its element) at exactly its frame, a kit landing also by its place
  among its unpinned twins there (twinsBefore), takes its paired hit's crit; several status pairs at one key that
  disagree give none. Only the log check's replay sets it.
- buffreplay.ts: once the casts are settled, the run's pairing (pairKitLandings, the status pairing now a function
  of a run: pairStatuses) gives the crits (critPairs: no Fixed DMG; a status key only where every unpinned landing
  there is paired), and the replay is made again with them; the bound run takes them too; BuffReplay.pairedCrits.
- lostfacts.ts: Fixed DMG is no LOST crit; a status landing's paired crit is taken. tests/paired-crits.test.ts,
  tests/lost-facts.test.ts.

**Measured** (`measure --base d3efc26`; `npm run snapshots:update`): LOST crits 1027 → 6 (none heard by a trigger on
crits); verified plain 78.4%, development plain 84.5 → 84.7%, mismatch 4.5%, |damage error| 1.2%; hold-outs plain
82.6 → 82.8%, mismatch 5.1%, |damage error| 5.9%; earlier pending plain 85.4 → 85.5%; the negative control within
its bound. Better: 8f32 409 → 434 plain, d572 1044 → 1052, 0c14 579 → 587, 489c 746 → 749, 9a80 280 → 286. Worse,
explained (docs/open-problems.md "Logged crits no landing takes"): 2fd9 330 → 328 and 4a64's totals 0.9 → 1.1% (a
ms batch's last landing reads the Wolven Blood layers its own batch's crits made, which the log's listing has none
of the batch read); c3c7 2.2 → 2.4% and 9555 2.7 → 2.8% (Si's Inksoul record now counts Last Rite's logged crits:
one record closer to the log, two further, so the record over-counted before). Pairing first or only where the
nearest-frame lookup gives none: the same verdicts (`--variant-patch`). `npm run smoke` passed; team-ab against
d3efc26: every team's own fight the same (the engine field is the replay's only).

**Decisions:** one general rule (the check's pairing, as a pinned landing takes its ref's), not a wider frame
tolerance; the key exact on the frame (the rerun lands the same landings there), with the twins' place so a batch of
Seething Blood extras or returning lances takes its crits one each; not behind an assumption (it gives the log's own
fact to the landing the check already reads it against).

**Left:** the 6 (Arcane's pinned attack4 twins in 4a64, b6aa, c83c; af7b 70.03 s); a ms batch's triggers against its
listing; Si's Inksoul record in c3c7 (62.50, 100.08 s); the landings' shared offsets as timing leads.
