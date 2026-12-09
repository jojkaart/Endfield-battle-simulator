# Round 67 B: teammates' own attacks (2026-12-09)

Task: count the teammates' own basic attacks against the logs step by step,
find why the unaided simulation's teammates dealt +31% damage, and fix what the
logs prove (engine assumptions teammate-start and teammate-pause). Branch
`worktree-agent-a0a75b977c67aedb1`, base a302c03.

## 1. A grid over a reading's value needs registry edits that must not be committed

- **What happened:** fitting teammate-pause and teammate-start together took
  two grids (63 and 28 variants). Each variant is a value in frames, but a
  reading is a name the registry knows: context.ts checkReadings refuses
  `--assume teammate-pause=5.5s` unless assumptions.ts lists `5.5s`. So I added
  temporary readings (`m2r2` and the like) to assumptions.ts and teammates.ts
  in an uncommitted patch. with-lock `--at worktree` snapshotted that patch at
  queue time, and I reverted the files by hand afterwards. One revert left a
  stray blank line in assumptions.ts, which `git checkout --` fixed. Every grid
  meant: write the patch, queue the job, revert, check that the tree was clean
  before the next commit. With-lock's `--set <file>:<CONST>=<value>` runs one
  value per locked ticket (about 8 min of replays for the probe), so it is
  fine for checking one grid point again, not for a grid.
- **Cause:** a reading's values are a closed list of names. A timer reading
  (a pause, a delay, a window length) is a number, and nothing lets a run
  name a value the registry doesn't list.
- **Suggestion:** a numeric reading. EngineAssumption gets an optional
  `numeric: { unit: "s" | "frames", min, max }`. checkReadings accepts
  `<id>=<number><unit>` inside that range, and the reader gets the number
  through a helper (`readingSeconds(ctx.scenario, id)`) instead of matching
  names. The named readings stay as the documented ones. Then a probe or
  measure takes `--against teammate-pause=5s,5.5s,6s,…` with no edit. The
  assumption-readers test still holds: the reader reads through `readingOf`.
- **Files:** packages/engine/src/assumptions.ts,
  packages/engine/src/timeline/context.ts,
  packages/engine/src/timeline/teammates.ts,
  tests/assumption-readers.test.ts, tests/engine-assumptions.test.ts
- **Weight:** 3
- **Why it helps:** a timer reading's fit becomes one locked run of the probe
  with every value, with nothing to revert. The other timer readings would
  use it too (combo-curve, the hold readings). Risk: the answer cache keys by
  readings, so free numbers multiply cached entries. Keep the range narrow.

## 2. The unaided simulation's teammate numbers can't be read as a count

