## 2026-12-01: Kay's combo paths by distance, the salvage fix applied, af7c's Liino offset gone

**Goal:** round 27's "Kay's combo paths" lead (base main 52d6ea2): her combo's three paths by distance (gap report
G3), then the salvage fix held back for them (docs/tried/2026-12-01-kay-salvage-at-run.diff), then what else her
one-sided error is; the Kay team's numbers and the rule search's "weapons below 2" exploit.

**Done:**
- **The paths** (docs/kit-batches/batch-5/chr_0040_sweetpie.md G3): combo_skill timelineActions 4 jump by the
  target's distance, under 4 m 0 → 414, 4–6 m 0 → 185, past 6 m none; each path's DelayTriggerAction (9 / 201 / 427,
  triggerInterval 0.233 / 0.267 / 0.30 s) launches its own projectile and skill: `combo_skill_projhit` at 16,
  `_projhit_2` at 209, `_projhit_3` at 436, 16 / 24 / 22 frames after the press. No other kit had a distance path
  (docs/kit-unique.md, kit-abstractions.md: distance is among the conditions the draft can't say), so the feature is
  shared code: `KitSkill.jumps` entries may carry a `reading` (listed only under that reading of a kit assumption;
  without `if`, always where listed; context.ts underReadings marks other readings' jumps `off`). Kay's kit: a hit per
  path (launch at its DelayTriggerAction, so a jump over it drops it; `sp: atb` on each: the engine's default gives a
  skill's atb to its first hit, which the jumped paths drop) and kit assumption `kay-combo-path`: `far` (the default:
  30 of the 45 landings in the nine screened 1.7 logs), `mid` (14), `near` (1). Off the field she first teleports a
  random 2–8 m from her target (timelineActions 3), so the path is a chance there.
- **The log check:** engine paths.ts `landingPathJumps` decides a reading jump by the cast's landings' kit frames (of
  the paths from its frame, the only one playing them all), replayCast takes it (as `kitJumps`) and drops the other
  paths' hits (543f's 5.64 s combo, kept by her attack 3 placed a frame later, landed its other paths' hits at 18.77
  and 26.87 s otherwise: a kept cast's jumps never run); logcasts.ts placeHits reads such a first landing from the
  press (`pathElapsed`: projhit_2 24 frames after it, not 209), for its start and for joining an earlier cast (af7c's
  16.19 s landing had joined the 9.35 s cast). Both logcasts.ts edits are one function, committed alone, noted for
  "Purrchena".
- **The salvage fix applied** (salvage_1–3's `weapons below 3` on their actions, judged when each runs): with the
  paths, af7c's 16.19 s combo throws its weapon, and no log's verdicts move (measure --logs af7c,2ca3,543f --base
  HEAD). Kept in Kay's kit, not the compiler's DelayTriggerAction: agent "Purrchena" settles event-time against
  run-time conditions for every kit.
- **af7c's Liino ×1.026 is gone**: Sweet Deal's ATK layers the replay lacked, from the jumped combos' SP (`zmdlogs
  offsets af7c`: Liino +0.0%, 92% tight; her OFFSETS_EXPLAINED entry in buildoffsets.ts is stale, left for the lead).

**Measured** (`npm run measure -- --base 52d6ea2`, the final code): development plain 82.4 → 83.1%, mismatch 4.4 →
4.3%, mean |damage error| 1.6 → 1.2%; af7c plain 222 → 353, mismatch 22 → 0, damage −5.7 → −1.8%; 543f damage −9.0 →
0.0%; 2ca3 mixed (plain 58 → 59, damage 3.4 → 3.5%, per-hit error closer); hold-outs unchanged. The scoreboard's
Kay row (snapshots:update): plain 64.4 → 81.3%, mismatch 3.1 → 2.5%, mean |damage error| 18.8 → 4.4% (largest now
2ca3, 2.2 points), own matched 7.0 → 5.6%, own one-sided 40.1 → 25.1%. In af7c's check Kay
is 68 of 69 plain and her simulated total −32.8 → −3.4%.

**Dropped:** the same landing rule for every conditional jump a kit leaves out, and the placement's pressed frame for
any jumped path (the first version): ten other logs moved, 3f78 plain 159 → 123 and a hold-out worse
(docs/tried/2026-12-01-landing-paths-every-jump.diff).

**Simulations:** the "weapons below 2" exploit is gone: the example list against it (`efsim rules … --compare`, fresh
seeds 1001–1032) −1.80% ± 0.79 across starts for the variant (+0.55% ± 1.22 full energy, −4.22% ± 0.97 from zero),
where it gained +3.60% full energy and +0.98% across starts with the cast-time condition. Team numbers (team-ab
--base 52d6ea2, 32 seeds; the other teams' fights the same): Typhoeus, Arcane, Liino, Kay 69,843 → 70,070 (+0.33%)
full energy, 67,883 → 67,798 (−0.13%) from zero (the combo's SP now before its hit's damage, as the data has it).

**Still open** (docs/open-problems.md "Kay (game 1.7)"): 543f 30.02 s (the 22.53 s cast's tail kept, `no-enemy`, in
a 6 s stretch without hits just under the away threshold: the replay's tail rule), 543f 19.40 s (a combo 1.5 s before
the replay's 6 s cooldown: the log's events 4.62 s apart), 2ca3's opening ultimates and its Sweet Deal instance
counts from 35.8 s, the travel after each path's frame (Ti2, pinned in the replay only).
