# Round 147 B: a replay for a tool no replay reads (2026-12-26)

Task: a friction round on the checking tools (nine points of four reports). Branch:
worktree-agent-ab41b9d6286f873eb, base e3d5b194, premerge passed at a46ac541.

Two points, by what they cost me.

## 1. A change to the CLI or the lean core makes every kept answer of the logs stale

- **What happened:** `premerge --only test,logs` now sorts its failures by a kept measure of the same code. To try it on
  real answers I needed one at my commit. The base's 133 logs were kept, and of the code a measure keys by, only
  packages/cli/src/watchedlog.ts differed (a warning one CLI view prints). `npm run measure` replayed all 133 anyway:
  about 35 min in the lock's queue, then 1018 s of worker time, for the answers the base had.
- **Cause:** the answer cache's code key hashes every file under packages/ and schemas/ but two (packages/logs
  answercache.ts CODE_DIRS, KEY_LEFT_OUT). The workers import nothing from packages/cli or packages/lean: I found no
  import of either in scripts/measure-worker.ts, scripts/measure-jobs/ or the sources of packages/logs, data and
  engine. It isn't rare: of the last 200 commits that touch packages/ or schemas/, 105 touch only those two packages
  there.
- **Suggestion:** leave packages/cli and packages/lean out of the key, with a test that walks the worker's imports and
  fails when one reaches a left-out folder, as tests/answer-cache.test.ts does for KEY_LEFT_OUT's two files. Not tried.
  The trap: scripts/team-pages.ts keeps its cases in the same cache by the same key, and those are played by the CLI
  and the core, so it needs the whole key still: two keys, not one made smaller. scripts/smoke.ts compares two commits
  by it too. The new key makes the logs' answers kept so far stale once, so it goes in at a round's start, before the
  lead's measure of the base.
- **Files:** packages/logs/src/answercache.ts, tests/answer-cache.test.ts, scripts/measure.ts, scripts/team-pages.ts,
  scripts/smoke.ts
- **Weight:** 2
- **Why it helps:** a round on the CLI, the searches or the core measures against its base from the cache, without the
  lock; and premerge's sorting finds the base's answers instead of asking for a measure.
- **Closed by** worktree-agent-a0743e2db211a9f6a, 1b399815 (round 150). The claim holds by the imports, by the paths the
  code names, and by the files two workers opened over every kind of job (strace): nothing of the two packages, and no
  process started. Only team-pages.ts keeps fights played by the CLI and the core; it has the whole key, the same as
  before. Smoke compares logs, so the smaller key is right for it.

## 2. CLAUDE.md takes a large part of an agent's context, and comes back after each summary

- **What happened:** the file is 144 KB. It was in my context from the start and came whole again when my context was
  summarized, which happened within nine small points. How much of the context it was I can't measure from here. Of its
  text I used the sections on worktrees, friction and tests; of the views for diagnosing a log, none.
- **Cause:** over half of it, 77 KB, is the section "Correctness", and 28 KB of that is one paragraph, "Diagnosis
  views": every view with its options, results and the round it comes from. Each round adds lines; none has the task of
  taking any out. The views' own `--help`, `zmdlogs which "<question>"` and docs/design/ hold much of the same.
- **Suggestion:** move the "Diagnosis views" paragraph to a docs/design/ page, and leave two or three lines: ask
  `zmdlogs which`, then the view's `--help`, and the page for a diagnosis brief to name. A test holds CLAUDE.md under a
  size, so that a round that adds a line sees it. Not tried. The risk is an agent that no longer meets a view it needs:
  first ask `zmdlogs which` the questions of a few past diagnosis briefs, and see whether it names the view used.
- **Files:** CLAUDE.md (the lead's), docs/design/tests.md or a new page beside it, scripts/check-links.ts,
  tests/doc-links.test.ts
- **Weight:** 2
- **Why it helps:** every agent of every round pays for it, several times in a long task. Round 140 closed the case of a
  copy under scratch/at/ bringing the file in again (round 137's failed-dodge report, point 5); this is the file itself.
- **Closed by** the lead (the owner said yes, 2026-12-26): docs/design/diagnosis-views.md, which `zmdlogs which` reads,
  and a size limit in tests/doc-links.test.ts.

## What worked well

- `lean.ts same --against` round 142's core gave a second case for that fix, from a change I hadn't made.
- Premerge ran only the test files whose inputs had changed: 217 of 429, and 11 of the 24 slow ones.

## Outcome (round 152)

- 1 (A change to the CLI or the lean core makes every kept answer of the logs stale): done by round 150 (1b399815)
- 2 (CLAUDE.md takes a large part of an agent's context, and comes back after each summary): done by the lead, with the owner's yes
