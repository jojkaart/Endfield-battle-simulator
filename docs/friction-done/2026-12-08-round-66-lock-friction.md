# Round 66 agent A: the lock, long runs and runstate (2026-12-08)

Task: friction round 66, agent A: seven points on the test lock, bench, waiting on long runs and runstate.ts,
behaviour-preserving. Branch worktree-agent-a329ad84ebc9bcd00, base 62742bc; merged into main.

## 1. A sub-agent can't use the waiting rule's background form: it polls in the foreground

- **What happened:** I wrote the round's waiting rule: a locked job's own background completion notice wakes you,
  and `runstate.ts wait <file> <job>` in background mode for a run whose notice you won't get. Then I waited on my
  own final premerge, which sat 40 min in the lock's queue. As a sub-agent I couldn't wait idle for a background
  notice: my run ends with my last reply. So I called `node scripts/runstate.ts wait scratch/premerge1.log premerge
  --limit 9.5` in the foreground seven times, under the Bash tool's 10 min cap, about 63 minutes in all. Each call
  ended with exit 75 and the file's last line: a queue heartbeat, then vitest progress lines.
- **Cause:** the rule (docs/design/tests.md "The waiting rule", and the CLAUDE.md "Long runs" block I proposed)
  assumes a session that can end its turn and be woken up. A sub-agent that hands back with SubagentHandback can't.
  It has only the foreground form, which the rule mentions only in passing (`--limit 9`).
- **Suggestion:**
  - Name both cases in the waiting rule and its CLAUDE.md line:
    - a lead or interactive session: start the job in background mode and let its completion notice wake you;
    - a sub-agent: `node scripts/runstate.ts wait <file> <job> --limit 9.5`, called again on exit 75, one call per
      9.5 min.
  - `wait`'s exit-75 line could show the queue's estimate rather than the last line: the run's last heartbeat with
    "estimated ~n min more", or the vitest progress count `[295/348]`, so the agent can see how many calls are left.
