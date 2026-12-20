# For the lead: round-73-a-lint-guard

The background test run's paragraph ("Tests:"): the timeout re-runs now set
EFSIM_TEST_TIMEOUT=300000 and a 300 s hook timeout too, which lift a test's
own timeout argument through tests/helpers/timeout.ts testTimeout (round 73,
the round-72-lint-guard report point 1: vitest's per-test argument won over
`--testTimeout`).

```
@@@ CLAUDE.md
<<<<<<<
with its re-run-alone command; that command, premerge's and smoke's
re-runs take `--testTimeout=300000`, and smoke re-runs such a file once
alone); a plain
=======
with its re-run-alone command; that command, premerge's, smoke's and
lint:changed's re-runs take vitest-progress.ts RERUN_ARGS and RERUN_ENV,
a 300 s test and hook timeout and EFSIM_TEST_TIMEOUT=300000, and smoke
re-runs such a file once alone; a test's own timeout argument is
tests/helpers/timeout.ts `testTimeout(ms)`, which that variable lifts,
never a bare number: tests/test-timeout.test.ts, round 73); a plain
>>>>>>>
```

The commit guard's sentence ("Worktrees and sub-agents", the commit
messages' item): a commit beside another change that fails lint:changed
(a point whose test waits on a measurement) runs it on the commit's files
alone (round 73, the round-72-rules-tools report point 1).

```
@@@ CLAUDE.md
<<<<<<<
  didn't pass at those contents, scratch/lint-changed.json, a file
  restored to the merge base's text counted as passed; `--no-verify`
=======
  didn't pass at those contents, scratch/lint-changed.json, a file
  restored to the merge base's text counted as passed; beside another
  change's failure, `npm run lint:changed -- --paths <files>` checks
  those alone and adds their pass to the record, round 73; `--no-verify`
>>>>>>>
```
