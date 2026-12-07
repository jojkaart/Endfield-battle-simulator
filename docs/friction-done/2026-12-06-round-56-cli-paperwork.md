# Round 56 agent C: CLI tools and the paperwork (2026-12-06)

Task: friction round 56's CLI share (`efsim repair --reorder` and `--priority`, team-ab's default teams, a kit-test
rotation helper, tried.ts's `--commits` help and `new --kit-edit`, kit-edit's several-node paths, measure's shut-press
list, gear's `--keep` names and `--also none`, the kit assumptions' section, fixture-data's hand-off, a friction README
line) and the round's paperwork, on a worktree branch from ab276f8.

## 1. A simulation's own total is read as `.exact` by hand, so the landing-value scan flags each new one

- **What happened:** `repair --reorder` (packages/cli/src/gear.ts reorderRotation) scores a candidate from a shared
  prefix state: `advance(ctx, state, scenario.durationFrames).hits.reduce((s, h) => s + h.exact, 0)`.
  tests/landing-value-readers.test.ts flags every `.exact` line in packages/cli and packages/logs that isn't on its
  READERS list, so it failed. It failed during point 8's `lint:changed`, two commits after point 1 (I had run only
  tests/repair.test.ts for point 1). The fix was one READERS line saying "a simulation's own landings: no log check",
  the third such line (simulate.ts, commands.ts, gear.ts).
- **Cause:** the engine has `simulate(...).total` for a whole run, but nothing that totals a state advanced from a
  shared context. So a CLI search sums `h.exact` itself, and the scan can't tell a simulation's sum from the log
  check's landings.
- **Suggestion:** the engine exports `totalOf(ctx, state, until)` (advance and sum, what simulate does inside), and
  simulate.ts, commands.ts and gear.ts use it. The READERS entries for "a simulation's own landings" go away, and the
  scan only ever names log-side readers.
- **Files:** packages/engine/src/core.ts (or its simulate module), packages/cli/src/gear.ts, packages/cli/src/simulate.ts,
  packages/cli/src/commands.ts, tests/landing-value-readers.test.ts.
- **Why it helps:** the next CLI search (gear, rules, repair) doesn't trip a log-check test meant for another layer.

## 2. A search-sized point weighs one point, like a help line

- **What happened:** point 1 (`repair --reorder`) took about half of my share. I built a prototype, then measured it
  on five examples against hand repairs (ink-melt 2,767,571 against 2,766,448 by hand). Typhoeus's run took about
  230 s until a shared context and prefix states cut it, and caps and variants each had to be ruled out by a run. The
  context ran out before the paperwork, and the rest went on from a summary. `friction.ts size` counted it as 1, the
  same as the tried.ts help line (point 4) or the README line (point 10).
- **Cause:** size weighs a point by kind (an engine state or record point is 2), but not by "this suggestion is a
  new search or algorithm, whose answer is measured".
- **Suggestion:** a report point may carry a `**Weight:** n` line (its author's estimate; `friction.ts size` reads it,
  default 1, an engine point 2). docs/friction/README.md asks for it on a point whose suggestion is a search, a new
  rule, or anything to be measured on examples or logs.
- **Files:** scripts/friction.ts (size), docs/friction/README.md, tests/friction.test.ts.
- **Why it helps:** the lead's split (12 weighted points an agent) sees the real load, and the paperwork agent keeps
  its context for the paperwork.

## 3. A gates record row has no key of its own, so each consumer makes one

- **What happened:** measure's shut-press list (the round-55-typhoeus-team report point 6) compares the gates records
  of two trees press by press. GateRow has no per-press id. The brief left the key to agent B (gatesview.ts) "if
  agreed", and there was no point mid-round to agree on it. So measure.ts builds its own (`shutPressKey`:
  `operator@frame`, frame from the row's seconds). If gatesview.ts adds a key later, there will be two.
- **Cause:** view records (EntryAnswer.records) are compared across trees by several tools (cli-ab, measure, the
  record probes), but their rows have no stable identity.
- **Suggestion:** GateRow (and the other records measure compares) carry a `key` field made in the view, with
  CASTS_RECORD_ADDED's rule for a new field. measure.ts shutPressesOf reads it and drops shutPressKey.
- **Files:** packages/logs/src/gatesview.ts, scripts/measure.ts (shutPressesOf, shutPressKey), tests/measure.test.ts.
- **Why it helps:** a cross-tree comparison of a view's rows is one field read, never a key rebuilt per tool.

## Outcome (round 58)

- 1 (A simulation's own total is read as `.exact` by hand, so the landing-value scan flags each new one): done (38c9513): the engine's landedTotal / totalAt, read by gear.ts and simulate.ts (agent B).
- 2 (A search-sized point weighs one point, like a help line): done (56426ab): a point's own `- **Weight:** n` line wins in `friction.ts size` and `--split`; docs/friction/README.md's format names it (agent C).
- 3 (A gates record row has no key of its own, so each consumer makes one): done (7629d88): GateRow.key, made in the view (agent B).
