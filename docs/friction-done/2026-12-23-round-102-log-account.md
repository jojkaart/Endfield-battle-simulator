# Round 102: a played log's account, and Typhoeus's unaided loss (2026-12-23)

Task: a summary, always printed, of what a log's replay or simulation
rejected; then why Typhoeus loses aerial shots in the unaided simulation.
Result: the account, a 3-frame tie rule in the unaided run, and a plan for
combo-window-press. Branch: the worktree agent-aff25e01cfb75d8d8, base
df786f42.

## 1. A rule's own base rate is asked last, and it was the question

- **What happened:** the plan "a press uses its icon up" stood for hours on
  counts of presses made (fresh or used icon first, which triggers explain
  15 presses). The number that decides it is how often a used window that
  could be pressed is pressed at all (5 of 185). It took ten minutes once
  asked, from rows round 94's probe already knew how to collect. Round 49 had
  made the reading the default without it.
- **Cause:** the timing probes start from the logged presses. A window nobody
  pressed leaves no row unless a probe looks for it.
- **Suggestion:** in docs/design/assumptions.md's head and the probes'
  README: a reading that keeps something available states how often it was
  up and left alone, against the ordinary case. `efsim zmdlogs gates` could
  print it per operator, since it has the window stretches.
- **Files:** docs/design/assumptions.md, scripts/probes/README.md, packages/logs/src/gatesview.ts
- **Weight:** 2
- **Why it helps:** it would have stopped `kept` in round 49.

## 2. An engine rule nobody had checked looked like a fact

- **What happened:** "an operator's own combo doesn't open its window" sits
  in actions.ts as a plain `break` with a comment that states it. It is
  marked [ASSUMED] in docs/engine-rules.md (K20) and in no registry, so
  `efsim assumptions` doesn't show it. It hid Kay's trigger, and round 49's
  reading was made to explain her presses instead.
- **Cause:** the registry of open readings covers rules someone doubted.
  Rules tagged [ASSUMED] in the docs are never counted against it.
- **Suggestion:** `efsim assumptions --unregistered`: the [ASSUMED] lines of
  docs/engine-rules.md that name no registered reading, so a round can pick
  them off. The comment at the code's place says "assumed, K20".
- **Files:** docs/engine-rules.md, packages/cli/src/commands/assumptions.ts, packages/engine/src/timeline/actions.ts
- **Weight:** 2
- **Why it helps:** the wrong rules left are likely among these.

## 3. One small variant needs three formats

- **What happened:** the same edit was needed as an edits file (`measure
  --variant-edits`), as a diff (`with-lock --patch`, `at-commit --patch`) and
  as a registered reading (`rules --variant`). I made diffs by running
  `tried.ts new` and moving the file out of docs/tried/.
- **Cause:** each tool took the form its first user had.
- **Suggestion:** `--patch-edits <file>` on with-lock and at-commit, as
  measure has it.
- **Files:** scripts/with-lock.ts, scripts/at-commit.ts, scripts/edit.ts
- **Weight:** 1
- **Why it helps:** one file per variant, usable everywhere.

## 4. A queued job finds out about its options after the wait

- **What happened:** `efsim rules --by-kind --variant` is refused, but only
  once the command runs, after the wait for the lock.
- **Cause:** with-lock checks a command's files before it queues, not its
  options; measure checks its own.
- **Suggestion:** a way to parse and refuse an `efsim` command's options
  without running it, which with-lock calls before it queues (`--each`: for
  every line).
- **Files:** scripts/with-lock.ts, scripts/lock-each.ts
- **Weight:** 2
- **Why it helps:** a slip costs seconds, not a queue.

## 5. A count over the hold-outs has no tool

- **What happened:** the plan needed one count over the hold-outs with a
  criterion fixed before. No probe reads them, rightly, so I wrote a scratch
  script that prints two totals, and tried it on the development logs first.
- **Cause:** measure is the only aggregate reader, and its numbers are fixed.
- **Suggestion:** a small runner for a probe's exported count: it runs it on
  the development logs and compares with the number the plan names, asks for
  the committed criterion's place, then prints the hold-outs' totals alone,
  a failed log as a count.
- **Files:** scripts/accuracy.ts, scripts/probes/README.md, tests/holdout-blindness.test.ts
- **Weight:** 2
- **Why it helps:** the discipline comes with the tool, and nobody handles
  hold-out ids in a scratch script.

## What worked well

- measure's Time gates line with the moved presses by name: the plan's list
  of 12 presses is that output.
- `cooldown-triggers.ts` keeps every opening with its trigger, so a new
  question was a function over its rows.
- `with-lock --each` for ten team runs.

## Outcome (round 110)

- 1 (A rule's own base rate is asked last, and it was the question): in the backlog (2026-12-24-backlog-after-round-110.md point 28, share 5)
- 2 (An engine rule nobody had checked looked like a fact): in docs/open-problems.md: rules marked [ASSUMED] that no reading names
- 3 (One small variant needs three formats): in the backlog (2026-12-24-backlog-after-round-110.md point 22, share 3)
- 4 (A queued job finds out about its options after the wait): done (1aebdcaa): agent A: an efsim command's wrong options are refused before the queue; a script's own inputs stay the author's to try first (no `--first`)
- 5 (A count over the hold-outs has no tool): closed: once: hit by one report, and a fix costs more than it has cost, two weighted
