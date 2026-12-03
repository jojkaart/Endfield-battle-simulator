# Improvement round 32 itself (2026-12-02)

Task: improvement round 32 over four open friction reports and round 31's backlog, every file free, no network; branch
of agent-a1c0d89392e0dda9f on main at 7746d55.

## 1. The answer cache has one format for every job kind

- **What happened:** identity.ts gained a "data-parts" job; mid-round I changed how it hashes a kit's top-level
  `note`, after a demo run (`identity.ts --base 5746a94 --data --kit-readings Tangtang`) had already kept its answers
  for two trees in the shared cache (node_modules/.cache/efsim/measure-answers/). The stale answers would have been read
  by the next run against the same commits. The only remedies were bumping ANSWER_FORMAT (scripts/measure-format.ts),
  which drops every kept measure answer of every worktree, or proving the change made no difference (I checked that no
  kit has a top-level note: it doesn't, so the answers were equal).
- **Cause:** answer-cache.ts keys an answer by the tree's code, the job, the fixture and the readings, plus one global
  ANSWER_FORMAT; a job kind's own computation has no version of its own.
- **Suggestion:** a per-kind format in scripts/measure-format.ts (`JOB_FORMATS: { entry: 1, placement: 1, identity: 1,
  data: 1, "data-parts": 2, negative: 1 }`) put into the job key by answer-cache.ts cacheAt, and
  tests/answer-cache.test.ts asking, on a changed worker blob, which kinds' formats to bump.
- **Files:** scripts/measure-format.ts, scripts/answer-cache.ts, tests/answer-cache.test.ts.
- **Why it helps:** a new or reworked job kind can change its answers without invalidating every measure's base, and
  without a proof that the old answers happen to be equal.

## 2. split-module.ts writes a split that imports both ways

- **What happened:** moving the lane-pair functions out of views.ts (`split-module.ts … --to kitlanes.ts=…`) exported
  three private helpers of views.ts (inWindow, mine, label) for the new file and made the two import each other; the
  dry run warned, the real run wrote it anyway, and I reverted the three exports by hand and gave kitlanes.ts its own
  helpers (labels.ts operatorLabel, a local inWindow).
- **Cause:** the plan moves only the named declarations; a one-line helper the moved code reads stays behind and is
  exported, whatever cycle that makes.
- **Suggestion:** `--copy <name>,…` (or automatically for a top-level const or function under ~3 lines that the moved
  code reads and the source keeps): the helper is copied into the new file rather than exported; and refuse a cycle
  unless `--allow-cycle`.
- **Files:** scripts/split-module.ts, tests/split-module.test.ts.
- **Why it helps:** a split meant as a move doesn't leave a cycle or widen the source's exports for a helper.

## 3. A behaviour claim in a report couldn't be checked cheaply

- **What happened:** round 31's report said a merged action "acted earlier, relative to the triggers the dive
  trigger's own events set off". Reading runTriggers, emitted events queue behind every trigger on the event either
  way, so the claim as worded doesn't follow from the code; the two real differences (a trigger's `if` reads the state
  at the event, an action's the earlier actions'; a before-damage Combustion's triggers run inside the action) were
  found by reading actions.ts and landing.ts. Telling which one moved 9c13's tick would have taken a replay of the old
  kit under `dive` with a trace (`--trace-trigger`), so the timeline paragraph says "not traced".
- **Cause:** a measured difference in a report carries the command that showed it, not the mechanism; nothing replays
  "this kit at that commit" beside "this kit now" for one trigger's firings.
- **Suggestion:** `node scripts/cli-ab.ts <ref> -- zmdlogs replay <fx> --trace-trigger <owner:id> --assume …` already
  does it in principle; a line in docs/design/timeline.md's new paragraph and in docs/kit-process.md naming that
  command for "an action moved between triggers" would make the check the first step, not an afterthought.
- **Files:** docs/design/timeline.md, docs/kit-process.md.
- **Why it helps:** the next report about trigger order cites the mechanism, not only the moved number.

## What worked well

- scripts/edit.ts for every multi-block edit (21 edit files, one failed block in none).
- `zmdlogs which` showed at once that no listing view existed, and the hit records' differences and counterfactuals
  made `zmdlogs listing` a pure function of the cache.
- `friction.ts carry` and `outcomes --commits` produced the backlog and the outcome skeletons from the commit messages.

## Outcome (round 33)

- 1 (The answer cache has one format for every job kind): done (4141673): measure-format.ts JOB_FORMATS, one format
  per job kind (answer-cache.ts jobFormat; a kind at 1 keeps its keys); tests/answer-cache.test.ts checks every
  MeasureJob kind has one and its WORKER_BLOB message names JOB_FORMATS.
- 2 (split-module.ts writes a split that imports both ways): done (6c7e0b3): `--copy <name>,…` copies a helper the
  moved code reads into each new file (unexported, the copies' own reads too) instead of exporting it; a split whose
  files import each other is refused unless `--allow-cycle`; a copied helper nothing left in the original reads is
  named.
- 3 (A behaviour claim in a report couldn't be checked cheaply): done (41256ab): timeline.md and kit-process.md name
  `cli-ab.ts <ref> -- zmdlogs replay <fixture> --trace-trigger <owner:id>` as the first step for an action moved
  between triggers.
