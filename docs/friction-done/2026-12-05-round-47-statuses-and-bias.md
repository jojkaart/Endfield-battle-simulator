# Round 47 friction, statuses and bias (2026-12-05)

Task: round 47's "statuses and bias" agent (Gilberta's field at 9847, c703's Endministrator, Typhoeus's weapon stacks
in c77c and dbae, the operator bias beyond ±2%), branch worktree-agent-a7bea8321c1dcbed6 on 735acfc.

## 1. A logged cast event naming its slot was read three different ways

- **What happened:** c77c's Typhoeus bias (−4.41%) looked like her weapon's stacks for about an hour. The real cause
  was her battle skill's hitless press at 104.88 s. The log names that skill `normal_skill`, but the kit names it
  normal_skill_floating_start. logcasts.ts `castEventOf` already maps a slot's name to its skill. castassembly.ts
  withLoggedCasts and loggedCastFates looked the event up by its exact id instead. So the replay view printed "no
  kit skill of that id: ignored" while other parts of the replay read the same event as her press. I found the gap
  by listing every logged event no kit has (scratch/event-names.ts): only Typhoeus's `normal_skill` and
  `ultimate_skill`.
- **Cause:** each reader of `fixture.casts` matches events to skills on its own. No single function says "this
  event is that kit skill".
- **Suggestion:** read every event through castassembly.ts `asKitEvent` (added this round). Add a source-scan test,
  like tests/assumption-readers.test.ts, that lists every `fx.casts` / `.casts` reader in packages/logs and fails
  on one that compares `skill === ` without going through `asKitEvent` or `castEventOf`. Also add a line to
  `zmdlogs screen` that names a cast event no kit skill matches by id or by slot.
- **Files:** packages/logs/src/castassembly.ts, packages/logs/src/logcasts.ts, packages/logs/src/replayrun.ts,
  tests/cast-event-readers.test.ts (new), packages/cli/src/commands/zmdlogs/screen.ts.
- **Why it helps:** a new operator whose events name their slot is then caught at import, not after an hour on a
  bias that looks like a kit value.

## 2. A hitless press the inference refused gives no reason

- **What happened:** after fix 1, the 104.88 s press was still not made. inferredPress returns `null` from about six
  places (no landing within INFERRED_PRESS_MS, the next hit lists nothing fresh, the run starts too early, and so
  on). The replay view only printed the event as skipped. I wrote scratch/dbg-press.ts and added temporary
  console.log lines to replayrun.ts to see which return it took. It was the "next hit" check: Kay's hit at 105.09 s,
  not hers. Then a second check: the run's start against the landing rather than the press.
- **Cause:** inferredPress returns an inferred reason (`why`) but no refusal reason.
- **Suggestion:** return `{ refused: string }` for each null, and print it on the replay's EVENT line ("not
  inferred: the next hit after its landing (105.09 s, Kay) lists no fresh run") and in `decisions --kind INFER`.
- **Files:** packages/logs/src/replayrun.ts, packages/logs/src/castassembly.ts (loggedCastFates),
  packages/cli/src/commands/zmdlogs/replay.ts.
- **Why it helps:** the next hitless press that should be inferred and isn't takes one command to diagnose, with no
  edits to the tree.

## 3. checkLog's `replay` option takes the whole log replay, not its `.replay`

- **What happened:** in a test I passed `checkLog(data, fx, { replay: run.replay })`, the field `logBuffReplay`
  returns under the same name. It threw "Cannot read properties of undefined (reading 'castFacts')" deep inside
  the check. The right call is `{ replay: run }`.
- **Cause:** the option and the inner field share a name but have different types, and the check reads fields the
  option's type doesn't make obvious at the call site.
- **Suggestion:** rename the option `logReplay` (keep `replay` as a deprecated alias for a round), or have checkLog
  refuse a value without `castFacts` with a message that names `logBuffReplay(...)` itself.
- **Files:** packages/logs/src/logcheck.ts, packages/cli/src/index.ts.
- **Why it helps:** it saves one wrong turn per test that reuses a replay. Several tests in tests/slow/ do this.

## 4. `npx vitest run tests/slow/<file>` silently finds no files

- **What happened:** running the moved test the usual way printed "No test files found". The slow suite needs
  `--config vitest.logs.config.ts`, which CLAUDE.md doesn't say next to "one file: `npx vitest run
  tests/<file>.test.ts`".
- **Suggestion:** add to CLAUDE.md's Tests paragraph: "a file
  under tests/slow/: `npx vitest run --config vitest.logs.config.ts tests/slow/<file>`". Or make `node
  scripts/test-inputs.ts --related` print that command for a slow file.
- **Files:** CLAUDE.md (the lead's), scripts/test-inputs.ts.
- **Why it helps:** the slow suite is where long single tests go, so every round that adds one hits this.

## What worked well

- The bias probe (`scripts/probes/bias/operator-bias.ts --fights`) read measure's kept records in seconds. Ranking
  the off hits per fight pointed straight at c77c's 104.88–107 s window.
- `measure -- --base HEAD` gave the before and after numbers, the hold-outs as one aggregate included, in one run.

## Outcome (round 48)

- 1 (A logged cast event naming its slot was read three different ways): done (98bd154): agent B; one reader
  (kitSkillOfEvent), a source scan test, a `zmdlogs screen` check. Reading the slot in choices.ts, logcasts.ts' join
  groups and channel end and castassembly.ts' duplicate and flush checks moves Typhoeus's logs: carried to the
  backlog's accuracy list (2026-12-05-backlog-after-round-48.md).
- 2 (A hitless press the inference refused gives no reason): done (154afb5): agent B; inferredPress says which
  condition failed.
- 3 (checkLog's `replay` option takes the whole log replay, not its `.replay`): done (4e52cfb, db7d116): agent B; a
  `logReplay` option, a BuffReplay refused by name, fixtureData first.
- 4 (`npx vitest run tests/slow/<file>` silently finds no files): already so (249bb75) for the tool half: agent A;
  `test-inputs.ts --related` has printed a tests/slow file's command with `--config vitest.logs.config.ts` since
  249bb75 (d626515's message says so; `--named` keeps it).
