## 2026-12-20: Round 73 C: record holders, scratch citations, a scan test's list, the checks lines

Goal: friction round 73, agent C, base fbc28f03: the round-72-enemy-clock report points 1–3 and the
round-72-rules-tools report point 2. A tooling round: no verdict, unaided number or example total moves.

- **`lead-files --record type:<Name>`** now lists, after the records holding the type, the code files reading each
  holder field by its word (recordPath's `lines`, holderFields): `type:EnemyActionSpec` names context.ts, whose
  enemyActionsOf reads `scenario.enemyActions` without the type's name. The holders' pattern (holderPattern) leaves
  out a field typed with a member of the record (`kind: EnemyActionSpec["kind"]`), keeping `EnemyActionSpec[]`.
- **check-links scratchCitations**: a standing doc (docs/ outside its history and docs/for-the-lead/) citing a
  `scratch/<file>.ts` path (the placeholder `scratch/x.ts` aside) or "scratch probe(s)/script(s)". Decision: a
  branch's new one is judged by count per file and key against the merge base with main, not by added line numbers
  (the report's suggestion), so a reflowed paragraph keeps its old citations and no allowlist is kept; the 27 already
  there are notes (`check-links --scratch`). tests/doc-links.test.ts fails on an added one.
- **tests/engine-assumptions.test.ts**: the tests/ case asserts containment, and that every header-registered scan
  covering tests/ (registry-checks.ts headerChecks) is among them.
- **The example checks' lines**: rules.ts's plain report and table lines, guided.ts checksLines, the rules usage
  and policydiag.ts's comments name engine checkRuleRun and exampleChecks, never tests/policy-checks.test.ts;
  docs/design/rules.md "Checks on a run" names the test. The guided line's "120 s" (stale since round 72) prints
  EXAMPLE_CHECK_SECONDS. Not split: the file's median premerge time is 26.4 s (`node scripts/test-times.ts`), under
  the 40 s line; a split is now a test change alone.
- CLAUDE.md's three lines on these: docs/for-the-lead/round-73-c-records-docs-checks.md.
