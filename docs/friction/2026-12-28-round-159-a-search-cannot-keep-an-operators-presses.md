# Friction: round 159, a search can't be told whose presses to keep (2026-12-28)

Task: find three teammates that make a good team in which Estella's own kit matters. Branch worktree-agent-a90b604cd33f50846, merged at
2af3a81b. Two points.

## 1. The guided search can't be told to keep an operator's presses

- **What happened:** the owner wants a team for an operator they like, so a list that never presses her battle skill is no answer, whatever
  it deals. Beside Rossi and Akekuri every search for damage dropped Estella's battle skill, and her combo with it (nothing else there lights it).
  Neither `efsim rules --guided` nor `gear-loop` can be told otherwise. I wrote a walk of my own (100 lines) from the search's
  parts: `listEdits`, `rolloutEdits` and `nearbyEdits`, a candidate counted only when both presses come at least four times a fight. Its
  first version left the example checks out and "found" 0.7% by cutting off Akekuri's ultimate. The second found a list that is
  1.7% better for a casual player than the one the searches had ended with (2.4% worse for the 0.3 s one), so the search had also missed something.
- **Cause:** a candidate is judged by its gain, its complexity and the example checks (packages/cli/src/guided.ts, the loop over `passed`
  that calls `checksOf`). There is no place for a condition the user sets. The runs already hold what one needs: `ListRun.presses` in ruleruns.ts.
- **Suggestion:** `efsim rules … --guided --keep-press <operator>.<battle|combo|ultimate>[=<n>]`, repeatable, n a fight and 1 by default. A candidate whose
  runs press it less often on average is refused before the judging, in the screen already, so that it takes no place among the best; the same for the
  plainer versions (`--ladder`), the list `--out` writes and the starts of `--settle`. An input list that presses it less often is refused
  by name before the first fight. (`--keep` alone is taken: `gear-loop` has it for gear.) The report's end says how often each kept press came. `gear-loop` hands the option on to its searches. An option of the search only: it changes no fight, so
  no `PlayOptions` field. Not tried in guided.ts; my walk shows that the condition works as a filter on candidates.
- **Weight:** 3
- **Files:** packages/cli/src/guided.ts, packages/cli/src/searchstarts.ts, packages/cli/src/gearloop.ts, packages/cli/src/commands/rules.ts,
  tests/rule-searches.test.ts, docs/design/rules.md
- **Why it helps:** the next "I like this operator, make them matter" is one command with every check of the search in it, not a second search
  that has to learn them again. The risk: a kept press that costs a lot goes unseen, so the report should also give the gap to the best candidate it refused.

## 2. A worktree without a commit was gone after an interim hand-back, its found lists with it

- **What happened:** the brief asked for an interim table after the searches, then I was resumed. In between, the worktree, its branch and all
  of scratch/ were deleted. I had committed nothing: everything I had was git-ignored (scripts, the table of 1,540 trios, the found lists). The scripts came
  back out of my transcript; the trios (48 minutes) and everybody else in her place (37 minutes) were played again, about 100 minutes with the
  smaller runs, and most found lists were lost.
- **Cause:** I didn't see what deleted it. The likely one: an agent's worktree is removed when the agent ends and git sees no change in it, and
  git doesn't see scratch/. Nothing says so: CLAUDE.md tells an agent to commit before a long run, not before handing back, and warns the lead about scratch/
  only for the removal after a merge.
- **Suggestion:** (a) `node scripts/runstate.ts --where` ends with a line when the branch has no commit beyond main and scratch/ holds rule lists or
  `.jsonl` rows: "nothing is committed: this worktree may be removed when you hand back; not in git: <n> rule lists, <m> row files". (b) One sentence in
  CLAUDE.md's friction or lead section, for every brief with an interim hand-back: "Before an interim hand-back commit the found lists
  (examples/variants/) and the scripts and rows the next part reads (scripts/probes/<topic>/)". One commit is enough if the cause is as above. No script can stop the removal itself.
- **Files:** scripts/runstate.ts, tests/runstate.test.ts, CLAUDE.md
- **Why it helps:** it saves a round in parts its searches, here about 100 minutes of runs and the time to put the scripts together again. It costs a line.

## What worked well

- `with-lock --each --lanes 1`: one file of jobs ran for hours beside two other rounds, and `--from` took up what was left.
- `team-pages.ts` with a .forms file: no number on the new page was copied by hand, and it named two sentences whose numbers had turned.
- The lean core: 1,540 trios on several lists each in 48 minutes of one thread.
