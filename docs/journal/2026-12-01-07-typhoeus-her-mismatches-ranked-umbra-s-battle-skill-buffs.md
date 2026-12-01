## 2026-12-01: Typhoeus: her mismatches ranked, Umbra's battle-skill buffs only from the player's casts, the Hail of Arrows window 20 s, her volley arrows' landing frames

**Goal:** Typhoeus's row (15 fights, 2,531 hits, plain 79.1%, mismatch 5.9%, as other kit hit 25): her mismatches
and "as other kit hit" matches grouped by cause, ranked by hits and damage, a fix where the mechanism is clear and
general. Base main 2747fdf (round 28, beside the several-targets agent).

**Found** (`zmdlogs groups --operator Typhoeus`, the hits cache clustered by scratch scripts; the ranking is in
docs/open-problems.md "Typhoeus: her mismatches and "as other kit hit" matches ranked by cause"): of her 149
mismatches fc63 89–110 s has 87 (55% of their error; 63 team-wide: the replay's Corrosion after Arcane's 80.40 s
opener, `window-reaction`) and 9c6e 23 (25%, its second slug); 1d91's 14 are the export's listing gaps on Liino's and
Ardelia's buffs, 543f's 11 a team-wide Corrosion, d9e5's 7 Liino's Cosmovoice. Her largest own groups were not
mismatches: 2ca3's 84 listing-only matches and the Hovering ATK the log lists past the replay's hover (about 60 hits).

**Done:**
- **Umbra of Frigid Eventide's battle-skill buffs only from the player's casts** (wpn_funnel_0019 battle_cast,
  `followUp: false`). 2ca3 (1.7) has her ultimate's hover at 16.2–31.6 s with no battle skill until 61.1 s: no hit of
  hers lists the weapon's Arts Intensity or Arts DMG before 61.28 s, and those hits fit the listing without them; the
  replay fired the trigger at 19.4, 21.2, 22.2, 23.1 and 31.1 s from her hover's idle steps (floating_loop /
  floating_end, which her skills cast themselves). CharGrowthTable puts those and the aerial shots in the battle group,
  so the group doesn't decide CheckSkillType here. In-game test 29's Typhoeus part decided by the log.
- **The Hail of Arrows window 20 s** (hail_window, was 5 s): cause_subarrowrain is lifeType 1 (until finished, its
  `duration` 5 not a timer, as floatingmode's 10) and is created by the arrow-rain entity's skill over frames 0–600
  with autoFinishByAction; 2ca3's five rains come 5.5–11.6 s after the ultimate's hit (the 5 s window landed one),
  543f's 4th and 5th at 5.3–8.1 s, and no log shows a shot without its rain while some are left.
- **Her volley arrows land at frames 5 and 10** (were the launch frames 2 and 7): 42 battle-skill cast events against
  the arrows' logged hits (scripts/probes/typhoeus/battle-arrow-lag.ts): a median 6.3 and 10.6 frames, never 0 ticks at
  the log's ~0.1 s grain; the placement had started the cast a median 0.14 s after its event (`casts --event-lags
  --all`; Si −0.01 s), so her combo's last arrows at a floating start missed the hover's Hovering ATK (fc63 37.61,
  58.99, 81.81 s). The kit names the arrows' factor, events and detached now that the frames are off the data's.
- In-game test 116 (ready): her hover after an ultimate alone.

**Measured** (measure --split files against 2747fdf; the arrows against a33675f): Umbra alone moves 2ca3 (plain 59 →
58, damage +3.5 → −11.7%) and af7b (+1 plain); the Hail window alone 2ca3 +3.5 → +7.0%, as other kit hit 85 → 81; the
arrows 1cd1, 9090, af7c better, fc63 plain 527 → 534 (damage 3.2 → 3.3%), 9c6e +2 plain, hold-outs one worse (plain
−1, assumed +1). Typhoeus's own hits: plain 2,001 → 2,014, assumed 151 → 134, as other kit hit 25 → 21, mismatch 149.
Scoreboard (`npm run snapshots:update`): development plain 83.1 → 83.2%, mismatch 4.3%, mean |damage error| 1.2 →
1.4%, as other kit hit 85 → 81 (4 better, 2ca3 worse: damage 3.5 → −8.5%, fc63 mixed); hold-outs plain 83.1%,
mismatch 5.1%, 5.9%, one worse (plain −1, assumed +1); several targets plain 74.0 → 74.2%. Typhoeus's row plain
79.1 → 79.6%, mismatch 5.9%, as other kit hit 25 → 21, mean |damage error| 1.4 → 2.0% (2ca3 the largest, 0.8).

After merging main twice (the Slugs round a338b2a, then the 1.7 import da77fbf), measure --base main over its 52
development logs: development plain 75.0% (unchanged), mean |damage error| 5.8 → 5.9%, as other kit hit 199 → 195,
5 better (the four above and the new d7fb), 2 worse (2ca3; the new bb80, total +0.1 → +0.7%, no verdict moved: its
battle skill placed 0.06 s before its event, so its idle ends just before two ultimates' stops and a missed shot is
inferred, open-problems), fc63 mixed; hold-outs (21) one better (plain +4), one worse (plain −1); 8bca, aff7, e30b
unchanged. The arrows' probe over the 1.7 logs keeps its medians (52 events). Snapshots then from that measure
(`snapshots:update -- --from-measure`): Typhoeus's row over her 20 fights (main → this branch) plain 72.9 → 73.4%,
mismatch 12.0%, as other kit hit 27 → 23, mean |damage error| 6.5 → 6.9% (8bca, new, the largest at 5.0 points:
not looked at this round).

**Decisions:** Umbra's fix kept although 2ca3's total moves away (+3.5 → −8.5% with the window): the replay's
weapon buffs had offset an error of its own there (below), and the log's listing and values agree that the buffs
aren't on; the trigger, not an engine rule for every follow-up, since only this trigger has the evidence (Liino's
Starry Boost already takes `followUp: false`). The arrows' frames from the logs at the launch windows' ends, not a
fitted travel.

**Open / dead ends:** 2ca3's hover after an ultimate alone: the replay infers two shots that hit nothing to bridge
18.2–23.4 s, which makes 25.12 s her 5th shot against its log key and value, so the hover ends at 25.6 s and 30 hits
miss Hovering ATK; at most one shot can have missed. A longer idle after the ultimate measured as a stand-in
(docs/tried/2026-12-01-typhoeus-ultimate-idle.diff: 2ca3 plain 59 → 63, −8.5 → −5.6%) has no data reading; test 116
asks. 543f's Suffering's End (maxup ends at 33 s while 11 layers are listed), attack 1's second arrow pinned across a
combo (the "as other kit hit" chain casts) and the 5th shot's burst stay open (open-problems).

**Checked:** team-ab --base 2747fdf: Estella's team the same; Typhoeus, Arcane, Liino, Perlica sustained DPS 58,184 →
58,183 (full), 56,659 → 56,660 (zero); with Kay (`--team typhoeus-arcane-liino-kay`) 70,070 → 70,071 and 67,798 →
67,800 (all within ±0.02%); smoke: the three Typhoeus examples moved with the arrows' frames (their snapshots
regenerated by snapshots:update), then passed; premerge at the commit carrying this entry (its result in the hand-back).
