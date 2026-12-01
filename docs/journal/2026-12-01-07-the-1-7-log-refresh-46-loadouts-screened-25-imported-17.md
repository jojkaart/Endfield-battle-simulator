## 2026-12-01: The 1.7 log refresh: 46 loadouts screened, 25 imported (17 development, 8 hold-outs)

**Goal:** the owner's 1.7 log refresh ("up to 50 loadouts"): game-1.7 logs for the favourites (three each), for the
operators with one or two development fights (physical status appliers first: the hold-outs' largest error is a
physical status the replay doesn't deal), and for bosses no log covers; base main 2747fdf. Fix nothing.

**Done:**
- Candidates from every operator's ZMDLogs profile list (36 lists, joined by battle: a battle in several profiles
  shows part of its team before any export): 202 battles on 1.7, 174 of 30–150 s and new. 46 exports screened, 30
  details; refused 16 at the export (11 with Argent Flow, a 1.7 operator without a kit; 5 with a level-80 operator), 5
  multi-target at the detail. Record: docs/accuracy-plan.md "Round 28"; IDs and notes only in the worktree's scratch.
- 25 imported, at most two per account; 8 hold-outs drawn by random.seed(20261201) before any check was read
  (fixtures/holdout/, holdout.json), 17 development (`holdout-split.ts add-development`). All replay with 1.7's data
  (tests/data-versions.test.ts: development 84 on 1.6, 20 on 1.7; hold-outs 13 / 8).
- First checks of the 17 (docs/open-problems.md "The 1.7 log refresh", a table): nine within ±2%, Hard 11's two at
  +102% / +61% (its ×0.1 phase, as c6d8's stageFactors), Tower 24's Endministrator fight −48.6%. That log reproduces
  the hold-outs' largest kind: 26.6% of its total is statuses the replay didn't deal, mostly the Endministrator's
  Crushes, on a stage whose consumed Arts Inflictions give Vulnerability (`zmdlogs totals --kinds`).
- `zmdlogs offsets`: ten candidates in six logs (Hard 11 and Ruan Yi phase factors, 1b17's Pogranichnik weapon skill 2
  at 9 where the export says 7 by fit-build, a loose Tangtang median, 9d9b's team-wide +0.4–3.4% with clean hits as
  exported), recorded as open OFFSETS_EXPLAINED entries so the log suites pass.
- In-game test 115: six new Kay logs, no pickup detour stands out (scripts/probes/kay/pickup-gaps.ts's method); still
  ready. Test 37's Tangtang part: her Susceptibility lane in 9c13 is replaced by her next application before it ends.
- Scoreboard (snapshots:update; no existing log's verdicts moved): development 35 → 52 fights, plain 83.1 → 75.0%,
  mismatch 4.3 → 10.5%, mean |damage error| 1.2 → 5.8%; hold-out 13 → 21, plain 83.1 → 73.1%, mismatch 5.1 → 12.0%,
  mean |damage error| 5.9 → 8.3%.

**Decisions:** the two logs the screen refused for "no kit: chr_9000_endmin" were imported (the importer reads the
virtual id as the Endministrator's kit); the offsets stay unfitted (the brief: notes only), Hard 11's stage factor
included, so the development numbers carry them until the next round.

**Coverage gained (development, on 1.7):** Laevatain 3, Si 7, Liino 7, Kay 6, Typhoeus 5, Arcane 13 (WILL 12, INT 1),
Gilberta 2, Rossi 2, Endministrator 2, Tangtang 5, Xaihi 3, Perlica 3, Zhuang Fangyi 2, Camille 4, Arclight,
Pogranichnik, Last Rite, Wulfgard 1 each. None for Estella, Yvonne, Da Pan, Catcher, Avywenna.

**Dead ends:** the first snapshots:update failed on the offsets screen (9 min), queued again after the open entries.
Friction: docs/friction/2026-12-01-1-7-log-refresh.md.
