# The world hold the unaided simulation lacks (2026-12-09)

Task: round 67 agent A, branch of base a302c03: isolate the log check's
hidden holds in the unaided simulation (`zmdlogs unaided`), tell the game's
holds from log-only ones, fix what is provable, and rewrite
docs/open-problems.md "The unaided simulation of the logs" point 2. Result:
`unaided --holds none|pauses|hidden`; 2ca3's hold was its fixture pause
(known since round 29), which the round-65 unaided run never applied
(−67.9% → +0.6%); Typhoeus's −44.7% is her floating combo dropped by the
icon queue (held back as docs/tried/2026-12-08-controlled-combo-unqueued.diff,
timing.ts being agent C's).

## 1. A fixture's clock holds have no single source

- **What happened:** the brief's lead (2ca3 −67.9%, "a world hold the
  simulation lacks") cost about a third of the session before I found that
  the hold was the fixture's `pauses` entry. The log replay applies it
  (replayrun.ts builds `fx.pauses` inline into `{frame, frames}` at line
  ~1403 and hands it to replaysteps.ts `replaySteps`); the round-65 unaided
  run, which builds its own steps, never read it. Hidden holds come from
  PlacedHolds through `pass.worldHolds`, break holds from yet another list,
  so each new consumer of "the log's clocks" re-collects them by hand, and
  unaided.ts `unaidedHolds` is now a third copy of the pauses mapping.
- **Cause:** no packages/logs function answers "which clock holds does this
  fixture's check apply, of which kind, at which frames". The knowledge sits
  in the arguments replayrun.ts passes to replaySteps.
- **Suggestion:** one packages/logs function, `logClockHolds(fx, replay):
  {kind: "pause" | "hidden" | "break", frame, frames}[]` (in replaysteps.ts
  beside the step builder), read by replayrun.ts's step building and by
  unaided.ts `unaidedHolds` (which then only filters by kind); a test
  that every reader of `fx.pauses` outside it is listed, as
  tests/cast-event-readers.test.ts does for `fx.casts`.
- **Files:** packages/logs/src/replaysteps.ts, packages/logs/src/replayrun.ts,
  packages/logs/src/unaided.ts, tests/unaided.test.ts
- **Why it helps:** the next view that re-plays a log on its own path (a
  counterfactual, a simulation of a fight) gets the pauses for free, and a
  "missing hold" lead is answered by one listing instead of a search.

## 2. A simulation can't carry world holds in its scenario

- **What happened:** to apply the log's holds in the unaided run I had to
  keep them in a WeakMap keyed by the context (unaided.ts `runHolds`) and
  route every advance of the simulation through a `stepTo` of its own that
  applies `pauseHold` / `holdWorld` before advancing. Engine look-ahead
  (earliestStart's walk, the rule driver's startsNow) doesn't see them, so a
  press's start that a hold should move is judged on unheld time and then
  stepped; I had to check by hand that no press of the 94 fights started
  inside a hold.
- **Cause:** TimelineScenario has no field for an externally timed clock
  hold; only the log replay's steps (ReplayStep `pause`, world holds) know
  them, and those aren't the simulation's path.
- **Suggestion:** a TimelineScenario `clockHolds` field ({frame, frames,
  clocks: "all" | "world"}) that advance.ts applies when a state's advance
  crosses its frame, so earliestStart sees it; the unaided run passes the
  log's holds there and drops stepTo; a STATE_KEY rule is unneeded
  (scenario, not state), but identity, smoke and team-ab must show no
  example moves (no scenario sets it).
- **Files:** packages/engine/src/timeline/state.ts, packages/engine/src/timeline/advance.ts,
  packages/engine/src/timeline/clock.ts, packages/logs/src/unaided.ts
- **Weight:** 3
- **Why it helps:** a simulation under the log's pauses (or a stage's scripted
  stop) becomes the engine's own, not a view's loop; risk: an advance hot path
  check, so it needs `rule-runs.ts --zero` and a bench.

## 3. The press-order probes don't split by the pressing skill

- **What happened:** Typhoeus's −44.7% unaided was her floating combo
  (combo_skillfloating) dropped by the combo queue while her ground combo
  wasn't. `gates`' order lines and scripts/probes/timing/combo-order.ts class
  each press with an older icon up and split each class by the older icon's
  operator, never by the pressing operator's skill, so the "20 of 36 floating
  combos dropped, 13 of 36 with an older icon up" counts took several jq
  passes over `unaided --json` and `replay --windows --json`, and I miscounted
  once before writing them into open-problems.
- **Cause:** both read GateRow.icons by operator; GateRow has the press's
  skill but no printer groups by it.
- **Suggestion:** `combo-order.ts --by skill` (and `gates --by skill` on the
  order lines): each class split by the pressing skill id, from the same kept
  gate rows, no replay. `zmdlogs which "presses with an older icon up by
  skill"` names combo-order.ts and gates and neither offers it (asked).
