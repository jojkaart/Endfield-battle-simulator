# The log views and kit checks (2026-12-08)

Task: friction round 62 agent C (branch `worktree-agent-aa1f7257577a17926`, base 75a0885). Eight points, all
behaviour-preserving:

- `totals --all --by event --match`;
- `followups --json`;
- clock `--by-damage`'s casts at the brackets;
- the fixture's field names in `zmdlogs fixture --help`;
- a "kit k" column in `hits --layers`;
- the views printing a combo window's opener event;
- choices.ts chooseDecisions, printed by `efsim kit` and lint:changed;
- kits.ts's stale-dataOverride message.

## 1. lint:changed hides a failure among its later steps and ends with no verdict

- **What happened:** my test file had `no-regex-spaces` (two spaces in a regex literal).
  - `npm run -s lint:changed 2>&1 | tail -15` showed only the last steps: two passing vitest runs and the line
    "lint:changed: a faked record's home changed: npx tsc --noEmit (about 15 s)". Nothing in that tail said that
    anything failed.
  - The ESLint error was line 4 of the output. Every later step ran after it anyway.
  - I noticed only because scratch/lint-changed.json was older than the run. I reran with the output in a file
    and an `echo exit $?`, which showed exit 1.
  - Had I committed straight away, the commit guard would have refused, but it doesn't say which step failed.
    A passing run ends on the same tsc line, so the tail of a pass and the tail of a fail look the same.
- **Cause:** scripts/lint-changed.ts sets `process.exitCode` from its steps but prints no closing summary.
  ESLint's report comes first, followed by up to a dozen test and typecheck steps.
- **Suggestion:** lint:changed ends with one line per failed step and a verdict line:
  - for example `lint:changed: FAIL: eslint (1 error: tests/onesided.test.ts:155 no-regex-spaces)`;
  - then `EFSIM-DONE lint-changed pass|fail`, the same shape as the other jobs, so a tail, a Monitor or the
    commit guard's refusal can quote it.
- **Files:** scripts/lint-changed.ts, tests/lint-changed.test.ts, tests/done-line.test.ts (if it lists the jobs).
- **Why it helps:** every agent runs lint:changed before every commit, often through `| tail` to keep the context
  small. A last line that says pass or fail removes one rerun per failure and one way to misread a failure as a
  pass.

## 2. `totals --all --by event` can't give the matched hits' damage error without a replay per fight

- **What happened:** the point asked for an operator's hits by event and class over every fight. To avoid one
  replay per fight (about 8–66 s each), I built it from two inputs:
  - the cached one-sided rows (the shares cache, FightTotals.oneSided);
  - each fixture's logged hits.

  These inputs give, per event, the matched count, the logged damage, and the replay-only and log-only damage.
  They don't give the matched hits' counted − logged error, which the one-fight `totals --by event` prints.
  That error is the half of an operator's error that her kit's values carry, so the view answers "what is
  one-sided" but not "which of her hits is off".
- **Cause:** the shares cache keeps only one-sided rows and shares. Each fight's matched parts (enginecheck.ts
  TotalPart: operator, logged event, counted, logged) exist only inside a check. CLAUDE.md says "scripts/measure.ts
  records every log's parts" (`totals --parts` refuses `--all` and points there), but no view reads those kept
  parts across fights. `zmdlogs which` names scripts/probes/bias/operator-bias.ts, which splits by skill kind, not
  by logged event.
- **Suggestion:** for a fight whose code and readings have kept answers, `totals --all --by event` reads the matched
  parts from measure's kept records (scripts/measured-records.ts, as `resources` and `gates` do with
  `--kept-from`). It adds per row:
  - "matched counted − logged ±x%";
  - a `matchedError` field in `--json`.

  A fight without kept records prints the row as today, with the count of such fights.
