## 2026-11-28: Casts made before their cooldown: a combo placed twice, the short gaps grouped

**Goal:** the 26 COOLDOWN lines of `zmdlogs decisions --all` (replayrun.ts cooldownEarly): group them by cause, fix
the double placements as one general rule, decide what the logs say about the short gaps (docs/open-problems.md
"Casts made before their cooldown", new).

**Found:**
- 4 were one combo placed twice: Arclight's combo hits 2–3 (4bfc ×3) and Lifeng's hit_2 (d4fb 145.02 s) opened a
  second combo once a basic attack placed inside the combo (from a hit batched beside them) had superseded the first.
- 3 are Purrchena's second combo and ultimate events, 3–4 s after the first, at her giftbox's and Prezzies' first
  landings (99fb, 04d4); 4 are Wulfgard P5's combo inside his own ultimate, then a second 1.5–2.5 s later (read as a
  press before or at the ultimate whose cooldown the P5 reset clears; 8056 111.05 s: the event 0.72 s before the
  ultimate); one is Zhuang Fangyi's plain combo after her Empyrean (4bfc 98.23 s: the data's swap inherits the
  cooldown one way only, `inheritOriginSkillCdProgress`); one is 9c6e's Typhoeus array ticks past the kit's 18.
- 13 short gaps: five within the press's grain, Rossi's variants, and seven of 0.6–1.9 s (Arcane ×2, Endministrator
  ×2, Avywenna, Estella, Chen). Six of the seven have their first cast made inside another operator's stop or
  slow-down, against 27 of 107 pairs at a slack of 0.5–2 s (scripts/probes/cooldowns/combo-slack.ts). Every
  SetSkillCdAtOnce and attribute 47/93 source in the data is a kit's already, an orphan, or doesn't fit; the tables
  aren't shorter for everyone (each operator's smallest slacks +0.3–0.9 s); Si's Patronage on another slot fits
  neither 3f78 nor 0c14. Two foods cut combo cooldowns (×0.82, ×0.74), and no log records food.

**Done:** logcasts.ts placeWith `cooling`: a combo's landings within its cooldown (the data's at the build's level,
the panel's combo scalar; logcasts.ts cooldownMs) join its last cast while that cast has landings of the key to come,
unless a combo press of the operator's is logged since its last landing (PlacedJoin `cooldown`);
tests/placement-cooldowns.test.ts. COOLDOWN lines 26 → 22.

**Measured** (`measure` against d3efc26): verified, development, hold-out and several targets unchanged; earlier
pending plain 85.4 → 85.5% (d4fb 871 → 879, Chen's ultimate's Link after Lifeng's combo; 4bfc 876 → 874, a hidden
hold placed anew). The scoreboard's rows: snapshots:update for the final commit.

**Dropped:** the same join past the cast's last slot (9c6e's ticks): docs/tried/2026-11-28-cooling-series.diff, 9a80
−12 plain (Si's next combo's slashes joined: the placement doesn't run her Patronage's cut). Purrchena's second events
taken for her entities' and not made: docs/tried/2026-11-28-entity-events.diff, 99fb 190 → 160 plain (the second
ultimate's buffs are what the log lists on her teammates; Arcane's tick events also stopped moving her Doubles
Susceptibility).

**Problems:** the lock queue beside another agent's probes (4–6 min per measure); three scratch probes for a
baseline no view gives (friction report docs/friction/2026-11-28-cooldowns.md).
