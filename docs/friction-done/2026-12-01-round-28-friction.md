# Improvement round 28 itself (2026-12-01)

Task: improvement round 28 over four open friction reports and round 27's backlog, every file free, no network;
branch of the worktree agent-aab2a0cabaaf6eddc on main at 36e4782.

## 1. The lock's history attributes a wait to what was ahead at arrival only

- **What happened:** `with-lock --history 24` said the waits were spent behind "tests:snapshots 195 min,
  premerge:vitest 180 min, short:measure.ts variants 159 min …", which mixes waiter kinds. To see which mechanism cost
  most I wrote scratch/lockwaits.ts splitting each wait by waiter kind and holder kind (short behind short 559 min,
  short behind tests 128, behind premerge 45). Even that understates the premerge cost: a short job stuck behind
  premerge steps that started after it arrived records only the shorts queued with it (Past.ahead is waitingFor at
  arrival), so the cause the hover report described (premerge steps retaking the lock) shows as short-behind-short.
- **Cause:** Past keeps the keys ahead when the ticket arrived, not the tickets that actually ran while it waited.
- **Suggestion:** record in Past the job keys that held the lock during the wait (each claim seen by poll while
  waiting, with its minutes), and give `--history` a `--by-kind` table (waiter kind × holder kind); the split I made
  by hand is then one flag.
- **Files:** scripts/testlock.ts (Waiter.poll, Past, historyReport), scripts/with-lock.ts.
- **Why it helps:** the next lock round measures the effect of round 28's change (short jobs between premerge steps,
  quick ones first) instead of guessing it; the cost is a few keys per history line.

## 2. A false failure's timing can't be reconstructed

- **What happened:** the hover report's point 5 said smoke failed because snapshots:update rewrote tests/snapshots/,
  but smoke runs in its own scratch/at/ worktree and the lock never lets the two run together, so the stated cause was
  impossible. The plausible one (smoke's snapshot commit taken in the second after snapshots emptied the files) I could
  only infer: neither job records when its snapshot commit was taken or when the other emptied files.
- **Cause:** snapshotCommit and snapshots.ts write no timestamps a later reader can line up (runstate keeps start and
  end of a run, not its steps).
- **Suggestion:** snapshotCommit prints the time and the dirty paths it took (a count under tests/snapshots/), and
  warns when tests/snapshots/ is dirty while scratch/runs/snapshots.json shows a snapshots run in flight ("taking the
  committed snapshots instead" is now moot with the staging, but the warning still names a concurrent writer).
- **Files:** scripts/at-commit.ts (snapshotCommit), scripts/runstate.ts.
- **Why it helps:** a false failure's report names its cause with evidence; small.

## 3. Small edits with backticks need an edits file every time

- **What happened:** three refusals by the guard this round (a heredoc placeholder, a `sed -i` whose replacement held a
  template literal's backticks, a multi-line `node -e`), each rerun through scripts/edit.ts. The rule is documented and
  the guard's message gives the safe form, so the cost was minutes; most of my TypeScript edits hold template
  literals, so sed is rarely the right tool here.
- **Cause:** TypeScript source is full of backticks; the shell is the wrong channel for them.
- **Suggestion:** CLAUDE.md's worktree paragraph could say outright "edits to TypeScript go through Edit or
  scripts/edit.ts, never sed" (sed is still fine for a plain identifier).
- **Files:** CLAUDE.md (the lead's).
- **Why it helps:** saves a refused call per edit for the next agent; no tool needed.

## What worked well

- scripts/edit.ts for every multi-block change across code, tests and docs, and `friction.ts carry --lists --park
  --from-add` plus `outcomes --backlog` for the paperwork: the new backlog and five outcome skeletons in two commands.
- lint:changed now ran the source-scan tests for me (the round's own change) and caught a lint error before premerge.
- The tests over every development log (several-targets screen, listed skill levels) settled each tool's threshold in
  seconds: the screen flags exactly the five marked logs.

## Outcome (round 29)

- 1 (The lock's history attributes a wait to what was ahead at arrival only): done (89be955) another way than
  suggested: the history already records each run's start and length, so `--history` now splits each wait over the
  runs that held the lock meanwhile (testlock.ts waitOverlaps; a stretch with several runs split among them) without
  recording more, and `--by-kind` prints the waiter kind × running kind table. Over the 24 h before round 29 it read "short
  behind premerge 436 min, short behind short 284, short behind tests 162" (the `ahead` split had said short behind
  short first).
- 2 (A false failure's timing can't be reconstructed): done (89be955): snapshotCommit says on stderr when a dirty
  tree's snapshot was taken and how many paths it took (those under tests/snapshots/ apart, counts only), and warns
  when tests/snapshots/ is dirty while this worktree's snapshots run (scratch/runs/snapshots.json) is in flight.
- 3 (Small edits with backticks need an edits file every time): proposed for the lead (CLAUDE.md is the lead's;
  round 29's summary "For the lead").
