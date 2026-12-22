# Round 74 A: the teammate model (2026-12-20)

Task: accuracy round 74, agent A (base 63499072, branch worktree-agent-a5f0f8666326c561d): fix the known model
error "Laevatain's teammate chain doubled after her ultimate takes control", then split the teammates' remaining
−6.0% damage in the unaided simulation into step count, the steps' value and the forced run's free time.

## 1. The census rows can't answer one operator again: two more locked replays

- **What happened:** after the whole teammate census (`node scripts/probes/unaided/modifier-census.ts --teammates
  --rows scratch/tcensus.jsonl`, about 30 min in the lock's queue and 3 min of run), the decomposition named
  Tangtang (−20% a hit) and Last Rite (−27%) as the outliers. `--from scratch/tcensus.jsonl --operator Tangtang`
  doesn't select: "--operator with --from: the rows file's own selection is printed". So each operator was a
  locked replay of its 10 fights again (`--operator Tangtang …`, `--operator "Last Rite" …`), about 15 min of
  queue each, for a question the whole run had already computed.
- **Cause:** a CensusFight keeps per key `byHitter`, but its `matched` / `unmatchedCheck` / `unmatchedUnaided`
  totals are per fight only, so a hitter's matched gap (the −12.2% that told Tangtang's story) can't be rebuilt
  from the rows.
