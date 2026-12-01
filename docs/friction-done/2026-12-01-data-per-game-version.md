# Data per game version (2026-12-01)

Task: build per-version game data (each log replays with its own game version's data, simulations with the newest)
and bring the Kay branch (game 1.7) in on top. Branch worktree-agent-ab46b35b985c6055a (base main 5790923).

## 1. No seam where a replay meets its game data

- **What happened:** "every reader of game data in a replay takes the fixture's version" meant finding where a fixture
  and the GameData meet. They meet everywhere: 109 exported functions of packages/logs take `(data: GameData, fx)` or a
  list of fixtures, and any of them is an entry point for a view, a test or a probe. I inserted
  `data = fixtureData(data, fx)` into each with a scratch script (scratch/insert-fx.ts: parameter lists parsed by hand,
  return types with object braces and `=>` arrows to step over), then handled 20 list-taking views by hand, then wrote
  a source-scanning test (tests/fixture-data.test.ts) that re-parses the same signatures. About two hours.
- **Cause:** the replay has no context object: the game data, the fixture and the readings travel as separate
  arguments through every function, so nothing holds "the run" whose properties (version, readings) could be decided
  once.
- **Suggestion:** a `LogRun` (`{ data, fx, assume }`, made once by `logRun(data, fx, assume)`: fixtureData,
  readings, curve) taken by the public entry points (placeHits, logBuffReplay, checkLog, composeCheck, the views),
  the inner functions reading `run.data`; the source-scan test then shrinks to "no exported function takes a bare
  GameData and a fixture". Incremental: start with the views (they only pass data on).
- **Files:** packages/logs/src/*.ts (logcheck.ts, logcasts.ts, buffreplay.ts, snapshotentry.ts, views.ts first),
  tests/fixture-data.test.ts.
- **Why it helps:** the next run-wide property (a stage, a second enemy's data) is one field, not 109 edits; the
  readings' own `readingOf` test (tests/assumption-readers.test.ts) gets the same footing.

## 2. Raw BuffData reads at replay time, behind id-keyed module caches

- **What happened:** the Lustrous Carmine change (stackingType 4 → 1) acts through logeffects.ts `countedInstances`,
  which reads the raw BuffData file through `buffFile(id)` with a module-level `Map` keyed by id; `listedOnce`,
  `loggedNames` (affixes), `notAClock` and `layerVariants` do the same. None takes the game data, so a version reached
  them only by threading a new parameter (RunVersion) through 45 call sites, tests included. The data package had six
  more id-keyed caches (gameBuffCache, projectileCache, sitesCache, inflictionTags, passiveCache, childAffixIndex)
  that would have handed one version's file to another version's build; I found them by grepping `^const .* = new
  Map`.
- **Cause:** the log check reads facts about logged buffs straight from the files, outside the compiled GameData, and
  module caches assume one data folder per process.
- **Suggestion:** compile what the log check reads of every listed BuffData file (stacking, damage mask and
  elements, attribute skill types, affixes) into GameData once (a `logBuffs` section, a few hundred kB), so these
  helpers read `data.logBuffs[id]`; and a lint rule against module-level `new Map` in packages/data/src outside
  `versionCache()`.
- **Files:** packages/data/src/gameData.ts, packages/data/src/buffData.ts, packages/logs/src/logeffects.ts,
  replayedhits.ts, enginecheck.ts, holds.ts, holdinputs.ts, eslint.config.js.
- **Why it helps:** the version (and a `--kit` variant) follows the data object; `gamedata diff` sees those facts too.

## 3. The suite's shared, frozen GameData makes a poisoned-data test need a seam

- **What happened:** the run half of tests/fixture-data.test.ts poisons the newest data so any read of it throws.
  Mutating the loaded object failed ("Cannot redefine property: constants"): tests/setup-shared-data.ts deep-freezes
  it, as vitest.config.ts runs files with `isolate: false`. A copy isn't the loader's (fixtureData moves only data the
  loader made), so @efsim/data gained `adoptAsLoaded(copy, like)` for the test. The same sharing means module state
  set by a test (`forbidDefaultVersion`) leaks into later files unless reset in `afterEach`.
- **Cause:** one process-wide GameData per version, frozen, plus module state, across test files.
- **Suggestion:** say it in tests/setup-shared-data.ts's header and docs/design/tests.md: module state a test sets
  must be reset in afterEach; poisoning goes through a copy and `adoptAsLoaded`.
- **Files:** tests/setup-shared-data.ts, docs/design/tests.md.
- **Why it helps:** the next "no path reads X" test is written in minutes.

## 4. A hold-out count denied as an action

- **What happened:** to know whether the Kay branch touched fixtures/holdout I ran
  `git diff --shortstat <a> <b> -- fixtures/holdout tests/snapshots` (counts only); the session's permission
  classifier refused it as unauthorized access. I went on without the answer (the later identity run said 0 of 13
  hold-outs differ).
- **Cause:** CLAUDE.md allows aggregate hold-out output but names no command that gives a branch's hold-out change as
  a count; the guard can't tell `--shortstat` from a listing.
- **Suggestion:** `node scripts/runstate.ts --touching` or merge.ts could print "fixtures/holdout: n files changed"
  for a branch, the documented way to ask.
- **Files:** scripts/runstate.ts, CLAUDE.md (the lead's).
- **Why it helps:** a merge brief can check a branch's hold-out reach without a refused command.

## What worked well

- `node scripts/identity.ts --base 5790923` answered "did any 1.6 log move" in one run once both sides read their own
  commit's data (0 of 65 development logs, 0 of 13 hold-outs).
- scripts/edit.ts edits files: every multi-hunk change went through it without a quoting problem.
- The Kay agent's journal entry and friction report named the cause (Lustrous Carmine's stackingType) and the five
  logs exactly, so the fix could be checked against a known list.

## Outcome (round 26)

- 1 (No seam where a replay meets its game data): carried (2026-12-01-backlog-after-round-26.md point 7)
- 2 (Raw BuffData reads at replay time, behind id-keyed module caches): done but the logBuffs section: an empty module-level Map in packages/data/src is a lint error (eslint.config.js no-restricted-syntax: versionCache(), or a disable comment saying why the key is version-proof; the three left say so) (carried: 2026-12-01-backlog-after-round-26.md point 8)
- 3 (The suite's shared, frozen GameData makes a poisoned-data test need a seam): done: tests/setup-shared-data.ts's header and docs/design/tests.md "Shared data and module state": a copy and adoptAsLoaded, module state reset in afterEach
- 4 (A hold-out count denied as an action): done: `node scripts/runstate.ts --holdout-reach <ref> [base]`: the hold-out fixtures a branch changed since its merge base, and whether it changed their verdict file, as counts only (tests/runstate.test.ts); CLAUDE.md's line proposed for the lead
