## 2026-12-08: Round 66: friction improvements

Goal: friction round 66, round 64's five reports, round 65's three and
round 64's backlog (45 points), split between five agents on 62742bc
(tooling and behaviour-preserving engine code), then the paperwork by a
sixth agent, P, once the five had merged.

- **A** (the lock, long runs, runstate): `runstate.ts wait <file> <job>`
  past Monitor's 30 minutes, every runstate subcommand answers `--help`, a
  locked bench's estimate from its own commands, a ticket waiting for the
  side lane no longer "holding", Ticket.answers for the peer wait, rule-runs'
  quick check per step
  (docs/journal/2026-12-08-19-round-66-friction-a-the-lock-long-runs-and-runstate.md).
- **B** (tests' reach, lint, premerge, edit.ts, measure): `measure
  --enemy` over every hold-out (the lead's decision), `test-inputs
  --chain`, named tests by a name's code uses and a too-common name by its
  importers, REGISTRY_CHECKS in a leaf module, snapshots:update's
  preflight, split-tests' citations and smoke's set, edit.ts's fences and
  `@@` markers
  (docs/journal/2026-12-08-20-round-66-b-tests-reach-lint-premerge-edit-ts-and-measure.md).
- **C** (log views, kept records, test-time tools): measure's kept damage
  sides for `clock --by-damage` and `kit-lanes`, `unaided --hits`,
  `test-times --diag`; fixture-packed shards tried and dropped
  (docs/journal/2026-12-08-21-round-66-agent-c-kept-damage-sides-unaided-hits-test.md).
- **D** (the engine): TimelineState.hits a persistent append-only list
  (rules ×1.10 the Kay team, ×1.20 the owner's older team), the data cache
  kept across engine edits it doesn't read, `profile.ts --alloc --lines`,
  simulationCritMode naming the crit triggers expected crits mute,
  buttons.ts attackInputSkill
  (docs/journal/2026-12-08-22-round-66-d-the-hits-list-crit-mode-attack-input-data-cache.md).
- **E** (friction.ts, docs, lead-files, split-module): `friction.ts
  summary`'s whole draft and `move-links`, the paperwork's file list and
  final checks in the README, `lead-files --record kept`, `journal.ts new
  --print-path`
  (docs/journal/2026-12-08-18-round-66-agent-e-the-friction-tools.md).
- **P** (the paperwork): the nine processed reports moved to
  docs/friction-done/ with their outcomes; the summary is
  docs/friction-done/2026-12-08-round-66.md; the new backlog,
  docs/friction/2026-12-08-backlog-after-round-66.md, has five points, all
  parts left of points done: setup-worktree.ts's static import of
  usage.ts (every test run loads it), `--related --named`'s too-common
  rule, the friction README's line that each branch writes its own
  journal entry, a scanner registering itself by a header line, one
  declaration per kept record kind.

Decisions: the round-64-measure-identity report point 1 (a) is carried,
not written by P: E's step-5 rewrite lists the paperwork's files but no
line says the other branches keep their own entries. The round-65-test-time
point 6 (dropped, within noise) is closed, not carried. The roadmap's speed
line names round 66's hits list; README.md names no speed, so it is
unchanged. P proposes no CLAUDE.md lines; the five agents' were applied at
their merges.

Problems: `friction.ts outcomes` cut a From parenthesis at its first
inner `)` ("(the part carried: (a), …)" drafted as "(a"); reworded
without nested parentheses. Both drafts listed D's journal-and-rules.md
commit 587a97d and its merge of main 0a412e8 under the round-65-speed
point 3; edited out.

Checks: main was still at 174b7ec; `premerge --preflight` found nothing
to fix; the final `npm run snapshots:update` changed no file ("current":
every snapshot suite's inputs as at D's last run, its files that run's).