- **Files:** scripts/probes/timing/combo-order.ts, packages/logs/src/gatesview.ts,
  packages/cli/src/commands/zmdlogs/gates.ts
- **Why it helps:** an operator with two combo skills (Typhoeus, Rossi's
  combo 3, Zhuang Fangyi's Empyrean) is read per skill in seconds.

## 4. The real cause sat in another agent's file, unnamed in either brief

- **What happened:** the round was split by files; mine named unaided.ts,
  the hold views and the replay family "may touch with a note". The
  Typhoeus mechanism (a controlled operator's own combo pressed beside the
  icon queue) lives in timing.ts `windowsAhead`, agent C's, and no brief
  said who owned it, so the fix that moves −44.7% → −31.8% went back as a
  held-back tried diff and is still unmeasured on the logs' check.
- **Cause:** a question-first lead ("why is this simulation short") has its
  causes in engine order rules as often as in views; `lead-files.ts` names
  files earlier commits for a lead touched, and an unaided lead had no
  earlier commits naming timing.ts.
- **Suggestion:** for a lead about the unaided simulation, the brief lists
  engine timing.ts `windowsAhead`, gatesFrom and `attackInputSkill` as "may
  touch with a note" for that agent, or names their owner; add those three
  to docs/lead-families.json `kinds` under "combo order" / "the press a
  simulation takes", so `lead-files.ts unaided` prints them.
- **Files:** docs/lead-families.json, scripts/lead-files.ts
- **Why it helps:** a provable fix lands in the round that found it instead of
  waiting a round as a tried diff.

## 5. lead-status with words drowns the answer

- **What happened:** `node scripts/lead-status.ts 2ca3 Typhoeus hold` printed
  about 154 KB: every test and doc line citing "hold". It also didn't put
  first what answered the lead: docs/open-problems.md already had 2ca3's
  pause (round 29) and "The buff clock"'s ruling out of per-ultimate stop
  constants, which I found only later by grep.
- **Cause:** words are matched one by one (OR), each with every citing line;
  no ranking by how many words a section shares, no cap.
- **Suggestion:** with several words, rank open-problems sections and journal
  entries by the words they share (all first), print at most 20 lines per
  kind with a count of the rest, and a `--all` for the full list.
- **Files:** scripts/lead-status.ts
- **Why it helps:** the existing diagnosis is read before a session spends an
  hour rediscovering it.

## 6. No wait for a background view without a done line

- **What happened:** a `zmdlogs unaided --all --holds none,pauses,hidden` run
  in the background (it takes the lock) had no EFSIM-DONE line, so after a
  context summary `runstate.ts wait` had nothing to wait on; I wrote
  scratch/waitfor.ts (poll a file for a text).
- **Cause:** zmdlogs views end without `EFSIM-DONE`; runstate's wait reads
  only that line or a recorded run's process.
- **Suggestion:** a zmdlogs view that takes the lock (viewlock.ts) prints
  `EFSIM-DONE zmdlogs-<view> pass|fail` on stderr at its end, as with-lock
  does.
- **Files:** packages/cli/src/commands/zmdlogs/viewlock.ts, packages/cli/src/commands/zmdlogs.ts
- **Why it helps:** the documented waiting rule covers every locked job.

## What worked well

- `zmdlogs worldtime --holds --without <op>`, `clocks --fit` and `holds
  --dropped` ruled out the ultimate stops and the hold placement in minutes.
- The unaided view's `--hits` per-hit comparison and `--json` made the
  floating-combo drop visible once I looked per skill.
- `tried.ts new` kept the held-back timing.ts change measurable for the lead.
- premerge's reuse after the container restart re-ran only the killed suite.

## Outcome (round 68)

- 1 (A fixture's clock holds have no single source): done (80fe592, ede5e87): agent A: one source of a fixture's clock holds, replaysteps.ts logClockHolds, its scan listed among a log source's checks in tests/engine-assumptions.test.ts. Its registry entry as a `// scans:` header is left, in docs/friction/2026-12-09-round-68-unaided.md.
- 2 (A simulation can't carry world holds in its scenario): done (49370a0, 3b2694b): agent B: TimelineScenario.clockHolds, a simulation's world holds; agent A: the unaided run's stepTo takes the log's clock holds as the scenario's clockHolds.
- 3 (The press-order probes don't split by the pressing skill): done (6d2bbc8): agent B: press order by the pressing skill, `gates --by skill` and `combo-order.ts --by skill`.
- 4 (The real cause sat in another agent's file, unnamed in either brief): done (03e706f): agent E: docs/lead-families.json `kinds` name the unaided simulation's press-order homes, so `lead-files` puts them in a brief.
- 5 (lead-status with words drowns the answer): done (a6fa484): agent E: lead-status ranks sections and journal entries by the leads they share and caps each list (`--all` whole).
- 6 (No wait for a background view without a done line): done (306cac8, 1e1696a): agent C: a locked zmdlogs view ends with `EFSIM-DONE zmdlogs-<view> pass|fail` on stderr, and the docs say so.
