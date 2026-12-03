## 2026-12-03: Round 36 refresh: the 2026-12-03 logs' build offsets and first checks, Tower 25's combo buff

**Goal:** the 2026-12-03 log refresh's first checks (docs/accuracy-plan.md "Choosing logs" steps 4 and 6): the 15
development logs' ten unaccounted build offsets, each log's first check ranked by cause, the ready in-game tests
against the new logs, snapshots and README (base main c7da3a3, beside the error-kinds agent).

**Done:**
- **The ten offsets are build inputs** (`buildOverrides`, each with its fit): Kay's attribute nodes in e2db (0), c77c
  (1), 25db (2), a1aa (2); Arcane's weapon at level 80 in a8fc (79 of 83, 17 of 17 clean); Xaihi's at level 80 in
  25db (35 of 39, 11 of 11); c28e's four operators at +4.0% were Arcane's wpn_funnel_0008 skill 3, exported 4, listed
  at level 7 (plain 6 → 549 of 970). Kay is not a shared cause: her potential-5 logs (2495, 9c13, d7fb) fit every node,
  and the four ratios are her Strength nodes' steps, each fit at a median ×1.000.
- **Tower 24's twins aren't several targets** (85b2, 2ffa, a8fc): each totals 9.500 × Max HP as c703 does, and the
  twins are c703's same-ms Cryst bursts after Crushes.
- **First checks** (docs/open-problems.md "The 2026-12-03 log refresh"): seven logs within ±2%, 2ffa +3.2%, e2db −4.8% (two
  targets), the six Tower 25 logs −1.5 to −7.1% with plain 49–81%. **Tower 25's stage buff isn't modelled** (buff_tower_025_combo_cd_down_on_combo,
  found through c28e's combo seals at ×1.500): 589 of 798 non-crit combo hits in the six fit exactly +0.5 in the
  DMG-bonus zone, none ×1 (scripts/probes/stages/tower25-combo.ts); 99 of 190 combo pairs come before the replay's
  cooldown (3 of 62 in the other nine); the team SP runs short (c28e 152). Every Tower 25 fight-wide factor but 6271's
  spout Susceptibility is it.
- The error-kinds agent's kinds listed by fixture and time: cast tails in seven logs (e2db's Typhoeus 12.73 s +5.5% the
  largest), no logged physical status the replay never deals.
- In-game tests: none decided by the new logs. Test 33 (`window-reaction`) measured on the 15: `press` mixed (c28e
  plain 549 → 739 but −2.3 → −5.6%, beff worse), `applied` worse in three; Rossi's (86), Arcane's P5 cut (36) and
  Tangtang's stare (37) have no case in them (6a02's early Rossi combos are Tower 25's cooldown layers).
- tests/logcasts-stops.test.ts: four new overlapping ultimate pairs (2ffa, b657, cb92 ×2), not looked into.

**Decisions:** Tower 25's buff is no file of this round (stageRules.ts, tables/enemies.ts, the engine's combo
cooldowns): documented with its evidence as the refresh's first lead for a stage round, not fitted (a stageFactors
entry can't single out combo hits, and a fit would hide the cooldown and SP halves). The weapon-level fits rest on
docs/accuracy-plan.md's breakthrough bounds: WeaponBreakThroughTemplateTable is not fetched.

**Measured** (`measure --base c7da3a3`): the fits' logs c28e better (plain 6 → 549, −6.1 → −2.3%), 25db better, a1aa,
a8fc, c77c, e2db mixed with their per-hit error closer (c77c and e2db totals 0.9 and 0.2 points worse: offsets undone);
nothing else moved. Scoreboard (snapshots:update, docs/accuracy.md): development 51 → 65 fights, plain 86.5 → 82.7%,
mismatch 3.6 → 5.2%, |damage error| 1.4 → 1.6%; all but the hold-outs 85 → 100 fights, matched 94.7 → 92.2%; hold-out
21 → 29 fights, plain 76.3 → 72.0%, mismatch 10.3 → 12.6%, |damage error| 6.9 → 6.4%; several targets 5 → 6. No
kit or engine change: no smoke or team-ab.

**Left:** Tower 25's stage buff; 6271's Kay (likely one node, under the combo bonus); e2db's Typhoeus burst between
the two Heavy Rams; cb92's Si record ending 2.4 s early; 2ffa's Endministrator ultimate hits in cast gaps.
