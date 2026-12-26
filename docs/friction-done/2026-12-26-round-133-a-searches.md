# Round 133, A: one search from several starts that walks on (2026-12-26)

Task: points of the reports of rounds 125, 126 and 131 on the guided search and `efsim slot`, with a proof over many
searches. Branch: worktree-agent-aa9348345e72b4c04, base a0114279, tested at 8e5858bc, merged. Just under 6 h from the
first call to the merge, 288 min of them in `runstate.ts wait` for searches.

## 1. The proof of a search change is put together by hand, and I played it three times

- **What happened:** "do slot's lists come near those made by hand?" is six `efsim slot` questions, a folder of the known
  lists per team, slot-shortfall.ts per question, and a mean I worked out from six printouts. Beside it stand guided-ab.ts's
  31 lists at two commits, in twelve commands. All of it lived in scratch/ (known.ts, jobs.ts, abjobs.ts, merge3.ts,
  times.ts). I played slot's six for the first design, again when its passes changed, and again after the review; the first
  time both batches were stopped half done, because the design wasn't settled when I queued them. The table's hand steps went wrong once: the docs said all
  20 rows were close when 4 weren't, which the reports themselves said in a line I hadn't read.
- **Cause:** slot-shortfall.ts compares one folder with another. Which questions make up the proof, which lists are known
  for them, and the mean over all rows are nowhere but in docs/design/rules.md's table.
- **Suggestion:** `slot-shortfall.ts --all <folder>` has the questions and their known lists as data (Wulfgard's slot in
  Ink Melt, Kay's beside Typhoeus, Mimino's beside Si, tight and casual; the lists are examples/<team> and
  examples/variants/<team>*), prints the slot commands as a file for `with-lock --each`, and from the finished folders the
  table, the mean, the rows over 5% and who got two searches only. guided-ab.ts gets `--jobs <n>`, which writes its cases
  into n such commands. scratch/known.ts and scratch/new2.jobs in this worktree are the start.
- **Files:** scripts/probes/planning/slot-shortfall.ts, scripts/probes/planning/guided-ab.ts, docs/design/rules.md
- **Weight:** 2
- **Why it helps:** every change to the search needs this proof, and rounds 125 and 133 each built it. It doesn't make the
  searches shorter: the six questions are about two hours of one thread.

## 2. `with-lock --at` leaves a scenario's zero-energy file behind, and the run answers another question

