## 2026-12-03: Round 36 error kinds: killing statuses, final-strike twins, tail-cut rounds

Goal (the lead's brief): the hold-outs' two biggest one-sided kinds, chased in the development logs. At c7da3a3
measure's kind table gave hold-out "cast tail · kit hit" 1.47% replay-only and "no landing: a status the replay
didn't deal near the logged hit (none within 5 s)" 1.04% log-only. In the development logs they were 0.09% and 0.08%.
Hold-outs were read only through measure's aggregates.

Done:

- **Killing statuses** (castassembly.ts castsFromKillingStatuses; tests/killing-statuses.test.ts). All five
  development instances of the status kind (c703, 1b17, d572, a9d7 ×2) are the same thing. A Lift, Knock Down, Crush
  or Breach sits at the log's last ms with no hit of the skill that dealt it. The status deals its damage first,
  kills the enemy, and the skill's own hit is never logged; where the status didn't kill, that hit is logged beside
  it (99fb, b657). The new rule places the one kit skill whose first hit on its shortest path deals the status, with
  the timing jumps read from the data's paths. A first version ignored the paths and landed Rossi's d572 combo
  0.47 s early.
  - Hold-out kind 1.04 → 0.12%.
  - Hold-out log-only 3.2 → 2.0%, hold-out mean |damage error| 6.4 → 5.3%.
  - Development: 1b17 and a9d7 better. c703 −0.9 → +1.9%, an offset undone. Earlier d572 1.1 → 1.3%.
- **Final-strike twins** (logcasts.ts placeWith `finalAgain`; targets.ts assignTargets twins across ms;
  tests/final-strike-twins.test.ts). In e2db (11.86 / 12.25 s) and aff7 (23.13 / 23.19 s), Typhoeus's Power Shot is
  logged twice at one value: the same shot on the second Heavy Ram. The placement had opened a second cast for it,
  whose burst landed replay-only (e2db +5.5%, the refresh's largest new cast tail).
  - Several-targets cast tail 3.36 → 1.85%, replay-only 6.4 → 4.9%.
  - Its |damage error| went 4.8 → 6.0%: two offsets undone (aff7 −3.1%, e2db −10.1%; open-problems item 4).
- **TAIL_CUT_ROUNDS 8 → 16** (replayrun.ts). Over every log, 64 tails had been kept only because the cut's rounds ran
  out. 12, 16 and 32 rounds measured alike. 32 also took d572 1.3 → 0.8%, but it doubled d572's replay (24.5 → 50.9
  s) and its tick test timed out, so 16 (every log's replay sum +2%). That test, two d572 replays (75 s), moved to
  tests/slow/log-cases.test.ts.
  - Hold-out cast tail 1.46 → 1.36%, |damage error| 5.3 → 5.2%.
  - Earlier 1.2 → 1.1%. a9d7 plain 347 → 395.
  - Round 21 had measured 16 worse; the code has moved since.

Dropped: `fight-end` off (TAIL_END_MS 0; docs/tried/2026-12-03-tail-end-zero.diff). It leaves the hold-out kind
unmoved and makes one hold-out and 92b4 worse.

What stays open (docs/open-problems.md "The hold-outs' one-sided kinds"):

- The hold-outs' other 1.36% of cast tail. The development cast tails are small and scattered, so they don't show
  what it is.
- Several-target twins of other shapes: e2db's 32.73 s burst and aff7's gated 22.47 s burst.
- Da Pan and Antal, both physical-status dealers, are in no development log
  (scripts/probes/onesided/roster.ts).

Scoreboard (docs/accuracy.md, snapshots:update against main e71ab66): hold-out mean |damage error| 6.4 → 5.2%, plain 72.0 → 72.1%, within 5% 18 → 20 of 29; development plain 82.7 → 82.9% (a9d7 345 → 395), |damage error| 1.6%; earlier 1.1%; several targets 4.8 → 6.1% (aff7, e2db: offsets undone). Smoke and team-ab not run: the changes are the log check's alone (castassembly, placement, targets, the tail cuts), no engine timing or kit file.
