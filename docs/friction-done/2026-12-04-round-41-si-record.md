# Round 41: Si's record (2026-12-04)

Task: round 41's Si's record agent. e82d's −8.7% (Si's combo final at 9.12 s), every other Si recorded burst for one
rule, and the combo's "operators' excess" hold split by the delayed cast's kind. Branch of worktree
agent-acca4dd28c623b8ad, base d8505f7.

## 1. No view lists every recorded burst over many fixtures

- **What happened:** the brief asked for every Si recorded burst over the development logs. `zmdlogs record` takes
  one fixture and prints prose. I wrote scratch/si-bursts.ts on engineReport's `totals.recordedValues`. It took the
  test lock and waited 55 min. It matched each burst's logged hit by operator and ms only, so at 458b's 131.44 s it
  took a combo slash of 3,368 for the burst of 70,324 and printed a false +2016%. Then I ran `zmdlogs record` per
  fixture in a shell loop (36 fixtures, about 15 min) and parsed its first line with sed. The log's own record,
  the replay's landing time and the counted value each sit in a different line shape.
- **Cause:** record.ts has a per-fixture text view only. The burst's logged hit, the log's record and the replay's
  landing are computed there and nowhere a script can reach as rows. `zmdlogs which` names no such view (it offers
  `bursts`, which is Arts Bursts).
- **Suggestion:** `zmdlogs record <fixture…|--all> --summary` (and `--json`), one row per recorded burst: fixture,
  logged ms and value, the log's record (window, gap, value), the replay's landing (ms, value), totals' counted
  value, and dt = replay − logged. The same rows exported as `recordRows(data, fixture)` for a script.
  `--all` takes the view lock as the other replaying views do.
- **Files:** packages/cli/src/commands/zmdlogs/record.ts, packages/logs/src/recordedburst.ts (or the module record.ts
  reads), docs/design/data.md's question table.
- **Why it helps:** "is the record rule right everywhere" becomes one command. My survey took about an hour and a
  half of waits and parsing, and it had one wrong row that I had to chase. Cost: a view and a test.

## 2. Three locked jobs of one worktree waited about 55 min each behind one probe

- **What happened:** with-lock `--kind single` (the scratch survey), a measure (side lane) and a second single job
  (an ultimate-event sweep) queued behind another worktree's `node scripts/probes/order/flip-batches.ts --workers 3`.
  That job held the main lane for 45 min against its ~25 min estimate. The singles waited 55 and 60 min, and the
  measure waited 45 min. `--status` said "starts in ~1 min" for over 20 minutes while the probe ran over its
  estimate.
- **Cause:** a probe wrapped as a plain `job` holds the main lane exclusively, whatever its worker count. The wait
  estimate trusts the holder's estimate after the holder has passed it.
- **Suggestion:** (a) with-lock gets `--workers <n>`, and a job declaring it counts as n singles, so singles fill
  the rest of the machine beside it. (b) Once a holder passes its estimate, `--status` says "overdue by m min"
  instead of "starts in ~1 min", so an agent can decide to stop and requeue with `--logs` or a narrower set.
- **Files:** scripts/with-lock.ts, scripts/testlock.ts (or the lock module it uses), docs/design/tests.md "limits".
- **Why it helps:** most of this round's wall time was queue time for jobs a few minutes long. Risk: oversubscribing
  the CPU if a declared worker count is wrong.

## 3. The placement's own-stop rule and the timeline's disagree, and a fix on one side moves the other

- **What happened:** dbae's Xaihi Amp is 1.32 s late. Reading her ultimate at its stop's end (ultimateevent.ts
  ultimateEventRead) was right by the logged hits. But heldStart then walked Liino's stop back through Xaihi's
  (5.70–8.27 → 4.27–6.83 s). The Amp then landed on a touch the log shows without it, so dbae went from −3.0% to
  +2.7%. The same in-turn and heldStart reading puts e82d's Si ultimate at 3.53 s against about 4.1 s. Two measures
  (one waited 45 min) to learn that the read was right and the neighbour moved.
- **Cause:** the timeline runs a stop on its caster's clock, which another's covering stop doesn't hold (clock.ts
  slowDown). The placement's heldStart and inTurnStart walk a start back through every other stop. Two rules for
  one fact live in two files.
- **Suggestion:** one function, "which stops hold this cast's start", in clock.ts or a placement helper, read by both
  heldStart / inTurnStart and slowDown. Plus a test pinning dbae's Liino stop at 5.70–8.27 s and fc63 / 1d91's in-turn
  cases, so a change to either side shows on both.
- **Files:** packages/logs/src/logcasts.ts (heldStart, inTurnStart), packages/engine/src/timeline/clock.ts
  (slowDown), tests/placement-cases.test.ts.
- **Why it helps:** a placement fix for one ultimate stops costing a full measure to discover that a neighbour moved.
  The tried diff docs/tried/2026-12-04-ultimate-event-press-over-hit.diff is the case to re-run.

## What worked well

- `zmdlogs record` itself: the log's own record beside each logged burst settled the record rule in one pass, and
  its hit-by-hit window showed 8056's missing combo final at once.
- `measure --logs a,b,c` running outside the lock gave a second answer in 10 minutes while the queue was an hour.
- `tried.ts new --commits` with a WIP commit kept a dropped change without touching the tree.

## Outcome (round 42)

- 1 (No view lists every recorded burst over many fixtures): done (a87bf63, 0fd3776): `efsim zmdlogs record
  <fixture…|--all> --summary` (`--json`: a row each; recordview.ts recordRows / recordSummaryLines), one replay per
  fight, fights without a recording kit skipped; development logs only (selectedFiles), a hold-out never printed;
  docs/design/data.md's question table.
- 2 (Three locked jobs of one worktree waited about 55 min each behind one probe): done (6309a9c): `with-lock
  --workers <n>` queues a job of n threads as a single job taking n of the single slots (testlock.ts weightOf,
  singlesToEnd); a holder past its expected time reads "overdue by m min" in `--status` and the heartbeat, and each
  ticket waiting for it says its estimate is a floor; docs/design/tests.md's lock section.
- 3 (The placement's own-stop rule and the timeline's disagree, and a fix on one side moves the other): done but the
  unification (7c7abd4): agent B: heldStart's doc names the disagreement, clock.ts slowDown's ownStop points to it,
  heldStart takes an optional `own` (the timeline's answer, passed by no caller) and tests/placement-cases.test.ts
  "the own-stop rule" pins both answers (dbae, e82d, fc63, 1d91). Passing `own` moves verdicts: carried to the
  accuracy list of docs/friction/2026-12-04-backlog-after-round-42.md ("The own-stop rule, one answer for the
  placement and the timeline").
