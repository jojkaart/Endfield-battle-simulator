# Round 94: what becomes of a combo trigger during the cooldown (2026-12-22)

Task: decide engine assumption combo-window-cooldown from the logs, by laying
every reading's icons over every logged combo press. Result: `shut`, by the
time before the cooldown's end and by what the presses follow. Branch: the
worktree agent-a3dd7c38880c42972, base 8db6f25a.

## 1. A question about combo windows needs the replay again, for three values the kept records lack

- **What happened:** one default replay per log is enough to play any window
  reading offline: the presses are pinned and the openings are recorded
  whatever the reading (offline `shut` turned 50 presses shut, the real
  replay 50). Measure's kept `gateWindows` already hold each opening's
  frame, event, ready frame and press. They lack three things: the world
  clock (a window's 6 s are world time), the frame each cast frees its
  operator's combo (the ultimate that blocks the key), and the enemy's and
  the stacks' state at the ready frame. So I wrote a collector of my own.
  When the owner's rule about ultimates arrived mid-task, it had to run
  again for one more field: two runs of about 3 min each, behind waits of 21
  and 32 min.
- **Cause:** a kept record holds what the view it was made for prints, and a
  new question usually wants one field more.
- **Suggestion:** add the three to the kept `gateWindows` / `gates` records:
  a world frame beside `from`, `ready` and a press's frame; per logged cast
  the frame it frees its operator's combo (BuffReplay.gateAt, as
  cooldown-triggers.ts `collectLog` asks it); the state at `ready` (its
  `stateRow`). Then cooldown-triggers-report.ts reads the kept records, the
  collector goes, and `--kept-from <ref>` compares two codes. Check the size
  first (`node scripts/measured-records.ts --sizes`: gateWindows a median
  8.7 KB a log, gates 52.7 KB).
- **Files:** packages/logs/src/gatesview.ts, packages/logs/src/measuredrecords.ts, scripts/probes/timing/cooldown-triggers.ts, scripts/probes/timing/cooldown-triggers-report.ts
- **Weight:** 3
- **Why it helps:** the next questions of this kind (does a window a press ran
  in show an icon, why some cooldowns end late, the re-check once the default
  is `shut`) take seconds and no lock.

## 2. Five probes count the disputed presses, each its own way, and none had a base rate

- **What happened:** the "87 against 47" had stood since round 57 as a
  contradiction. My own count of the same two groups is 78 and 50, since each
  probe defines them a little differently, and matching number to definition
  took a long read of open-problems "Time gates" 5 and 9.
  combo-order, shut-presses, kept-triggers, window-openers and unused-windows
  each list exceptions to one reading. None says how often an ordinary icon
  is pressed or left, so nobody could see that the 47 thin out steadily with
  the time before the cooldown's end, or that they come 0.7 s after the
  trigger like any other press.
- **Cause:** each round wrote a probe that counts what contradicts a reading,
  instead of extending one that describes all cases.
- **Suggestion:** make cooldown-triggers-report.ts the one probe for a
  window reading: an option is a small object there (OPTIONS), and its
  sections (press rate by lead, presses with no icon, presses past an older
  one, delay from the trigger against delay from the end, likelihood fitted
  on half the logs) work for any reading. Retire kept-triggers.ts and
  shut-presses.ts into it where their question is covered, and say in
  scripts/probes/README.md which one to start from. For docs/kit-process or
  the diagnosis briefs, one rule: a count of cases against a reading is
  quoted with the same count over the ordinary cases.
- **Files:** scripts/probes/timing/cooldown-triggers-report.ts, scripts/probes/timing/kept-triggers.ts, scripts/probes/timing/shut-presses.ts, scripts/probes/README.md
- **Weight:** 2
- **Why it helps:** this question cost several rounds and an in-game test
  nobody could do, and the answer was in the logs all the time.

## 3. team-ab can't measure a reading together with a patch

- **What happened:** I needed the teams under `shut` with Typhoeus's kit
  edited to keep `trigger`. `team-ab --variant` takes readings only (measure
  has `--variant-patch`, team-ab doesn't: `grep patch scripts/team-ab.ts`
  finds none). I applied the kit diff to my tree, queued team-ab, checked
  that it had snapshotted the tree, then took the diff out again, with
  another job of mine waiting meanwhile.
- **Cause:** team-ab's code side is always the working tree.
- **Suggestion:** `team-ab --variant-patch <diff>` (and with `--variant`, the
  reading on the patched code), built from scripts/at-commit.ts's patched
  copies as measure does; `measure --with-team-ab-variant` passes it on.