- **What happened:** round 65 left the teammates at +31% damage in
  `zmdlogs unaided`. Its per-operator teammate columns sum steps over the
  whole fight, but there the simulation's own control, skills and stops
  differ from the log's. Round 65 had also calibrated the pause on a share of
  free time (in-game test 101), and that share hid the real error. Neither
  number could tell the pause from the start delay. Before any fit I had to
  build a forced run (packages/logs teammatesteps.ts: the log check's
  presses at their logged frames, the log's free stretches) and the probe
  scripts/probes/teammates/teammate-steps.ts. The count then showed +41.8%
  steps, mostly at stretch starts and in the enemy's away stretches.
- **Cause:** the only teammate number in the tools was the unaided one, which
  mixes the teammate model with every other gap of the simulation.
- **Suggestion:** have `zmdlogs unaided` print, per fight and in its summary,
  the forced count beside its own teammate line ("teammates forced: model n,
  log m"), from teammateSteps on the same replay. A teammate gap is then told
  from a control or stop gap in one view. The probe stays for the breakdowns.
- **Files:** packages/logs/src/unaided.ts, packages/logs/src/teammatesteps.ts,
  packages/cli/src/commands/zmdlogs/unaided.ts
- **Why it helps:** the next teammate question starts from the right number.
  Cost: one more model run per fight in unaided, about 10% of its time.

## 3. Unaided before and after had to be rerun after merging main

- **What happened:** my before/after unaided numbers were at base a302c03
  (fight mean −35.0% → −36.9%). Rounds 67 A and C changed the unaided run
  meanwhile, so after the merge I ran it again at main and at the merged
  HEAD: two locked `zmdlogs unaided --all --json` runs of about 7 min each,
  plus the wait behind snapshots:update. Main read −22.4% → −24.2%, and the
  teammate count +49.4% → +3.2%. `zmdlogs which "unaided simulation kept
  records without replay"` finds `--check-from <ref>`, which reads the
  check's bias from kept records, not the unaided run itself.
- **Cause:** measure keeps answers for the check's views (resources, gates,
  decisions with `--kept-from`), not for the unaided run. A brief that asks
  for "the unaided error before and after" makes every agent replay it twice
  under the lock.
- **Suggestion:** a measure job kind `unaided` (scripts/measure-jobs/) that
  keeps each fight's UnaidedRun by code. Then `zmdlogs unaided --all
  --kept-from <ref>` reads it with no lock, as `resources` does. The lead's
  round-start `measure --at <base>` would compute the base once for every
  agent.
- **Files:** scripts/measure-jobs/unaided.ts (new), scripts/measure-format.ts,
  scripts/measured-records.ts, packages/cli/src/commands/zmdlogs/unaided.ts
- **Weight:** 2
- **Why it helps:** the round's unaided numbers cost a cache read. Risk: the
  answer format's bump rules (tests/answer-cache.test.ts) apply to a new kind.

## 4. Two agents of one round took the same in-game test number

- **What happened:** round 67 C added test 131 (Typhoeus's aerial combo) on
  main while I added test 131 (Liino as a teammate) on my branch. The merge
  conflicted in docs/in-game-tests.md's queue table and section heading. I
  renumbered mine to 132 with a scratch script, then found the other
  references by grep: the test 101 note, open-problems point 6, the journal
  entry. A missed one would have pointed at the other agent's test and
  passed check-links, since `#test-131` exists.
- **Cause:** test numbers are taken from "the last one plus one" on each
  branch, and nothing renumbers a test with its links.
- **Suggestion:** `node scripts/check-links.ts --renumber-test <old> <new>
  [--since <ref>]` rewrites the anchor, the queue row and every
  `#test-<old>` link and "test <old>" mention in the files the branch
  changed since `<ref>`. Also, the lead's round brief names a number per
  agent that may add a test ("B: 132").
- **Files:** scripts/check-links.ts, docs/in-game-tests.md, CLAUDE.md (the
  lead's brief line)
- **Why it helps:** the renumbering is one command at the merge, and a
  mis-link to the other agent's test can't slip through. Not tried: the
  scratch script I used (scratch/resolve-igt.ts) only handled the two
  conflict regions.

## 5. A test suite and a kit test that relied on the old teammate model

- **What happened:** after the default changed, smoke failed in
  tests/kit-pogranichnik.test.ts: the Breach test read "physical hits after
  the second Breach" from the teammates' basic attacks, and with the new
  start delay none landed within the test's 40 s. tests/repair.test.ts also
  matched the readings' text (`6.5s (default): …`) by a regex, which broke
  on each default change, and its example totals had to be updated three
  times.
- **Cause:** kit tests play the example team, whose teammates attack on their
  own. A test that needs a hit after a cast can silently take it from the
  teammate model. The repair test pins a reading's default by its prose.
- **Suggestion:** (a) a playRotation option `teammates: "off"` in
  tests/helpers/rotation.ts. A kit test that reads "the hits after X" uses
  it, or presses the hit itself (what I did). (b) tests/repair.test.ts builds
  its expected readings line from the registry (`engineAssumption(id)`),
  not a literal.
- **Files:** tests/helpers/rotation.ts, tests/kit-pogranichnik.test.ts,
  tests/repair.test.ts
- **Why it helps:** a teammate-model change breaks only the tests that are
  about teammates.

## 6. A doc number quoted from an earlier probe version

- **What happened:** docs/design/assumptions.md said a melee teammate's
  first step comes a median 2.5 s into a stretch. The final `--log-timing`
  run, under the same readings, gave 2.7 s, because the stretch filter
  changed after the first run. I corrected five places in four files
  (assumptions.md, in-game-tests.md, open-problems.md, the probe header) one
  commit before the merge. Re-checking a number costs a locked run of about
  8 min.
- **Cause:** the probe replays every development log each run and keeps no
  rows, so its numbers aren't re-printed from a file.
- **Suggestion:** `teammate-steps.ts --rows <file.jsonl>` writes each
  stretch's record, and `--from <file.jsonl>` re-prints any table from it
  without replaying (as scripts/probes/bias/operator-bias.ts `--from`). A
  doc then quotes the rows file's command.
- **Files:** scripts/probes/teammates/teammate-steps.ts
- **Why it helps:** a table the docs quote can be re-printed in seconds.

## What worked well

- with-lock `--at worktree` fixed the code at queue time, so the
  calibration patches and the work could go on side by side.
- `measure --with-smoke --with-team-ab` gave the scoreboard, smoke and the
  four teams' numbers in one ticket.
- `simulationOnly: true` with the assumption-readers test made it plain that
  the readings couldn't move a log's verdict, and snapshots:update confirmed
  "No log's verdicts moved".
- The forced run reused the log check's replay unchanged
  (logBuffReplay's presses), so the count needed no placement code.

## Outcome (round 68)

- 1 (A grid over a reading's value needs registry edits that must not be committed): done (2f9396e, 0ec439f, edf2f90): agent B: a timer reading takes any value of its range (numeric readings); measure's part, held back as a docs/tried/ diff in another agent's files (0ec439f), went in after the merge: readingsProblem and the worker's `--assume` check take a numeric reading.
- 2 (The unaided simulation's teammate numbers can't be read as a count): done (fef359f): agent A: the forced run's teammate count beside the unaided run's own teammate line.
- 3 (Unaided before and after had to be rerun after merging main): done (f4391d7, 49b551a, 6dffc6c): agent C: a measure job kind `unaided` (`measure --unaided`) keeps each development log's unaided run, and `zmdlogs unaided --kept-from <ref>` reads them, the check's bias from the same commit's records (`--fresh` replays).
- 4 (Two agents of one round took the same in-game test number): done (a22f0ed): agent E: `check-links.ts --renumber-test <old> <new>` renumbers a branch's in-game test with its links and mentions.
- 5 (A test suite and a kit test that relied on the old teammate model): done (d1ae0a5): agent B: playRotation takes teammates "off", and repair's readings line comes from the registry.
- 6 (A doc number quoted from an earlier probe version): done (a611885): agent B: `teammate-steps.ts --rows` writes its runs and `--from` re-prints its tables, so a doc's number can be re-read at its version.