- **Files:** packages/logs/src/onesided.ts (oneSidedByEvent takes optional parts), packages/logs/src/reports.ts
  (totalsAllReport's byEvent branch), scripts/measured-records.ts / packages/logs measuredrecords.ts (reading a
  log's parts), tests/onesided.test.ts.
- **Weight:** 2
- **Why it helps:** a kit question ("are Arcane's lasers too high on the hits they match?") is then one command over
  every log after a measure, where today it is a probe or a per-fight loop.

## 3. A main merge that said "Already up to date" was not the round's one merge

- **What happened:**
  1. I ran `git merge --no-stat main` (up to date: main hadn't moved since the base), then snapshots:update.
  2. I ran premerge, which failed in its first second for a missing journal entry.
  3. By then main had moved 15 commits (agent B's merge). I wrote the entry, merged again, and ran
     snapshots:update again.

  The second snapshots run was quick (its inputs were kept), but the premerge had already sat in the queue behind
  snapshots:update for nothing.
- **Cause:** two of premerge's refusals only show up when premerge runs:
  - the branch changes code but adds no journal entry, a check that takes a second;
  - the branch is behind main, which the setup-worktree line in premerge's output says.

  They come after the agent has already spent a snapshots:update on them.
- **Suggestion:** a `node scripts/premerge.ts --preflight` (or the start of snapshots:update) runs the free checks
  before queueing: the journal entry, behind main, the for-the-lead files that no longer apply (edit.ts
  --dry-run). It prints each as a refusal to fix first.
- **Files:** scripts/premerge.ts, scripts/snapshots.ts, tests/premerge.test.ts.
- **Why it helps:** the round's final sequence (merge main, snapshots, premerge) is the most expensive part of every
  agent's run. A refusal that costs nothing should come before the parts that queue.

## 4. A view that needs a kit window over many fights replays each fight in full

- **What happened:** the "kit k" column in `hits --layers` counts the replay's kit windows (BuffReplay.kitWindows)
  at each logged hit.
  - The listing rows came from the hits-record cache.
  - The kit windows did not, so the view runs `logBuffReplay` for every listing-read fight it covers: about a
    minute each on a large log.
  - `clock --kit-buff --by-damage` and `kit-lanes` pay the same cost for the same record.
- **Cause:** the hits-record cache keeps per-hit facts but no kit-buff windows. A view that compares a kit buff with
  the log replays every fight it covers.
- **Suggestion:** measure's kept records (or the hits-record cache) keep each fight's kit-buff windows for the kit
  buffs with a `gameBuff`, start and end frames per layer. `hits --layers`, `clock --by-damage` and `kit-lanes`
  read them when kept, as `resources` does.
- **Files:** packages/logs/src/hitexport.ts, packages/logs/src/reports.ts, packages/logs/src/damageclock.ts,
  scripts/measure-jobs/ (the record's job), packages/logs answercache.ts (its format).
- **Weight:** 3
- **Why it helps:** the kit-buff views are the first step of every "is this buff's clock right" lead (CLAUDE.md's
  `clock --kit-buff … --by-damage` rule). After a measure they would take seconds over `--all` instead of a
  locked background run.

## 5. What a choose decides depends on the build, but `efsim kit` has none

- **What happened:** I first printed Liino's stance_song tick choose as `rolls`. reachChoices decides a tick's
  option from the listing of the game buff that a healer's heals give, and that heal trigger lives in her
  weapon's kit (wpn_lance_0014, wpn_sword_0023), not in hers. effectiveKit merges the worn equipment, but `efsim
  kit <operator>` has no build to merge.
- **Cause:** choices.ts reads the effective kit while the kit view reads the operator's own. Nothing tells a reader
  of choices.ts that equipment can change the answer.
- **Suggestion:** `kit --chooses` now tries each equipment kit and names the ones that make a rolling choose
  log-decided, so the view is right. What's left is a sentence on reachSetup's and chooseDecisions' doc comments:
  "pass the effective kit (effectiveKit: the worn equipment's triggers merged); an operator's own kit can say
  `rolls` where a build's weapon makes the log decide". It saves the next reader the same detour.
- **Files:** packages/logs/src/choices.ts (comments only).

## What worked well

- `node scripts/identity.ts --base <ref>`: two runs, "Everything hashed is the same", which made "behaviour-
  preserving" a fact for points that touched replayrun.ts and choices.ts.
- scripts/edit.ts `<<<<<<< end` blocks: the bash guard's heredoc refusal pointed straight at them for appending a
  test describe.
- `satisfies Fields<LogFixture>` for FIXTURE_FIELDS: the field list in `--help` can't go stale without a type
  error.
- The summary-continued context picked up cleanly, because each point was committed before the next. The context
  was summarized after the seventh point.
- `zmdlogs which` found operator-bias.ts for point 2's question in one call.

## Outcome (round 64)

- 1 (lint:changed hides a failure among its later steps and ends with no verdict): done (43da578): agent B: lint:changed ends with a line per failed step and `EFSIM-DONE lint-changed pass|fail`
- 2 (`totals --all --by event` can't give the matched hits' damage error without a replay per fight): done (3a236ae): agent C: `totals --all --by event` gives the matched hits' counted − logged error from measure's kept `matched` records
- 3 (A main merge that said "Already up to date" was not the round's one merge): done (2dd7dae): agent B: premerge and snapshots:update say when main moved; `--stop-if-main-moved`; `premerge --preflight`
- 4 (A view that needs a kit window over many fights replays each fight in full): done (3c07cea, ee16727) but the damage side of `clock --kit-buff --by-damage` and `kit-lanes` (carried: 2026-12-08-backlog-after-round-64.md point 2): agent C: measure keeps the replay's kit-buff windows (`kitWindows`); `hits --layers`' kit column reads them (`--kept-from`, `--fresh`)
- 5 (What a choose decides depends on the build, but `efsim kit` has none): done (f7ef6c5): agent C: choices.ts reachSetup and chooseDecisions say to pass the effective kit
