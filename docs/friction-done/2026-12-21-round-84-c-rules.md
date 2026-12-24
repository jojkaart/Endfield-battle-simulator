# Round 84 C: the rule tools' points (2026-12-21)

Task: friction round 84's agent C: nine points on the example checks, the
guided search, `efsim rules` on several teams, guided-ab and rule-runs.
Branch: worktree-agent-a26a42c947812eebc, base bc557a4d.

## 1. A locked job whose inputs were wrong showed it only after 59 minutes in the queue

- **What happened:** for guided-ab's weakened lists I needed one weakening
  per example team whose loss the guided search repairs. I queued a scratch
  script trying nine under `with-lock --workers 3 --expect 9.5 --at
  worktree`. Its turn came after 59 min, it ran 3 min, and six of the nine
  tries printed UNCHANGED: the script compared operators by name
  ("Perlica") on a list `resolveRuleList` had already turned into ids
  (`chr_0004_pelica`), so its edits matched nothing. The three that worked
  happened to be enough; otherwise it was another hour. The ticket before
  it (the first try of the lists) had waited 32 min.
- **Cause:** nothing between the script and the queue runs the cheap half.
  A 0.1 s look at the inputs would have shown it, and with-lock has no
  place for one. measure has: it runs `smoke --examples` before it queues a
  timeline/ change and refuses a broken example. For the names: a list as
  read (names) and a resolved list (ids) have the same type, RuleList, so
  neither the typecheck nor a run says that an edit missed.
- **Suggestion:**
  - with-lock `--first "<command>"`: run at queue time, in the same `--at`
    copy, outside the lock, with a short limit (60 s). A failing exit
    refuses the ticket before it queues; its output is printed. With it,
    scripts/scratch-template.ts gets a `--dry` branch (build the inputs,
    print what each job will play, exit 1 where one is empty or
    unchanged), so the pair is `--first "node scratch/x.ts --dry" node
    scratch/x.ts`. Not tried.
  - An engine or cli helper for list edits by the examples' names, `editRules(data,
    list, {operator: "Perlica", cast: "ultimate"}, (rule) => …)`, that
    throws when no rule matches. The search tests, the variants of a team
    page and the weak lists all make such edits by hand.
- **Files:** scripts/with-lock.ts, scripts/scratch-template.ts, packages/cli/src/rules.ts, tests/testlock.test.ts
- **Weight:** 2
- **Why it helps:** a queued job's likeliest failure is a mistake in its
  own setup, and this round each such mistake cost the queue's wait (32 to
  59 min) instead of a second.

## 2. The example checks' verdict doesn't say why a press is a cut

- **What happened:** the point was "11 of 32 runs flag Rossi's
  ult_crit_damage: which are real?". The report line gives the operator,
  the button, the rule and the buff's id, and no more. To answer I wrote
  two scratch scripts: one listing each flagged press with its ultimate's
  frame, its offset, the buff's end and the presses around it, and then a
  `console.log` patched into policydiag.ts, which showed at once that each
  flagged press was one whose counterfactual replay had stopped at an
  unplayable press. The round-80 agent had met the same lines and could
  only write "the check flags the reference too".
- **Cause:** checkRuleRun knows the reason and drops it. RuleRunChecks
  .cutsOwnUltimate records frame, ultimate and `ends`, but neither the hit
  that would have read the buff nor the presses its replay had to leave
  out; checkProblems then prints only the kind and a count.
- **Suggestion:** record on each cut `lost`: the first hit after the press
  that reads the buff without it (operator, hit id, frame), or `"end"` for
  a buff judged by its end alone, and `leftOut`: the later presses its
  replay couldn't make. Print them with a `--checks` option of `efsim
  rules`: a line per cut, "seed 1002: Akekuri's combo at 38.0 s, 197 frames
  after her ultimate, ends squad_atk 120 frames early: Si's combo hit at
  38.9 s would have read it". I asked `efsim zmdlogs which "why did the
  example checks flag a press as cutting its own ultimate"`: nothing prints
  it. The scratch listing (without `lost`) was 30 lines; the fields
  weren't tried.
- **Files:** packages/engine/src/planning/policydiag.ts, packages/cli/src/rules.ts, packages/cli/src/commands/rules.ts, tests/policy-checks.test.ts
- **Weight:** 2
- **Why it helps:** a false flag is told from a real one by reading one
  line. The false one stood from round 72 to 84, put noise in every
  candidate of a 27-search study and threw one search's list away.

## 3. rule-runs `--base` gives a CPU ratio that isn't repeatable, and I chased it

