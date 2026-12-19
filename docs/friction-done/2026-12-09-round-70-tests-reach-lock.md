# Round 70 D: tests' reach, runstate, the lock (2026-12-09)

Task: friction round 70, agent D. Six points: identity's proof of a move for
snapshots:update, a restart's queue place, testlock.ts's re-exports,
runstate's waits, copied scripts in a throwaway repository, and premerge's
journal gate. Branch `worktree-agent-aa3d79b3a9a9623e6`, base c22d499.

## 1. A commit by pathspec passed the guard but didn't typecheck alone (31d1a93)

- **What happened:** the re-export point touched my files and one line of
  agent C's scripts/measure.ts. The brief says another agent's file goes in
  a commit of its own, naming that agent's point. I ran `npm run
  lint:changed` once over the whole tree (every importer repointed, the
  re-exports dropped). It passed. Then I committed in two steps:
  - 31d1a93: testlock.ts without its re-export lines, plus the other nine
    importers;
  - a72cb3f: measure.ts's import.

  At 31d1a93, measure.ts still imports `commandMs`, `measuredCommits`,
  `recordedMs`, `Past`, `Ticket` and `TicketAnswers` from testlock.ts, which
  no longer exports them. So that commit alone fails `tsc`. The order was
  wrong: measure.ts's new import already works before the drop, since
  lockqueue.ts exported those names all along. Nothing broke on the branch,
  because the next commit fixed it and premerge ran at the tip. But a
  bisect or a `verify-at 31d1a93` would fail there for no real reason.
- **Cause:**
  - The commit guard compares each committed path's content with its
    record in scratch/lint-changed.json. It never asks whether the commit's
    own tree typechecks while other files from that same lint pass are left
    out.
  - The "another agent's file in a commit of its own" rule doesn't say which
    of the two commits goes first.
- **Suggestion:**
  - (a) In scripts/bash-guard.ts's commit check: when the lint record holds
    changed .ts files that a `git commit -- <paths>` leaves out, and a
    committed file removes an export one of those files imports, refuse.
    The message would name the importer and point to `node
    scripts/commit-hunks.ts` (which typechecks the index) or committing the
    importer first. A cheaper form only warns: "lint:changed passed with
    <n> changed .ts files beside these; this commit alone may not
    typecheck".
  - (b) One sentence in docs/friction/README.md's brief rules, and in
    CLAUDE.md's "may touch with a note": "commit the edit that stays valid
    on its own first (an importer repointed to where the name already
    lives), the removal after". Not tried: a guard change, to check with
    `bash-guard.ts --check-file` once built.
- **Files:** scripts/bash-guard.ts (the commit check), docs/friction/README.md, CLAUDE.md (the lead's: docs/for-the-lead)
- **Why it helps:** every commit on a branch stays one that verify-at,
  bisect and identity can use. The split rule otherwise produces this case
  each time a move touches another agent's importer.

## 2. measure.ts `pool` can't take two job kinds for one log

- **What happened:** identity's proof needed, for each log, the `identity`
  job's hashes and the `entry` job's snapshot entry. I first meant to queue
  both kinds into identity's one `pool` call. Reading `pool` showed why that
  breaks: `byKey = new Map(jobs.map((j) => [j.key, j]))` keys jobs by log,
  so the second job for a log replaces the first. `cache.put(byKey.get(m.key),
  m)` would then store the identity answer under the entry job's cache key,
  or the reverse. The answer cache would hold a wrong answer and every later
  measure would read it, with no error. An error answer (`{ key, error }`)
  doesn't say which kind failed either. I ran a second pool for the entry
  jobs instead, which also loses the shared worker warm-up.
- **Cause:** pool assumes one job per log key, and nothing enforces it.
  MeasureAnswer carries `key` but not `what`.
- **Suggestion:**
  - Key `byKey` by `${what}:${key}` (plus `hits` and `variants` where they
    differ).
  - Have the worker echo `what` on every answer, error answers included.
  - Until then, `pool` throws on two jobs with one key ("pool: one job per
    log key; run a second pool").
  - Not tried; scripts/measure.ts and measure-worker.ts were agent C's this
    round.
- **Files:** scripts/measure.ts (pool), scripts/measure-worker.ts, scripts/measure-jobs/context.ts (MeasureAnswer), tests/measure.test.ts
- **Why it helps:** the next tool that wants two answers for each log
  (identity's entries, a totals-and-placement probe) can't poison the shared
  answer cache by accident. The throw alone costs one line.

## 3. Another "packages/" literal read as an unregistered source scan

- **What happened:** my PENDING_WRITERS coverage test first went into
  tests/snapshot-file.test.ts. That file already lists tests/snapshots/ with
  `readdirSync`. My test filtered an import closure with `!p.startsWith("packages/")`.
  lint:changed failed: "the source-scan registry's match on
  tests/snapshot-file.test.ts". unregisteredScan read the filter's literal
  as a scan of packages/. It cost two lint:changed runs and a scratch script
  calling unregisteredScan to see which line matched. The fix was to move the
  test into tests/identity.test.ts, which lists no folder.
- **Cause:** the same as the round-68-tests-reach report point 4 (agent E's
  this round). The text match runs over a test's data and filter literals.
  A file that lists one folder for an unrelated reason gets flagged for any
  "packages/" string anywhere in it.
- **Suggestion:** once E's `// scans:` change lands, check that it covers
  this case too. A file that lists only tests/ or another non-source folder
  shouldn't be judged by a packages/ literal on a different line. One way is
  to flag only when the folder literal and the listing call read the same
  path (the same line, or the same variable). Otherwise `// scans: none`
  should be the documented opt-out.
