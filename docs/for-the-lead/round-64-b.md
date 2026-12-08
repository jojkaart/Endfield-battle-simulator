# For the lead: round-64-b

Round 64's agent B (lint, tests' reach, premerge and the guard).

"Worktrees and sub-agents", the "Long runs" item: one Monitor per run's
output file, and what to do after a summary (the round-63-gilberta-camille
report point 2; `runstate --where` now marks a run whose process is gone
without an EFSIM-DONE line as STOPPED).

```
@@@ CLAUDE.md
<<<<<<<
  completion notice is enough, Monitor only for a job with an EFSIM-DONE
  line; never `| tail` a background test run, give it
=======
  completion notice is enough, Monitor only for a job with an EFSIM-DONE
  line, one Monitor per run's output file; after a summary, `node
  scripts/runstate.ts --where` first (a run whose process is gone
  without an EFSIM-DONE line reads STOPPED: stop its Monitor, `--rerun`
  starts it again) before a new Monitor; never `| tail` a background test run, give it
>>>>>>>
```
