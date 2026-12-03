## 2026-12-03: Round 37 one-sided: trigger series paired in order, combo slow-down twins

**Goal:** round 37's one-sided agent (base main 7d6f560): the replay-only landings with no cast (hold-out 0.90%,
development 0.59% of a fight's logged total) and the logged landings the replay never lands (0.81% / 0.37%), with
"cast gap" and "twin like" beside them; several-target fights and Tower 25's Si / Tangtang to the other agents.

**Done:**
- Ranked the development rows by key (`zmdlogs totals --all --json --skip several`): "no cast" is trigger hits most
  (0.30 of 0.59%: Liino's beats, Arcane's Cluster Strike lasers and combo explosion, Tangtang's riot spouts, Rossi's
  bleed, Liino's volleys), then bursts one at a time; "no landing" trigger hits 0.26 of 0.37%.
- **Trigger landings paired in order** (landingpairs.ts pairKitLandings, orderedPairs): one order-kept assignment
  per operator and logged event, the most pairs and then the least distance, in place of each logged hit's nearest
  free landing in time order, which left a series' last logged hit with none when the game's ran a few frames behind
  (00ae 47.07 s, c77c 33.17 s: Arcane's INT lasers; tests/landing-pairs.test.ts). measure against 7d6f560:
  development 15 better, 2 worse, plain 84.9 → 85.0%, "no landing" 0.37 → 0.31%; hold-out 6 better, 2 worse, plain
  75.9 → 76.0%, "no landing" 0.81 → 0.76%, "no cast" 0.90 → 0.88%; verified b7b3 0.7 → 0.1%. c28e −2 plain: its
  hidden holds re-placed (the Corrosion ramp is read from the paired hits' damage). Scoreboard (docs/accuracy.md, after merging main with the round-37 stage agent): development plain 84.9 → 85.0%, mismatch 3.6 → 3.5%, as other kit hit 96 → 82; hold-out plain 76.0 → 76.1%, mean |damage error| 4.0 → 4.1% (rounding: its replay-only and log-only shares fell), as other kit hit 77 → 68; verified |damage error| 1.4 → 1.3%.
- **Found, open:** trigger and entity hits due just before a combo's slow-down are logged inside it: 65 of the 73
  development twin-like log-side hits in or beside a replay stop come more than 0.3 s after their replay twin, 69 of
  73 in combo slow-downs (scripts/probes/onesided/stop-twins.ts); Arcane's explosion late only beside Si's, Ardelia's
  and Perlica's combos (8 frames of world time), her lasers with no lead threshold. open-problems.md's new round-37
  entry, item 2, next to "The enemy's clock".
- Single cases noted there: 2495 58.17 s (Kay's burst held through her own ultimate, none logged; a newer infliction
  replacing a pending burst ruled out, scripts/probes/onesided/overlapping-bursts.ts), 543f 47.05 s (Power Shot made
  as floating_attack4).

**Decisions:** no wider pairing window for logged hits inside a slow-down: it would pair the twins and hide a timing
error the replay has. The pairing change stays in the log check (which landing stands for which logged hit), no
engine timing, so no smoke or team-ab (simulations don't read landingpairs.ts).

**Problems:** the test lock's queue (21 min before the measure ran); snapshots:update --from-measure refused once
the pinning test was committed (friction report point 1), so a full run.
