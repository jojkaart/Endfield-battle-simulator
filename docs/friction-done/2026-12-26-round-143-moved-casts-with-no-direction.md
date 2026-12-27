# Round 143: moved casts with no direction (2026-12-26)

Task: three timing rules asked of the logs; one placement rule and one engine rule changed. Branch:
worktree-agent-ab168c25aebab586c, base f7dbfea6, tested at 059a004f.

Two points, by what they cost me.

## 1. The placement's summary counts the casts a rule moved, not which way or why, nor what now hangs wrong on them

- **What happened:** dating a combo by its batch moved 129 casts. From `cli-ab --placement --summary` I wrote "2 of
  Wulfgard's and 1 of Laevatain's start sooner" into open-problems. Those three are battle skills that only followed
  another cast, and two of them came later. The new starts also showed that Mimino's bomb goes off 10 frames early in her
  kit. I listed its fight (9238, −17 plain) as left over without a cause. The reviewer wrote two scripts to find both, and
  that cost a second round of fixes, docs and checks.
- **Cause:** the summary ends in "By operator: Si 113 casts, Wulfgard 2 casts" and, for a start that moved under the same
  skill, one line: "129 - ← - (same skill)". No kind, no direction, no size. And nothing says that a kit's own times are
  counted from those starts: a delay that fitted the old start can hide an error of the same size. The view that shows it
  exists: `zmdlogs landings 2523 4aa7 9238 --firings armed_zone_explosion` prints the logged explosion about 10 frames
  after the replay's, firing by firing. I learnt of it writing this report.
- **Suggestion:** "By operator" says it by skill kind, with the count sooner and later and the median frames ("Si combo: 113
  sooner, median −8; Wulfgard battle: 1 sooner, 1 later"). A kind the changed rule isn't about is then plainly a
  follower. Under it, for the operators that moved, the kit triggers with a delay that fire on the moved skills, as
  one ready `zmdlogs landings … --firings` command. Not tried.
- **Files:** scripts/cli-ab.ts, tests/cli-ab.test.ts
- **Weight:** 1
- **Why it helps:** every placement rule moves followers and every kit time that was fitted on the old starts. The next
  one is read from the same summary.
- **Closed by** worktree-agent-ab41b9d6286f873eb, 7ca88e4a (round 147): as suggested, the trigger's hits by the kit's
  own delay.

## 2. `premerge --only test,logs` before the last measure is red for every change that moves a log

- **What happened:** the run CLAUDE.md asks for once the behaviour is final ended with 63 failures after 19 minutes and the
  queue. 61 were log verdicts that differ from snapshots not regenerated yet, as they must be at that step. The two real
  ones (tests/zmdlogs-cli.test.ts, tests/cooldowns-view.test.ts, each pinning where a combo stood) had to be sorted out by
  hand, and the step can't pass before the review, though the brief asks for a pass.
- **Cause:** the order is measure last, then snapshots, so the snapshot tests compare new code with old files. The run
  doesn't tell a stale snapshot from a broken rule.
- **Suggestion:** with `--only`, a log-verdict snapshot failure of a log that a kept measure of this code gives the same
  verdicts for is counted apart ("61 awaiting snapshots:update, as measured"), as timeouts are, and doesn't fail the run;
  without such a measure they are counted apart but still fail. answer-cache.ts `snapshotsNeed` already compares the two.
  A failure in any other test stays a failure. The full premerge changes nothing. Not tried.
- **Files:** scripts/premerge.ts, scripts/answer-cache.ts, scripts/vitest-progress.ts, tests/snapshot.ts (read only),
  docs/review.md
- **Weight:** 2
- **Why it helps:** the run is there to name every real failure at once, and today two of them stand among 61 that aren't.
  The risk is calling a real one stale; asking for the measure's own verdict, not just "it is a snapshot test", keeps that out.
- **Closed by** worktree-agent-ab41b9d6286f873eb, 23958734 (round 147): as suggested; a log's name is held against the
  measure's, a hold-out only by their number.

## What worked well

- `measure --variant own-slowdown=holds` beside the plain tree: one run said which of the two changes cost what.
- The reviewer's scripts left in a folder: each claim could be run again, which is how the wrong one showed.
- `measure --variant-patch` on three named logs, outside the lock: the bomb's three candidate times in under a minute.

## Outcome (round 152)

- 1 (The placement's summary counts the casts a rule moved, not which way or why, nor what now hangs wrong on them): done by round 147 (7ca88e4a)
- 2 (`premerge --only test,logs` before the last measure is red for every change that moves a log): done by round 147 (23958734)
