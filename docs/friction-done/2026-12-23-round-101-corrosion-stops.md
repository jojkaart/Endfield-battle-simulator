# Round 101: two overlapping stops and a Corrosion's growth (2026-12-23)

Task: test two rules for a Corrosion made inside a time stop on the logs, then
simple changes of them, and put the best into both simulators. Branch
worktree-agent-a2f57f83ba45b3c41, base df786f42.

## 1. The ramp's readings follow the rule they are to judge

- **What happened:** `zmdlogs ramp` and logcheck.ts corrosionRamp keep only
  readings within a step of the replay's own (rampsteps.ts MAX_STEP_LAG = 1),
  and the hidden holds are placed from those readings, so each rule was judged
  after the holds had been moved to suit it. To see a rule's own error I
  patched a copy with three environment switches (the rule, the ramp's bounds
  off, a wider step lag). That copy's answers must not reach the answer cache,
  whose key knows no such switch.
- **Cause:** the hold placement takes every kind of bound or none
  (`hidden-holds: none`); no option leaves out the bounds of the clock under
  study, and the step lag is a constant.
- **Suggestion:** an option of logBuffReplay (not a reading a simulation knows)
  that leaves out bounds by HoldBound.kind, and a wider lag as an option of
  corrosionRamp; `zmdlogs ramp --unbounded` shows a fight so.
- **Why it helps:** any question about a clock that also places holds (ramps,
  runs, ticks) needs its error without its own help. Not tried as code.
- **Weight:** 2
- **Files:** packages/logs/src/logcheck.ts, packages/logs/src/rampsteps.ts, packages/logs/src/views.ts

## 2. A rule moves the hidden holds as well, and no view tells the two apart

- **What happened:** measure reports 7910 as plain 503 → 362. A hold had moved by
  0.17 s, a Corrosion stood 2 frames short of a step, and I took the first for
  the cause, in the docs and a commit message. The reviewer replayed each rule
  with the other's holds: the rule loses the hits with either.
- **Cause:** a replay places its holds itself, so two runs differ in both. The
  crossed run needed a script of the reviewer's own.
- **Suggestion:** `zmdlogs hits <fixture> --against <id>=<r> --holds-of plain`
  and the same for measure's `--explain-worse`: the second side with the first
  one's hidden holds, and the plain hits of all four.
- **Why it helps:** "is it the rule or the placement?" comes with every worse
  log of a timing change; this round answered it wrongly by looking.
- **Weight:** 2
- **Files:** packages/logs/src/logcheck.ts, packages/cli/src/commands/zmdlogs/hits.ts, scripts/measure.ts

## 3. Internal names in a probe's output became a wrong operator in the docs

- **What happened:** my probe printed `lizhiyan`; I wrote "Zhuang Fangyi" in
  docs/open-problems.md and in a message to the lead. She is Arcane.
- **Cause:** the ids' second part is another name than the game's, and a
  scratch script prints ids unless its author looks the name up.
- **Suggestion:** scripts/scratch-template.ts gives `data.operators[id].name`
  as the way to print an operator, beside its operatorId line for the other way
  round.
- **Why it helps:** no check sees a wrong name in prose.
- **Files:** scripts/scratch-template.ts

## 4. `tried.ts adopt` can't adopt what `tried.ts refresh` just wrote, and breaks the journal's links

- **What happened:** the held-back diff had gone in with a changed condition, so
  `adopt` asked for a refresh; after `refresh --commits` its `git rm` refused
  the file as modified. Removed by hand, it left 4 broken links in two journal
  entries, which adopt leaves out as history while check-links counts them.
- **Cause:** adopt calls `git rm` without `-f` on a file it has checked itself.
- **Suggestion:** `git rm -f` there once the hunks are found in the tree, and
  adopt turns the journal's links to the file into its name.
- **Why it helps:** every adoption of a diff that changed on the way.
- **Files:** scripts/tried.ts

## 5. team-ab says "unchanged" from one seed

- **What happened:** team-ab reported every example team as unchanged by this
  round's rule and skipped the 32 seeds ("report those as unchanged"). Round 99
  had counted 14 of 192 fights of the Perlica team that this rule moves (with
  the list it had then; round 98 has replaced it). With
  `--force` the change is +0.00% ± 0.00, which looked like two sides on the same
  code; the totals of 8 seeds, not rounded, showed one that differs, by 0.001%.
- **Cause:** its identity check plays one 300 s seed of a team's list, enough
  for a change that moves every fight, not for a rare one.
- **Suggestion:** its last line says "the one seed played is the same; a rare
  change may still move others: --force", and the forced table says how many of
  the seeds' totals differ at all.
- **Why it helps:** "no fight moved" and "moved too little to print" read alike.
- **Files:** scripts/team-ab.ts

## What worked well

- `measure --variant-edits`: two rules over every log in one run, the tree
  untouched.
- `team-ab` and `with-lock --at worktree` fix the code when queued.
- The brief's order (explain 7910 first, then cases, then changes) kept the
  largest number from deciding by itself.

## Outcome (round 110)

- 1 (The ramp's readings follow the rule they are to judge): in the backlog (2026-12-24-backlog-after-round-110.md point 33, share 5)
- 2 (A rule moves the hidden holds as well, and no view tells the two apart): in the backlog (2026-12-24-backlog-after-round-110.md point 33, share 5)
- 3 (Internal names in a probe's output became a wrong operator in the docs): closed: scratch-template.ts already prints the operator's name
- 4 (`tried.ts adopt` can't adopt what `tried.ts refresh` just wrote, and breaks the journal's links): in the backlog (2026-12-24-backlog-after-round-110.md point 16, share 2)
- 5 (team-ab says "unchanged" from one seed): in the backlog (2026-12-24-backlog-after-round-110.md point 22, share 3)
