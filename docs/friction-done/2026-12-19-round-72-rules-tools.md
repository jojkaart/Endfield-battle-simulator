# Round 72 C: the rules tools (2026-12-19)

Task: friction round 72, agent C: seven points of the round-71 reports on
the rules searches, the rules command, policydiag.ts and policy.ts (the
searches' play options, the rules check's cut by effect, a cue's on-screen
sign, the objective's ± in the table, the example checks at 300 s with the
Estella list's guard, a guided-search A/B probe, the controlled variant's
filler note). Branch worktree-agent-aa414eaae6ad8f679, base 1f85bb17.

## 1. One point's failing test blocks committing an unrelated point

- **What happened:** point 5 (the example checks at 300 s) was edited and
  its test failed until the Estella list got its guard, which needed a
  queued `efsim rules` pairing (about 25 minutes in the lock's queue).
  Meanwhile point 6 (a new probe and its README line) was finished. `npm
  run lint:changed` runs the named tests over the whole working tree, so
  it failed on point 5's tests/policy-checks.test.ts, and the commit guard
  refuses TypeScript lint:changed didn't pass at those contents, though
  the probe's own lint, typecheck and help were clean. I saved point 5's
  diff to scratch/, checked the file out, ran lint:changed again (about 5
  minutes under load), committed point 6, and applied the diff back. A
  container restart killed the second lint run once on the way.
- **Cause:** lint:changed judges the branch's whole working tree; the
  commit guard reads its one pass/fail record (scratch/lint-changed.json)
  for the committed paths, so a failure anywhere blocks every commit.
  The round's rule ("each point committed before the next") meets a point
  that waits on a long measurement.
- **Suggestion:** `npm run lint:changed -- --paths <file>…`: lint,
  typecheck and the named tests of those paths alone, at their working-tree
  contents, recording a pass for those contents only (the guard already
  keys by contents). The record could also keep per-step results with the
  files that named each failing test, so the guard accepts a commit none
  of whose paths named a failing test, saying which failure it set aside.
  Not tried: it is A's lint-changed.ts and bash-guard.ts.
- **Files:** scripts/lint-changed.ts, scripts/bash-guard.ts (the commit
  guard's reading of scratch/lint-changed.json)
- **Why it helps:** points that wait on measurements can be committed in
  the order they finish, without a diff set aside by hand (which a restart
  can lose: scratch/ survives, but the agent's memory of it may not).

## 2. A slow test file can't be split without rewriting fourteen citations

- **What happened:** the example checks at the lists' 300 s made
  tests/policy-checks.test.ts take about 33 s, 54 s under a load of 13,
  near CLAUDE.md's 40 s split line. `node scripts/split-tests.ts
  tests/policy-checks.test.ts --to tests/policy-checks-examples.test.ts
  "no press casts another skill" --dry-run` listed 14 lines citing the
  file by name: CLAUDE.md twice, docs, policydiag.ts comments, and three
  strings the CLI prints ("engine checkRuleRun, which
  tests/policy-checks.test.ts holds every example list to", rules.ts and
  guided.ts). I left the file whole.
- **Cause:** the code and its printed reports name a test file as the
  definition of "the example checks", where the definition is a function
  (policydiag.ts `exampleChecks`, `EXAMPLE_CHECK_RUNS`).
- **Suggestion:** the printed lines and the code comments name
  `exampleChecks` (engine policydiag.ts), not the test file; docs/design/
  rules.md "Checks on a run" names the test once. Then split the file by
  example team if its time warrants it (the it.each over exampleTeams is
  almost all of it: 5–11 s a team).
- **Files:** packages/cli/src/rules.ts (CHECKS_HEAD and the plain report's
  checks line), packages/cli/src/guided.ts (checksLines, the file
  comment), packages/cli/src/commands/rules.ts (usage),
  packages/engine/src/planning/policydiag.ts (comments),
  tests/policy-checks.test.ts
- **Why it helps:** a test split stays a test change; a user-facing line
  stops naming a test file that may move.

## What worked well

- `node scripts/edit.ts` blocks for every multi-site edit, and the bash
  guard's refusals naming the safe form.
- The new `efsim rules` objective ± se column answered point 5's noise
  question in the same table that measured it.
- `node scripts/test-inputs.ts --related examples/<list>` named the eight
  test files reading the changed example list, by path.
- `node scripts/runstate.ts wait` from a sub-agent, and `with-lock --at
  HEAD` for a ticket queued while the tree kept changing.

## Outcome (round 73)

- 1 (One point's failing test blocks committing an unrelated point): done (aea424a8): agent A: `npm run lint:changed -- --paths <file>…` checks those changed files alone and adds their pass to the last pass record (scopedRecord), which the commit guard reads; its refusal names the option. The second idea, a record of the files behind each failing test, isn't built: --paths covers the case with less.
- 2 (A slow test file can't be split without rewriting fourteen citations): done (d33e971a): agent C: rules.ts's and guided.ts's checks lines, the rules usage and policydiag.ts's comments name engine checkRuleRun and exampleChecks, never the test file (docs/design/rules.md "Checks on a run" names it once; the guided line prints EXAMPLE_CHECK_SECONDS, not a stale 120 s). Not split, a decision: tests/policy-checks.test.ts's median premerge time is 26.4 s (`node scripts/test-times.ts`), under the 40 s line; a split is now a test change alone.
