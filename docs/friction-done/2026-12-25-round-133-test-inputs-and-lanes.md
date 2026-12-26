# Round 133, B: which tests a change runs, and the lane of a short job (2026-12-25)

Task: six friction points and two themes of the backlog on what a change runs again, the test lock and the answer cache.
Branch: worktree-agent-add147c44ebb54242, base a0114279, tested at a4dd13ff, merged.

## 1. Closed points still count as open

- **What happened:** three of my six points were done by rounds 127 and 132. The brief said to check each, and I read the
  commits to say so. The reports said it themselves: "Closed by round 132, …" or "**Outcome (round 127):** done" stands
  under each of the four report points they stand for (round 124's 2 and 6, round 128's 4, round 129's 1).
- **Cause:** `node scripts/friction.ts size` counts headings and doesn't read those lines. Today it says 97 points, 171
  weighted; the same files hold 42 such lines (a `grep -cE "^(Closed by|\*\*Outcome \(round)"`; a point can have two, and
  some close it in part). A theme of the backlog has none unless somebody writes it: 34 and 38 are done now and unmarked.
- **Suggestion:** `size` counts a point with a closing line apart ("97 points, n closed, n in part"), leaves the closed ones
  out of the weights, and `--split` refuses a closed point or says what closed it. "Closed in part" stays open. The line
  has two forms today; docs/friction/README.md names one. Its step 4 also says that an improvement round's agent edits no report, which rounds 132 and 133
  both did, since the paperwork comes several rounds later: decide which, and say it there. I'd let the agent write the line.
- **Files:** scripts/friction.ts, tests/friction.test.ts, docs/friction/README.md
- **Weight:** 2
- **Why it helps:** the lead picks from what is left, and the 15-point rule for a second round counts real work.

## 2. A change to the keys can't be tried on past commits

- **What happened:** the question of point 1 was "what would these two commits have run again under my rule?".
  `test-inputs.ts --changed <a> <b>` compares two commits as they were, and the rule is only half in test-inputs.ts: the
  other half is which modules name which paths, in the commits' own text. I wrote a script of about 50 lines that lays
  this branch's changed files over both commits' trees and adds up the files' recorded seconds. It gave every number of
  the round, and showed two ideas to be worthless (a first rule with 100 files, another with 71 instead of 72).
- **Cause:** a `Tree` is made of one commit; `--changed` has no way to put files of another over it, and no seconds.
- **Suggestion:** `--changed <a> <b> --over HEAD|worktree`: both sides with the files that changed since the merge base
  with main, and the summed seconds of the files named (a sum of file time, not wall time). The
  script worked as I describe it; it lies in this worktree's scratch/overlay.ts and goes with it.
- **Files:** scripts/test-inputs.ts, tests/test-inputs.test.ts
- **Weight:** 2
- **Why it helps:** the next change to the keys has its before and after in one command. This was the second round
  (132 for docs/, this one for the probes).

## 3. "The last 72 h" of the lock's history are its last 500 lines

- **What happened:** `with-lock --history 72 --what-if` said "over the last 72 h (500 timed run(s))" while my own script on
  the same file and hours found 804. So a comment of mine gave waits of 6,053 and 6,736 min beside a command that prints
  3,544 and 2,897, and the code review had to ask where they came from. Just now the 500 lines span 43 h.
- **Cause:** scripts/testlock.ts `readHistory` ends in `.slice(-500)`, right for a job's estimate (the last five runs of its
  key) and wrong for a report over hours. Neither report says that it was cut.
- **Suggestion:** `historyStatus` reads the whole file (1,289 lines now) and the estimates keep the 500. docs/design/tests.md's
  numbers of round 133 then name another base than the command, and their sentence says "its last 500 lines" already.
- **Files:** scripts/testlock.ts, tests/testlock.test.ts, docs/design/tests.md
- **Why it helps:** the hours asked for are the hours read. Earlier what-ifs over 72 h may have been cut the same way.

## 4. split-module.ts rewrites a command in a doc

- **What happened:** moving `census` out of scripts/lean.ts turned `node scripts/lean.ts census --with …` in
  docs/design/lean-core.md into `node scripts/lean-fights.ts census`, which is no command. I saw it in the diff and
  restored the file.
- **Cause:** `rewriteCitations` takes "<file>.ts <name>" for a citation of a declaration; here the name is also a
  subcommand, and the words before it say it is a command.
- **Suggestion:** no rewrite where `node ` or `npm run` stands before the file on the line; print such a line instead.
  I haven't tried it on other splits.
- **Files:** scripts/split-module.ts, tests/split-module.test.ts
- **Why it helps:** nothing fails when it happens: check-links finds the new citation right.

## 5. A number in a comment that its source doesn't hold

- **What happened:** I wrote into a comment, a test, docs/design/tests.md and a commit message that a job declared 5 min
  had waited 25 behind six others. The report says 9 min, and 13 and 21. I found it when I read the report again to mark
  the point closed, after the tests had passed on it, and made the commits anew.
- **Cause:** mine. My context had been summarized in between, and I wrote from the summary and filled in what it lacked.
  Nothing in the checks can notice such a number.
- **Suggestion:** a sentence in docs/review.md: the reviewer looks up each number the change adds, in the report or
  by the command it names. This review did so for one of them (point 3) and it paid. And for the writer, after a
  summary: open the report again before quoting it.
- **Files:** docs/review.md
- **Why it helps:** these comments are what the next agent decides by.

## What worked well

- The code review with scripts of its own: holes.ts listed 13 ways to read a file and ran each, which gave the fix and
  its test at once.
- `at-commit`'s patches under `with-lock --at HEAD --patch`: the default suite in a copy without the probes' data was one
  command, and its one failure was the file that should fail.
- `replayArrivals`: every lane rule was tried on real arrivals in seconds, and three of four were dropped before any code.
- `scripts/faults.ts` on the four lines the review named.

## Outcome (round 133)

- 1 (Closed points still count as open): who writes the closing line: done by the lead, 18ce65ba; the count carried (2026-12-26-backlog-after-round-133.md point 16)
- 2 (A change to the keys can't be tried on past commits): dropped: a change to the keys is rare, and its report says how the script worked
- 3 ("The last 72 h" of the lock's history are its last 500 lines): carried (2026-12-26-backlog-after-round-133.md point 8)
- 4 (split-module.ts rewrites a command in a doc): dropped: one line of one doc, and a split's diff is read before its commit
- 5 (A number in a comment that its source doesn't hold): done by the lead, 18ce65ba: docs/review.md, the code review looks up each number
