# The engine: the hits list, crit mode, attack input, the data cache, profiling (2026-12-08)

Task: round 66, agent D. Five behaviour-preserving engine points: a
persistent append-only TimelineState.hits, a game-data cache keyed on what
data's engine imports reach, simulationCritMode in the core,
buttons.ts attackInputSkill, and profile.ts `--alloc` / `--lines`. Branch
`worktree-agent-aa6a18e82c682b487`.

## 1. Three points' edits in the same files could not be committed one point at a time

- **What happened:** points 1 (HitLog), 3 (simulationCritMode) and 4
  (attackInputSkill) all edited planning/search.ts, timeline.ts's barrel,
  drivers.ts, state.ts and packages/logs unaided.ts and replayrun.ts. On
  top of that, point 1's codemod touched 76 files. CLAUDE.md asks for one
  commit per point, and `scripts/commit-hunks.ts` takes one file and its
  functions, but here one function held hunks of two points (search.ts's
  import line, unaided.ts's import line). What I did instead:
  - copied every changed file to scratch;
  - checked out the files of a verify-at snapshot taken at point 1, which
    brought back older versions of profile.ts and five other files
    committed after the snapshot, so I had to restore those from HEAD;
  - committed point 1, restored the copies;
  - took point 3 out again with a hand-written reversal of my
    scripts/edit.ts edits files (scratch/reverse.ts) and three sed lines;
  - committed point 4, restored again, committed point 3.

  It took about 20 tool calls and two chances to commit a wrong mix.
- **Cause:** edit.ts applies an edits file but can't undo one, and
  commit-hunks selects by function within one file. Nothing selects "the
  hunks this edits file made" across files, though the agent wrote the
  edits files and they record exactly what each point changed.
- **Suggestion:** both of these, in scripts/edit.ts and scripts/commit-hunks.ts:
  - `node scripts/edit.ts <edits file> --reverse` applies each block new →
    old, all or nothing as now. That takes one point's edits out of the
    tree and `edit.ts <file>` puts them back. I tried the reversal as
    scratch/reverse.ts (swap each block's halves, keep the `@@@` path
    lines); it applied cleanly on search.ts.
  - `node scripts/commit-hunks.ts --edits <file>… -F <msg>` stages, in
    every file the edits files name, only the hunks whose added text
    their blocks hold. It refuses when a hunk mixes a block's text with
    other changes. Like now, it typechecks what is staged.
- **Files:** scripts/edit.ts, scripts/commit-hunks.ts, tests/edit-guard.test.ts, tests/commit-hunks.test.ts
- **Why it helps:** an agent of a round with several points per file (most
  engine rounds) commits each point as CLAUDE.md asks, without hand-made
  save/restore scripts or a snapshot's stale files.

## 2. A speed section quotes its numbers, not the command that made them

- **What happened:** the brief asked for "the Kay team's 32 seeds". My
  first bench, `npm run bench -- --lock -n 2 … "node
  packages/cli/src/main.ts rules <scenario> <rules>"`, waited 101 min for
  the lock and measured `efsim rules`' defaults: 5 seeds, every core but
  one (CPU 19.67 s, against round 65's "61.95 s"). The numbers couldn't be
  compared with docs/design/rules.md's round-65 line, so I queued it
  again with `--seeds 32 --first-seed 1001 --workers 1` (Kay 49.09 →
  44.83 s CPU).
- **Cause:** the "Speed, round 55/57/65" sections give the CPU seconds and
  a short form ("`efsim rules --seeds 32` … one worker"), never the exact
  command line. `rules --seeds` also defaults to 5, not to the 32 common
  seeds from 1001 its own usage's first line describes for the
  objective.
- **Suggestion:** two changes:
  - each "Speed, round N" section quotes its bench command whole (round
    66's does: `efsim rules --seeds 32 --first-seed 1001 --workers 1`);
  - a named form in bench.ts, `npm run bench -- --lock --rules-speed --at
    <base> --at <ref>`, expands to the two example teams' commands with
    those flags, so a speed round's numbers compare across rounds by
    construction. Its estimate comes from bench's recorded runs, so it
    names the minutes (round 66: about 4 min a side).
- **Files:** scripts/bench.ts, docs/design/rules.md, tests/bench.test.ts
- **Why it helps:** one wasted 100-minute lock wait less per speed round,
  and comparable numbers across rounds.

## 3. A quoted relative path in a comment silently turns the game-data cache's trace off

- **What happened:** after point 2's change to packages/data/src/cache.ts,
  `engineSources()` returned `traced: false`, so the cache key fell back
  to the whole engine: correct, only slower, and no message said so. The
  cause was my own new doc comment, which quoted a relative `.ts` path as
  an example. runTimeGraph reads every data source file's text,
  cache.ts's included, with a regex for quoted relative `.ts` paths
  (`RELATIVE_TS`). It took the comment's path as an import of a file that
  doesn't exist, and a missing file ends the trace. Finding it took a
  debug print in runTimeGraph. The file now carries a warning comment
  ("No quoted relative path in this file's comments").
- **Cause:** the import scan doesn't strip comments, and `traced: false`
  carries no reason, so the fallback is invisible except as rebuilds.
- **Suggestion:** two changes in packages/data/src/cache.ts:
  - runTimeGraph strips comments before matching (`//` to the line's end
    when at a line's start or after whitespace, and `/* … */` blocks).
  - `traced: false` carries the file that ended it (`{ traced: false,
    missing: <path>, from: <file> }`), and the rebuild's stderr line ("a
    game-data rebuild … why") names it.

  packages/data/test/cache.test.ts already asserts that the real tree
  traces; give it a case with a comment holding a quoted path.
- **Files:** packages/data/src/cache.ts, packages/data/test/cache.test.ts
- **Why it helps:** the cache's narrow key doesn't degrade unnoticed after a
  doc edit, and a failed trace names its cause.

## 4. The base had no kept measure, so the round's first full measure replayed both sides

- **What happened:** my one locked measure (`--base 62742bc --with-smoke
  --with-team-ab --with-identity --with-rule-runs`) printed "the answer
  cache holds 0 of 129 at the code and 2 of 129 at base 62742bc", so it
  replayed 256 logs (~40 min of work) after a 60 min queue. CLAUDE.md has
  the lead run `npm run measure -- --at <base>` at a round's start so
  that every agent's first measure reads the base from the cache. That
  didn't happen here, or it ran at code whose answer-cache key differs
  from 62742bc's.
- **Cause:** nothing checks, when a round's briefs go out, that the base's
  plain entries are kept.
- **Suggestion:** two changes:
  - `node scripts/premerge.ts --preflight` and measure's queue-time line
    say "base <ref>: N of M plain entries kept" (measure already counts
    it), so an agent sees it before queueing;
  - the lead's round start runs `node scripts/answer-cache.ts --count
    --at <base>` (or the same count in `runstate.ts --where`) and
    measures the base when it is low.
- **Files:** scripts/measure.ts, scripts/answer-cache.ts, scripts/premerge.ts
- **Why it helps:** each agent's final proof costs half the lock time
  (round 66: about 20 min of the measure's ticket).

## 5. structuredClone of a state drops a class field, and tests read state fields directly

- **What happened:** making TimelineState.hits a class (HitLog) broke the
  tests that fork a state with `structuredClone(s)`
  (tests/timeline.test.ts, tests/planning.test.ts): "st.hits.append is not
  a function", because structuredClone keeps a class instance's data but
  not its prototype. About 70 test files also read `st.hits` as an array
  (`.length`, `.filter`, `toEqual([...])`). A TypeScript-error-driven
  codemod (scratch: rewrite each TS2339 position to `landedHits(x).p`)
  handled most, after one rename: the first name, `hitsOf`, clashed with
  test-local helpers and packages/logs reports.ts hitsOf.
- **Cause:** the tests have no state-copy helper, and they read the
  engine's state fields directly rather than through the accessors the
  engine's own readers use.
- **Suggestion:** a `cloneState(st)` in tests/helpers/state.ts
  (structuredClone, then the HitLog rebuilt with `withHits`, and any later
  class field the same way), which tests that fork a state use. A line in
  docs/design/tests.md: a test reads a state's landings through
  `landedHits` / `hitCount`, never `st.hits` (tests/hit-log-readers.test.ts
  already lists a log's direct uses).
- **Files:** tests/helpers/state.ts, docs/design/tests.md, tests/timeline.test.ts, tests/planning.test.ts
- **Why it helps:** the next engine record that becomes a class (or gains a
  private field) doesn't break every forking test at once.

## What worked well

- `npm run measure -- --base <ref> --with-smoke --with-team-ab <ref>
  --with-identity <ref> --with-rule-runs <ref>`: the whole
  behaviour-preserving proof (no verdict moved, identity, smoke, team-ab,
  every digest) in one ticket and one log file.
- `node scripts/verify-at.ts --snapshot`: the whole suite on a frozen tree
  while I went on with points 3 and 4.
- The typecheck as the codemod's oracle: HitLog has no array methods, so
  `tsc` named every reader left, and the commit's tests named the rest.
- `node scripts/edit.ts <edits file>` for every multi-line TypeScript edit:
  exact, all or nothing, and reusable (the reversal in point 1 was built
  from those files).

## Outcome (round 68)

- 1 (Three points' edits in the same files could not be committed one point at a time): done (d565ca4): agent E: `edit.ts --reverse` and `commit-hunks.ts --edits`: several points' edits in the same files committed one point at a time.
- 2 (A speed section quotes its numbers, not the command that made them): done (5de3c96): agent C: bench ends its table with a `to quote:` line, the command a doc's speed claim quotes; docs/design/rules.md says to quote it.
- 3 (A quoted relative path in a comment silently turns the game-data cache's trace off): done (4871ece): agent B: the game-data cache's trace reads no comment as an import, and a failed trace says where.
- 4 (The base had no kept measure, so the round's first full measure replayed both sides): done (24adda9): agent C: `answer-cache.ts --count --at <ref>` counts a commit's kept plain entries and unaided runs (the lead's round-start measure checked by it).
- 5 (structuredClone of a state drops a class field, and tests read state fields directly): done (adf7910): agent B: tests/helpers/state.ts cloneState, a state's safe copy, and its readers.
