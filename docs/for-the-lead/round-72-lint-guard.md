# For the lead: round-72-lint-guard

Round 72 agent A's CLAUDE.md lines.

"Game versions" (Code layout): the fixture-data scan moved into a script
that lint:changed runs for a changed packages/logs/src module.

```
@@@ CLAUDE.md
<<<<<<<
  `fixtureData` (tests/fixture-data.test.ts: it reads source text, so
  `vitest related` misses it; run it after adding one; a view taking a
=======
  `fixtureData` (tests/fixture-data.test.ts: it reads source text, so
  `vitest related` misses it; run it after adding one; its scan,
  scripts/fixture-data-scan.ts, runs first in lint:changed for a changed
  packages/logs/src module, round 72; a view taking a
>>>>>>>
```

"Code layout", the split-module paragraph: its two new lines (the tests
quoting the source's path, the top-level await warning).

```
@@@ CLAUDE.md
<<<<<<<
  until the merge), then `npm run measure -- --base HEAD`
  (no log moves). A quicker first check of any behaviour-preserving move:
=======
  until the merge; it ends with the test files quoting the source's path
  and their command, test-inputs.ts pathPinningTests, and warns of a
  top-level await in a source a new file imports back: wrap the entry
  in an async main, round 72), then `npm run measure -- --base HEAD`
  (no log moves). A quicker first check of any behaviour-preserving move:
>>>>>>>
```

"Correctness", lint:changed's paragraph: the timeout re-run, the reach
line's import path, the moved sources' path-pinning tests.

```
@@@ CLAUDE.md
<<<<<<<
(`--named-budget <s>`, 0 names them only), a line at its start when the
branch, its uncommitted changes included, reaches the pending logs'
check (round 68), the source-scan registry's text match on each changed test
=======
(`--named-budget <s>`, 0 names them only; a vitest step whose only
failures are timeouts re-runs those files alone with a 300 s timeout, as
premerge does, and a pass there is a pass the commit guard takes,
lint-changed.ts vitestWithRerun, round 72; a changed file whose code an
added file took runs the tests quoting its path, moveSources), a line at
its start when the branch, its uncommitted changes included, reaches the
pending logs' check (round 68; each tests/ or scripts/ file of it with
the import path from the pending test that holds it: a test-only flag
belongs in its test file, never in tests/snapshot.ts, round 72), the
source-scan registry's text match on each changed test
>>>>>>>
```

"Worktrees and sub-agents", scripts as files: a script's module body sets
no process state (tests/script-side-effects.test.ts).

```
@@@ CLAUDE.md
<<<<<<<
- Every script answers `--help` from its header.
=======
- Every script answers `--help` from its header, and its module body
  sets no process state (an environment variable, a chdir) outside a
  function and its entry guard: tests import scripts for their helpers
  (tests/script-side-effects.test.ts; round 72: premerge.ts's
  EFSIM_TEST_TIMES kept lint:changed's and smoke's runs as premerge's).
>>>>>>>
```
