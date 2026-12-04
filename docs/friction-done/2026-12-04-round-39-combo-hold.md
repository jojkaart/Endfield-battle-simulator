# Round 39 combo hold: Si's hold, Liino's beats behind Typhoeus (2026-12-04)

Task: round 39's combo-hold agent, base 4283614. Lead 1: whether Si's combo holds the world longer than the
ComboSkill curve (round 38's held-back batch rule, docs/tried/2026-12-03-si-batched-combo-starts.diff). Lead 2:
whether a clock or trigger rule makes Liino's replay-only beats behind Typhoeus. Branch: the worktree
agent-ab0c77b74b337a1fe.

## 1. A plain measure and a hits measure don't share answers, so the base and the plain tree were measured twice

- **What happened:** the lead had measured the base (`npm run measure -- --at 4283614`) so that every agent's first
  measure would read it from the answer cache. My first measure was `--base 4283614 --explain-worse`. It still
  replayed the base: "base 4283614: 129 logs in 344 s (29 answer(s) so far from the answer cache)". The 29 were the
  hold-outs; the development logs were replayed again. The next run was `--base 4283614 --variant
  combo-operator-hold=6f …`, without --hits. It replayed the plain tree in full, though its code was the code the
  first run had just measured. Both runs sat in the queue beside the other agents' jobs, so each cost about 45 minutes
  of wall time.
- **Cause:** scripts/answer-cache.ts keys an answer by code, fixture, readings and job. A `--hits` /
  `--explain-worse` job is a different job from a plain one, even though its answer contains the plain answer.
- **Suggestion:** let a lookup for a plain job accept a hits job's answer (the hits job's record is a superset), and
  let a hits job reuse a plain answer for its verdicts, computing only the per-hit part. Also say in measure's
  queue line how many answers the cache will supply ("base: 29 of 129 from the cache"), so an agent can drop
  `--explain-worse` from a first look when the cache can't serve it.
- **Files:** scripts/answer-cache.ts, scripts/measure.ts, scripts/measure-worker.ts, tests/answer-cache.test.ts.
- **Why it helps:** the lead's base measure would then serve every agent's first measure, whichever flags it uses,
  and a variant run straight after a hits run wouldn't replay its plain tree. Risk: the answer format needs care
  (ANSWER_FORMAT).

## 2. tried.ts can't refresh a diff whose hunks conflict, nor replace a diff's body under its name

- **What happened:** `node scripts/tried.ts refresh docs/tried/2026-12-03-si-batched-combo-starts.diff` stopped with
  "hunks that don't merge: refresh them by hand (packages/logs/src/logcasts.ts, tests/stops-source.test.ts)". Round
  36 had renamed `others` to `heldOthers` on the line the diff changes, and the test's `why` text had grown. I
  re-applied the diff by hand (an edits file), committed it, measured it, and dropped it again. Writing the refreshed
  diff back under its old name (several docs cite the name) then needed a scratch script to join the old header to
  `git diff 4283614 <commit>`. `tried.ts new` refuses an existing name, and CLAUDE.md forbids `git diff >` over one.
- **Cause:** refresh only applies the old diff with `git apply -3`. Nothing writes a hand-merged version back under
  the same header and name.
- **Suggestion:** `node scripts/tried.ts refresh <diff> --commits <base>..<ref>`, which takes the diff from `git diff
  <base> <ref> -- <the diff's own paths>`, keeps the header, sets its Base line to `<base>` and writes it back. When
  refresh fails, print that command as the way out ("re-apply by hand, commit, then …").
- **Files:** scripts/tried.ts, tests/tried.test.ts.
- **Why it helps:** a held-back rule is refreshed and re-measured every round or two (this one twice). A safe way to
  keep its name and header saves a scratch script and the risk of losing the header.

## 3. `zmdlogs casts` refuses `--assume`, though the placement reads combo-operator-hold

