# For the lead: round-132-early-checks

"Code layout", the tests' paragraph: lint:changed ends with the commands
still to run now, not with lists of names.

```
@@@ CLAUDE.md
<<<<<<<
own test file (tests/<base>.test.ts) beside that budget, the rest named
(`--named-budget <s>`, 0 names them only); a test file that passed at
=======
own test file (tests/<base>.test.ts) beside that budget
(`--named-budget <s>`); its last lines: the commands still to run
(lint-changed.ts restLines); a test file that passed at
>>>>>>>
<<<<<<<
with a 300 s timeout, as in premerge; a tests/slow/ file is named, never
run; a failure a later commit mends:
=======
with a 300 s timeout, as in premerge; a failure a later commit mends:
>>>>>>>
```

The same section: smoke, then both suites early (docs/design/tests.md "What a
change breaks far from its own tests"). lint:changed and measure play the
examples by themselves, so the sentence asking for `smoke --examples` goes.

```
@@@ CLAUDE.md
<<<<<<<
After a
change to the engine's timing rules (packages/engine/src/timeline/, kit
timing): smoke --examples before the first measure of a timeline/ change
(measure runs it itself before it queues one and refuses a broken
example, `--no-smoke-first` queues anyway; round 70); `npm run smoke`
(`npm run smoke -- --examples`: every example
=======
A change to a timing rule, a kit or the lean core takes two runs, which
lint:changed names: once the behaviour is final and committed, before
the last measure, `node scripts/premerge.ts --only test,logs` (every
failure in one run, its passes premerge's; round 132), and before the
first measure, table or search `npm run smoke`
(`npm run smoke -- --examples`: every example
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
when a timeline/ or assumptions.ts change reaches the whole suite, at
queue time: then stop it and run premerge; it also runs the tests that
=======
when a timeline/ or assumptions.ts change reaches the whole suite, at
queue time; it also runs the tests that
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
