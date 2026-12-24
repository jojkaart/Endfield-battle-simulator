# Round 98: every list searched again (2026-12-23)

Task: make the precise player a plain profile, then new rule lists and team
pages for the rules since round 97. Result: step 1 merged alone; the owner's Si
team, five candidates for its fourth slot, Ink Melt and Estella's team have
new lists, the two Typhoeus teams after round 99's combo rule. Branch:
worktree-agent-a486b85cc9c6620a9, base 28e0776c.

## 1. What a search finds is not what a person should play, and nothing helps with the step between

- **What happened:** every confirmed list needed the same work by hand: drop
  each condition the search added and see what it was worth, write two rule
  sets as two rules, put one threshold where it had two, then compare 3 to 10
  forms on fresh seeds. Ink Melt went from complexity 94 to 79 for 0.3%,
  Gilberta's from 90 to 78 for 0.4%, the casual Si list from 69 to 57 with a
  gain. Ten scratch scripts wrote such folders of lists.
- **Cause:** the guided search ranks its edits by gain alone, and it has no
  pass that takes a kept edit's parts out again at the end.
- **Suggestion:** a last pass of `efsim rules --guided`, `--simplify`: from the
  final list, each condition, rule and set dropped alone (and each compound
  condition reduced to one part), played on the confirm seeds; keep every drop
  that costs less than a bar (0.3%, or within the noise); then the list
  against the unsimplified one on the verify seeds, both printed with their
  complexity.
- **Files:** packages/cli/src/guided.ts, packages/cli/src/commands/rules.ts, docs/design/rules.md
- **Weight:** 3
- **Why it helps:** the owner asks for lists a person can read; this was about
  half of the round's comparisons and all of its hand-written lists.

## 2. One team's good edit isn't offered to its neighbours

- **What happened:** five teams that differ in one operator were searched, and
  the searches found different edits, worth 3 to 17%. Tried on the others, two of
  them helped nearly everywhere (Si's battle skill whenever offered, for
  the casual player; Si's and Rossi's in turn from 75% of a gauge, for the
  precise one). Round 88 had done the same by hand.
- **Cause:** a search starts from one list and proposes its own edits;
  nothing takes the rules in which another list differs as candidates.
- **Suggestion:** `rules --guided --edits-from <list>` (repeatable): each rule
  of another list that differs from this list's rule for the same press
  becomes a candidate edit in the first round (an operator the team hasn't is
  skipped).
- **Files:** packages/cli/src/guided.ts, packages/cli/src/commands/rules.ts
- **Weight:** 2
- **Why it helps:** a slot comparison is only fair when each candidate had
  the others' ideas.

## 3. `a.scenario.json:b.rules.json` isn't seen by the copy the lock makes

- **What happened:** `with-lock --at HEAD … efsim rules x.scenario.json:scratch/r98/l.rules.json`
  failed after its wait, "no such file": the git-ignored list hadn't been
  copied in. A plain `scratch/…` argument is.
- **Cause:** the copy looks for git-ignored paths among whole arguments; the
  colon form (round 84) is two paths in one.
- **Suggestion:** split an argument at `:` as `rules` reads it, in the code
  that copies and in the check that refuses a missing file before the queue.
- **Files:** scripts/with-lock.ts, scripts/at-commit.ts
- **Why it helps:** the failure comes after the wait.

## 4. `with-lock --each` needs one background call for hours

- **What happened:** `--each` queues the next line when the one before gets its
  turn, so the call lives as long as the whole list; the Bash tool's limit is
  2 h. A file of five comparisons behind other agents' measures was cut at the
  limit with one left; larger ones were split into files of two or three
  beforehand.
- **Cause:** the list is the process's own, not the lock's.
- **Suggestion:** `--each <file> --resume`: skips the lines whose log ends in
  `exit 0` for the same command and code, so the same call simply runs again
  after its limit; and at the start the estimated sum, with a warning when it
  is over the limit.
- **Files:** scripts/lock-each.ts, scripts/with-lock.ts
- **Why it helps:** a night of searches is one file, whatever the queue does.

## 5. A short example timeline has no maker

- **What happened:** seven short timelines were due again. The beam search
  takes minutes to hours for each and was worse for a 60 s fight than playing
  the team's rule lists a hundred times and writing the best run down (Estella's
  team: 3.72M against 1.91M repaired). That took seconds, but with a scratch
  script, and a second one to write the file (frames to seconds, the
  description's last sentence).
- **Cause:** `PolicyRun.rotation` is a timeline, but no command writes it.
- **Suggestion:** `efsim rules <scenario> <list>… --timeline <file>`: the best
  run over the seeds and reactions of 0 to 0.3 s, replayed by `simulate` to
  check the total, written into the scenario's own form.
- **Files:** packages/cli/src/commands/rules.ts, packages/cli/src/commands/repair.ts
- **Why it helps:** every engine change breaks these seven files; round 97's
  repair left one at −52%.

## 6. A test that borrows an example's accident

- **What happened:** tests/repair.test.ts used the 20 s Si-Laevatain example
  because two of its combo icons came up on one frame; its new timeline has no
  such tie and the test failed. It now plays seven steps of its own.
- **Cause:** nothing says which examples a test uses for what they happen to
  hold. CLAUDE.md has the rule for kit tests only ("never at a fixed frame of a
  rotation a search may replace").
- **Suggestion:** none; done in the test. The rule is worth reading as every
  test's.
- **Files:** tests/repair.test.ts
- **Why it helps:** the examples' next search.

## 7. A table of many lists makes a winner out of luck

- **What happened:** nine cases on 48 unused seeds; one that wasn't the
  question stood out at +3.2% ± 1.0 and was nearly the owner's list for that
  number. On 48 other seeds it was +0.3% ± 1.0.
- **Cause:** the table's verdict ("a gain beyond twice its standard error") is
  each row's own; with eight rows a lucky one is likely, and nothing says so.
- **Suggestion:** with more than three cases, `efsim rules` prints one line
  under the table: how many rows were compared, and the command that plays the
  best one against the first on the next unused seeds.
- **Files:** packages/cli/src/commands/rules.ts
- **Why it helps:** lists are chosen from such tables every round.

## Outcome (round 110)

- 1 (What a search finds is not what a person should play, and nothing helps with the step between): in the backlog (2026-12-24-backlog-after-round-110.md point 25, share 4)
- 2 (One team's good edit isn't offered to its neighbours): in the backlog (2026-12-24-backlog-after-round-110.md point 24, share 4)
- 3 (`a.scenario.json:b.rules.json` isn't seen by the copy the lock makes): done (87423cbc): agent A: `--at` copies both files of a `<scenario>:<rules>` argument
- 4 (`with-lock --each` needs one background call for hours): done (f1b5def1, 73af51a7): agent A: `with-lock --each` ends before the limit, `--from <n>` goes on
- 5 (A short example timeline has no maker): in the backlog (2026-12-24-backlog-after-round-110.md point 26, share 4)
- 6 (A test that borrows an example's accident): closed: the test was changed (b8c11392)
- 7 (A table of many lists makes a winner out of luck): in the backlog (2026-12-24-backlog-after-round-110.md point 26, share 4)
