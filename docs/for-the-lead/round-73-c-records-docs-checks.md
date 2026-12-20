# For the lead: round-73-c-records-docs-checks

Round 73's agent C. Three CLAUDE.md edits, one per point that changed a
rule or a tool CLAUDE.md describes.

The lead's paragraph on `lead-files --record` (the round-72-enemy-clock
report point 1): `type:<Name>` now lists the files reading a holder's
field (context.ts enemyActionsOf reads `scenario.enemyActions` and never
names EnemyActionSpec), and the lead pastes it for a point adding a field
to a spec or scenario record, not only a TimelineState one.

```
@@@ CLAUDE.md
<<<<<<<
`type:<Name>` a sub-record other records hold (ChainStep: its
declaration, its holders, every file naming it, where a field-by-field
copy names its type; with its holder's `state:<field>`, round 70),
=======
`type:<Name>` a sub-record other records hold (ChainStep: its
declaration, its holders, the files reading a holder's field by its
word, every file naming it, where a field-by-field copy names its type;
with its holder's `state:<field>`, round 70; a spec or scenario record's
new field too, EnemyActionSpec: context.ts reads `.enemyActions` without
the type's name, round 73),
>>>>>>>
```

"Scripts as files in scratch/" (the round-72-enemy-clock report point 2):
the rule that a cited scratch script moves to scripts/probes/ is now
checked.

```
@@@ CLAUDE.md
<<<<<<<
  next step builds on moves to `scripts/probes/<topic>/` in that commit,
  with its line in [scripts/probes/README.md](scripts/probes/README.md)
  (scratch/ is per worktree and goes with it); a probe is typechecked
=======
  next step builds on moves to `scripts/probes/<topic>/` in that commit,
  with its line in [scripts/probes/README.md](scripts/probes/README.md)
  (scratch/ is per worktree and goes with it; a standing doc's new
  `scratch/<file>.ts` or "scratch script" fails tests/doc-links.test.ts,
  check-links.ts scratchCitations, the older ones `check-links --scratch`
  lists, round 73); a probe is typechecked
>>>>>>>
```

The rules check paragraph (the round-72-rules-tools report point 2): the
example checks are a function, which the test holds every list to; the
CLI's lines name the function, so a split of the test file is a test
change.

```
@@@ CLAUDE.md
<<<<<<<
a later hit that reads it (Rossi's ult_crit_damage; round 72): the
example teams are tests/policy-checks.test.ts's, played at the lists'
own fight (`exampleChecks`: `rulesScenario`, 300 s; round 72).
=======
a later hit that reads it (Rossi's ult_crit_damage; round 72): the
example checks are policydiag.ts `exampleChecks`, played at the lists'
own fight (`rulesScenario`, 300 s; round 72), which
tests/policy-checks.test.ts holds every example list to (the CLI's
lines name the function, never the test file: round 73).
>>>>>>>
```
