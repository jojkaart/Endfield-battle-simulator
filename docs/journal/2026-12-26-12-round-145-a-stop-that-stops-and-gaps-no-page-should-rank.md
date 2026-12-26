## 2026-12-26: Round 145: a stop that stops, and gaps no page should rank

Goal: the three points of round 141's friction report.

- **A stopped job ends with all it started.** The signal went to the direct child alone, `flock` or npx, and what that had
  started went on without a ticket. scripts/stop-started.ts now finds every process under the stopped one, holds them still
  until the list is whole, sends SIGTERM to each and waits for their ends; what is left after 5 s is killed. with-lock and
  every job with a done line (premerge, smoke, snapshots: those that hold the lock over several steps) use it, and the
  ticket goes only then.
- **Why that and not a lock held while something runs:** Node doesn't hand the locked file on to what it starts, so under
  npm or vitest the lock would have been free with half of the job running. And whoever stops a job wants it gone.
- **Tried** on queue files of their own: `npm run efsim` in a guided search, the same in a copy (`--at`), `npx vitest` while
  it built the core with cargo (16 processes), smoke, and a shell that ignores SIGTERM (gone after 5.1 s). Each time nothing
  was left and the locks were free. Two tests hold it; both fail on the code before.
- **What it can't do:** a with-lock ended by SIGKILL stops nothing, as before. The lock then stays held while its command
  runs, though its ticket is gone.
- **`with-lock --each --lanes <n>`** runs at most n of its lines at once.
- **The team pages' script names the gaps no words should rank**, after a fill and with `--check`: between two teams, within
  `marginFor`, a table's rows included. Today 21, eight on Ink Melt's page and 13 on Mimino's. It doesn't see a gap between
  two pages.

Dropped: `flock --no-fork`, the report's own suggestion. It reaches the command itself, and nothing the command started.
