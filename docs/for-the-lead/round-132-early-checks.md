# For the lead: round-132-early-checks

"Code layout", the tests' paragraph: what lint:changed leaves is one closing
line now, not lists of names.

```
@@@ CLAUDE.md
<<<<<<<
own test file (tests/<base>.test.ts) beside that budget, the rest named
(`--named-budget <s>`, 0 names them only); a test file that passed at
=======
own test file (tests/<base>.test.ts) beside that budget
(`--named-budget <s>`); its last lines: how much of what the change
reaches has no pass yet, and the one command that runs it (lint-changed.ts
restLines); a test file that passed at
>>>>>>>
<<<<<<<
with a 300 s timeout, as in premerge; a tests/slow/ file is named, never
run; a failure a later commit mends:
=======
with a 300 s timeout, as in premerge; a failure a later commit mends:
>>>>>>>
```

The same section: when to run smoke, and the early run of both suites (docs/design/tests.md
"What a change breaks far from its own tests").

```
@@@ CLAUDE.md
<<<<<<<
After a
change to the engine's timing rules (packages/engine/src/timeline/, kit
timing): smoke --examples before the first measure of a timeline/ change
=======
After a
change to a timing rule, a kit or the lean core (lint:changed asks for
it): `npm run smoke` before the first measure, table or search; once the
behaviour is final and committed, before the last measure, `node
scripts/premerge.ts --only test,logs`: every failure in one run, its
passes premerge's (round 132); smoke --examples before the first measure of a timeline/ change
>>>>>>>
<<<<<<<
beside its default, and the readings' readers; under
2 min: kit tests, loop searches, the
owner's rules check, the examples; it prints
=======
beside its default, and the readings' readers; 2 to
3 min: the tests that play whole fights; it prints
>>>>>>>
<<<<<<<
group: tests/team-order, tests/repair)
before premerge; an example that stops
=======
group: tests/team-order); an example that stops
>>>>>>>
```

"Worktrees and sub-agents": the guard refuses `&` now, and a commit's answer comes before the next call.

```
@@@ CLAUDE.md
<<<<<<<
  call of its own once the checks passed, never chained after them (the
  guard refuses TypeScript so). The words
=======
  call of its own once the checks passed, never chained after them (the
  guard refuses TypeScript so), and read its answer before the next call:
  a refused commit doesn't stop a measure sent with it. The words
>>>>>>>
<<<<<<<
- Long runs: start them with the Bash tool's background mode (never `&` or
  `nohup`: such a job can't be stopped, and `pkill` is off limits; the
=======
- Long runs: start them with the Bash tool's background mode (never `&`,
  which the guard refuses, or `nohup`; `pkill` is off limits; the
>>>>>>>
```
