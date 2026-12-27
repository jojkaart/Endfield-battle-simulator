# Round 141: a stopped job goes on (2026-12-26)

Task: how much of a rotation search's result is luck. Some 45 searches of 5 to 30 minutes under the test lock, beside
two other agents. Branch: worktree-agent-a63bb70aa3a8beb71, base fcfa2521, merged at 8b066ef0.

Three points, by worth. The first is a fault on main that concerns every job under the lock; its mend is one word, tried.

## 1. A job whose with-lock is stopped goes on, without a ticket and with the lock

- **What happened:** I stopped two `with-lock --kind single` jobs. Both said `EFSIM-DONE … killed` and their tickets were
  gone from `--status`, and both searches were still running. I saw it only because I looked with `pgrep`.
- **Cause:** testlock.ts `lockChain` starts the command through `flock`, which forks. runLockedAsync's `onSignal` sends the
  signal to `flock`; that one dies, and the command never hears of it. The command has inherited the locked file, so the lock
  stays held. Tried on queue files of their own: 5 s after the SIGTERM the command was alive, with and without `--at`,
  and with two locks in a chain, as a premerge takes them, both were still held. With `--at` its copy of the code is removed under it as well.
- **Suggestion:** `flock --no-fork` at each place of `lockChain`: `flock` then becomes the command. The same trial: no process
  left, both locks free. Not tried: a command that starts others itself (npm, vitest), and holdLock. With a test that
  stops a busy job under a lock file of its own and finds neither the process nor the lock.
- **Until then:** after stopping a job, `pgrep -af <its script>` and stop what is left of your own.
- **Files:** scripts/testlock.ts, tests/testlock.test.ts
- **Weight:** 1
- **Why it helps:** what goes on takes a thread, may write its output over that of the run started in its place, and holds up
  whoever needs that lock, while `--status` says it is free.

Closed by round 145, 92d396a8: a stop ends everything the job started, then the ticket goes (scripts/stop-started.ts).
`--no-fork` alone would have reached the command and nothing it started.

## 2. `with-lock --each` can't be told how many of its jobs may run at once

- **What happened:** the brief allowed me one or two lanes of three. `--each` queues the next line as soon as the one before
  has its turn, so three ran, and I noticed after some minutes. I wrote a runner with a limit (30 lines) for the rest.
- **Suggestion:** `--lanes <n>`: in lock-each.ts `runEach` the next line waits until fewer than n of its own run. Default as
  today.
- **Files:** scripts/lock-each.ts, scripts/with-lock.ts, tests/testlock-hold.test.ts
- **Weight:** 1
- **Why it helps:** a round with three agents gives lanes in its briefs, and a batch of long searches is what `--each` is for.

Closed by round 145, eb133ca3: `--lanes <n>`.

## 3. A page ranks teams by gaps that are luck, and a fill doesn't say so

- **What happened:** a page ranked Perlica ahead of Mimino for a fast player at +3.0% ± 0.2, where two searches of one team
  end up to 12.8% apart. The ± beside it is that of the seeds and makes it look settled. I put such words right on two
  pages by hand; the lists are searched again after round 138, and then every such sentence is open again.
- **Cause:** what is "can't tell" is known to packages/cli/src/slot.ts `marginFor` alone. A fill prints rows that changed
  places and numbers that moved, not rows too close to be ranked.
- **Suggestion:** a fifth paragraph in what a fill prints (team-pages.ts `Again`): each `<case>/<other>` gain whose two cases
  play different teams (the forms know their scenarios) and that is smaller than `marginFor` of its player: "too close to
  rank". Two lists of one team stay out, for there the seeds' ± is the right one. Not tried.
- **Files:** scripts/team-pages.ts, packages/cli/src/slot.ts, tests/team-pages.test.ts
- **Weight:** 1
- **Why it helps:** the pages are what the owner chooses an operator by. Worth doing before the fast lists are searched again
  (roadmap step 7), not after.

Closed by round 145, 3fa7b856: named after a fill and by `--check`, those between a table's rows as well.

## What worked well

- Every search wrote its row as it ended (`--out <file.jsonl>`), so nothing was lost to stopped jobs, and other mixes of the
  same searches could be worked out later without playing again.
- After a container restart killed the premerge, the next one took over what had passed and was through in 84 s.

## Outcome (round 152)

- 1 (A job whose with-lock is stopped goes on, without a ticket and with the lock): done by round 145 (92d396a8)
- 2 (`with-lock --each` can't be told how many of its jobs may run at once): done by round 145 (eb133ca3)
- 3 (A page ranks teams by gaps that are luck, and a fill doesn't say so): done by round 145 (3fa7b856)
