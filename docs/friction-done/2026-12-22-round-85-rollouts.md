# Rollouts from the rule lists' own fights (round 85, 2026-12-22)

Task: bring the tree search into the rule search: measure what other
decisions along a list's fight are worth, turn them into rule edits, and
wire them into `efsim rules --guided`. Branch
worktree-agent-ab1debf77c80763a6, merged at 816d6d0d. Stage 3 had to wait
for round 84 C's branch, which owned guided.ts.

## 1. A waiting with-lock ticket can't take newer code, so every fix loses its place

- **What happened:** five waiting tickets were stopped and queued again,
  each only because the code or the arguments had moved on: the Kay
  collection when the Si one beside it crashed, two Si runs when the
  owner's team changed, a collection when a decision record gained a field
  (`Decision.recent`), one `guided-ab` when the proposals' score changed.
  They had waited up to 47 minutes, and each new ticket waited again behind
  the others. Once I let an outdated run go ahead instead, and wrote code
  to read its rows (rollouts.ts `withRecent`).
- **Cause:** `npm run measure -- --repoint` points a waiting measure at the
  tree now, its place kept, but `with-lock --at worktree` fixes the copy
  when it queues and has no such command. Without `--at`, a job reads the
  tree when its turn comes, which rules out editing meanwhile.
- **Suggestion:** `node scripts/with-lock.ts --repoint <name>`: for this
  worktree's waiting ticket of that `--name`, make a new `--at` copy of the
  tree now, hand it to the waiting process (the way measure's repoint
  reaches its ticket) and remove the old copy; refused once the job holds
  the lock. New arguments after `--` replace the command. Not tried.
- **Files:** scripts/with-lock.ts, scripts/testlock.ts, scripts/at-commit.ts,
  tests/testlock.test.ts
- **Weight:** 2
- **Why it helps:** a found mistake costs seconds instead of the queue
  again, and nobody is tempted to keep a run they know is outdated. Risk: a
  repoint must not let a longer job keep a short job's place, so the
  estimate has to be asked again.

## 2. Work blocked on another agent's branch has no supported way to measure ahead

- **What happened:** the brief held stage 3 until round 84 C's branch was
  "on main". Its premerge had passed and the lead's integration branch had
  the merge, but the local `main` stayed at the old commit for over an hour
  more, and I polled `git log main` through it. In the end I
  wrote a scratch script that merged both sides without touching a branch
  (`git merge-tree --write-tree`, a temporary index, the conflict and my
  prepared edits applied, `git commit-tree`) and ran `guided-ab` at that
  commit with `with-lock --at <sha>`. That worked: the first stage-3 numbers
  came before the merge. The same lag happened once more near the end, when
  a queued premerge had to be stopped because round 86 was about to land.
- **Cause:** at-commit and with-lock copy one ref, with patches; neither
  makes a copy of "my branch merged with that one". And a brief that waits
  "for main" doesn't say which ref shows it when the lead gathers merges on
  a branch of their own first.
- **Suggestion:** `node scripts/at-commit.ts <ref> --merge <other ref>
  [--edits <edits file>]…`, passed through by `with-lock --at`: the merge
  tree of the two refs, the edits files applied on top, committed to no
  branch; a conflict no edits file resolves is refused, naming the file.
  And in docs/friction/README.md's rules for briefs: a stage that waits for
  another agent names the ref to watch, or the lead sends a message.
- **Files:** scripts/at-commit.ts, scripts/with-lock.ts,
  docs/friction/README.md
- **Weight:** 2
- **Why it helps:** the waiting agent measures its change against the other
  agent's code without editing a file it doesn't own. The copy is thrown
  away, so the real merge still has to be tested.

## 3. A crashed worker of a many-process probe leaves the ticket running

- **What happened:** the first `rollouts.ts collect --tree 8` ran three
  processes. Two threw within about a minute. The third went on alone for
  ten more, at 40% of the machine's memory, in one beam search of up to
  200,000 expansions (a branch of a few seconds normally takes about 120),
  and held the side lane while other agents waited. The rows are written per
  finished fight, so nothing was kept. I found out from `ps`, not from the
  log, whose last lines were the crash's stack trace.
- **Cause:** my own `shards` helper waits for every child before it looks at
  an exit code, as any quick `Promise.all` over children does. There is no
  shared helper for a probe that splits its work over processes, so each
  writes its own.
- **Suggestion:** a scripts/shards.ts `runShards(script, args, n)`: starts
  the children, stops the others at the first failure, prints which shard
  failed with its last lines, and ends non-zero; rollouts.ts uses it, and
  scripts/scratch-template.ts names it.
- **Files:** scripts/probes/planning/rollouts.ts, scripts/scratch-template.ts
- **Why it helps:** a broken run frees the lock in seconds and says why.

## 4. An engine error in a rule run is dropped in silence, or takes the whole search down

