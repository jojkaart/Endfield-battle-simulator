# Round 40 friction agent B: the CLI split, casts --assume, totals --parts (2026-12-04)

Task: improvement round 40's agent B (worktree agent-ac65371d111d03ceb, base a3b8288): every zmdlogs view out of
commands/zmdlogs.ts (zmdlogs-move.ts taught shared branches), `casts --assume`, `clocks --fit --by operator`,
`totals --parts`, a replay-only landing's link to the recording buff instance, the missed → unlogged rename, the
STATE_KEY test and the stageFactors readers.

## 1. cli-ab can't compare a refusal: a command failing at the ref is skipped

- **What happened:** the move's promise is "`--help` and output byte for byte the same", refusals included (the
  last views carried zmdlogs' unknown-view and too-few-arguments refusals). `node scripts/cli-ab.ts a3b8288 --
  zmdlogs scales db87` (and `zmdlogs foo`, `zmdlogs check`, `totals … --frobnicate`) printed only "failed at
  a3b8288: efsim: …" and no comparison, so the battery said nothing about eight of its thirty-four commands. I wrote
  scratch/battery2.ts and battery3.ts (spawnSync at scratch/at/a3b8288ba and here, stdout + stderr + exit, then
  `diff`) to see that the refusals' messages were the same and only the shared usage text moved: about 20 minutes.
- **Cause:** cli-ab treats a non-zero exit at either side as an error of the tool run, not as an output to compare.
- **Suggestion:** compare a failing run like any other: the exit status and stderr (progress lines filtered as
  cli-ab already filters them) on both sides, "the outputs are identical" when stdout, stderr and status match; a
  `--expect-fail` flag isn't needed, the status line shows it.
- **Files:** scripts/cli-ab.ts
- **Why it helps:** a move or a refactor of the option parsing (where most refusals live) gets the same one-command
  check the outputs get.

## 2. zmdlogs-move.ts ran over an uncommitted move

- **What happened:** I ran `node scripts/zmdlogs-move.ts replay` before committing the casts move. Both moves then
  sat in one working tree, and the rule is one view per commit. To split them I saved the files to scratch/, checked
  zmdlogs.ts out again, ran the casts move again with `--no-check`, diffed it against the saved one, committed it,
  then restored the replay state. That cost about 15 minutes. The two lint failures that followed in the same round,
  `op` unused after find-scales' move and `import` as a const name, needed the same revert-and-redo. Both are fixed
  in the tool now.
- **Cause:** the tool checks `--help`, tsc and eslint, but not whether the files it rewrites already have changes
  of their own. "One view per commit" is a convention it doesn't enforce.
- **Suggestion:** have zmdlogs-move.ts (and `--split-shared`) refuse to run when commands/zmdlogs.ts,
  commands/zmdlogs/index.ts or docs/lead-families.json differ from HEAD (`git diff --quiet -- <paths>`). It should
  name the paths and offer `--dirty` to run anyway. The same guard fits scripts/split-module.ts.
- **Files:** scripts/zmdlogs-move.ts, scripts/split-module.ts
- **Why it helps:** each move stays its own commit without hand surgery, and a failed check can be undone with a
  plain `git checkout`.

## 3. identity "Everything hashed is the same" while a unit test pinned the changed event

- **What happened:** the recording link added a field to the engine's buffEnded event (`recordedFrom`). identity
  said "a move" (no replay record or data hash differs), and the related tests I picked by name passed, but `npm
  run smoke` failed tests/timeline.test.ts's buff-end test, which pins the whole event object with toEqual. That
  was a 7-minute smoke run to learn about a one-line fixture.
- **Cause:** identity hashes replay records and compiled data, not the engine's event shapes. A field that nothing
  reads yet is invisible to it but visible to every toEqual on that event. I picked tests by name instead of running
  `node scripts/test-inputs.ts --related` on packages/engine/src/buffs.ts and events.ts.
- **Suggestion:** after its "Everything hashed is the same" line, identity.ts should print one more line when the
  change touches packages/engine/src: "engine sources changed: unit tests pin event and state shapes identity
  doesn't hash; run node scripts/test-inputs.ts --related <those files>", with the files filled in.
- **Files:** scripts/identity.ts
- **Why it helps:** the next engine field gets its pinned tests run in seconds, not from a smoke failure.

## 4. A rename across the replay's types reaches probes no typecheck covers

- **What happened:** renaming ReplayedCast.missed to `unlogged` compiled cleanly, yet three probes still read
  `m.cast.missed`: scripts/probes/placement/combo-cooldowns.ts, cooldowns/combo-slack.ts and
  typhoeus/power-without-burst.ts. tsconfig's include has `scripts/*.ts`, not scripts/probes, so the probes now
  read undefined and quietly count every cast. I only found them by grep. scripts/ was the other agent's this
  round, so the fix went to docs/tried/2026-12-04-probes-unlogged-rename.diff, held back for the lead.
- **Cause:** probes are cited by docs for numbers, yet nothing type-checks them. `node
  scripts/typecheck-scratch.ts` covers scratch files only.
- **Suggestion:** add `scripts/probes/**/*.ts` to tsconfig's include (or to a second tsconfig that `npm run check`
  and premerge run), fixing the probes that no longer compile.
- **Files:** tsconfig.json, scripts/probes/
- **Why it helps:** a renamed field fails at the typecheck in every file that reads it, and a cited probe can't
  silently change its numbers.

## What worked well

- zmdlogs-move.ts's own `--help`/tsc/eslint check after each move caught every slip the moment it happened (the
  unread `op`, the reserved word). Teaching it shared branches (`--split-shared`) turned the six hand splits the
  backlog expected into tool runs.
- `traceReadings` made `casts --assume` honest in a few lines: the run lists the readings it read, so a reading the
  placement never reads is refused with a list of those it did, not run as a no-op.
- identity.ts and team-ab.ts gave the "nothing moved" answer for the engine field in one background run each.

## Outcome (round 40)

- 1 (cli-ab can't compare a refusal: a command failing at the ref is skipped): carried (2026-12-04-backlog-after-round-40.md point 3; agent A's `--allow-fail`, 73f1a61, may close it)
- 2 (zmdlogs-move.ts ran over an uncommitted move): carried (2026-12-04-backlog-after-round-40.md point 4)
- 3 (identity "Everything hashed is the same" while a unit test pinned the changed event): carried (2026-12-04-backlog-after-round-40.md point 5)
- 4 (A rename across the replay's types reaches probes no typecheck covers): carried (2026-12-04-backlog-after-round-40.md point 6)
