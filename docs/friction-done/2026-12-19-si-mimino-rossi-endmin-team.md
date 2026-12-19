# Adding the Si, Mimino, Rossi and Endministrator example team (2026-12-19)

**Task:** add the owner's new team as a fifth example team: the scenario, its
`-zero` companion and a searched rules list, each operator as the controlled
one, numbers against the four teams with ± se, the open readings' and the
basic attack level's shares, and team-ab's default teams joined.

## 1. The searches never apply the example rules check

- **What happened:** the guided search (`efsim rules --guided`, with
  `--verify-seeds`) confirmed a list with Rossi's combo unguarded. Every
  number was then measured on it. Only afterwards did
  tests/policy-checks.test.ts fail: in 3 of 8 runs Rossi's combo cut his own
  `ult_crit_damage`, which ends with his cast (checkRuleRun
  `cutsOwnUltimate`). I added the `since: Rossi ultimate atLeast 7` guard by
  hand and tried 6 s, which let his battle skill cut the buff instead. Then
  every controlled-operator, basic-level and reading number had to be
  measured again on the guarded list. That took about 25 min of runs and one
  more test cycle.
- **Cause:** the searches (packages/cli/src/guided.ts,
  packages/engine/src/planning/policyguide.ts, policysearch.ts) score a list
  by its total alone. checkRuleRun (policydiag.ts) runs only in the test, and
  `efsim rules` doesn't print it either. A list the search confirms can still
  be one the repository refuses as an example.
- **Suggestion:** have the guided search's verify step and `rules --format
  --out` run checkRuleRun on the final list over the verify seeds, both
  starts. On a failure, write `<out>.unconfirmed` naming the check and the
  rule that fired, the way a lost verify does. Better still, reject a
  candidate edit whose runs fail it, so the search finds the guard itself.
  Have `efsim rules` print the check's verdict per list.
- **Files:** packages/cli/src/guided.ts, packages/cli/src/rules.ts,
  packages/engine/src/planning/policyguide.ts,
  packages/engine/src/planning/policysearch.ts,
  packages/engine/src/planning/policydiag.ts
- **Weight:** 2
- **Why it helps:** a confirmed list is then a valid example list, and its
  numbers don't have to be measured twice.

## 2. A new example team means five hand-kept lists, and one failed only in premerge

- **What happened:** joining team-ab's default teams meant editing
  scripts/team-ab.ts `SHORT_SEED_TEAMS`, tests/team-ab.test.ts's TEAMS
  assertion, `EXAMPLE_TEAMS` in tests/policy-checks.test.ts and in
  tests/policy-stepping.test.ts, and the list of examples that read team
  slots in tests/team-order.test.ts. I found the first four by grep. The last
  one failed only in the first premerge (about 20 min), because lint:changed
  named the related test files and ran none of them within its budget
  ("running 0 within the …"). No doc gives a checklist for adding an example
  team.
- **Cause:** each test keeps its own copy of the example list instead of
  reading team-ab's `exampleTeams` or listing examples/.
  scripts/registry-checks.ts has no examples/ entry, and
  tests/team-order.test.ts has no `// scans:` header, so a new example file
  reaches neither test through lint:changed.
- **Suggestion:** have policy-checks and policy-stepping derive
  `EXAMPLE_TEAMS` from team-ab's `exampleTeams` (examples/*.rules.json). Make
  team-order iterate examples/ and fail on a scenario that reads slots but
  isn't in its list. Give tests/team-order.test.ts and tests/examples.test.ts
  a `// scans: examples/` header, so lint:changed runs them for a new
  example. Add a short "Adding an example team" checklist to
  docs/design/rules.md.
- **Files:** tests/policy-checks.test.ts, tests/policy-stepping.test.ts,
  tests/team-order.test.ts, tests/team-ab.test.ts, scripts/team-ab.ts,
  scripts/registry-checks.ts, docs/design/rules.md
- **Why it helps:** adding an example team becomes adding the files, and its
  test failures show up within seconds.

## 3. One guided search per controlled operator found different local optima

- **What happened:** the owner hasn't chosen a controlled operator, so each
  of the four needed its own list. Searches started from the hand list with
  Si, Mimino or Endministrator controlled confirmed nothing. A Si-controlled
  search reached a local optimum about 9% below the Rossi-found list played
  with Si controlled (61.9k against 68.1k on the same seeds). Which start a
  search used decided the answer more than the search did.
- **Cause:** `rules --guided` takes one start list and one scenario.
  Comparing starts, or one list across scenario variants, means running
  separate searches and pairing them by hand with `efsim rules`.
- **Suggestion:** let `--guided` take several start lists (or a folder) and
  search from each, reporting the best confirmed one paired against the
  others. Or give it `--also-scenario <file>`, so a candidate is scored under
  each controlled-operator variant and the report says which variant each
  list wins on.
- **Files:** packages/cli/src/guided.ts,
  packages/engine/src/planning/policyguide.ts
