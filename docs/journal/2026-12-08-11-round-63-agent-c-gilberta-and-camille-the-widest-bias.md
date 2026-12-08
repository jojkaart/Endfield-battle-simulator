## 2026-12-08: Round 63 agent C: Gilberta and Camille, the widest bias spreads

Goal: the two widest bias spreads of any operator with more than ten fights (Gilberta 3.5%, Camille 3.6%,
base 2737b5a): each one's bias by skill kind and fight, Gilberta's statuses as her teammates read them, Camille's
one-sided landings; fix what a simulation reads.

- **Camille's combo, the one kind off one way** (pooled −1.16%, negative in 11 of 14 fights): its last hit (hit 3,
  Hunter Pursuit's hit 4) read +2% or +4% above the check's primary reading wherever her Bloodfount Revival was at
  its cap. Her heal after that hit's damage adds two layers; at five the two oldest lanes end at the same ms. The
  check read the layers from the listing (the buff is unjudged: a heal by anyone) and counted only the entries
  spanning the hit, so it lost the replaced ones; the damage reads all five. The kit's own count was right (`hits
  --layers chr_0033_camille:bloodfount --by-cast`: kit 5), so no simulation number moves: a log-check reading
  that hid her combo's real bias. Fixed in enginecheck.ts primaryParts (replacedAtTheHit: a boundary entry that
  ends at the hit's ms counts once per entry of the same buff, source and value starting there; one function of a
  may-touch file, noted for A and B). Her combo's pooled bias −1.16 → −0.06%, her median −0.28 → +0.01%, sd
  3.58 → 3.45; development 7 better, 1 mixed (f4d7, totals 0.1 → 0.2%: an offset undone), verified 4e5e better, the
  hold-outs one mixed (plain +5, fallback −4, mismatch −1). Test: tests/kit-camille.test.ts (4e5e 58.88 s).
- **Gilberta: scatter, no kind off one way.** Each fight beyond ±2% is one hit: Link assignment (40d9, 4e5e),
  Liino's Medicant listing (9847), a Stagger edge (25db), a teammate's buff at the boundary (9a80, 00ae). Her
  Susceptibility as teammates read it is right: vulnerable-reads 34 of 35 fields agree (9847 126.09 s, the open
  item); its clock over 26 bracketed windows median 0.00 s (quartiles −0.26 / +0.21). 6a02 37.67 s one window 3 s
  long, left as still possible.
- **Camille's one-sided 1.6%** is the several-target fights': 6339 29.73 s and 7b54 33.90 s, an explosion on a
  dead target or one without the Vesperwings. A simulation's one enemy never dies: to open-problems, not fixed.
- **Her remaining spread** is 40d9's explosion (the order inside one ms, +89% on one hit), f4d7's ×0.2 stage factor
  still on at an explosion, and the check's hidden holds keeping the Vesperwings 2.4–2.9 s past the log's end (f00d,
  f879; the replay's own clock −0.4 and +2.0 s).

team-ab against 2737b5a: every team unchanged (each example timeline and a 300 s rules seed, full and zero, the
same). No default team has Gilberta or Camille, and the change is the log check's alone.

Scoreboard (snapshots:update): verified plain 79.2 → 79.4%; development plain 87.2 → 87.3% (mismatch 2.7%, mean
|damage error| 0.8%, unchanged); all but the hold-outs, hits matched 95.5 → 95.6%; hold-outs plain 76.1% and mean
|damage error| 2.5% unchanged (their kit fights plain 88.9 → 89.0%). Camille's row: plain 94.3 → 95.8%, mismatch
1.2 → 0.9%, own matched 1.4 → 1.2%, bias median −0.3 → +0.0%, spread 3.6 → 3.4% (mean +0.5 → +0.8%: 40d9's one
explosion now weighs more); Gilberta's unchanged (spread 3.5%).

Details: docs/open-problems.md "Gilberta and Camille, round 63".