- **Files:** docs/design/tests.md ("The waiting rule"), docs/for-the-lead/ (the CLAUDE.md "Long runs" line),
  scripts/runstate.ts (waitDone's limit line), tests/runstate.test.ts
- **Why it helps:** every sub-agent ends with a premerge that usually queues. The documented form should be the one
  it can actually use, with a line that says how far along the run is.

## 2. A report point's cause didn't reproduce, and testing it took an undocumented private lock

- **What happened:** the round-65-unaided report point 1 said a locked zmdlogs view keeps the code it loaded at
  queue time. The friction process says to rerun the point's command at the base first. Doing that meant running a
  view under the lock while it waits, without queueing behind five agents' real premerges.
  - I found `EFSIM_TEST_LOCK_FILE` only by reading testlock.ts.
  - With it, I held a private lock (`EFSIM_TEST_LOCK_FILE=<abs>/scratch/lk flock <abs>/scratch/lk sleep 60` in
    background mode), queued `EFSIM_TEST_LOCK_FILE=… npm run -s efsim -- zmdlogs stack --all` behind it, and read
    `ps`. flock had no node child yet: the view is a new process at its turn. The point's cause was wrong, and the
    fix became a docs one.
  - Getting there took four calls, two TaskStops and a clean-up check.
- **Cause:**
  - `EFSIM_TEST_LOCK_FILE` (tests/testlock-hold.test.ts's own queue) appears in no header, doc or CLAUDE.md line.
  - Nothing says what a locked job runs when its turn comes. The answer is lockedRerun for a view and testlock.ts
    runLockedAsync for with-lock, but neither says so.
- **Suggestion:**
  - with-lock.ts's header and docs/design/tests.md's lock lines name `EFSIM_TEST_LOCK_FILE=<absolute file>` as a
    private queue for trying the lock's behaviour. `EFSIM_TEST_LOCK_FILE=<abs>/scratch/lk node scripts/with-lock.ts
    --status` works, and prints "test lock: free; 0 ticket(s)".
  - testlock.ts's header says plainly that the command under the lock is spawned after the wait, so it loads its
    code then. Round 66 put this in viewlock.ts's header and docs/design/tests.md, not in testlock.ts's header.
- **Files:** scripts/with-lock.ts (header), scripts/testlock.ts (header), docs/design/tests.md (the lock's lines)
- **Why it helps:** lock points come up every friction round. Checking one at the base should be one private queue
  away, not a code read, and a wrong cause shouldn't turn into an hour of building `--live`.

## 3. The brief named the functions a record is read in, not where it is written

- **What happened:** point 3 (Ticket.answers) had "may touch with a note: scripts/measure.ts ticketAnswers /
  coveringPeers". Writing the field took a third place in measure.ts, the `runLockedAsync(…)` call in its queue
  branch, plus a new helper beside ticketAnswers. I kept the helper private, because tests/holdout-blindness.test.ts
  lists every measure.ts export, and an export would have meant editing a test file nobody held. I committed it
  alone with a note, but it went beyond the brief's letter.
- **Cause:** the brief copied the report's Files line, which named the readers. CLAUDE.md's `lead-files.ts --record`
  rule (a record's writers first) covers engine records, not the lock's Ticket.
- **Suggestion:** for a point that adds a field to a record shared across files (a ticket, a run state, a kept
  record), the brief's "may touch" names the field's writer as well as its readers. Check by grep: here
  `rg -n 'runLockedAsync\(|holdLock\(' scripts` gives the ticket's writers.
- **Files:** docs/friction/README.md (step 2, the brief's file list), scripts/lead-files.ts (`--record`, if it should
  know Ticket)
- **Why it helps:** the agent stays inside its brief, and the other agent sees every place its file changed.

## 4. scripts/testlock.ts is 1050 lines: the Read tool cut it, and it mixes the queue and the processes

- **What happened:** the file's first read stopped at line 875 (the tool's size cap). Three points needed both
  halves: the queue rules (queueOrder, mayGo, runSchedule, statusLines) and the processes (Waiter, runLockedAsync,
  holdLock), so I read it twice.
- **Cause:** testlock.ts holds the pure queue model (tickets, order, schedule, estimates, history report) and the side
  effects (ticket files, flocks, holder processes, signals) in one module.
- **Suggestion:** split it with `node scripts/split-module.ts scripts/testlock.ts --to lockqueue.ts=<names> --dry-run`.
  The `--to` path is relative to the source's folder. Move the pure queue model out: queueOrder, mayGo, waitingFor,
  runSchedule, expectedMs, commandMs, statusLines, historyReport and waitOverlaps, tested in tests/testlock.test.ts.
  testlock.ts keeps Waiter, the flocks and the CLI.
  - A dry run of just the first four names warns that the two files would import each other through 16 names
    (HEAD_START, fairRank, same, mainLane, takesSideLane, the Ticket type, …).
  - So the move takes those helpers and constants along, or `--copy`s them.
  - Then run `node scripts/identity.ts --base HEAD`.
- **Files:** scripts/testlock.ts, a new scripts/lockqueue.ts, tests/testlock.test.ts
- **Why it helps:** a queue-rule change would read a 500-line pure module, and its tests wouldn't spawn anything.

## What worked well

- `node scripts/edit.ts` edits files: nine blocks of TypeScript with template literals went into testlock.ts in one
  call. When one block of a second file was malformed, the error named its line and nothing was written.
- `node scripts/identity.ts --base <base>` answered "nothing hashed can move" in seconds for a scripts-only branch.
- `node scripts/test-inputs.ts --related <files>` gave the named test files first: 13 files in about a minute
  covered every change before premerge.
- `snapshots:update` and premerge reused the earlier passes, and `premerge --preflight` caught nothing, as expected,
  in seconds.
- The friction README's "rerun the point's command at the base first" saved a `--live` mode that nothing needed.

## Outcome (round 68)

- 1 (A sub-agent can't use the waiting rule's background form: it polls in the foreground): done (3f58df8): agent E: the waiting rule's sub-agent form (`runstate.ts wait … --limit 9.5` in the foreground, again on exit 75), and wait's exit-75 line says how far the run has got.
- 2 (A report point's cause didn't reproduce, and testing it took an undocumented private lock): done (1e1696a): agent C: the lock's headers and docs name the private queue (`EFSIM_TEST_LOCK_FILE`) and when a command under with-lock loads the tree.
- 3 (The brief named the functions a record is read in, not where it is written): done (758ae33): agent E: `lead-files --record ticket[:<field>]`, and the friction README says a brief names a shared record's writers beside its readers.
- 4 (scripts/testlock.ts is 1050 lines: the Read tool cut it, and it mixes the queue and the processes): done (c06f845, cc2bf47): agent C: the lock's queue model moved out of testlock.ts into scripts/lockqueue.ts. The re-exports testlock.ts keeps for the move are left, in docs/friction/2026-12-09-round-68-measure-lock.md.