- **Files:** scripts/team-ab.ts, scripts/measure.ts, scripts/at-commit.ts
- **Weight:** 2
- **Why it helps:** no window in which the tree holds an edit that must not be
  committed, and a proposal of two parts can be priced part by part.

## 4. A reading's team cost is measured with lists tuned for the other reading

- **What happened:** `shut` costs the example teams 7–15% as measured, but
  their lists were searched under `trigger`, so the number is only an upper
  bound of the loss. Three example scenarios don't play under it at all. I
  could only say "re-tuning should recover some", which is weak help for
  deciding on a default that every team comparison depends on.
- **Cause:** team-ab plays fixed lists; a search under a reading is a separate
  long job per team that nobody asks for.
- **Suggestion:** a documented second step for a reading that moves the teams:
  one short guided search per side from the same list
  (`efsim rules --guided --variant <id>=<r>`), both sides quoted. A line in
  docs/design/rules.md and in team-ab's closing lines when a variant's loss
  is beyond its error, with the command filled in. Not tried here.
- **Files:** scripts/team-ab.ts, docs/design/rules.md
- **Why it helps:** the price of a reading is quoted as what a team loses, not
  as what an old list loses.

## 5. Closing an in-game test is edits in seven places, and an old answer keeps standing beside the new one

- **What happened:** reversing the answer to test 60 and closing 128 meant the
  two headings, 128's queue row, "Results", open-problems "Time gates" 9,
  assumptions.md, the roadmap and CLAUDE.md's proposal. I wrote a throwaway
  script for it. The reversed text remains under a note ("Round 94 reverses
  what follows"), so a reader of test 60, or of assumptions.md's
  combo-window-cooldown, still reads two rounds' arguments for the reading
  that lost. My first version of the assumptions.md section was also
  refused by tests/engine-assumptions.test.ts, because evidence may not
  follow the reading items; the error said exactly where to put it.
- **Cause:** the sections grow by appending rounds. The standing answer isn't
  a field of its own.
- **Suggestion:** (a) each engine reading's section starts with one line,
  `**Stands:** <reading>, round n, how sure`, and the rounds' arguments below
  it shrink to a line naming their journal entry once reversed; (b)
  `node scripts/check-links.ts --close-test <n> "<answer>"`: rewrites the
  heading's status, drops the queue row, adds the "Results" line, and lists
  every other mention of the test to edit by hand.
- **Files:** docs/design/assumptions.md, docs/in-game-tests.md, scripts/check-links.ts
- **Weight:** 2
- **Why it helps:** the default's flip will edit all of these again.

## 6. A probe's entry guard is accepted in one spelling only

- **What happened:** `if (process.argv[1] === import.meta.filename) main();`
  with printHelp inside `main` answers `--help` before any work, but
  tests/script-help.test.ts `isGuard` knows only the `import.meta.url` form.
  Two lint:changed runs failed before both new probes passed (part of it
  mine: printHelp called with one argument).
- **Cause:** the check reads source text for one form.
- **Suggestion:** accept `import.meta.filename` in `isGuard`, or name
  scripts/scratch-template.ts as the file to copy for a new probe in
  scripts/probes/README.md's first lines.
- **Files:** tests/script-help.test.ts, scripts/probes/README.md
- **Why it helps:** a few minutes per new probe.

## What worked well

- Laying every option over the presses offline from one collection: seconds
  per run, no replay for a new option. The owner's advice to look at how the
  errors are distributed is what decided the question.
- `measure --variant … --unaided --with-team-ab-variant` in one ticket: all
  of a reading's numbers from one command.
- `premerge --preflight` said that no snapshots:update was needed, which
  saved a long run.

## Outcome (round 110)

- 1 (A question about combo windows needs the replay again, for three values the kept records lack): in the backlog (2026-12-24-backlog-after-round-110.md, "Waiting": free since round 106 is merged)
- 2 (Five probes count the disputed presses, each its own way, and none had a base rate): in the backlog (2026-12-24-backlog-after-round-110.md point 28, share 5)
- 3 (team-ab can't measure a reading together with a patch): in the backlog (2026-12-24-backlog-after-round-110.md point 22, share 3)
- 4 (A reading's team cost is measured with lists tuned for the other reading): closed: `rules --guided --variant` exists; once (hit by one report, and a fix costs more)
- 5 (Closing an in-game test is edits in seven places, and an old answer keeps standing beside the new one): in the backlog (2026-12-24-backlog-after-round-110.md point 30, share 5)
- 6 (A probe's entry guard is accepted in one spelling only): in the backlog (2026-12-24-backlog-after-round-110.md point 14, share 2)
