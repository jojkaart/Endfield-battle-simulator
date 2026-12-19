# For the lead: round-70-e

Agent E of improvement round 70 (guard, lint-changed, registries, readings, kit tools). Each block applies with
`node scripts/edit.ts docs/for-the-lead/round-70-e.md`.

"Code layout", the engine's open readings: whether a value is a reading is one function now (the round-68-engine
report point 2), so a new reader doesn't make a sixth copy.

```
@@@ CLAUDE.md
<<<<<<<
  (`@efsim/engine`), never a default of its own
  (tests/assumption-readers.test.ts). A simulation reading the log
=======
  (`@efsim/engine`), never a default of its own
  (tests/assumption-readers.test.ts), and checks a given `id=reading`
  with assumptions.ts `readingProblem`, never a check of its own (round
  70: five copies, a numeric reading reaching only some). A simulation reading the log
>>>>>>>
```

"Tests:", lint:changed's list: the examples play for an engine timing change too (the round-69-census report point 4),
and a header judges its test alone, `// scans: none` included (the round-68-tests-reach report point 4).

```
@@@ CLAUDE.md
<<<<<<<
`smoke --examples` for a changed kit file, the
source-scan tests by the folders they scan (registry-checks.ts
REGISTRY_CHECKS, or a `// scans: <tree>/` line among the test file's
header comments, registry-checks.ts headerScans, round 68: a new test
that scans a packages/ or scripts/ folder registers one way,
tests/test-inputs.test.ts fails otherwise; premerge's reuse reads both),
=======
`smoke --examples` for a changed kit file or a change to the engine's
timing rules (timeline/, assumptions.ts; round 70), the
source-scan tests by the folders they scan (registry-checks.ts
REGISTRY_CHECKS, or a `// scans: <tree>/` line among the test file's
header comments, registry-checks.ts headerScans, round 68: a new test
that scans a packages/ or scripts/ folder registers one way,
tests/test-inputs.test.ts fails otherwise; premerge's reuse reads both;
a file with a header is judged by it alone, and `// scans: none`
declares one that lists folders and reads no tree, round 70),
>>>>>>>
```

"Operator kits": kit-census's new section, for a clock or hold test's kit (the round-68-engine report point 3).

```
@@@ CLAUDE.md
<<<<<<<
(`efsim kit-census`; its last section names a kit buff only disabled
create actions make).
=======
(`efsim kit-census`; its last section names a kit buff only disabled
create actions make; its "Kit timers by clock" names each operator's
timers on the world's, its own and the enemy's clock: a clock or hold
test picks its kit there and asserts the hold changed something).
>>>>>>>
```

"Operator kits", the ChangeSkillAction paragraph: `efsim kit` shows the data's own swap timer (the round-69-fire-chains
report point 3).

```
@@@ CLAUDE.md
<<<<<<<
ChangeSkillAction with `inheritOriginSkillCdProgress` one way (the
=======
ChangeSkillAction's own timer (its owner, duration, lifeTimeType and the
buff whose end finishes it) is `efsim kit`'s "swapped in by" line under
the skill it swaps in (buffData.ts skillChanges; round 70). A
ChangeSkillAction with `inheritOriginSkillCdProgress` one way (the
>>>>>>>
```

"Worktrees and sub-agents", the commit recipe: what the guard now refuses of a message file (the round-68-tests-reach
report point 3, the round-68-unaided report point 4) and that a revert commits without `--no-verify` (the
round-69-census report point 5).

```
@@@ CLAUDE.md
<<<<<<<
  (a new file `git add`ed first; the guard refuses a commit by pathspec
  of a path git doesn't know, or of TypeScript `npm run lint:changed`
  didn't pass at those contents, scratch/lint-changed.json; `--no-verify`
  overrides)
=======
  (a new file `git add`ed first; the guard refuses a commit by pathspec
  of a path git doesn't know, or of TypeScript `npm run lint:changed`
  didn't pass at those contents, scratch/lint-changed.json, a file
  restored to the merge base's text counted as passed; `--no-verify`
  overrides; and a message file holding the last commit's message after
  git's cleanup, the subject of one of the branch's last ten commits, or
  written before HEAD was committed: a Write refused in the same batch,
  round 70; `--amend` passes)
>>>>>>>
```
