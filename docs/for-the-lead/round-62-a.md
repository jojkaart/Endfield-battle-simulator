# For the lead: round-62-a

Round 62's agent A (measure and test reach). Apply with `node
scripts/edit.ts docs/for-the-lead/round-62-a.md`, then `git rm` this file.

The totals-only measure job (the backlog-after-round-60 point 2, the
round-60-measure-records report point 1): CLAUDE.md's parenthesis says a
totals-only variant still replays every log; it no longer does.

```
@@@ CLAUDE.md
<<<<<<<
(a totals-only rule's variant still replays every log: snapshotentry.ts
entryOfCheck takes a check, and scripts/probes/totals/cross-tree-entry.ts
showed a variant tree's entryOfCheck on the plain tree's check gives the
variant's own entry; the worker job is carried),
=======
(a code variant whose differing declarations only the totals read, by
scripts/measure-totals.ts totalsOnly: every differing file a .ts under
packages/{logs,engine,data}/src and no changed declaration that runs
reachable from composeCheck or the worker's calls but through
TOTALS_SIDE's, takes the `totals` job: one replay and check per log on
the plain tree, each such variant's entryOfCheck, engineReport, whiffs,
leave-outs and bias on it (scripts/measure-jobs/totals.ts, round 62);
measure says which variants it routed and why the others weren't, and
`--no-totals-job` replays each; `node scripts/measure-totals.ts <plain>
<variant>` gives the verdict alone; identity's `--worker` checks a
totals answer against the entry job's),
>>>>>>>
```

Measure's named tests in its ticket (the round-61-liino report point 4),
in the paragraph on `--with-smoke`:

```
@@@ CLAUDE.md
<<<<<<<
in the same ticket; `npm run smoke -- --at <ref>` alone), and `with-lock --status`
=======
in the same ticket; `npm run smoke -- --at <ref>` alone; `--with-named-tests`:
the test files naming the logs the run moved and those naming what the
change changed, smoke --only-named --moved-from <its folder>, its
EFSIM-DONE line naming the failing files, round 62), and `with-lock --status`
>>>>>>>
```

test-inputs' reasons and its snapshot reads (the round-60-test-reach
report points 1 and 2), in the paragraph on `--changed`:

```
@@@ CLAUDE.md
<<<<<<<
assumption-readers, doc-links) by the trees they scan, and `--changed
<a> <b>` names the test files
premerge at b runs again after a pass at a: premerge runs only the
=======
assumption-readers, doc-links) by the trees they scan, and `--changed
<a> <b>` names the test files
premerge at b runs again after a pass at a (`--why`: each file's
reasons, test-inputs.ts keyReach; a key reads tests/snapshots as the
files its closure names, snapshotReads, the folder whole where a file
lists it or builds a path there, round 62): premerge runs only the
>>>>>>>
```

The kept-answers walk (the round-60-test-reach report point 3), where
CLAUDE.md names the views' walk:

```
@@@ CLAUDE.md
<<<<<<<
(measuredrecords.ts keptElsewhere), before the lock's queue too;
=======
(measuredrecords.ts keptElsewhere; smoke's moved logs walk the same
way: answercache.ts nearestKeptCommit, round 62), before the lock's queue too;
>>>>>>>
```
