## 2026-12-07: Round 58 agent C: splitting, smoke's moved logs and the paperwork

Goal: friction round 58, agent C's points (base 37962eb): the splitting tools, smoke naming the logs a change moved,
friction.ts's weights, a hot-path doc; then the round's paperwork after A's and B's merges. No number was to move.

Done, a commit each (the round summary, docs/friction-done/2026-12-07-round-58.md, lists the hashes):

- friction.ts `size` and `--split` count a point's own `- **Weight:** n` line over the engine rule.
- scripts/split-tests.ts moves tests out of a file by title substring (describes whole), both files pruned
  (prune-unused), the counts checked; it refuses an existing destination and stages the new file (`git add -N`).
  tests/target-statuses.test.ts (51 s at the base) went through it: tests/target-statuses-9c6e.test.ts (27 s),
  tests/slow/target-statuses-assignment.test.ts (28 s), the main file 6 s; 18 tests in all.
- split-module.ts moves into another folder (`--to <path>`, the specifiers respecified, `--via <barrel>` re-exports
  there), a cited folder follows the move, and the new file joins its folder's default lead-files family.
- docs/for-the-lead/: a branch's CLAUDE.md lines as edit.ts blocks. `check-links --propose <slug>` writes a stale
  CLAUDE.md citation's line there, doc-links accepts a citation a proposal fixes, and `npm run merge` prints the
  proposals a merged branch brings. split-module no longer edits CLAUDE.md. C's own lines:
  docs/for-the-lead/round-58-c.md.
- smoke names the development logs a kept measure of its code moved against its base's (entry, decisions, details
  and records compared, never seconds), and their test files; `--named` runs them. It reads only the answer cache:
  "no kept answers" when no measure of the code ran.
- docs/design/rules.md "Hot-path shapes": the object shapes measured cheap or slow on the rule driver's path.

Decisions:

- smoke reads the answer cache rather than replaying: a replay of every log is measure's, and smoke stays under
  two minutes. A code with no kept measure says so instead of guessing.
- A proposal is a file, not a CLAUDE.md edit on the branch: CLAUDE.md is the lead's, and the branch's doc-links
  test passes with the stale citation's fix proposed rather than applied.

Paperwork: six reports and round 56's backlog are in docs/friction-done/ with their outcomes. The new backlog is
docs/friction/2026-12-07-backlog-after-round-58.md: points 1 (the owner's) and 2 carried whole, point 2 with B's
seam (snapshotentry.ts snapshotEntry into composeCheck and entryOfCheck); round 56's point 3 closed. The roadmap's
friction line is updated. The three round-58 reports and round 57's teams report stay open for the next round.

Final checks after main's merge (7a5f21a, A's and B's branches): snapshots:update said "current" (every suite's
inputs as at a kept run) and left the snapshots and docs/accuracy.md unchanged; premerge passed, every group
unchanged, "No log's verdicts moved", "ready to merge into main". No package, kit or example file differs from main,
so the team numbers can't move.

Problems: the README example of a proposal with nested fences showed its conflict markers to damagedText (one fence
now), and a comment's example citation in split-module.ts read as a stale one to doc-links (reworded, 0fb3fb8).