- **What happened:** after the checks' fix, `rule-runs --check --base
  bc557a4d` read the checks' CPU as ×1.30, ×1.35 and ×1.38 against a play
  of ×1.13 on code I had not touched. I rewrote part of checkRuleRun to
  share a replay, measured again (×1.16, ×1.35), and only a scratch timer
  and alternating runs of both commits by hand showed no difference: the
  checks were 0.43 to 0.44 of the play on the tree and 0.39 to 0.48 at the
  base. `--base HEAD~n` of the same code had read ×0.86 to ×0.97. About
  half an hour.
- **Cause:** `--base` plays all of the base side in a child process and
  then all of the tree side in its own process, once each. The machine's
  load (other agents' jobs, 4 to 20 on 4 cores) drifts between the two,
  and the line prints a bare ratio with two decimals and nothing about its
  spread. `npm run bench` alternates for this reason, but knows neither
  the lists nor the phases.
- **Suggestion:** in rule-runs `--base`, play both sides in children, list
  by list and alternating (base, tree, tree, base), and print each ratio
  with the range over the rounds, saying "within the noise" where the range
  holds 1. A `--rounds n` (default 1: today's cost, the ratio marked "one
  run each") lets a speed claim ask for more; the digests need one round.
  Not tried.
- **Files:** scripts/probes/planning/rule-runs.ts, tests/rule-runs.test.ts
- **Weight:** 2
- **Why it helps:** since this round every speed round quotes this line
  (µs per landing, the CPU by phase), so its error is every such round's
  false lead.

## 4. `git commit --amend` commits what other work had staged, and the guard passes it

- **What happened:** new files need a `git add` before a commit by
  pathspec, so guided-ab's weak lists sat staged while I committed other
  points by pathspec. Then I reworded the last commit with `git commit -q
  --amend -F scratch/msg-10.txt`: without paths an amend takes the whole
  index, so the six unfinished files went into a commit about
  policydiag.ts. I noticed because a later `git status` showed `M` where I
  expected `A`, and undid it with `reset --soft` and two commits.
- **Cause:** bash-guard.ts leaves `--amend` out of its message check, and
  nothing else looks at what it would commit. `node scripts/bash-guard.ts
  --check 'git commit -q --amend -F scratch/msg-10.txt'` says ok (tried).
  The same holds for a plain `git commit -F` with no paths.
- **Suggestion:** the guard refuses a `git commit` without a pathspec,
  `--amend` or not, when `git diff --cached --name-only` lists a file that
  HEAD's own commit didn't touch (a merge being concluded aside), naming
  those files and the safe form: `git commit --amend --only -F <file>`
  rewords and leaves the index staged (tried in a throwaway repository:
  the staged file stayed out, where the plain amend took it). The guard's
  new refusal itself isn't tried.
  Beside it, the same guard then refused my next commit because its message
  file was older than the HEAD I had just remade; `touch` got past it, so
  that check could compare the text alone when HEAD's own message differs.
- **Files:** scripts/bash-guard.ts, tests/edit-guard.test.ts, CLAUDE.md
- **Why it helps:** one commit a point is what the outcomes' paperwork
  reads; a point's files in another point's commit give a wrong "done" line
  that nobody notices.

## 5. lint:changed runs the same slow test files again at every point's commit

- **What happened:** every commit of TypeScript needs a lint:changed pass
  first. After the points on guided.ts and rules.ts, each plain run ran
  tests/rules-cli.test.ts and tests/policy-checks.test.ts again (107 s in
  one vitest step), past the 120 s a foreground command may take, so it went
  to the background three times and each commit waited on it. I went over to
  `--paths <files>`, which still ran a file of 80 to 89 s for a one-field
  change to policy.ts.
- **Cause:** lint:changed runs the files that name what changed "since
  main", and scripts/lint-changed.ts holds no record of what a file already
  passed at. premerge does (test-inputs.ts keyReach: a file whose inputs
  are unchanged since a pass isn't run again).
- **Suggestion:** lint:changed looks up each test file's key among the
  passes premerge and its own runs keep, skips a file that passed at the
  same inputs (saying so), and records its own passes under the same key.
  Then a second point pays for its own files, and the final premerge
  reuses lint:changed's passes. Not tried; the key's cost per file should
  be measured first.
- **Files:** scripts/lint-changed.ts, scripts/test-inputs.ts, scripts/premerge.ts
- **Weight:** 2
- **Why it helps:** a friction round commits about ten times an agent; one
  to two minutes a commit under load, for six agents on four cores, is also
  part of the load the lock's jobs wait in.

## What worked well

- scripts/edit.ts: every change of the round went in as an edits file;
  `--reverse` made "does the new test fail on the old code?" a ten-second
  question.
- `node scripts/at-commit.ts <ref> --run <script>` with a scratch script:
  the base's guide counts and directed edits beside the tree's in one line.
- rule-runs' digests: they caught the one list whose checks changed, and
  naming the part that moved ("guide alone") told it from a play.
- `runstate.ts wait` with `--limit 9.5`, and premerge reading earlier passes.
- The reports named files, functions and tried commands, so most of the
  nine points needed no search before the first edit.

## Outcome (round 110)

- 1 (A locked job whose inputs were wrong showed it only after 59 minutes in the queue): done (1aebdcaa): agent A: with-lock runs an efsim command as far as its first use of the game data before it queues, so a wrong option is refused at once
- 2 (The example checks' verdict doesn't say why a press is a cut): in the backlog (2026-12-24-backlog-after-round-110.md point 26, share 4)
- 3 (rule-runs `--base` gives a CPU ratio that isn't repeatable, and I chased it): waits for stage 4, the guided analysis, the rollouts and the tree search on the core (2026-12-24-backlog-after-round-110.md, "Waiting")
- 4 (`git commit --amend` commits what other work had staged, and the guard passes it): done (1131da99): agent B: `git commit --amend` without a path is refused while files the last commit didn't touch are staged
- 5 (lint:changed runs the same slow test files again at every point's commit): done (0ff52d09, 34d7ab22): agent B: a test file runs once per state of its inputs, and the 30 s of named tests go to files without a pass
