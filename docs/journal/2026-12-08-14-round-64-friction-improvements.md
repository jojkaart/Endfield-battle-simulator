## 2026-12-08: Round 64: friction improvements

Goal: friction round 64, seven open reports and round 62's backlog, split
between four agents on d91f283 (tooling only, behaviour-preserving), then
the paperwork by a fifth agent, E, once the four had merged: the first
round to run docs/friction/README.md step 5 that way (the
round-62-guards-paperwork report point 1).

- **A** (measure, identity, team-ab): identity's log reach first, team-ab
  runs one team's seeds when its own reader changed, measure waits for a
  peer ticket computing the answers it lacks, the totals job's queue-time
  estimates and a probe against its own replay, `--set` for at-commit and
  with-lock `--at`, the bias's fallback share per kind
  (docs/journal/2026-12-08-13-round-64-a-measure-identity-and-team-ab.md).
- **B** (lint, tests' reach, premerge, the guard): lint:changed's verdict
  line, the tests naming a changed declaration, the source-scan registry's
  match on a changed test file, the journal note; premerge `--preflight`
  and `--stop-if-main-moved` (snapshots too); runstate's STOPPED; the
  guard's stale-message and hold-out-commit refusals give the form that
  passes.
- **C** (the log views): `totals --all --by event`'s error and `hits
  --layers`' kit column from measure's kept records (`matched`,
  `kitWindows`), `hits --layers --by-cast --sources`, `counterfactuals
  --pairs`, a replay-only row's siblings, hasKitBuff
  (docs/journal/2026-12-08-12-round-64-agent-c-the-log-views.md).
- **D** (check-links, lead-files, friction.ts): the fresh paperwork agent,
  the outcome and summary drafts without paperwork commits, a proposal's
  and open-problems' citations checked, `<sub> --help`, the rule kinds a
  lead's words name.
- **E** (the paperwork): the eight processed reports moved to
  docs/friction-done/ with their outcomes; the summary is
  docs/friction-done/2026-12-08-round-64.md; the new backlog,
  docs/friction/2026-12-08-backlog-after-round-64.md, has three points:
  `measure --enemy`'s hold-out count (the owner's decision), the damage
  side of `clock --kit-buff --by-damage` and `kit-lanes` (C's kept
  windows don't spare their replay), runstate.ts's `<sub> --help` (D's
  rest, another agent's file that round). Every other point of the seven
  reports is done.

Decisions: the paperwork agent proposes no CLAUDE.md lines; the four
agents' were applied at their merges. README.md is unchanged: no number
moved and no capability a passerby would weigh. roadmap-details.md keeps
no friction section, so only the roadmap's friction line moved.

Problems: `friction.ts outcomes` and `summary` drafted every line right
(paperwork commits left out, a commit once, agents by letter); the only
edit was wording, and ee16727's subject naming C's CLAUDE.md proposals.
B and D wrote no journal entries of their own; this entry covers them.

Checks: after merging main (already up to date at 81f32e6), `premerge
--preflight` found nothing to fix; the final `npm run snapshots:update`
changed no file (every group "unchanged", "No log's verdicts moved");
premerge runs at the commit of this entry.
