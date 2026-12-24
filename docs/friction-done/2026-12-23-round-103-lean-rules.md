# Round 103: the first command on the lean core (2026-12-23)

Task: plan stage 3 of the lean core's migration and move `efsim rules` onto
it; branch worktree-agent-ad74920888c49e211. The most costly points come
first.

## 1. No command compares a report on both engines

- **What happened:** "the report says the same" had to be shown for every
  example team, start, player and delay. I wrote three scripts for it in
  scratch/: every number of a run and every cut (checks.ts), the reports as
  text (reports.ts), and a list without its guards so that there are cuts to
  compare. Steps 2 to 4 each need the same proof, and scratch/ goes with this
  worktree.
- **Cause:** `lean.ts match` compares landings and the state at the end, not
  what a report reads.
- **Suggestion:** `node scripts/lean.ts reports [--teams examples|<filter>]
  [--player p] [--reaction s] [--unguarded]`: `RuleFight`'s numbers and cuts
  against `playRules` and `checkRuleRun`. It goes when the old engine's player
  does.
- **Files:** scripts/lean.ts, packages/lean/src/rulefight.ts
- **Weight:** 2
- **Why it helps:** the plan asks every step for this measurement.

## 2. A fact about the old check was in nobody's docs

- **What happened:** the plan said that the old check for a cut ultimate
  leaves out a later press that can't start. It delays it instead: `apply`
  moves a press to its earliest frame. The plan's review didn't see it either.
  Finding out why 5 of 52 fights had another count of cuts took a patched
  copy of policydiag.ts.
- **Cause:** rules.md says that such a press "is left out alone", which is
  true only of one that nothing makes startable again.
- **Suggestion:** none left: rules.md "Checks on a run" now says what each of
  the two does, and step 2 deletes the old one.
- **Files:** docs/design/rules.md

## 3. The seconds of a team-ab run wait behind minutes of premerge

- **What happened:** one team at 4 seeds under a reading, a run of well under
  a minute, waited over 14 min in the queue to show that the new reader works.
- **Cause:** team-ab always queues; since round 103 most of what it runs
  plays in one thread in seconds, unless a side is on the old engine.
- **Suggestion:** at once, outside the lock, where the seeds are few and every
  side plays on the lean core, as a measure of at most three logs runs. Its
  identity check then needs the core too: today it still simulates each
  scenario on the old engine at both trees.
- **Files:** scripts/team-ab.ts
- **Weight:** 1

## 4. A number without a source got into a doc

- **What happened:** after my context was summarized I wrote "a third more"
  cuts into rules.md. The summary said only that some fights differed. I
  noticed while writing the journal; the count says one in eight.
- **Suggestion:** a number in a doc's new text that no scratch output, test or
  command of the same session shows is to be measured again before the commit.
  A line in CLAUDE.md's "Correctness" would do; no tool can tell.
- **Files:** CLAUDE.md

## What worked well

- The plan's review found what would have cost most: that team-ab would have
  compared two engines, and that searches must not fall back.
- `lint:changed` names the tests of a change well enough that I ran the whole
  suite of the core only at commits.

## Outcome (round 110)

- 1 (No command compares a report on both engines): closed: `lean.ts match` compares the run's own numbers, tests/lean-rulefight.test.ts the report's
- 2 (A fact about the old check was in nobody's docs): closed: docs/design/rules.md "Checks on a run"
- 3 (The seconds of a team-ab run wait behind minutes of premerge): in the backlog (2026-12-24-backlog-after-round-110.md point 22, share 3)
- 4 (A number without a source got into a doc): closed: once: hit by one report, and a fix costs more than it has cost; no tool can tell
