## 2026-12-20: Round 74 agent C: Typhoeus's unaided deficit, Signs not locks

Goal: decide which of Typhoeus's cast-lock holds in the unaided simulation are roots and of which kind, and how much
of her −30.3% (22 fights at 63499072, the check's bias −0.1%) follows from them against her dropped combos and her
hover's end; fix a lock or chain rule with a mechanism.

Done (diagnosis, no rule change):

- `zmdlogs unaided --locks`: 526 holds (232 s), 200 roots of 46 s of their own; the largest kinds the placement's pick
  inside her floating shots' shared key (85, 14 s), a chain step 1–3 frames before its window (74, 5 s) and the same
  step again (9, 12 s; the dash of in-game test 133). `--chain-pairs` over every operator's kept pairs: the early side
  is no window off by a constant (Arcane, Perlica, Chen show it too).
- Bounds, the unaided view only (both kept in docs/tried/): no cast lock of hers −30.3 → −30.8% (fights swing both
  ways); her combo window forced at each logged combo −30.3 → −24.5%; combo-queue `free` −30.3 → −25.0% (test 131).
- By skill and hit (scripts/probes/unaided/skill-counts.ts, new): the check 84.80 M against 58.11 M, her Power Shots'
  Nature bursts 372 against 283 and 21.7 M of the gap: a dropped combo converts no Signs into Hunting Arrows, her
  next hovers shoot plain shots. The matched hits' −11.4% a hit is point 1's Stagger and buff cascade.
- Her idle hover's end (57 frames after a shot) fits the logs: every logged floating gap over 42 frames has a
  teammate's ultimate or combo between; the ended-hover refusals are 1–2-frame ties with drift behind them.

Decisions: no lock or chain rule: nothing in the data or the logs' gaps gives one, and the no-lock bound shows the
holds don't make her deficit. Her deficit is the combo windows (8 of 18 dropped combos at the check's own forced
windows: a Sign neither side shows) and the queue (test 131), recorded in docs/open-problems.md's unaided points 2
and 5.

Dead ends: a tolerance for presses 1–3 frames before a chain window (a log-only fudge, and not hers alone).
