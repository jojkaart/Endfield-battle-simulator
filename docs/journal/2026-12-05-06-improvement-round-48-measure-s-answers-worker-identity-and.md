## 2026-12-05: Improvement round 48: measure's answers, worker identity and named tests

Goal: round 48's agent A (tools and paperwork), eight points from the round-46-measure, round-46-structure,
round-47-combo-windows, round-47-stage-resources and round-47-statuses-and-bias reports, then the round's paperwork.
A tooling round: no number moves.

Done:
- **measure.ts's answers per log as one record** (a350b1a): SlotAnswers and AnswerSlot replace twelve per-slot maps;
  three measure runs at both commits printed the same summaries.
- **`identity --worker`** (3eb6edb): every job kind's answers at both trees' own workers on the verified logs and one
  several-targets log. At bb5fe81: every kind the same.
- **Every reach takes every hold-out** (89b926e): a kit `--variant-patch` too; docs/design/tests.md says a count of
  hold-outs selected by team is a per-operator split.
- **fetch-data** (ddfa2c4): the main checkout's plain run keeps every live worktree's added globs, `--prune` drops
  them.
- **The bash guard** (d1f3a73) refuses a foreground zmdlogs view that takes the test lock.
- **`test-inputs --related`** (d626515) lists the test files naming a changed declaration first (`--named` alone);
  smoke prints them and says when a timeline/ or assumptions.ts change reaches the whole suite.
- The paperwork: the five reports and round 46's backlog moved to docs/friction-done/ with their outcomes, the round's
  summary docs/friction-done/2026-12-05-round-48.md, the new backlog
  docs/friction/2026-12-05-backlog-after-round-48.md, the roadmap line.

Decisions:
- `measure --enemy` still counts the hold-outs it selects by enemy. It's the same shape as a per-kit count, but
  changing it costs every hold-out's replay on each `--enemy` run: the backlog's point 1, the lead's decision.
- The round-47-combo-windows point 6 got its tool half only. Round 47's six failures named no changed declaration, so
  only smoke's "the whole suite reaches a timeline/ change" line would have flagged them; per-test coverage is the
  round-48-tools report's point 2.
- The round-47-statuses-and-bias point 4's tool half was already so (249bb75).

Problems:
- `changedNames` first matched words in comments (`main` in a doc comment named half the suite); it now reads the
  AST's identifiers.
- A measure run from an at-commit tree needs the pins fetch, which has no network here: the SlotAnswers A/B ran the
  old measure.ts from a temporary copy in the tree instead (the round-48-tools report point 1 asks for a cli-ab
  `--script`).
- The final snapshots:update after main's merge (B's branch included) changed no file: "No log's verdicts moved",
  every group unchanged, the scoreboard the same.
