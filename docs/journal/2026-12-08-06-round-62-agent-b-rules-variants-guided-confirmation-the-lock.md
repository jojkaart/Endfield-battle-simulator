## 2026-12-08: Round 62 agent B: rules variants, guided confirmation, the lock's side lane

Goal: friction round 62's agent B (base 75a0885): the rules lists, team-ab and the lock, nine points (11 weighted),
behaviour-preserving.

Done:
- `efsim rules` takes `--variant <id>=<r>[,…]` and `--scenario-variant <file>` (repeatable): a case grid of lists ×
  scenarios × readings, each case paired against the first on the common seeds and both starts (a scenario variant's
  second start is its zero companion when it has one, else the variant with the second's start energy); `--json`
  writes per-seed rows (the round-61-teams report point 1).
- `rules --json` with one list writes the report as a RulesRecord (rules.ts RULES_RECORD_KIND); team-ab reads it on a
  tree whose rules.ts has it and the prose `--per-seed` only for an older base (the round-60-lock-team-ab-rules report
  point 1); team-ab's queue path takes its lock, snapshot and stdout as LockedDeps, a test seam (point 4).
- A guided search ends with what `--out` carries against the input list (opener, filler, sets, rules removed and
  added), naming a kept edit whose rule `--out` left out as never fired as a deletion (the round-61-teams report
  point 2), and plays the out list against the input on 48 seeds from 2001 (`--verify-seeds`): `--out` is written
  only when the gain clears 2 se, else `<out>.unconfirmed`; the rounds' partial lists go to `<out>.partial` (point 3).
- command.ts `need(n, { atLeast: true })`: "takes at least n arguments" (the round-60-lock-team-ab-rules report
  point 3).
- with-lock `--at` copies the git-ignored folders a command names (up to 64 MB, else a warning) and the git-ignored
  paths a git-ignored JSON file it names lists (the round-61-teams report point 4).
- A `--kind single` job of one thread expected under 10 min (`--expect <min>`, else its recorded runs) runs as a short
  job in the side lane (testlock.ts singleLane; the backlog-after-round-60 point 3, the lead's decision).
- docs/design/tests.md "A kit test and the examples": the four team examples' kit tests read them relative to their
  casts already; kit-antal's fixed frame made relative (the round-61-teams report point 6).
- CLAUDE.md lines in docs/for-the-lead/round-62-b.md.

Checks: team-ab `--force` against 75a0885: every team +0.00% ± 0.00 (the base read through prose, this tree through
`--json`); snapshots:update: no change.

Problems: the first form of the over-cap folder refusal refused a command's own output folder; now a warning.
