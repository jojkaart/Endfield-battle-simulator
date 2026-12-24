# Round 97: who may act when (2026-12-22)

Task: bring the engine's rules of who may act when to what the logs decided
(six changes in the timeline, one in the rule player), before the example
lists are searched again. Result: done; the review found two errors the
tests hadn't. Branch: worktree-agent-a78bca1ab6eb50956, base 30e2b84f.

## 1. A press judged ahead and the state at that frame can disagree, and only a reviewer's own check shows it

- **What happened:** a slow-down that starts later in a cast became an item
  on the schedule (`PendingStop`). `earliestStart` follows an operator's
  running action only where timing.ts `mayMove` says it may move, a list
  written by hand; the new kind wasn't in it, so a teammate's next press came
  out 5 frames early. Every suite, the examples and the log measure passed.
  The reviewer compared `earliestStart` with itself on the state advanced to
  later frames and had 14 cases in minutes.
- **Cause:** two places hold what moves an action (the schedule's own step
  and `mayMove`), and nothing asks that a new kind of scheduled item is in
  both. `lead-files.ts --record scheduled` names the key rules, not
  `mayMove`. The property itself ("judged from now or from any frame before
  the start, the same start") has a few cases, no sweep.
- **Suggestion:** make `mayMove`'s scheduled part a table over every
  `Scheduled["kind"]` (as SCHEDULED_KEY is), so a new kind doesn't typecheck
  until it says whether it moves another's or its own action; and a sweep
  test of the property over the example teams' presses, a few states each
  (startsBy with it).
- **Files:** packages/engine/src/timeline/timing.ts, packages/engine/src/timeline/schedule.ts, tests/hit-stops.test.ts, scripts/lead-files.ts
- **Weight:** 3
- **Why it helps:** the search, `simulate`, `repair` and the log replay all
  trust the frame given; an error there is a few frames on one press in a
  thousand, which no total shows.

## 2. What was made inside a slow-down is known for buffs only

- **What happened:** Arcane's combo ends a running slow-down early and gives
  its time back. That is right only for what the slow-down had held. A buff,
  a status and a burst made inside one wait out its rest as they are made; a
  combo window, an infliction and a trigger's own hit don't, and don't say
  when they were made, so they are given back time nobody took. The same
  question came up as four separate findings in this round and the lean
  core's (a Corrosion, a Link, a reaction that replaces an equal one).
- **Cause:** "made inside a stop: held by its rest" is written at each place
  something is made (actions.ts addBuff, clock.ts holdNewStatuses,
  clock.ts operatorClockDue), and each new kind of thing can forget it.
- **Suggestion:** one function every item on the world's clock goes through
  as it is made (its end frame in, the held end frame out), windows,
  inflictions, Links and triggers' hits too, each checked on the logs where
  they can tell; the reset's give-back is then right for all of them.
- **Files:** packages/engine/src/timeline/clock.ts, packages/engine/src/timeline/actions.ts, packages/engine/src/status.ts, docs/design/timeline.md
- **Weight:** 4
- **Why it helps:** the roadmap's list of single cases becomes one rule, and
  the lean core gets one rule to copy.

## 3. A hook that times out in a describe isn't taken for a timeout

- **What happened:** `npm run lint:changed` runs the lean core's test files
  beside each other for a change under timeline/. With other agents' jobs on
  the machine lean-principles' `beforeAll` passed its limit and the whole
  step failed instead of running that file again alone, several times this
  round, about 4 minutes each, and a commit then needs `--no-verify`.
- **Cause:** premerge.ts `timeoutOnlyFiles` reads a file's message where no
  test failed; for a hook inside a `describe` vitest's JSON report leaves
  that message empty (`--hookTimeout=100` on tests/lean-principles.test.ts:
  status failed, message "", no failed test). vitest-progress.ts
  `timedOutOnly` reads the modules and sees it.
- **Suggestion:** vitest.config.ts sets `testTimeout` to 60 s and leaves
  hooks at vitest's 10 s: `hookTimeout: 60_000` beside it (this round gave
  the one hook a limit of its own). And have the progress reporter write its own verdict (the
  files that only timed out) beside the JSON report, and `timeoutOnlyFiles`
  read that.
- **Files:** scripts/premerge.ts, scripts/vitest-progress.ts, scripts/lint-changed.ts, tests/lint-changed.test.ts
- **Weight:** 1
- **Why it helps:** the lean tests are the slowest registry checks and run
  for every engine change until the old engine goes.

## 4. A default's old value stands in prose in a dozen places

- **What happened:** moving `combo-window-cooldown`'s default to `shut` took
  a search through comments, docs, tests' pins and views' help lines; the
  review still found two paragraphs of open-problems.md that read as if
  `trigger` were the default.
- **Cause:** history in a standing doc is written in the present tense
  ("a trigger during the cooldown opens the window"), so a grep for the
  reading's name finds the line and not whether it is out of date.
- **Suggestion:** `efsim assumptions --readers <id>` also lists the docs and
  comments naming the assumption with the reading they name, the ones that
  don't name today's default first; and where a journal entry's paragraph is
  copied into open-problems.md, "round n:" opens it.
- **Files:** packages/cli/src/commands/assumptions.ts, docs/open-problems.md
- **Weight:** 1
- **Why it helps:** the default of a reading is what a reader takes for the
  engine's behaviour.

## What worked

- **The review by a fresh agent**: both must-fixes were real, with a case to
  reproduce each.
- **`measure --split commits`**: one ticket said which of five commits moved
  which log.
- **Kept answers and `runstate.ts wait`**: the base cost nothing, and no job
  was lost.

## Outcome (round 110)

- 1 (A press judged ahead and the state at that frame can disagree, and only a reviewer's own check shows it): in the backlog (2026-12-24-backlog-after-round-110.md point 36, share 6)
- 2 (What was made inside a slow-down is known for buffs only): in the roadmap already ("one rule instead of single cases")
- 3 (A hook that times out in a describe isn't taken for a timeout): done (cfc0f554): agent B: a describe's hook that timed out counts as a timeout, so its file runs again alone
- 4 (A default's old value stands in prose in a dozen places): in the backlog (2026-12-24-backlog-after-round-110.md point 30, share 5)
