# Round 84 D: the unaided simulation's questions from kept runs (2026-12-21)

Task: friction round 84, agent D (base bc557a4d, branch worktree-agent-a11100c76f29af127): nine points of the round-74
reports, most of them new options of `efsim zmdlogs unaided`.

## 1. A usage line's wording failed premerge, and nothing before it runs that test

- **What happened:** premerge's only failure was tests/which.test.ts, which asserts that `zmdlogs which "window openings
  passed over by another operator's press"` answers scripts/probes/timing/window-openers.ts first. The usage lines I
  wrote for `unaided --windows … --summary` held every word of that question and ranked above the probe. The fix was a
  rewording, but it came after about half an hour in the lock's queue and 14 minutes of suites, and took a second
  premerge. `lint:changed` had passed before every commit of the branch.
- **Cause:** which.test.ts reads all of the zmdlogs usage, docs/design/data.md's table and every script's header as
  text, but isn't registered as a source-scan test, so lint:changed picks it neither by scan nor by name (`node
  scripts/test-inputs.ts --related packages/cli/src/commands/zmdlogs/unaided.ts --named`: "0 of them name a declaration
  changed").
- **Suggestion:** give tests/which.test.ts the header line `// scans: packages/cli/src/commands/zmdlogs/, scripts/,
  docs/design/` (registry-checks.ts headerScans). Tried: with it `registryChecks(["packages/cli/src/commands/zmdlogs/unaided.ts"])`
  includes the file, without it not; I did not run a whole lint:changed with it. The test takes 2 seconds.
- **Files:** tests/which.test.ts
- **Why it helps:** every round that adds a view option or a probe can trip this; it would show in the first
  lint:changed instead of after an hour of queue. Cost: 2 seconds on each lint:changed of a view or script.

## 2. lint:changed holds the tree still for two to three minutes a point

- **What happened:** nine points committed one by one meant about a dozen lint:changed runs, and the tree may not change
  while one runs: it reads the changed files' hashes before its checks, so an edit meanwhile leaves the commit refused.
  I wrote the next point's edits to scratch files and waited. Once I didn't: I ran `runstate.ts wait scratch/lint.txt
  lint-changed` right after starting a new run into the same file, it answered at once from the previous run's done
  line, and I applied the next point's edits under the running lint. The commit was refused, and the way back was
  `edit.ts --reverse`, another lint, the commit, the edits again and one more lint: about ten minutes.
- **Cause:** measure, smoke and team-ab fix their code when they start; lint:changed, the check run most often, reads
  the live tree. And `runstate wait` can't tell a done line written before it was called from one of the run it is
  waiting for (reusing the output file was my mistake: CLAUDE.md asks for a new file per run).
- **Suggestion:** `lint:changed --snapshot`: copy the tree at the start as `verify-at --snapshot` does, run every check
  there, and write scratch/lint-changed.json of the tree it came from with the snapshot's hashes, so the commit guard
  accepts those contents, committed by `commit-hunks.ts --edits` or `edit.ts --reverse` if the tree moved on. And
  `runstate wait` says a done line's age when the line was there at its first look ("already there, written 4 min
  ago"). Neither tried.
- **Files:** scripts/lint-changed.ts, scripts/verify-at.ts, scripts/runstate.ts, tests/runstate.test.ts
- **Weight:** 2
- **Why it helps:** a round agent commits each point before the next, so this wait is paid once a point by every agent.
  Risk: a snapshot's vitest cache is cold, so the run may take longer; measure it before making it the default.

## 3. The modifier census has two names for one stage factor

- **What happened:** checking the census's new rows on c6d8 (Hard 11) I read "stage factor ×0.1 −0.91 M, never sim" and
  "break phase buff_eny_0090_wgabyss_State_Cold_hdg010 ×0.1 +0.16 M, check never": the same ×0.1 on both sides, counted
  as two of the fight's three largest keys. It isn't Hard 11's alone: 94e2's plain factor is `stage factor ×0.05` on the
  check's side (120 hits) and `stage factor ×0.05 (stageFactors)` on the simulation's (104 hits).
- **Cause:** a modifier with no kit or game buff is keyed by its source text (modifier-census.ts censusKey), and three
  places word this one differently: packages/logs enginecheck.ts stageModifiers, packages/engine situation.ts
  scenarioFactorModifiers (which adds the window's why) and stagerules.ts breakPhaseModifiers (the phase's buff). The
  engine's also carry an element where the check's has none, so equal values would still compare as different.
- **Suggestion:** in censusKey, `if (/^(stage factor|break phase) /.test(m.source)) return "stage factor";` and leave the
  element out of that key's compared values. Tried on 94e2 and c6d8: the four keys become one, 0.06 M over the 59 hits
  where only one side has it, and what the keys explain goes from 0.58 M to 1.55 M of the
  1.25 M gap. Then print the whole census again: the numbers for stage fights quoted in docs/open-problems.md predate it.
- **Files:** scripts/probes/unaided/modifier-census.ts, tests/unaided-census.test.ts, docs/open-problems.md
- **Why it helps:** the census is the first tool for "which buffs do the simulation's hits lack", and on every fight
  with a stage factor its top keys are now an artefact that hides the real ones and distorts the explained total.

## 4. Each new option of `zmdlogs unaided` is edits in six or seven places of one function

- **What happened:** this round added `--by-hit`, `--stagger`, `--summary` and `--offsets`. Each needed its usage lines,
  its option, `replays` (does it replay or read kept runs?), the `questions` or `states` list, the refusals of `--top`,
  `--list`, `--diff` and `--json` that name which question they go with, and its branch in `run`, whose place among the
  others matters. `--stagger` had seven edits in the module, `--by-hit` seven.
- **Cause:** packages/cli/src/commands/zmdlogs/unaided.ts (467 lines) now answers about a dozen different questions
  through one hand-ordered `run`, and which options go together is spread over a dozen `throw` lines.
- **Suggestion:** a table in the module, one entry a question: its flag, `reads: "kept" | "replays"`, the modifiers it
  takes (`top`, `list`, `diff`, `json`, `within`), and `run(runs | logs, values)`. `replays`, the "one of" refusal and
  the "goes with" refusals are then derived from it. tests/unaided-questions.test.ts's refusal cases pin the messages.
  Not tried.
- **Files:** packages/cli/src/commands/zmdlogs/unaided.ts, tests/unaided-questions.test.ts
- **Weight:** 2
- **Why it helps:** every unaided round adds questions here; a forgotten place is a view that replays 97 fights behind
  the lock when kept runs would serve, or an option silently ignored.

## 5. packages/logs/src/unaided.ts mixes the simulation with its printing

- **What happened:** adding a field to UnaidedRun meant reading the whole module, 1348 lines then and 1507 now, one of
  the largest reads of the round, though the run itself (unaidedRun, judge, held, gateAt) is about half of it. The rest
  is tallies and lines: fights, operators, holds, hits, windows, openers, the queue.
- **Cause:** unaidedab.ts, unaidedlocks.ts, unaidedstate.ts and unaidedbyhit.ts were split off by question, but the first
  views' lines stayed with the run and grew.
- **Suggestion:** move the lines and their tallies to unaidedlines.ts with scripts/split-module.ts. The dry run works:
  `node scripts/split-module.ts packages/logs/src/unaided.ts --to unaidedlines.ts=unaidedWindowLines,openerCounts,openerCountWords,queueWords,simOpenerLines,gateCounts,unavailableCounts,unavailableLines,gateWords,unaidedFightLines,unaidedOperatorRows,unaidedOperatorLines,sumTeammateSkills,teammateSkillWords,unaidedHoldsLines,unaidedHitLines
  --dry-run` moves 16 names, rewrites three importers and exports nine helpers; the types only the lines use should
  move too.
- **Files:** packages/logs/src/unaided.ts, packages/logs/src/unaidedab.ts, packages/logs/src/unaidedlocks.ts, packages/logs/src/index.ts
- **Why it helps:** the next unaided accuracy round edits the run's gates and reads half the text. Risk: a branch
  editing unaided.ts at the same time conflicts, so do it first in a round.

## Reproduced, already fixed

The guard's refusal of a fully kept `unaided --all` view depends only on where stderr is redirected, the same three
times out of three: with `--kept-from 1bb0a61c --by-hit`, `> a.txt 2> a.err` passes, while `2> a.err > a.txt` and
`2>/dev/null | …` are refused (the `2` is left over as an argument). Agent A's 3bb7a5c9 this round fixes how the guard reads
redirections (the round-74-a-teammates report point 3); I ran the forms against this branch's guard, not A's.

## What worked well

- `scripts/edit.ts` with one edits file a point, `--dry-run` and `--reverse`: multi-file edits written while a check ran,
  and taken out whole when I had applied them too early.
- The unaided job strips only `landings`, so new fields of UnaidedRun were kept with no worker change and no format
  bump, and one `measure --base … --unaided` both proved nothing moved and filled the views for 97 fights.
- The lead's base measure: both sides' unaided comparison cost one side.
- `lead-files.ts --record kept:unaided` and tests/fixture-data.test.ts (it caught the one new function that didn't start
  with fixtureData).

## Outcome (round 110)

- 1 (A usage line's wording failed premerge, and nothing before it runs that test): in the backlog (2026-12-24-backlog-after-round-110.md point 11, share 2)
- 2 (lint:changed holds the tree still for two to three minutes a point): done (0ff52d09): agent B: a test file runs again only when its inputs changed; no `--snapshot` to edit on during the run, since the wait it was for is mostly gone
- 3 (The modifier census has two names for one stage factor): in the backlog (2026-12-24-backlog-after-round-110.md point 32, share 5)
- 4 (Each new option of `zmdlogs unaided` is edits in six or seven places of one function): closed: three commits touched the view since (551da7b8, 69376591, f626a393); once (hit by one report, and a fix costs more)
- 5 (packages/logs/src/unaided.ts mixes the simulation with its printing): closed: three commits touched the view since (551da7b8, 69376591, f626a393); a split of unaided.ts would cost more than those edits did
