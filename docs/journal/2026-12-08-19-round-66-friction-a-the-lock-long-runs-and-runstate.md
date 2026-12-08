## 2026-12-08: Round 66 friction A: the lock, long runs and runstate

Goal: agent A of friction round 66 (base 62742bc): seven points on the test lock, bench, waiting on
long runs and runstate.ts, behaviour-preserving (no log or team number moves).

Done:
- **bench's estimate** (the round-65-speed report point 1, the round-65-test-time report point 1): a
  locked bench's ticket expects runs × the sum of its commands' recorded medians (testlock.ts
  commandMs, by shellLabel over every lock kind: `npx vitest run` reads tests:vitest and
  premerge:vitest), 10 min a run for a command never recorded, said at queue time; `--expect <min>`
  declares another. A declared estimate (Ticket.declared) wins over the label's history, with-lock
  `--expect` too. Each bench's label names its variants; `--status` shows its run (`at [b 1/2]`).
- **A claimed ticket behind the side lane** (the round-65-test-time report point 2): a premerge, test
  suite or exclusive job waits for the running short job in its waiter, naming it, and only then marks
  its start (Ticket.running); `--status` says "claimed …, not running yet: waiting for the side lane",
  the play-forward starts it at the short job's expected end, the history counts from the start.
- **Ticket.answers** (the round-64-measure-identity report point 5): a measure writes what it computes
  on its ticket, its commits resolved in its own worktree; coveringPeers reads it, the command only
  for an older ticket (two hunks in agent B's measure.ts, committed alone).
- **Locked views** (the round-65-unaided report point 1): at the base the view under the lock is
  already a new process testlock.ts starts when the turn comes (checked: during the wait flock had no
  node child), so a fix made while it waits reaches it; the report's agent requeued on a wrong belief.
  The queue-time line, viewlock.ts's header and docs/design/tests.md now say so; no `--live` needed.
- **`runstate.ts wait <file> [job]`** (the round-64-lint-premerge report point 3 with two others):
  blocks to a done line, a STOPPED run, a missing file or 115 min, exit 0/1/3/75; "The waiting rule"
  in docs/design/tests.md, the CLAUDE.md line proposed in docs/for-the-lead/round-66-a.md.
- **runstate's `<sub> --help`** (the backlog-after-round-64 point 3): printSubcommandHelp at its
  entry, and main acts on no `--help`; SUBCOMMANDS_UNANSWERED is empty.
- **rule-runs' quick check** (the round-65-speed report point 5): `--team <name> --seeds 4 --quiet`
  outside the lock (2.5 s a team) named in its header, the probes README and docs/design/rules.md.

Decisions: the bench's computed sum is declared (the label's history would otherwise win over it,
as every with-lock `--expect` silently did); the side-lane wait happens in the waiter before the
flock chain, so the start is known without wrapping the command.