- **What happened:** a walk of mine died in its first second on a missing `<name>-zero.scenario.json`, after 17 min in the
  queue. Looking for the cause for this report I found the worse case, which says nothing: `efsim rules
  scratch/…/liino.scenario.json …` under `with-lock --at HEAD` played the full-energy start alone. The same command outside
  it plays both starts and prints their mean (tried today, 20 s and 2 seeds: only the second has "from empty ultimate
  bars … the mean of both starts").
- **Cause:** scripts/with-lock.ts copies the git-ignored files a command names. The companion is found by its name (cli
  assume.ts `zeroCompanion`: none there, none played), so no command names it. Tracked scenarios are safe, and so are
  absolute paths. One early trial of this round (neighbour-walk.ts from slot's Liino list) must have played one start this
  way, by its command and the script's code; no number in the docs comes from it.
- **Suggestion:** a git-ignored `<x>.scenario.json` a command names brings `<x>-zero.scenario.json` along where there is
  one, by `zeroCompanion` itself, as a JSON's named files come along now (`commandFiles`, whose tests are in
  tests/testlock.test.ts).
- **Files:** scripts/with-lock.ts, tests/testlock.test.ts, packages/cli/src/assume.ts
- **Why it helps:** `efsim slot` and `gear-loop` write such pairs into scratch/, and the next search of them goes through
  with-lock. A wrong objective in such a job shows only in a line that is missing.

## 3. Nobody can say how much of a search's result is luck

- **What happened:** at the first hand-back Akekuri's row stood 1.3% ahead of the list made by hand, after the review 1.5%
  behind. The change between them was neutral on average (−0.05 ± 0.26% over 16 lists), but single ends moved by up to 5%:
  Perlica beside Si, casual, went from +2.2 to −2.6%. The brief asked for "within noise of the hand-begun lists", and I had
  no noise to hold a row against, only two draws.
- **Cause:** a search's seeds are fixed (1, 11001, rollouts from 5001), so the same search always ends the same way. Its
  spread can be seen only by changing the code, as I did by accident. slot's MARGIN of 5% comes from the 20 shortfalls, each
  one draw.
- **Suggestion:** a field of GuidedOptions that moves all of a search's own seeds (not a CLI option), which guided-ab.ts sets
  with `--luck k` to search each list k times; its table then has the spread of one code beside the gain of the other.
  Then MARGIN is set from that spread, and point 1's table gets it once.
- **Files:** packages/cli/src/guided.ts, packages/cli/src/rolloutedits.ts, scripts/probes/planning/guided-ab.ts, packages/cli/src/slot.ts, docs/design/rules.md
- **Weight:** 3
- **Why it helps:** "is this operator better here?" is a question of that spread. Cost: k = 3 over the lists where a walk
  finds something is about three hours of one thread, once.

## 4. A command's own code has no test, so its crash went to the review

- **What happened:** `efsim rules --guided` without a rules file, which this round added, crashed on a fight the core can't
  play. I had tried the command by hand once, on a fight it can. The functions under it had tests, the lines in
  commands/rules.ts that join them had none.
- **Cause:** calling a command from a test takes a made-up context: tests/forms.test.ts, tests/slot.test.ts and
  tests/fixture-view.test.ts each write `{ values, args, data, need } as unknown as …`, two of them listing by hand the
  options that must be empty arrays. So one tests the function instead.
- **Suggestion:** tests/helpers/command.ts `runCommand(command, argv)`: parsed with the command's own options, the real
  `need`. tests/searchstarts.test.ts has the parse in five lines (`node:util` parseArgs with `rulesCommand.options`); the
  three move to it.
- **Files:** tests/helpers/command.ts (new), tests/forms.test.ts, tests/slot.test.ts, tests/fixture-view.test.ts, tests/searchstarts.test.ts
- **Why it helps:** a new option or refusal gets its test in the same words a person types.

## 5. What a search costs is said nowhere, so the docs' minutes are reckoned

- **What happened:** the brief asked for the cost before and after. slot prints "at most n min left", never what a row
  took. I took it from the files' write times, first got it wrong, and after the review could only give "about 45 min" and
  "about two hours", since a run that goes on from kept lists doesn't have the first ones' time. The numbers stand in
  slot's usage, README.md, CLAUDE.md and docs/design/rules.md, each changed by hand twice.
- **Cause:** `GuidedResult.secondsTaken` is there and slot.ts drops it.
- **Suggestion:** the kept list's description, which has the start and the code already, gets the search's seconds, and
  slot's table ends with their sum by pass, those of an earlier run included. The minutes stand in slot's usage alone; the
  other three point to it.
- **Files:** packages/cli/src/slot.ts, packages/cli/src/commands/slot.ts, tests/slot.test.ts, README.md, docs/design/rules.md
- **Why it helps:** the roadmap's next step runs slot on the pages' slots, and its cost decides how many.

## Closed or measured for others

- Closed in this round, marked in the reports: round-125-slot point 1; round-126-lists-and-pages point 4 (b) and most of
  its point 5; round-131-joining-study points 1 and 3.
- **For round-125-slot point 2** (still open: slot plays its fights again to change the choice): a finished folder with
  three operators and nobody (Ink Melt, casual) took 74 s to go through again with nothing to search, at e63c3990. The
  whole roster took 9 min when that report was written.

## What worked well

- The code review: two crashes or missing checks nobody had tried, and one selection on seeds already used, which no test of
  mine asked about. It measured what it claimed, so each fix had its number to beat.
- `scripts/faults.ts` before and after the review: of 18 faults four went unnoticed at first. Each has a test now; the last
  one's fault I didn't play against its new test.
- `efsim slot` going on from kept lists: after the review only the walks were played again, not each row's first searches.
- `with-lock --each` with `--at`: thirteen searches on fixed code while I wrote the docs.

Scratch worth keeping, in this worktree until it goes: known.ts and new2.jobs (point 1), and known/ with the lists by hand
under slot-shortfall.ts's names, which known.ts makes again. The one list worth keeping is committed
(scripts/probes/planning/found-round-133/).

## Outcome (round 133)

- 1 (The proof of a search change is put together by hand, and I played it three times): carried (2026-12-26-backlog-after-round-133.md point 4)
- 2 (`with-lock --at` leaves a scenario's zero-energy file behind, and the run answers another question): carried (2026-12-26-backlog-after-round-133.md point 1)
- 3 (Nobody can say how much of a search's result is luck): carried (2026-12-26-backlog-after-round-133.md point 4)
- 4 (A command's own code has no test, so its crash went to the review): carried (2026-12-26-backlog-after-round-133.md point 15)
- 5 (What a search costs is said nowhere, so the docs' minutes are reckoned): carried (2026-12-26-backlog-after-round-133.md point 14)
