# For the lead: round-60-c

Round 60's agent C (test reach, guards and smoke). Each block's old text
is CLAUDE.md's as of b4e3b2b.

The commit recipe: the guard now refuses a commit by pathspec of a path
git doesn't know, and of TypeScript that `npm run lint:changed` didn't
pass at those contents (the round-58-lock-and-test-tools report points 1
and 2).

```
@@@ CLAUDE.md
<<<<<<<
  with the Write tool, then `git commit -F scratch/msg.txt -- <paths>`
=======
  with the Write tool, then `git commit -F scratch/msg.txt -- <paths>`
  (a new file `git add`ed first; the guard refuses a commit by pathspec
  of a path git doesn't know, or of TypeScript `npm run lint:changed`
  didn't pass at those contents, scratch/lint-changed.json; `--no-verify`
  overrides)
>>>>>>>
```

smoke's examples under a reading (the round-59-combo-windows report
point 5) and its moved logs from the nearest kept ancestor (the
round-58-splitting-and-smoke report point 2).

```
@@@ CLAUDE.md
<<<<<<<
timing): `npm run smoke` (`npm run smoke -- --examples`: every example
played outside the lock, seconds, the tests reading a failing one; under
=======
timing): `npm run smoke` (`npm run smoke -- --examples`: every example
played outside the lock, seconds, the tests reading a failing one;
`--examples --assume <id>=<r>`: each example's total under the readings
beside its default, and the readings' readers; under
>>>>>>>
<<<<<<<
own that name what the change touched, and, from a kept measure of its
code against the merge base (the answer cache, nothing replayed), the
=======
own that name what the change touched, and, from a kept measure of its
code (else of the nearest first-parent ancestor's within 30 commits, said
so) against the merge base (the answer cache, nothing replayed), the
>>>>>>>
```

The pending logs' check's reach (the round-59-rule-driver report point
3): snapshots:update copies its files from a kept run of the same check
inputs, premerge reuses its test files' passes at that narrow key, and
test-inputs.ts says whether a change reaches it.

```
@@@ CLAUDE.md
<<<<<<<
snapshots:update puts back a kept run whose inputs match, `--fresh`
regenerates), and `npm run
=======
snapshots:update puts back a kept run whose inputs match, and copies
the pending logs' and hold-outs' files from a kept run whose pending
logs' check reads the same inputs (a planning/, CLI, example or doc
change; premerge reuses those test files' passes at the same narrow key,
test-inputs.ts logCheckFileKeys), `--fresh` regenerates; `--log-reach
[--since <ref>]`: whether a change reaches the pending logs' check, and
by which files), and `npm run
>>>>>>>
```

lint:changed's source scans (the round-59-cooldowns report point 1).

```
@@@ CLAUDE.md
<<<<<<<
whole one doesn't run, `smoke --examples` for a changed kit file, and the
assumption registries' tests when a registry changed
=======
whole one doesn't run, `smoke --examples` for a changed kit file, the
source-scan tests by the folders they scan (lint-changed.ts
REGISTRY_CHECKS: a new test that scans a packages/ folder registers
there, tests/test-inputs.test.ts fails otherwise; premerge's reuse reads
the same list), and the
assumption registries' tests when a registry changed
>>>>>>>
```

The guard's excluding pathspec (the round-59-rule-driver report point 4).

```
@@@ CLAUDE.md
<<<<<<<
files are all source files, the name in its pattern), but an excluding pathspec,
=======
files are all source files, the name in its pattern), but an excluding pathspec
(`':!<path>'`, `--exclude=<path>`),
>>>>>>>
```

`zmdlogs which` searches the probes (the round-59-combo-windows report
point 3).

```
@@@ CLAUDE.md
<<<<<<<
answers a question: `zmdlogs which "<question>"`; `zmdlogs events
=======
answers a question: `zmdlogs which "<question>"` (the views, scripts/
and scripts/probes/); `zmdlogs events
>>>>>>>
```

The scratch template's main guard (the round-58-lock-and-test-tools
report point 3).

```
@@@ CLAUDE.md
<<<<<<<
  `scripts/scratch-template.ts` (it names `replayStates` for a simulated
=======
  `scripts/scratch-template.ts` (its work in `main` behind the entry
  guard, its helpers exported: a probe imports another's helpers without
  running it; it names `replayStates` for a simulated
>>>>>>>
```