- **Files:** scripts/test-inputs.ts (unregisteredScan), tests/test-inputs.test.ts
- **Why it helps:** test code stops being moved around to dodge a text
  match.

## 4. identity's base side replayed every log although the lead had measured the base

- **What happened:** my end-to-end `identity --base c22d499 --full` waited
  18 min in the lock (short kind, behind an overdue measure). It then hashed
  all 131 logs at the base, about 5 min of workers. None came from the
  answer cache: the lead's round-start `measure --at c22d499 --unaided` keeps
  entry and unaided answers, not identity answers. The tree side came wholly
  from the cache, because my change left the code key unchanged. Every agent
  who runs identity against the round's base pays that base side again.
- **Cause:** the round-start measure warms the cache for measure's job kinds
  only. identity's `identity` kind at the base is computed by whoever asks
  first.
- **Suggestion:** CLAUDE.md's round-start line for the lead could add
  `--with-identity <base>` to `npm run measure -- --at <base> --unaided`.
  measure.ts already has that option. It hashes both sides at the same code,
  so the base's identity and entry answers are kept for every agent's later
  `identity --base <base>`. Not tried: the extra cost of the lead's ticket
  (about one identity side, ~5 min of workers) is my estimate, not measured.
- **Files:** CLAUDE.md (the lead's: docs/for-the-lead)
- **Weight:** 1
- **Why it helps:** each agent's identity against the base then costs only
  its tree side. identity is every tooling round's quick first check, and
  now snapshots:update's proof too.

## What worked well

- `node scripts/edit.ts` batch files applied my multi-file import rewrites
  all at once, all or nothing, and reported a block that matched twice
  instead of guessing.
- `runstate.ts wait --limit 9.5` with the progress line ("tests: 4 of 59
  files done") made the foreground waits predictable. After my change it
  exited 0 on identity's `same`.
- premerge reused 296 of 355 test files and the whole logs suite, so the
  final run took 194 s.
- `node scripts/check-links.ts` caught the stale "testlock.ts commandMs"
  citations right after the re-exports went.

## Outcome (round 71)

- 1 (A commit by pathspec passed the guard but didn't typecheck alone (31d1a93)): done (63d2e05b): agent B: the bash guard refuses a commit that drops an export a changed file the commit leaves out still imports at HEAD (bash-guard.ts droppedExportRefusal, naming the importer, the order and commit-hunks.ts); docs/friction/README.md says the commit that stays valid alone goes first, and the CLAUDE.md line (proposed in docs/for-the-lead/round-71-guard-registries.md) was applied by the lead.
- 2 (measure.ts `pool` can't take two job kinds for one log): done (1ea1fa70): agent A: pool takes each answer's job from the worker's one job in flight (an answer whose key isn't its job's throws), caches it under that job and passes it to `done`, error answers too; no worker change, so any commit's worker works; identity's proof run puts each log's entry and identity jobs in one pool; tests/measure-pool.test.ts.
- 3 (Another "packages/" literal read as an unregistered source scan): done (9bdc84e5): agent B: unregisteredScan and the registry test read each line with its compared literals taken out (test-inputs.ts COMPARED_LITERAL, scanLiteralLines: a string method's argument, a side of === or !==), and the refusal names `// scans: none` as the opt-out.
- 4 (identity's base side replayed every log although the lead had measured the base): done (ee676a15): agent B: a CLAUDE.md block for the lead, applied: the round start also runs `node scripts/identity.ts --base <base> --full` from a clean checkout at the base; not `measure --with-identity <base>` as suggested, since at `--at <base>` its identity compares the base with itself and a tree no data input moved hashes nothing.
