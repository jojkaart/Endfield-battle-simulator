## 2026-12-03: Round 38 several targets: missed shots for spent arrows, a recorded burst on two slugs, the per-hit whiff test

**Goal.** Round 38's several-targets leads (base 778220a; fights 6339, 7b54, 9c6e, f574, aff7, e2db): 9c6e's 77.70 s
Power Shot burst, Si's Inksoul twin and burst, the two Rams' assignment, the cast tails (with the owner's per-hit whiff
test), 6339's Laevatain cast head.

**Done.**
- **Power Shots that hit nothing for a spent stack** (replayrun.ts spentNeed, 6053210): a logged basic cast whose kit
  hit consumes a stack the replay still holds, while that hit's own follow-up (the burst, its own event) is absent from
  a log that goes on, makes the missed-cast search look for shots that hit nothing over the operator's last eight
  casts until the stack is spent. 9c6e: her 2nd and 3rd shots in the 63.34–67.64 s kill gap flew at nothing, so the
  77.36 s shot is plain. Measured against 778220a: 9c6e damage 10.7 → 0.3%, plain 318 → 311 (mixed: the removed burst
  had given a stack of her weapon's Arts DMG, which the log lists 5× and the replay 1×, an older shortfall it offset);
  the several-targets row's mean |damage error| 4.9 → 3.1%, its cast-tail kind 1.91 → 0.29%; every other group and the
  hold-outs unchanged. Probe: scripts/probes/typhoeus/power-without-burst.ts (every Power Shot whose burst the log
  lacks, over her logs).
- **A recorded burst logged twice at one ms with one value** (landingpairs.ts recordedTwins, buffreplay.ts;
  enginecheck.ts fightTotals `fixedAgain`, 1a3c605): one landing on two slugs, counted per logged hit. 6339 19.91 s, the
  Inksoul's 60,940 on two slugs (the only such pair in the development logs). Measured (`--logs 6339,7b54,9c6e`
  against 6053210): 6339 damage 0.2 → 7.2%, plain unchanged: the log-only twin (−5.8%) had offset the fight's
  replay-only landings (Laevatain's 32.97 s explosion and dots 4.3%, Si's 10.93 s slashes 1.4%, the record itself
  73,466 against 60,940). Kept: the log has both hits, and the shielded-slug landings that now show are open-problems'
  next item.
- **The per-hit whiff test** (the owner's two notes): over the five fights' replay-only rows after both changes, whiff
  0, landed 2 rows (7b54's 46.47 s Final Strike, its 18 Stagger on two slugs' bars, 60 → 42; 9c6e's 4.13 s Liino hit,
  her ATK buff listed since 4.159 s), undecided the rest (6339 6.25%, 7b54 6.18%, 9c6e 2.29%, aff7 0.56%, e2db 2.01% of
  each fight; f574 none). No exemption proposed: no hit passes the test, and the landed ones fit Hard 33's number
  shields (effects applied at 0 damage), the shielded-targets reading's case. Split (a)/(b) of the lead's 1.91% cast
  tails: (a) model error 1.62 points (9c6e's burst, fixed), (b) whiff 0; the 0.29% left undecided.

**Scoreboard** (snapshots:update after merging main c0e561e, the stages agent's record values in, docs/accuracy.md):
several targets plain 81.8 → 81.3%, mismatch 7.9 → 8.0%, mean |damage error| 4.9 → 4.1% (6339 worse −0.3 → +6.1%,
"offset undone": its one-sided gross 13.9 → 8.2%; 9c6e mixed); replay-only 4.62 → 3.00%, log-only 1.92 → 0.97%.
Verified, development, hold-out and earlier rows unchanged. No smoke or team-ab: both changes are in the log check
(packages/logs), no kit or timeline file.

**Speed.** The spent-stack search first ran on every Power Shot without a burst and found nothing under kill-gaps
`there` (9c6e's replay 14.7 → 68.7 s; premerge's 9c6e tests timed out): it now runs only after an enemy-away stretch
and from the casts before its end (9c6e 18.7 s against main's 11.6 s).

**Dropped.** docs/tried/2026-12-03-debuff-reader-death-target.diff: Si's Inksoul only at the death of the slug her last
logged applying hit is on. 7b54's 25.77 s burst stays (its 24.81 s hitless press is Move 2, which pulls the Inksoul
anyway) and 6339's logged burst is lost: one area hit marks every slug it reaches. The likely cause of 7b54's 3.7%: the
record is the damage the marked slugs took, 0 on shielded ones, and a 0 burst isn't logged.

**Not done.** aff7/e2db's assignment search (T0 and T2 one Ram; fromStart read worse in round 37), 6339's 29.26 s
Laevatain combo `if`. All in docs/open-problems.md's round 38 section.
