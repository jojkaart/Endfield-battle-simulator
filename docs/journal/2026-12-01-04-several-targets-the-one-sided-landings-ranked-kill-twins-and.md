## 2026-12-01: Several targets: the one-sided landings ranked, kill twins and twin landings fixed, shielded slugs' casts held back

**Goal:** the lead's question for the several-targets row (6339, 7b54, 9c6e, f574: plain 69.1%, mean |damage error|
14.3%, log-only 17.2% and replay-only 8.9% of the logged total): the log-only and replay-only landings grouped by
cause, ranked by their share of the error, a fix where the mechanism is clear and general. Base main at 52d6ea2.

**Found** (`zmdlogs totals <four> --json`, shares summed over the four fights; the ranking with every case is
docs/open-problems.md "Several targets: the one-sided landings ranked by cause"):
1. Hits on shielded slugs (Hard 33: 6339, 7b54, f574), about 60 points: what they gave missing (f574's Akekuri combo at
   10.47 s, no hit or event, shown by Thermite Cutter's and Frontiers' runs from 11.20 / 11.68 s, 477 ms apart like her
   logged combos' two landings: every hit 12.65–22.03 s ×1.207 low, about 25 points), their landings counted (7b54's
   Laevatain combo and Si's Inksoul burst, 6339's Laevatain battle skill, about 22), what they enabled missing (6339
   Si's skipped presses, so no landing for her logged 19.91 s Final Stroke ink, 11.5).
2. One landing on two targets read as two slots or none, about 21: 6339's 11.31 s finals on two slugs (one uncapped
   value, the first on a slash's slot), 9c6e's bursts 1 and 21 ms apart, 9c6e's 79.85 s killing twin gated out.
3. Twins whose value fits no target's state, about 23 (7b54's 47–48 s slashes ×1.26: Arcane's debuffs the third slug
   lacks; 9c6e's Nature bursts on the other Wanderer).
4. A tail a twin kept (9c6e 77.70 s, 9.7 replay-only), then smaller cases.
The hold-outs' log-only isn't this: their largest kind is a physical status the replay doesn't deal (2.08%), "a
landing a teammate's hit's" 0.36%.

**Done:**
- logcasts.ts placeWith (a "may touch" edit): two kills of one key within a flush (TWIN_LATER_MS) of one value before
  their caps (equal at one crit, or the crit factor apart) are one landing's twins (`killTwin`), and a used-up cast's
  landing one ms after its last is at its ms (`usedNext`); fights read per target only.
- landingpairs.ts pairKitLandings `twins` and buffreplay.ts replayKitBuffs (a "may touch" edit): a twin takes its
  twin's landing, never a free one nearby (6339's second final had taken the unlogged slot-9 slash); per-target fights
  only (in 207f, a single target, the free pairing corrects a placed twin: measured, then restricted).
- enginecheck.ts fightTotals: a killing twin with its landing's uncapped value and crit counts whatever its fit.
- tests/target-twins.test.ts, tests/several-targets.test.ts.

**Measured** (`measure --base 52d6ea2 --split commits`; `snapshots:update`: the summary below): only the several-targets
row moved: plain 69.1 → 69.6%, mean |damage error| 14.3 → 9.0%, as other kit hit 22 → 19; 6339 −15.6 → −4.5%, 9c6e
−11.3 → −1.4% (plain 307 → 310); development, earlier, verified and the hold-outs unchanged.

**Held back** (another lead's file): docs/tried/2026-12-01-casts-from-sp-buffs.diff, castassembly.ts castsFromSpBuffs:
a cast shown only by the runs of the buffs its SP grants give (listed-casts `inferred`): on top of the branch the row
10.4 → 7.5%, f574 −27.4 → −15.7%, plain 33 → 72; nothing else moved. Not adopted: docs/tried/2026-12-01-tail-guard-twins.diff
(9c6e −6.9 → −7.5%: its 77.70 s burst is a trigger's landing, not the tail's).

**Decisions:** the twin gate stays (`targets-ungated` 14.3 → 14.6% at the base: the shielded slugs' replay-only no
longer cancelled); the kill-twin rules read the uncapped values, which only a kill gives, so they say "one landing"
with no state to fit; the shielded slugs' landings stay counted (which landing a shield took the log never says).

**Left:** apply the held-back diff; a press inferred backwards from a logged landing that needs what only it gives
(6339's Si); the shielded slugs as a span kind; 7b54's third slug's debuffs; 9c6e's 77.70 s burst.
