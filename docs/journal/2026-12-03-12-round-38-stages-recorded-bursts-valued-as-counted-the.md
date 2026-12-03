## 2026-12-03: Round 38 stages: recorded bursts valued as counted, the bigents' opening number shield, Hard 18's shield from its data

Goal: round 38's stage leads (base 778220a): Hard 18's +6.5% (8915), Tower 19's shield stacks and the bigents'
openers, Hard 32, and the stages that err one way (dung01_bossrush01_04, dung02_minibossrush01_02, Tower 15).

Done:

- **Recorded bursts in the totals** (enginecheck.ts recordedBurstRuns): Si's Artful Intent burst is rate × what her
  record holds, and the replay's record sums its landings' own damage, which has neither the fixture's stage factors
  nor the log-only buffs. 8915's error was there, not in Hard 18's shield: her three bursts, recorded under the ×0.5
  and ×0.2 windows, read 81,675 / 118,373 / 43,206 against the log's 39,395 / 44,641 / 8,182. The totals now value
  such a burst from its record's landings as they count them (the per-operator shift reads the same values). 8915
  +6.5 → +1.1%, f4d7 +1.5 → +0.1%, b6aa −2.4 → −1.7%; worse by an offset undone 0eef +1.1 → +2.1% (its burst
  closer) and 9555 +2.8 → +3.7% (its 53.10 s burst now carries Last Rite's and Si's matched over-predictions); over
  the six moved logs' 12 bursts |error| 232k → 62k, 9 closer (scripts/probes/stages/recorded-bursts.ts). Hold-outs:
  3 better, 0 worse (measure at aedadec against 778220a).
- **The bigents' opening number shield** (`EnemyData.openingShield`, stageRules.ts loadOpeningShields): from the born
  buff (showhp*), the count buff that creates buff_common_eny_numshield (−9999 in the product zone), its stacks
  (Gloomwald's Rage 5, Tower 19 3, Hard 32 4: Tower 19's `shieldstack 3` read at last, the census's one unread param)
  and its zero buff's 20 SP. The log check counts the replay's landings before the log's first hit as dealing 0
  ("shielded") and gives the SP there (replayrun.ts). 9c0b +0.7 → +0.2%, b657 +0.4 → +0.3% (its SP shortfall 32 → 12); 9847, db87, 1cd1 0.1–0.4%
  more under (offsets undone: the replay-only openers had offset their errors). Hold-outs unchanged (measure at 09b52f9 against aedadec).
- **Hard 18's shield from its data** (scripts/probes/stages/hard18-shield.ts, 8915's stageFactors `why`): the ×0.2
  window ends after 5 + phase Arts Reactions or Physical Statuses on the boss (buff_eny_0082_hsbear_skill06_hdg018's
  layers; 8915's 5th, Liino's forced Electrification at 86.77 s, is the window's end), the ×0.05 window is the ×0.5
  shield beside skill06's ratio_damagetaken −0.9. The starts are the boss's skills (SkillData eny_0082*, not fetched),
  so the stand-in stays.
- Hard 32, the boss rush, the miniboss rush and Tower 15: each fight's error is its kits (open-problems "Stages that
  err one way"); no stage factor or buff explains a one-way error.

Scoreboard (snapshots:update at e081ea2): development mean |damage error| 1.4 → 1.3%, within 5% 62 → 63; hold-out
4.1 → 4.0% (3 better, 0 worse); verified 1.3 → 1.5% (0eef, above); earlier pending 1.1 → 1.2%; all but the hold-outs
within 5% 93 → 94; plain and mismatch unchanged everywhere. Tower 19's `shieldstack 3` left the By-stage table's
unread params.

Decisions:

- The shield ends at the log's first hit, not by a count of casts: db87 and 9c0b show fewer casts than stacks before
  it (Final Strikes the export doesn't list, or the boss's spawn), so the log can't count it. The simulation doesn't
  read `openingShield` yet.
- docs/tried/2026-11-27-opening-away.diff (every fight's opening as an away stretch) stays held back: the rule now
  applies only where the data has a number shield.
- 489c's SKIPped Si presses before its first hit: the same SKIP lines come at 38.30 and 67.27 s with no shield, so no
  shield rule in castassembly.ts.

Problems: the measure queue (26 min and 30 min of lock waits for two measures). An enemy reader that throws on an
unknown path shape stopped the data build (the slug's numshield, eny_0129_slwood: Final Strike and basic masks):
loadOpeningShields now returns what it didn't read.