- **Weight:** 3
- **Why it helps:** a team whose controlled operator is open gets one search
  run instead of four or more runs and hand pairing.

## 4. `rules --json` lacks per-seed totals and damage by kind, and the scratch replay's crit trap is silent

- **What happened:** the owner asked how much the team's DPS depends on
  Mimino's basic attack. `rules --json` gives the whole-fight total only for
  seed 1, with no per-seed totals and no damage by operator or skill kind, so
  I wrote a scratch replay calling `playRules`. It returned 14.5M where
  `efsim rules` said 20.3M. The scratch replay used expected crits, which
  mute Rossi's crit triggers; the CLI applies `simulationCritMode(data,
  scenario)`. Nothing warned about the difference.
- **Cause:** `simulationCritMode` is applied by the callers, not inside
  playRules or rulesFight. RulesRecord has no breakdown, so any share
  question needs a script.
- **Suggestion:** add per-seed totals and a per-operator × skill-kind damage
  split, mean ± se over the seeds, to RulesRecord (`rules --json`), and print
  it with `rules --by-kind`. Apply simulationCritMode inside rulesFight, or
  export a `rulesScenario(data, scenario)` helper that does, so a script
  can't skip it.
- **Files:** packages/cli/src/rules.ts, packages/engine/src/planning/policy.ts
- **Weight:** 2
- **Why it helps:** share questions ("how much is her basic attack?") take
  one command, and a script can't quietly play another crit mode.

## 5. Variant scenarios were made by hand, each with a `-zero` companion

- **What happened:** answering "which operator to control" and "her basic
  attack at 9–12" took eight variant scenario files: one per controlled
  operator and one per basic attack level, each with its `-zero` companion.
  Each was made with jq in a scratch script and passed as
  `--scenario-variant`.
- **Cause:** `--scenario-variant` takes only whole files. `--variant` takes
  readings, not build or scenario fields.
- **Suggestion:** add `rules --controlled-variant <op>` and `rules
  --build-variant <op>.<path>=<value>` (e.g. `Mimino.skillLevels.basic=12`).
  Each would derive the variant from both starts' scenarios and be paired
  like `--scenario-variant`.
- **Files:** packages/cli/src/rules.ts
- **Why it helps:** the questions an owner asks most about a team (who to
  control, which upgrade is worth it) become one flag each.

## 6. The bias probe crashes on an ambiguous operator name

- **What happened:** `node scripts/probes/bias/operator-bias.ts --fights
  --operator Endministrator` threw a stack trace, because the name matches
  two ids (chr_0002_endminm, chr_0003_endminf). I passed both ids instead.
- **Cause:** the probe resolves the name to one id with a helper that throws
  on ambiguity.
- **Suggestion:** accept an ambiguous name as all its ids, which is right for
  the Endministrator because the two kits are the same, or print a one-line
  error that names the ids.
- **Files:** scripts/probes/bias/operator-bias.ts
- **Why it helps:** the one operator every team can field works on the first
  try.

## What worked well

- The guided search is fast (about 3 min a round), and `--verify-seeds`
  writing `.unconfirmed` kept a lucky list out.
- `--scenario-variant` pairing is exact: ± 0.00 on a change that leaves the
  timing alone showed at once that a variant moved only damage.
- Measure's kept records served `zmdlogs unaided --kept-from` and the bias
  probe without a replay.
- `premerge --preflight` and premerge's reuse of earlier passes made the
  second premerge short.

## Outcome (round 71)

- 1 (The searches never apply the example rules check): done (4f0a9f37): agent D: the guided search keeps a candidate only when it fails checkRuleRun no more often than the current list (else tries a guard on the cutting rule), writes `--out` only for a list no worse than the input, and `efsim rules` prints the checks' verdict. Its finding: the Estella example list fails the checks at 300 s (Akekuri's combo, rule 10; a 15 s guard fixes it for −0.3%), left for a round that may change examples (docs/open-problems.md "Known model errors found by round 71"; D's own report, docs/friction/2026-12-19-round-71-rules-searches.md point 1).
- 2 (A new example team means five hand-kept lists, and one failed only in premerge): done (ffef826c): agent D: the example teams come from one place.
- 3 (One guided search per controlled operator found different local optima): done (ff83b3c6): agent D: `rules --guided` over scenario variants and several start lists, kept as opt-in (its time ×1.56 over the five teams).
- 4 (`rules --json` lacks per-seed totals and damage by kind, and the scratch replay's crit trap is silent): done (d3bd4724): agent D: `rules --json` gives per-seed totals and damage by kind, and rulesScenario the scenario a rules run plays.
- 5 (Variant scenarios were made by hand, each with a `-zero` companion): done (4045b6a5): agent D: `rules --controlled-variant` and `--build-variant`.
- 6 (The bias probe crashes on an ambiguous operator name): done (8421cfa2): agent D: the bias probe takes a name two operators share.
