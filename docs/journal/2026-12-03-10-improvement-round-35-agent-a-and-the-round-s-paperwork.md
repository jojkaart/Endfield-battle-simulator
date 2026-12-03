## 2026-12-03: Improvement round 35, agent A and the round's paperwork

Goal: agent A's half of improvement round 35 (base 60404b2, beside agent B:
docs/journal/2026-12-03-09-improvement-round-35-agent-b-twin-rules-view-facts-a-probe-s.md), and the round's
paperwork after B's merge. Four reports and round 34's backlog, 16 numbered points, plus the lead's By-stage table.
None of it may move a number.

Done (the round summary: docs/friction-done/2026-12-03-round-35.md):

- **snapshots:update** (the round-37-one-sided report point 1, the round-37-several-targets report point 2): a test
  file under tests/ (not tests/helpers/) no longer refuses `--from-measure`; the update prints measure's offsetLines
  on the snapshots' own shares (accuracy.ts snapshotShares), so a fight worse only by an offset undone says so.
- **measure --variant-edits / --patch-edits** (the round-37-stage report point 2): an edits file applied to a copy
  as a diff (edit.ts editsDiff); `tried.ts new <slug> --edits <file>`.
- **The test lock for a view** (the round-34-friction report point 2): a replaying zmdlogs view over --all or more
  than ten fixtures runs again under the lock (viewlock.ts, kind "single").
- **Guards** (points 3, 4): bash-guard names a `sed -i` insertion; lint:changed runs the lead-files test when a
  family directory gains a file.
- **gamedata enemy's unfetched files** (the round-37-stage report point 1): packages/data/src/sourcetree.ts.
- **fit-build --pairs** bounded by the breakthrough table (the backlog's point 4).
- **friction.ts size** and the split by points (the round-34-friction report point 1).
- **The scoreboard's By-stage table** (the lead's point): development fixtures only.
- **The per-subcommand option parse and seven views in modules** (the backlog's point 1): Command.subcommands;
  which, list, fit-build, ends, followups, away, ramp; their usage placed where it stood (usageOf).

Checks: identity at 60404b2 "a move" (0 of 100 development logs differ; hold-outs 0 of 29, a count); `efsim
zmdlogs --help` byte for byte the same after the moves; cli-ab on eight invocations identical; snapshots:update
after the merge with B: "No log's verdicts moved".

Decisions:

- The view lock is kind "single", not "short": an 18-minute `--all` view would hold the short side lane.
- The By-stage table reads the fixtures (the snapshots hold numbers only), so a fixture's `stage` edit needs `npm
  run accuracy`; a hold-out fixture is never opened (isHoldoutKey), and render leaves out one labelled anyway.
- A moved view keeps its name in REPLAYING / NOT_REPLAYING, so the lists print in the same order.
- Another view's option is now refused naming its owner, where it was accepted with an "unread" warning.

Problems: the view move had no tool; two scratch scripts (a usage cut, the readers of each shared option) made it
minutes per view: docs/friction/2026-12-03-round-35-tools.md point 1. The harness asked for a hand-back before the
lead's merge message, so the paperwork came in a second resume.
