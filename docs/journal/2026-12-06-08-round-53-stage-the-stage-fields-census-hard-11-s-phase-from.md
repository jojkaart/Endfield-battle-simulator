## 2026-12-06: Round 53 stage: the stage fields' census, Hard 11's phase from the data, the hold-outs' stage error by away stretches

**Goal:** why the hold-outs' stage fights read 5.6% mean |damage error| against 1.5% for their kit fights (the
development stage fights 1.0%): are the development fights' stage rules fitted per fight? Census the hand-written
stage fields, replace what a data rule reproduces, judge by the hold-outs' per-category aggregate.

**Done:**
- The census (docs/open-problems.md "The hold-outs' stage fights: what round 53 found"): stageFactors in 8 fixtures
  of four kinds (Hard 11's break phase ×3, Hard 18's enrage, Ruan Yi's guard, Tower 24's guard), pauses in one,
  SCRIPTED_ENEMIES / STAGE_ENEMIES for the category, five StageLoad.notRead entries (the number shields' is-hit paths),
  no unread param on a development stage; the unread ones are towers 1–3, 6, 8, 11, 14, 17, 18, 22, 23, with no log.
  By arithmetic no hold-out meets Hard 11 or Hard 18 without its entry (one fight past +100%).
- Hard 11's ×0.1 phase is a StagePhaseEntry (`{ from, phase }`): its factors (Ether ×1) from EnemyData.breakPhases,
  its end the log's first Stagger break after it (packages/logs stage.ts phaseWindow); 8bca, c627, c6d8 rewritten,
  the same windows (identity).
- measure prints the one-sided kinds per fight category ("where they sit, its stage fights") and by flag, with
  `away before|after|inside` (onesided.ts; a describing extra, kindFlags). The answer: every hold-out cast tail is a
  stage fight's (2.66% of a fight's total), 2.45 of it within 1 s before an away stretch's last logged hit.
- enginecheck.ts LEAVING_EDGE_MS = KILL_EDGE_MS: under enemy-away `absent` the totals leave out a landing no logged
  hit stands for from 0.15 s before the stretch's last logged hit (the replay's frames don't order it against the
  leaving hit: 3aa6's ninth strike a frame before the Si boss's life-ending hits). The scoreboard (snapshots:update):
  hold-outs' mean |damage error| 3.5 → 2.5%, their stage fights 5.6 → 3.5% (2 better, none worse), kit fights and
  development unchanged; earlier 3aa6 0.7 → −0.3%, several targets 9c6e 0.9 → 0.8%.
- scripts/snapshots.ts codeKey: a gitlink linked as a folder keeps HEAD's commit (a `--set` variant over every log
  crashed with EISDIR in round 52's measured-code record, after its replays).

**Decisions:** 0.5 s and 1 s read better (2.8, 2.6%) but take landings a whole step before the leaving hit, whiffs by
position that the owner's whiff rule keeps undecided (docs/tried/2026-12-06-leaving-edge-wide.diff). The pause-holds
readings (`away`, `none`) leave the hold-out stage row at 5.6%: ruled out.

**Dead ends / problems:** Ruan Yi's and Tower 24's guards need unfetched files (Json/BuffData/buff_eny_0081*,
Json/SkillData/eny_0081*, eny_0075_lbroshan_*), no network this round. Two hour-long measures lost to the EISDIR
crash before a stack was printed.
