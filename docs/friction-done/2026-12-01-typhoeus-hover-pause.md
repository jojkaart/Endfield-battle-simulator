# Typhoeus's hover and inferred missed shots (2026-12-01)

Task: round 29's Typhoeus leads (2ca3's hover after an ultimate from the ground and its inferred shots that hit
nothing, bb80's placement floor, the basic chain after a combo, the 5th shot's burst, aff7, e30b); branch
worktree-agent-a7d64136485868cc5. 2ca3 turned out to be a whole-game pause (LogFixture.pauses).

## 1. No view says why the placement joined a hit to an earlier cast

- **What happened:** 00ae's 96.42 s arrow sat on the attack 1 before Typhoeus's combo (`zmdlogs casts 00ae`: "→
  attack1@94.23 #1 frame 8"). `casts --passes` lists each pass's CAST / DISTINCT / STOP lines but not the join that
  put the hit there; the placement records it (PlacedHit.joined: `by` "span" / "to come" / "paced" …, `elapsed`,
  `due`, `value`), and `superseded`, `overdue`, `valueKept` and choose's rule are computed and dropped. I added a
  temporary `process.env.DBG_CUT` stderr line inside placeHits to learn that the hit was "to come", overdue by 1.9 s,
  superseded by the combo and kept by value against attack 2 (about 30 minutes, and an edit to remove afterwards).
- **Cause:** PlacedJoin is kept on the hit but no view prints it; the inputs of the join decision (superseded,
  overdue, rekeyed, valueKept, the openChoice it compared with) aren't recorded at all.
- **Suggestion:** `zmdlogs casts <fixture> --joins` (or the HIT line itself) prints a joined hit's PlacedJoin
  ("joined by to come: 2.03 s world from the cast's first landing, its slot due 0.10 s; superseded by combo_skill@94.24,
  kept by value: attack2's slot can't fit 1635") and a new cast's CastChoice (rule window / restart / alike and by
  which cast). Record superseded / overdue / valueKept on PlacedJoin when set.
- **Files:** packages/logs/src/logcasts.ts (PlacedJoin, the join in placeHits), packages/logs/src/placementwords.ts
  or the casts view.
- **Why it helps:** the chain-one-step-off lead (three logs) and every "as other kit hit" cast start from this
  question; today the answer needs an edit to the placement.

## 2. A short world hold (a pause under 6 s) has no view

- **What happened:** 2ca3's hover lasted 5 s past the data's idle. `zmdlogs away` lists only stretches of 6 s or
  more without a hit (2ca3 had 3.96 s), `worldtime --holds` and `holds` showed nothing placed there, and the clocks
  that showed the pause were a teammate's own cast's landings (Kay's ultimate hits 4.46 s apart for 16 frames) and
  an event lag (Arcane's battle skill 4.00 s). I wrote scripts/probes/pauses/stretched-casts.ts (a cast's own landings
  against their kit frames and the stops between) to find it and to check that no other development log has one.
- **Cause:** the hold placement reads buffs', statuses' and ticks' clocks; casts' own frames between pinned landings
  are no clock anywhere, and the away screen's 6 s floor hides shorter pauses.
- **Suggestion:** `zmdlogs away --casts` (or `clocks --casts`): per hitless stretch of 2 s or more, the casts whose
  own landings span it with their stretch (log gap − frames − stops), so a pause shows as several operators' casts
  stretched by one length; the probe's logic moved there, `pauses` named as the fix.
- **Files:** packages/logs/src/awayview.ts, scripts/probes/pauses/stretched-casts.ts.
- **Why it helps:** a pause looks like a kit timing error (round 28 measured a 5 s longer idle as a stand-in); the
  view turns a week-old lead into one command.

## 3. missedCasts' trials skip every non-cast step

- **What happened:** reading missedCasts (replayrun.ts) to see whether the pause would reach it: its trial replays
  only the casts between the previous cast and the need (`between` takes `s.cast` steps), so hidden holds, break holds
  and now pauses inside that span don't hold its trial state. 2ca3 needed no trial once the main replay held the
  pause, but a pause or break hold between a shot that hit nothing and its need would be judged without it.
- **Cause:** the trial was written when casts were the only steps that changed timing; steps gained holds since.
- **Suggestion:** run the trial over `r.steps.slice(i + 1, j)` with each step's own effect (a shared step function
  with replayOnce's loop), or say in missedCasts' comment that holds inside the span are ignored.
- **Files:** packages/logs/src/replayrun.ts (missedCasts, replayOnce's step loop).
- **Why it helps:** removes a silent disagreement between the replay and its missed-shot search.

## 4. Short jobs waited 40–55 minutes behind other agents' premerges

- **What happened:** with three agents finishing at once, my smoke (under 2 min of work) waited 53 min, a variant
  measure 45 min and team-ab's identity check about an hour for the test lock (`with-lock.ts --status`: each premerge's
  later steps, its suites and the logs config, took the lock again while short jobs queued since before them waited).
- **Cause:** a premerge takes the lock once per step, and the queue lets its next step in ahead of short tickets
  queued earlier (or the estimate under-counts them); every short job then waits out a whole premerge.
- **Suggestion:** hold one ticket for a premerge's whole run (or let short tickets older than its next step go
  first), and print in `--status` the order the tickets will run in, not only their estimates.
- **Files:** scripts/with-lock.ts, scripts/premerge.ts.
- **Why it helps:** at the end of a round every agent needs smoke, measure, snapshots and premerge; an hour per short
  job is most of the round's wall time.

## 5. smoke and snapshots:update queued together: smoke failed on a snapshot file mid-rewrite

- **What happened:** after merging the Stages round I queued `npm run smoke` and `npm run snapshots:update` one after
  the other (both fix their code at queue time). smoke failed in tests/examples.test.ts: "examples without a snapshot
  entry: [41]", every example, while snapshots:update was rewriting tests/snapshots/; the file ended unchanged and a
  second smoke (another lock wait) was needed.
- **Cause:** smoke snapshots the code, not tests/snapshots/, which snapshots:update writes in place in the working
  tree while other jobs read it.
- **Suggestion:** smoke (and verify-at's snapshot) take tests/snapshots/ into their queue-time snapshot, or
  snapshots:update writes to a temporary file and renames it; at least smoke's failure line names a concurrent
  snapshots run (with-lock knows it).
- **Files:** scripts/smoke.ts, scripts/snapshots.ts, scripts/verify-at.ts.
- **Why it helps:** the end of a round queues both; a false smoke failure costs a lock wait.

## What worked well

- The fixture's `since` on listed buffs (Hovering ATK's since = the hover's creation) settled which hover a hit is in
  without the replay.
- `measure --logs` (three logs, outside the lock) answered the pause in 20 s; `tried.ts new` and `edit.ts` made the
  dropped floor's paperwork quick.
- `zmdlogs casts --event-lags --all` gave the event-lag distribution that ruled the floor out in principle before the
  measure confirmed it.

## Outcome (round 28)

- 1 (No view says why the placement joined a hit to an earlier cast): done (ebbd2cc). Rerun at the base first:
  `zmdlogs casts 00ae --choices` printed the 96.42 s join's rule and times ("to come", 1.58 s after the first landing,
  slot at 0.10 s); its inputs weren't recorded. PlacedJoin now records `superseded` (the newer cast), `overdue` (ms past
  the next slot's frame) and `onItsWay`; joinWords prints them; `zmdlogs casts --joins` prints every join, not only the
  late ones (00ae: "1.48 s past its next slot's frame, that slot on its way"; tests/placement-records.test.ts). The
  new cast's CastChoice was already on its CAST line with --choices.
- 2 (A short world hold (a pause under 6 s) has no view): done (0bbf600): `zmdlogs away <fixture…|--all> --casts [--min
  s]` (awayview.ts stretchedCasts, the probe as a view: a non-basic cast's pairs, a basic one's across 2 s without a
  hit); 2ca3's Kay ultimate 3.64 s over 3.96 s (tests/away-view.test.ts). Over every development log it lists 13
  pairs; 8056's Si and Laevatain stretched about 4.3 s each at 62–68 s went on the new backlog's accuracy list.
- 3 (missedCasts' trials skip every non-cast step): done in its comment (ebbd2cc: replayrun.ts missedCasts names the
  steps its trial doesn't make); running the trial over every step moves verdicts: the new backlog's accuracy list.
- 4 (Short jobs waited 40–55 minutes behind other agents' premerges): done (f4120d0). `with-lock --history 24` before:
  1117 min of waits, 559 of them short jobs behind short jobs (a one-minute team-ab or a two-minute smoke behind 5–8
  min measures), 128 short behind test suites, 45 behind premerges (attributed at arrival only). scripts/testlock.ts:
  a short job queued ahead of a waiting premerge step, test suite or exclusive job goes first; a quick short job (3
  min or less by its history) counts as arriving 15 min earlier; `--status` lists the tickets in the order the lanes
  start them (runSchedule, which the estimates use too). premerge.ts skips a suite step that passed at the same clean
  tree (the git directory's efsim-premerge-passes.jsonl; `--no-reuse`), so verify-at then premerge at one commit runs
  each suite once.
- 5 (smoke and snapshots:update queued together: smoke failed on a snapshot file mid-rewrite): done (f4120d0): the
  likely cause was smoke's snapshot commit taken while snapshots:update had emptied tests/snapshots/ (both start at
  once; snapshots empties the files before its suites). snapshots.ts now has the suites write into a staging
  directory (EFSIM_SNAPSHOT_DIR, tests/snapshot.ts) and replaces the tree's files by renames at the end
  (publishStaged), so a snapshot commit or any reader sees the old file or the new one.
