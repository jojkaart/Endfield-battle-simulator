## 2026-12-09: Round 68: friction improvements

Goal: friction round 68, round 66's six reports (its paperwork agent's
among them), round 67's three and round 66's backlog (45 points), split
between five agents on 72f4768 (tooling and behaviour-preserving engine
code), then the paperwork by a sixth agent, P, once the five had merged.

- **A** (the unaided simulation and its log rules): the engine's
  forceComboWindow and enemyOnlyOpener shared with the replay, the
  replay's pre-fight press (unaided mean −24.23% → −23.84%), one source
  of a fixture's clock holds (replaysteps.ts logClockHolds) as the
  scenario's clockHolds, UnaidedPress.openerClass, `unaided --windows`,
  `--operator` as a comma list
  (docs/journal/2026-12-09-07-round-68-a-the-unaided-simulation-and-its-log-rules.md).
- **B** (the engine): numeric readings, TimelineScenario.clockHolds,
  tests/helpers/state.ts cloneState, playRotation's teammates "off", the
  data cache's trace past comments, `gates --by skill`,
  `teammate-steps.ts --rows/--from`
  (docs/journal/2026-12-09-04-round-68-b-readings-by-value-a-scenario-s-clock-holds-test.md).
- **C** (measure, the lock, kept records): measure's `unaided` job and
  `unaided --kept-from`, the kept record kinds declared once with their
  size budget, bench's `to quote:` line, a `--with-*` measure queued as
  long, `answer-cache.ts --count`, the queue model in lockqueue.ts,
  measure.ts selectKeys and routeVariants, a locked view's EFSIM-DONE line
  (docs/journal/2026-12-09-06-round-68-c-measure-the-lock-and-kept-records.md).
- **D** (tests' reach, lint-changed, hold-out paths, split-module): no
  test reaches usage.ts (worktree-links.ts), `--related --named`'s
  too-common rule, comments out of the declarations' and the log check's
  keys, scripts/holdout-paths.ts, `// scans:` headers, a changed source's
  own test in lint:changed, split-module's root `--to`
  (docs/journal/2026-12-09-05-round-68-d-tests-reach-lint-changed-hold-out-paths-split.md).
- **E** (friction.ts, docs, edit.ts, lead-files, lead-status,
  check-links): `edit.ts --reverse` and `commit-hunks --edits`, the
  sub-agent's waiting form, `lead-files --record ticket`, lead-status's
  ranking, `check-links --renumber-test`, outcomes' and summary's fixes
  (docs/journal/2026-12-09-03-round-68-e-friction-tools-lead-files-and-the-waiting-rule.md).
- **P** (the paperwork): the ten processed reports moved to
  docs/friction-done/ with their outcomes; the summary is
  docs/friction-done/2026-12-09-round-68.md; the new backlog,
  docs/friction/2026-12-09-backlog-after-round-68.md, has no numbered
  points (the parked list, the Declined section and the accuracy list as
  they were). The parts agents left are in their own round-68 reports (A's
  points 6 to 8, C's points 2 and 4), which with the other three make 69
  points for the next rounds: two rounds.

Decisions: no point carried, so `carry … none --lists`. A's journal
commits 9078f79 and 8b6aa55 (journal and docs/open-problems.md) were
taken out of the outcomes by hand. README.md names neither the unaided
simulation nor the tooling, so it is unchanged. P proposes no CLAUDE.md
lines.

Problems: the drafts still credit a journal commit that also changes
docs/open-problems.md (isPaperwork leaves it out only beside the journal,
the roadmap, docs/for-the-lead/ and docs/friction*/, design docs as an
extra): A's two entries were drafted under three points. Otherwise the
drafts needed rewording only; the tally (45 done) and `--merge-tests`
filled what round 66's P had written by hand.

Checks: main was still at 5c53130; `premerge --preflight` found nothing
to fix; the final `npm run snapshots:update` changed no file ("current":
every snapshot suite's inputs as at A's last run, its files that run's).
