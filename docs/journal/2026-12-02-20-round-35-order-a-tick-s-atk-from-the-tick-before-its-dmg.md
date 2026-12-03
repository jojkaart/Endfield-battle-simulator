## 2026-12-02: Round 35 order: a tick's ATK from the tick before, its DMG bonus at the tick; no static order inside a logged ms

**Goal:** accuracy round 35's order lead (base main 57931b9, beside the several-targets and freezes agents): (1) what
happens first inside one logged ms where an infliction and a consumer meet (00ae 64.83 s, af7b 69.80 s, af7c 5.27 s),
(2) what a status tick snapshots (2495's Combustion ticks ×1.060, a listing lag or the state one tick earlier).

**Found (lead 2):**
- **Not a listing lag: the game takes a tick's ATK at the tick before.** 2495's ticks each read Liino's Bedazzling
  Night Debut layers as listed at the tick before (8 of 8) while Kay's own hits between read their own listing (59.16 s
  has a layer her 58.57 s ultimate hit and 59.03 s burst, both plain, already lack). The engine had this since
  2026-11-23 (combustion-snapshot `last-tick`), but the check read a buff the replay can't judge from the
  application's hit (or the tick's own listing for a forced Combustion): one reading, two code paths.
- **Only the ATK: the DMG bonus is the tick's own.** e989's ticks follow Camille's talent layers (attribute 51, Heat
  DMG, named `atkup`) as each tick's own listing has them (×4, ×5, ×4), 8555 26.11 s the same; the ATK ones (Liino's,
  Ardelia's potential in 0c14, Akekuri's in 458b) follow the tick before. As the bleed's takeAtkSnapshot, ATK alone.
- **A buff that ends at a tick's ms is still in that tick's snapshot** (0c14: Ardelia's potential gone from the
  32.64 s tick's listing, a boundary entry there, yet in the 34.09 s tick): the tick is taken inside the batch, the
  statusTick step before buffExpiry.
- **Rossi's bleed retakes its ATK each tick too** (`tick-snapshot` measured as a variant: 1b17 950 → 1000 plain, 8f32,
  4a64, d572, 0c14 better, hold-outs 2 better, none worse; d572's ticks from 29.78 s lose Camille's weapon ATK that
  ended before 27.79 s, the 27.79 s tick keeping it).
- Over every log's moving ticks (attacker-side listing different from the tick before's;
  scripts/probes/ticks/listing-snapshots.ts), before the zones: plain under the tick before only 34, the application
  (or own) only 9, both 43, neither 65; on the six logs with an application-only win, under ATK-only zones: 12 against
  1 (f978 41.87 s, 3.1 s after the logged tick before).

**Found (lead 1):** no static order. For each frame where two operators' pinned landings at one logged ms act on the
arts state and the bars don't order them, the fight was checked again with the other order
(scripts/probes/order/flip-batches.ts, a ms moved by 1; scripts/probes/order/flip-rules.ts scores rules): of 377
such frames 55 read better one way, the ID order 31 of them, the team slot 32, the log's listing 26, a forced
reaction first 10 of 11 (3 against the ID: a lead, not built). The same pair goes both ways (1b17: Si's attack
before Rossi's perfect combo hit at 6.57 s, after it at 128.53 s), as the Stagger bars' 60 pairs did in 2026-11-26:
the game's order is the hits' frames inside the ~100 ms the log flushes as one ms. Reversing the ID order fixes 00ae
and af7b (Typhoeus's consumption before Arcane's Nature
both times) and measures neutral to worse (13 better, 19 worse; docs/tried/2026-12-02-batch-tiebreak-reverse.diff).
00ae's consumption is a delayed hit's effect at its kit frame (unpinned, no logged ms), so no ms rule can reach it.
af7c 5.27 s is plain since round 31.

**Changed:** logcheck.ts tickSnapshotSource (the tick before of the same Combustion, its ended boundary buffs with it;
the application's under `application`); enginecheck.ts primaryParts reads a tick's unjudged kit buffs from that
listing too, by the zones; engine assumptions `combustion-snapshot-zones` (default `atk`: ATK from the snapshot, the
rest at the tick; landing.ts eventDamage) and `tick-snapshot` (default `last-tick`: advance.ts' buffTick step retakes
an atkSnapshot buff's ATK).

**Measured** (`measure --base 57931b9 --variant combustion-snapshot-zones=atk --variant
combustion-snapshot-zones=atk,tick-snapshot=last-tick`): the check's tick before alone (the plain tree, the whole
attacker side) was mixed (5 better, 9 worse; hold-outs 1 better, 3 worse); with ATK-only zones, against the base: 14
better, 0 worse, 3 mixed (each closer by the per-hit error), hold-outs 6 better, 1 worse by totals only; both readings
together: development plain 86.0 → 86.5%, mismatch 3.7 → 3.6%, 17 better, 0 worse, 5 mixed (1b17 950 → 1000, 8f32
437 → 448, 8056 518 → 527, 2495 376 → 380), hold-outs plain 76.1 → 76.3%, mismatch 10.4 → 10.3% (7 better, 1 mixed
against the plain tree), verified 4e5e one worse (68.45 s: Camille's tick keeps her talent's fifth Heat DMG layer its
own listing lacks: the one tick against the zones; a fallback under the other reading now, as at the base). Scoreboard
(snapshots:update after merging main, docs/accuracy.md): development plain 86.0 → 86.5%, matched 94.1 → 94.2%,
mismatch 3.7 → 3.6%, |damage error| 1.4%; hold-outs plain 76.1 → 76.3%, matched 86.9 → 87.0%, mismatch 10.4 →
10.3%, 6.9% (8 better, 1 worse by totals only); all but the hold-outs plain 85.9 → 86.2%, mismatch 3.9 → 3.8%;
verified unchanged; Rossi 81.7 → 84.6% plain, Wulfgard 90.5 → 91.6%, Laevatain 87.8 → 88.6%. team-ab (32 seeds,
against 57931b9): the owner's team ±0.00% (full 54,241, zero 53,163 → 53,162), Typhoeus's unchanged. smoke: the eight
Combustion examples moved (snapshots regenerated), kit-wulfgard's Scorching Fangs test updated, the rest passed.
The first premerge then failed: batch4-values' V2 engine tests were written for the whole attacker side (now named
with `combustion-snapshot-zones` `attacker`, beside a new test of the `atk` default), and the log-only check
(`buffs: "log"`, tests/slow/log-cases.test.ts) lost 4e5e's 67.45 and 68.45 s ticks: the listing of the tick before
lacks Lustrous Carmine's DMG up, which only the 65.10 s application lists. A last fallback, the whole side from the
application (the other reading of combustion-snapshot), matches them; measured against the branch: no log's verdicts
moved.

**Left:** an order rule inside a ms (the frames are lost; a forced reaction first is the one lead); the tick before
when the log shows none (f978 41.87 s); 4e5e 68.45 s; the status pairing reads a tick's fit at its own listing
(buffreplay.ts asChecked).
