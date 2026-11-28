## 2026-11-28: Hits logged at one ms: a trigger's hits inside its crit's handling, Rossi's projectile order, Si's record

**Goal:** the lead's two leads from the logged-crits round (docs/open-problems.md "Logged crits no landing takes"):
whether the game resolves the triggers of hits batched at one ms after all their damage (Rossi's Wolven Blood in 2fd9
44.34 s and 4a64 61.13 s), as one engine rule; and what Si's Inksoul record should count (c3c7 62.50, 100.08 s). Base
main at c29f857.

**Found** (scripts/probes/same-ms/: batches.ts, every log's ms batches and the layers each value implies; wolves.ts;
inksoul.ts):
- Not "after the batch": the log's listing is one state for every hit of a ms (the batch's start), but the values
  step. Every Wolven Ambrage batch the values read (2fd9 43.68 / 44.34, 4a64 61.13, 4e5e 13.31 / 13.41 s) has each
  Seething Blood extra read its own projectile's layers, and the next projectile both crits' layers more: the extra
  lands inside the crit's handling (its DamageAction at frame 0 of the buff the handler creates), before the
  weapon's and the gear set's triggers on that crit. Scheduled, the extras had landed after all four projectiles.
- The projectiles land 5, 3, 4, 2 (wolf_1–4): {3, 5} at one logged ms and {2, 4} at the next where they split, and
  the layers rise in that order in every batch below the max the values read (8 batches in 7 logs). The data has no
  flight times; the kit had 3, 5, 2, 4.
- A Lift's own damage comes before its applying hit's: in 16 of 16 batches where the Lift crit below the Wolven Blood
  max (Rossi 12, Chen 4), the applying hit reads the layer that crit made; the data's AirborneAction / CrushAction
  come before the skill's DamageAction (the Endministrator's gap K1 said the same of her crystals).
- Si's record: the log's own record fits 54 of 59 single-target bursts within 0.2% (c3c7's three exactly), so its
  window, owners, crits and multipliers are right; the replay's record over-counts by the replay's teammates' buffs:
  Xaihi's P1 amp on Si's hits (its data gate, CheckHp ≥ 100% after the crystal's heal, is the kit's interim "always"),
  Ardelia's Dolly Rush Susceptibility at 48.7–52.3 s, Last Rite's kept attack3 tail.

**Done:** Rossi's kit: Seething Blood's hits `now`, the projectiles' events in landing order; engine assumption
`status-hit-order` (default `first`, landing.ts landHit): a Lift's, Knockdown's or Crush's damage and its triggers
before the applying hit's damage (the Endministrator's battle-skill hit now has talent 1 and not talent 2, as 7e19
shows). Tests in kit-rossi and kit-endministrator (both fail at c29f857).

**Measured** (`measure --base c29f857`, `npm run snapshots:update`): verified plain 78.4 → 78.6%, development 84.7 →
84.9% (mismatch 4.5%, |damage error| 1.2%), hold-out 82.8 → 83.1% (mismatch 5.1%, |damage error| 5.9 → 6.0%),
earlier pending 85.6 → 85.8%; no log worse; 2fd9 328 → 338, 9a80 286 → 292, 3f78 151 → 159, 0c14 587 → 593, d572
1052 → 1058, a9d7 341 → 345. Mixed (plain up, totals a tenth of a point further: 207f, 3f78, 99fb, 7e19, two
hold-outs): the applying hits now plain at their logged values no longer offset the fights' other errors. The kit
part alone (`--variant-patch`): every moved log better, hold-out plain +2; `status-hit-order` alone: the rest. Rossi's
ms-batch hits whose value reads the replay's Wolven Blood count 987 → 1039 of about 1155, Chen's 35 → 39 of 48.

**Held back, not adopted:** the general rule, every trigger's frame-0 hits landed at once (actions.ts runActions,
the parallel timing agent's file): Rossi's logs as with the kit flag, six others' worse
(docs/tried/2026-11-28-trigger-hits-at-once.diff).

**Left:** 2fd9 43.68 s, the replay's Stagger bar 1.25 under the log's (its first projectile breaks it, the log's
second); Xaihi's amp gate, Ardelia's Dolly Rush end and Last Rite's phantom in c3c7.