- **Suggestion:** censusFight keeps the matched and unmatched totals per hitting operator too (`byHitter: { [op]:
  { matched: {n, check, unaided}, unmatchedCheck: {n, check}, unmatchedUnaided: {n, unaided} } }`), and `--from …
  --operator <op>` prints the tables from those (the keys' `byHitter[op]` for the key lines). A rows file written
  before it says "rows predate per-operator totals: replay with --operator".
- **Files:** scripts/probes/unaided/modifier-census.ts
- **Why it helps:** every census question narrower than the run (an operator, the teammates' hits of one) answers
  in seconds from the rows; the lock's queue was this round's largest cost (3 queued runs of 15–30 min waiting).

## 2. The teammate-steps rows hold the answers, but each question took a scratch script

- **What happened:** to split the forced run's −5.8% I wrote six scratch scripts over
  `teammate-steps.ts --rows` (scratch/ts-split.ts, ts-decomp.ts, ts-cut.ts, ts-pace.ts, ts-runs.ts, ts-fights.ts,
  ts-op-len.ts): the count / mix / hits-a-step / value-a-hit decomposition, the hitless steps, the chain's
  step-to-step pace against the log's, runs per minute and the full-chain share, each operator's error fight by
  fight, and an operator's steps by free-stretch length. Only the first two went into a probe
  (scripts/probes/teammates/step-value.ts); `zmdlogs which "a teammate's chain pace step to step against the log"`
  finds none of the others.
- **Cause:** teammate-steps.ts prints aggregate tables (by operator, stretch length, what came before, reach) but
  nothing per skill pair or per fight, though `--rows` keeps every step's frame, skill, hits and damage.
- **Suggestion:** fold them into step-value.ts (it already reads the rows): `--pace` (per operator and step pair,
  the median start-to-start frames, log and model), `--runs` (runs a free minute, steps a run, full-chain share),
  `--consistency` (per operator, the fights with ≥6 steps where the model is over / under the log by 10%), and
  `--operator <op> --by-length` (that operator's steps by stretch length; tallyTeammates already does the
  tallying). Each prints from the rows, no replay.
- **Files:** scripts/probes/teammates/step-value.ts, scripts/probes/README.md
- **Weight:** 2
- **Why it helps:** the next teammate round (the "which stretches does a teammate attack in" question is open)
  starts from these tables in seconds instead of rewriting the scripts; scratch/ goes with the worktree.

## 3. The guard refuses a `--kept-from` view once stderr is redirected

- **What happened:** `npm run -s efsim -- zmdlogs unaided --all --kept-from 63499072 --json 2>/dev/null >
  scratch/unaided-base.jsonl` was refused as "a foreground zmdlogs unaided that takes the test lock", while the
  same command without `2>/dev/null` (and without `--json` too) passes and runs in seconds (nothing replayed:
  "103 of 103 logs; nothing replayed"). I ran it in the background instead, a wasted round trip. Reproduced:
  `node scripts/bash-guard.ts --check '<the command with 2>/dev/null>'` refuses, the one without passes.
- **Cause:** bash-guard.ts's view-lock judgement (its call of viewlock.ts viewLockKind for `--kept-from`'s `left`
  logs) apparently reads the redirection `2>/dev/null` as part of the view's arguments, so the kept-records
  exemption isn't reached. CLAUDE.md itself recommends `2>/dev/null` for `--json` output.
- **Suggestion:** strip redirections (`2>…`, `>…`, `2>&1`) from the argument list before the view-lock judgement,
  and a tests/viewlock.test.ts case pinning both forms (the kept-from view with and without `2>/dev/null`) as allowed.
- **Files:** scripts/bash-guard.ts, tests/viewlock.test.ts
- **Why it helps:** the form CLAUDE.md recommends for `--json` stops costing a background run.

## 4. The forced run's step counts mix steps the log can't show

- **What happened:** teammate-steps.ts reported the model at +0.4% steps against the log, which read as "the count
  is right". 287 of the model's 8121 steps land nothing: started a median 6 frames before the operator's own press
  at its logged frame and cut by it. A log only has steps with hits, so the landed comparison is −3.2%, and the
  per-skill hits a step (Tangtang's attack5 0.71 against 1.00) looked like a value error until I counted them.
- **Cause:** teammateSide counts every cast marked teammate in the model and only steps with logged hits in the
  log: the two sides' `steps` aren't the same quantity.
- **Suggestion:** TeammateSide gets `landedSteps` (steps with at least one hit), and the probe's tables print the
  model's landed steps beside its steps (`model 8121 (7834 landed)`), the share against the log's from the landed
  ones.
- **Files:** packages/logs/src/teammatesteps.ts, scripts/probes/teammates/teammate-steps.ts, tests/teammate-steps.test.ts
- **Why it helps:** a teammate-model change judged on the step share (as round 67's fit was) compares like with
  like; the cut steps become a number of their own instead of hiding in "value a step".

## What worked well

- KNOWN_DOUBLED and the known-model-errors entry named the cause, the fix and the files: the fix took minutes, and
  the test pointed at the exact state ("press 9 after chr_0016_laevat ×2").
- `measure --base … --unaided --with-team-ab …` gave the scoreboard, the unaided comparison and team-ab in one
  ticket, from the answer cache for the base.
- teammate-steps.ts `--rows` plus `--from`: every later table from the same run without a replay.
- `with-lock --set <file>:<CONST>=<value>` ran a constant's variant without editing the tree, and `tried.ts new
  --set` kept it as a diff.

## Outcome (round 84)

- 1 (The census rows can't answer one operator again: two more locked replays): done (e29d5d12): agent D: the census rows keep totals and each key's numbers per hitting operator, and `modifier-census.ts --from <rows> --operator <op>` prints that operator's census; a test holds it to a replay with `--operator`.
- 2 (The teammate-steps rows hold the answers, but each question took a scratch script): done (fcd181b9): agent D: step-value.ts `--pace`, `--runs`, `--consistency`, `--by-length` and `--operator`, from the rows, nothing replayed.
- 3 (The guard refuses a `--kept-from` view once stderr is redirected): done (3bb7a5c9): agent A: bash-guard.ts zmdlogsView leaves a redirection out wherever it stands; tests/viewlock.test.ts pins the forms.
- 4 (The forced run's step counts mix steps the log can't show): done (b1aa57c4): agent D: TeammateSide.landedSteps, the model's share taken from the steps that land a hit; `zmdlogs unaided`'s teammate lines too.
