## 2026-12-07: Friction round 58, agent A: the lock, bench and the test-time tools

Goal: the round-57 speed and test-time agents lost about 90 and 40 minutes of queue to locked jobs that read the
tree when their turn came; the rest of agent A's points were the test-time tools (bench, premerge's records, the
replay memo's trace). Base 37962eb, tooling only: no verdict moves.

Done:
- `with-lock --at <ref>|worktree [--patch f]… [--keep]`: an at-commit copy made at queue time (at-commit.ts
  `pinCopy`, a directory of its own per job, removed after, a signal included), the command run there; a plain
  with-lock command says at queue time, when a wait is expected, that it reads the tree at its turn. bench takes
  `--at` / `--patch` per command, `--lock` (one exclusive ticket after its copies), `--keep-output <dir>`, a stderr
  line per run and `EFSIM-DONE bench pass|fail|killed` (done-line.ts).
- rule-runs.ts `--base <ref>` (both sides, digests side by side); measure `--with-identity <ref>` and
  `--with-rule-runs <ref>` in measure's ticket (a note to agent B: measure.ts's --with-* options only).
- profile.ts keeps base profiles by the base's tree and the command (`--fresh`, `--base-from`).
- premerge's step rows carry the commit, the verdict, the timeouts and a re-run mark; test-times reads the trend
  from them (a crashed run left out). A hold expected in two minutes or less queues as a short job, named files
  estimated from their own latest times.
- vitest-progress names a file's slowest test past 40 s; `EFSIM_REPLAY_LOG` (replaymemo.ts) and `test-times
  --replays` count the replays per test file and fixture, hold-outs summed; BuffReplay's doc comment says a replay
  belongs to its fixture object.

Decisions: a pinned copy gets its own directory rather than scratch/at/<hash>, so removing it never pulls smoke's or
another ticket's copy from under it. rule-runs imports at-commit by namespace: it runs in an older base's copy too.
premerge's `--slowest` was already test-times' slowest tests (round 57): not built again.
