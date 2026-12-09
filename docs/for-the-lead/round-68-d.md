# For the lead: round-68-d

Round 68's agent D (tests' reach, lint-changed, hold-out paths, split-module). Six edits of CLAUDE.md.

"Tests:", `--chain`: no test reaches scripts/usage.ts any more (the backlog-after-round-66 point 1: the linking
moved to scripts/worktree-links.ts), so the example of a file every test reaches goes.

```
@@@ CLAUDE.md
<<<<<<<
changed file every test reaches (round 66: scripts/usage.ts, through
vitest.shared.ts and setup-worktree.ts); `--changed
=======
changed file every test reaches (round 66; round 68 cut the one every
test had, scripts/usage.ts: vitest.shared.ts imports
scripts/worktree-links.ts, not the setup-worktree.ts command); `--changed
>>>>>>>
```

"Tests:", `--log-reach`: the log check's key reads code, not comments, and `--log-reach` names the kept run (the
round-66-friction-tools report points 1 and 2).

```
@@@ CLAUDE.md
<<<<<<<
[--since <ref>]`: whether a change reaches the pending logs' check, and
by which files), and `npm run
=======
[--since <ref>]`: whether a change reaches the pending logs' check, and
by which files, a .ts file by its code without comments (test-inputs.ts
codeIds: a comment alone reaches nothing), and whether snapshots:update
finds a kept run of its inputs (it says why it runs that step); round
68), and `npm run
>>>>>>>
```

"Tests:", lint:changed: its log reach line, the own test file beside the budget (the round-66-tests-reach report
point 2) and the too-common rule in `--related --named` too (the backlog point 2).

```
@@@ CLAUDE.md
<<<<<<<
without importing it, "too common", by its importers) within 30 s of
their premerge times, the rest named (`--named-budget <s>`, 0 names
them only), the source-scan registry's text match on each changed test
=======
without importing it, "too common", by its importers, `--related
--named` too) within 30 s of their premerge times, a changed source's
own test file (tests/<base>.test.ts) beside that budget, the rest named
(`--named-budget <s>`, 0 names them only), a line at its start when the
branch, its uncommitted changes included, reaches the pending logs'
check (round 68), the source-scan registry's text match on each changed test
>>>>>>>
```

"Tests:", lint:changed: a source-scan test may register itself by a header line (the backlog point 4).

```
@@@ CLAUDE.md
<<<<<<<
REGISTRY_CHECKS: a new test that scans a packages/ folder registers
there, tests/test-inputs.test.ts fails otherwise; premerge's reuse reads
the same list), and the
=======
REGISTRY_CHECKS, or a `// scans: <tree>/` line among the test file's
header comments, registry-checks.ts headerScans, round 68: a new test
that scans a packages/ or scripts/ folder registers one way,
tests/test-inputs.test.ts fails otherwise; premerge's reuse reads both),
and the
>>>>>>>
```

"Code layout", split-module: a `--to` path from the root (the round-66-tests-reach report point 4).

```
@@@ CLAUDE.md
<<<<<<<
  <new.ts>=<name>,… [--dry-run]` (<new.ts> another folder's too,
=======
  <new.ts>=<name>,… [--dry-run]` (<new.ts> relative to the source's
  folder, one written from the root read so and said, round 68; another folder's too,
>>>>>>>
```

Hold-out logs: a script's git listing over the tree takes the shared pathspecs (the round-66-tests-reach report
point 3).

```
@@@ CLAUDE.md
<<<<<<<
count only. A branch's hold-out reach before a merge: `node
=======
count only. A script's git grep, status, diff, log, ls-files or show
over "." spreads scripts/holdout-paths.ts HOLDOUT_PATHSPECS after it
(tests/holdout-paths.test.ts; round 68). A branch's hold-out reach before a merge: `node
>>>>>>>
```
