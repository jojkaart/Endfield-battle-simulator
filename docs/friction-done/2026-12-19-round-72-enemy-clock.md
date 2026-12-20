# Round 72 agent D: a log-timed enemy action, known model errors, gates --earliest, own-channel (2026-12-19)

Task: friction round 72, agent D: four points (an enemy action timed by the log's clock in the unaided simulation, a
home for known model errors, `zmdlogs gates --earliest`, scripts/probes/timing/own-channel.ts). Branch
worktree-agent-a158bce4795be9570, base 1f85bb17.

## 1. A record's `--record type:` misses the files that read it through its holder's field

- **What happened:** the brief listed state.ts and advance.ts for point 1 (the report's Files line) and called it a
  TimelineState field point. The fix needed neither a state field nor advance.ts: ScheduledHeader.pinned already
  keeps an item at its frame. It needed the two files that turn an EnemyActionSpec into a scheduled item:
  context.ts enemyActionsOf and drivers.ts init. Neither was in the brief, so I touched two unowned files with a
  note. `node scripts/lead-files.ts --record type:EnemyActionSpec` (run afterwards) names drivers.ts but not
  context.ts: enemyActionsOf reads `scenario.enemyActions` and never names the type.
- **Cause:** `--record type:<Name>` lists the files naming the type and the records holding it, but not the files
  reading the holder's field (`.enemyActions`), where the type's values are read without its name.
- **Suggestion:** for each holder field `--record type:` prints (here TimelineScenario.enemyActions), also list the
  files reading `.<field>` (a word-bounded grep over packages/, as `--record state:<field>` does for a state field).
  The lead pastes `--record type:` for any point that adds a field to a spec or scenario record, not only to
  TimelineState.
- **Files:** scripts/lead-files.ts, tests/lead-files.test.ts
- **Weight:** 1
- **Why it helps:** the brief then names the converter where a new spec field must be carried. A field a
  field-by-field copy drops compiles fine and is lost silently.

## 2. A design doc's counts came from scratch scripts that left with their worktree

- **What happened:** point 4 asked to turn round 71's scratch scripts (ult-next.ts, ult-windows2.ts) into a probe.
  The scripts were gone with their worktree. docs/design/assumptions.md "combo-window-ultimate" quoted their
  counts ("33 windows ran out ... inside their operator's own ultimate's uncuttable frames") but not their criterion.
  My first version took run-outs before the channel's or the uncuttable frames' end. It missed the section's own
  case, d572 128.00 s: Rossi's window ran out 0.43 s after her channel. That cost one more full-log run and an hour.
  It now takes the frames `held` would add, and finds both of round 71's cases plus a third.
- **Cause:** CLAUDE.md already says a scratch script a doc cites for a number moves to scripts/probes/, but nothing
  checks it. The standing docs cite 11 scratch/*.ts paths and 8 "scratch probes" (docs/design, open-problems).
- **Suggestion:** check-links warns on a `scratch/<file>.ts` path or "scratch probe(s)/script(s)" in a standing
  doc (not journal, friction or tried history), listing them like stale citations. An allowlist holds today's 19
  until each is replaced by a probe or a command. The check fails only on a line a branch adds (`addedLines`, as the
  in-game test renumbering reads them).
- **Files:** scripts/check-links.ts, tests/doc-links.test.ts
- **Weight:** 1
- **Why it helps:** a count a later round builds on then comes with a command that reproduces it, so the next agent
  doesn't have to rebuild the script from the prose.

## 3. A test that scans tests/ breaks a hard-coded list in another agent's registry test

- **What happened:** tests/known-model-errors.test.ts registers itself with `// scans: packages/, scripts/, tests/,
  docs/open-problems.md`. lint:changed then failed tests/engine-assumptions.test.ts, which asserts the exact list of
  scan tests a tests/ change runs (`toEqual(["tests/stage-factor-readers.test.ts"])`). Fixing it meant editing agent
  A's file in a commit of its own. Its comment says a new scan "needs no edit here", but that holds only for the
  packages/logs/src case, which uses arrayContaining.
- **Cause:** the tests/ assertion is an exact list, the other cases a containment.
- **Suggestion:** assert `expect.arrayContaining(["tests/stage-factor-readers.test.ts"])` for the tests/ case, and
  add a check that every header-registered scan test under tests/ appears in it (registry-checks.ts headerChecks).
- **Files:** tests/engine-assumptions.test.ts
- **Why it helps:** a new source-scan test is then one file and needs no cross-agent edit.

## What worked well

- ScheduledHeader.pinned and schedule.ts shiftClock's "pinned ones stay" made the log-timed enemy action a few lines;
  STATE_KEY already held the flag.
- `node scripts/runstate.ts --where` after a container restart named the killed identity and measure runs and their
  command lines at once.
- `node scripts/identity.ts --base <base>` gave "same" for every replay record and the compiled data from the answer
  cache in about 15 minutes. `measure --unaided` printed the per-fight before → after the brief asked for.
- scripts/edit.ts block files for every TypeScript edit with template literals.

## Outcome (round 73)

- 1 (A record's `--record type:` misses the files that read it through its holder's field): done (18fcd9cb): agent C: `lead-files --record type:<Name>` lists the code files reading each holder field by its word (`type:EnemyActionSpec` names context.ts enemyActionsOf); a field typed with a member of the record (`EnemyActionSpec["kind"]`) is no holder.
- 2 (A design doc's counts came from scratch scripts that left with their worktree): done (ac981419): agent C: check-links scratchCitations fails a standing doc's new `scratch/<file>.ts` or "scratch probe/script" citation, judged by count per file against the merge base with main rather than by added lines (a reflowed paragraph keeps its old ones, no allowlist); the 27 already there are notes, `check-links --scratch`.
- 3 (A test that scans tests/ breaks a hard-coded list in another agent's registry test): done (bc92fd31): agent C: tests/engine-assumptions.test.ts's tests/ case asserts containment, and that every header-registered scan covering tests/ (registry-checks.ts headerChecks) is among them.