- **What happened:** the Ink Melt comparison ended "guided-ab fail" after
  its turn: a rollout met "13 landings of 11 planned" on an Ardelia ultimate
  (moments.ts `hitsMoments`), and the whole search failed with it. The same
  error in a candidate's own run says nothing at all: guided.ts
  `playOrDrop` drops the candidate in an empty `catch`. So the search may
  have been losing Ink Melt candidates to this error unnoticed, and nobody
  would have found it from the report.
- **Cause:** "the team can't play this list" (an operator without that
  button) and "the engine is wrong" are both an EngineError, and the first
  is expected there. `sampleDeviations` has the opposite fault: one
  deviation's error fails its whole fight.
- **Suggestion:** `playOrDrop` keeps each dropped candidate's text and
  message, and the report and the progress lines print them ("1 candidate
  couldn't be played: … : 13 landings of 11 planned"). `sampleDeviations`
  catches an EngineError per deviation and returns a count with the first
  message, printed the same way.
- **Files:** packages/cli/src/guided.ts,
  packages/engine/src/planning/rollout.ts, packages/cli/src/rolloutedits.ts
- **Why it helps:** engine errors that only odd rotations reach are found by
  the searches that reach them. Little risk: only output changes.

## 5. Comparing small changes to one rule takes a script and a folder of files each time

- **What happened:** to find the readable form of a found edit I compared
  the list with one rule's cue changed: "only under Lift", "Lift and Si's
  combo on cooldown", "Si's combo lit", and so on. That took five scratch
  scripts writing 36 list files, and each comparison then ran `efsim rules
  <scenario> <folder>`.
- **Cause:** `efsim rules` varies the scenario, the build, the controlled
  operator and the readings from the command line, but not the list, the
  thing a rules round changes most.
- **Suggestion:** `--rule-variant "<n>=<cue JSON>"` (repeatable; commas
  can't join, so several rules in one case are `"<n>=<json>;<m>=<json>"`,
  and `"<n>=drop"` leaves a rule out): each a case beside the list, paired
  against it, labelled with the changed rule in words (engine
  `describeRule`), through `caseGrid`; `--format --rule-variant … --out`
  writes the chosen one. Not tried.
- **Files:** packages/cli/src/commands/rules.ts, packages/cli/src/rules.ts,
  tests/rules-cli.test.ts
- **Weight:** 2
- **Why it helps:** turning a search's edit into one a person can follow is
  the last step of every rules round, and it would be one command.

## 6. The lock's heartbeat buries the run's own output

- **What happened:** progress went to one log per run, as asked, and the
  waiting lines went with it: one log holds 61 of them, about 400 characters
  each, before the six lines I wanted. Nearly every look at a log needed a
  `grep -v waiting`, and one plain read printed twenty of them into my
  context.
- **Cause:** testlock.ts prints a full line every minute (`HEARTBEAT_MS`),
  with the holder, the queue and two hints, however long the wait.
- **Suggestion:** the full line at the start and whenever the holder
  changes, otherwise a short one ("with-lock x: waiting 34 min, ~12 more")
  every five minutes. First check that scripts/runstate.ts `wait`, which
  prints the last line, still finds the estimate in the short form.
- **Files:** scripts/testlock.ts, scripts/runstate.ts, tests/testlock.test.ts
- **Why it helps:** logs that can be read whole, by every agent that waits.

## What worked well

- `TimelineState` is persistent: going on from a fork of a rule run needed
  changes in `playRules` alone, and it was exact at the first try.
- `guided-ab.ts --weak` with CPU per side (round 84) was exactly the proof
  stage 3 needed.
- `efsim rules` on a folder of lists, paired on common seeds, and the seed
  ranges kept apart (1, 1001, 2001, 3001), which made fresh confirmations
  easy to trust.
- `scripts/edit.ts` for many exact edits at once, and its files kept: the
  stage-3 edits were ready before the merge and applied unchanged after it.
- `lint:changed` named the one registry test my new file had to join.

## Outcome (round 110)

- 1 (A waiting with-lock ticket can't take newer code, so every fix loses its place): done (e996f5e9): agent A: a ticket that ends before its run leaves its place to the same job queued again within 30 min; `measure --repoint` is deleted
- 2 (Work blocked on another agent's branch has no supported way to measure ahead): closed: once: hit by one report, and a fix costs more than it has cost
- 3 (A crashed worker of a many-process probe leaves the ticket running): waits for stage 4, the guided analysis, the rollouts and the tree search on the core (2026-12-24-backlog-after-round-110.md, "Waiting")
- 4 (An engine error in a rule run is dropped in silence, or takes the whole search down): waits for stage 4, the guided analysis, the rollouts and the tree search on the core (2026-12-24-backlog-after-round-110.md, "Waiting")
- 5 (Comparing small changes to one rule takes a script and a folder of files each time): in the backlog (2026-12-24-backlog-after-round-110.md point 25, share 4)
- 6 (The lock's heartbeat buries the run's own output): done (3ce5ac93): agent A: the waiting line is long once, then short every 5 min