- **What happened:** to see where db87's Laevatain press would be placed under combo-operator-hold `6f`, I ran
  `zmdlogs casts db87 --from 40.5 --to 42.2 --assume combo-operator-hold=6f`. It refused: "zmdlogs casts doesn't
  replay the kits, so --assume changes nothing there". Since round 36, though, the placement reads that reading
  (logcasts.ts placeWith: `operatorHeldStops(others, readingOf(assume, "combo-operator-hold"), …)`). I read the cast's
  start indirectly from `hits --assume`.
- **Cause:** the view's assume-or-refuse rule asks whether a view replays the kits. It doesn't ask whether the
  placement reads the reading. The registry already records that: combo-operator-hold's `checkReaders` names
  "logcasts.ts placeWith".
- **Suggestion:** let casts (and any placement view: stops, holds' placement part) take `--assume` for the readings
  whose `checkReaders` include a placement function. Refuse only the others, naming the readings it does take.
- **Files:** packages/cli/src/commands/zmdlogs.ts (the REPLAYING / NOT_REPLAYING lists and the refusal at its run)
  and the casts view's placement call (its assume passed on), packages/engine/src/assumptions.ts (checkReaders, read only).
- **Why it helps:** a hold or curve reading's first question is "where do the casts go". The view that answers it
  directly is the one that refuses.

## 4. `clocks --fit` ignores `--by operator`

- **What happened:** the question was whether Si's combo holds the world longer than other combos. `zmdlogs clocks
  --all --by operator --fit` printed only the per-kind fits, with no per-operator split. I re-ran with `--json`
  (another `--all` replay under the lock) and wrote scratch/clocks-by-op.ts. In the end
  scripts/probes/combo-hold/edges.ts, which I extended with `--by-op`, answered it better: Si 232 ms against
  Camille's 191 and Arcane's 210.
- **Cause:** clocksview.ts clockFits groups by clock kind and holder kind only. `--by` applies to the table mode.
- **Suggestion:** with `--fit --by operator`, fit per combo operator, using rows held only by that operator's combos:
  per combo, rms and n. Or refuse the pair with a line naming edges.ts `--by-op`.
- **Files:** packages/logs/src/clocksview.ts (or the module that holds clockFits), its test.
- **Why it helps:** "is this operator's hold its own" comes up for every combo lead (Si's here, Ardelia's and
  Perlica's next). Either the answer or a refusal saves a second `--all` replay.

## What worked well

- `measure --explain-worse`: one run gave each worse log's cause (db87's moved landing, the Corrosion steps of 6a02,
  c7dd and 802e) with no cli-ab run per log.
- `zmdlogs hits <fixture> --against <id>=<r>` showed in seconds what a reading moves in one log: b7b3's Si Amp, 2de9's
  Zhuang Fangyi stack.
- The `totals --all --json` rows: once written, the Liino questions were scripts over one file.
- `node scripts/bash-guard.ts --check` confirmed that a foreground until-loop is allowed, which made waiting for a
  job simple.

## Outcome (round 40)

- 1 (A plain measure and a hits measure don't share answers, so the base and the plain tree were measured twice): done (487b393): agent A. measure sends plain jobs first and measures the moved development logs' hit rows in a second pass (hitsPass), so a base or plain tree measured without `--hits` comes from the answer cache; keptMeasure looks up hits jobs for the moved logs only, and a queued run prints how many plain entries the cache holds (cacheCoverageLine).
- 2 (tried.ts can't refresh a diff whose hunks conflict, nor replace a diff's body under its name): done (7f458e6): agent A. `tried.ts refresh <diff> --commits <base>..<ref>` writes a hand-merged change back under the diff's name with its Base rebased; the conflict message names it. The quoted diff's conflict no longer reproduced (round 39 refreshed it by hand).
- 3 (`zmdlogs casts` refuses `--assume`, though the placement reads combo-operator-hold): done (189b9b7, 22a0daa): agent B. `casts --assume` traces the placement's readings (traceReadings) and refuses a reading it never read, naming those it did.
- 4 (`clocks --fit` ignores `--by operator`): done (98304ea): agent B. The fit lines per combo operator.
