# Round 74 agent D: Si and Rossi in the unaided simulation (2026-12-20)

Task: split the unaided simulation's error on Si, Rossi and Mimino into the simulation's own timing and a kit or
window rule of theirs (branch worktree-agent-a430463d015df748f, base 63499072). No kit change; findings in
docs/open-problems.md's unaided item 7.

## 1. A queue-gated press can't be told from a press the log itself made past an older icon

- **What happened:** `zmdlogs unaided --all --kept-from 63499072` counts presses held or dropped by the icon queue
  per operator, and `--against combo-queue=free` showed the queue was the largest single part (the 54 fights' mean
  −23.3% → −16.6%). The decisive question was which of those presses the log check also made with an older icon up
  (then the queue reading or the icons are wrong: tests 128/136) and which were behind an icon only the simulation
  lit (upstream timing). No view answers it: I wrote a scratch script over the `--json` rows to list each queue-gated
  press with its blocking operator (from the `words` text, by regex), then ran `node
  scripts/probes/timing/combo-order.ts --kept-from 63499072 --list` and matched the two lists by fixture and second
  by eye (17 drops of three operators). About 30 minutes, and the field names of the `--json` press rows (`log`, not
  `id`; `words`, not `why`; frames, not seconds) took a failed run each.
- **Cause:** the unaided run's queue gate (UnaidedPress `gate: "queue"`) and the check's older-icon class
  (GateRow.icons, gatesview.ts OLDER_WHY) are computed in different modules and printed by different commands; the
  press record keeps the blocking icons only as words.
- **Suggestion:** give UnaidedPress the blocking icons as data (`ahead: { operator, skill }[]`, from timing.ts
  windowsAhead's answer where unaided.ts judges the gate), and in `zmdlogs unaided`'s per-operator lines split the
  queue's held and dropped presses by the check's class of the same icon at the same press (the kept gate rows'
  `icons`, joined by gatesview.ts gateRowKey): "the check's too: inside its slow-down / opened inside its cooldown /
  pressed / other", or "the simulation's only". Not tried.
- **Files:** packages/logs/src/unaided.ts, packages/logs/src/gatesview.ts, packages/cli/src/commands/zmdlogs/unaided.ts
- **Weight:** 2
- **Why it helps:** the queue reading (combo-queue, tests 126/128/136) is the largest open timing reading for team
  comparisons; every unaided diagnosis of a combo operator asks this, and the answer splits the reading's share from
  the simulation's own windows in one line.

## 2. Window openers over many fights: one fixture at a time

- **What happened:** for Si's 36 shut windows I needed, per press, whether the simulation had the check's opener
  event later or not at all. `zmdlogs unaided <fixture> --windows <op>` answers it for one fixture by reading; over
  46 fights I wrote a probe (now scripts/probes/unaided/late-openers.ts: unaidedRun with `watch`, each check opener
  against the simulation's openings in the next 10 s, classed late / other / none).
- **Cause:** `--windows` is a single-fixture view with no summary.
- **Suggestion:** `zmdlogs unaided <fixture…|--all> --windows <op> --summary`: the probe's classes and medians per
  operator (its loop moved into the view; the probe then deleted). Not tried.
- **Files:** packages/cli/src/commands/zmdlogs/unaided.ts, scripts/probes/unaided/late-openers.ts
- **Why it helps:** "the window is shut because the opener came late" is the first check of every combo operator's
  unaided loss (round 67 C, round 74 D); one command instead of a probe per round.

## 3. The modifier-census row's own command writes its output into a copy that is removed

- **What happened:** scripts/probes/README.md's modifier-census row gives `node scripts/with-lock.ts --name
  modifier-census --kind single --at worktree node scripts/probes/unaided/modifier-census.ts [ids…] --rows
  scratch/census.jsonl`. Under `--at worktree` a relative path is the copy's, and the copy is removed after the run,
  so the rows would have been lost; I noticed while it waited, stopped it and queued it again with an absolute path
  (one more lock wait, about 10 min).
- **Cause:** with-lock `--at` copies the git-ignored inputs a command names into the copy, but nothing copies an
  output back, and the README row predates that.
- **Suggestion:** with-lock `--at`: refuse a relative scratch/ path in the command that doesn't exist at queue time
  (an output), naming the absolute form; and fix the README row to an absolute path. Not tried.
- **Files:** scripts/with-lock.ts, scripts/probes/README.md
- **Why it helps:** any probe queued at a copy with an output flag loses its result silently otherwise.

## 4. The probes' --help test recognizes one guard line and doesn't say which

- **What happened:** my two new probes ended `if (import.meta.url === \`file://${process.argv[1]}\`) { if
  (!printHelp(…)) main(); }`; tests/script-help.test.ts failed them ("add … right after its imports (inside its
  entry guard where it has one)"), then failed `if (resolve(process.argv[1] ?? "") === …)` too: it matches only the
  literal `resolve(process.argv[1]) === fileURLToPath(import.meta.url)` (its ENTRY). Two lint:changed runs.
- **Cause:** the test's message names the printHelp line but not the guard form it accepts.
- **Suggestion:** the message quotes the accepted guard line (`if (process.argv[1] && resolve(process.argv[1]) ===
  fileURLToPath(import.meta.url)) {`, scripts/scratch-template.ts's), or the test accepts any line holding
  `import.meta.url` and `process.argv[1]` as a guard. Not tried.
- **Files:** tests/script-help.test.ts
- **Why it helps:** a scratch script moved to probes passes on the first run.

## What worked well

- The kept unaided runs (`--kept-from 63499072 --json`): every count over 54 fights in seconds, no lock.
- `--against combo-queue=free` on the kept fixtures: the queue's whole share in one run.
- `node scripts/probes/timing/combo-order.ts --kept-from <ref> --list`: the check's older-icon classes without a replay.
- The modifier census (scripts/probes/unaided/modifier-census.ts): per-key value losses by hitter.

## Outcome (round 84)

- 1 (A queue-gated press can't be told from a press the log itself made past an older icon): done (2e7721e9): agent D: UnaidedPress.ahead holds the older icons with what the check has of the same icon at the same press (gatesview.ts checkIcon), and the lines split the queue's holds and drops by it.
- 2 (Window openers over many fights: one fixture at a time): done (5e7f847a, d6f1ba4d): agent D: `zmdlogs unaided --windows <op>|all --summary` (UnaidedPress.simOpener), from kept runs; scripts/probes/unaided/late-openers.ts is gone.
- 3 (The modifier-census row's own command writes its output into a copy that is removed): done (291765a7): agent B: with-lock `--at` moves what the command wrote under scratch/, or at a path it names, back to the checkout (scripts/copy-outputs.ts); the README row works as written; the refusal suggested is not needed.
- 4 (The probes' --help test recognizes one guard line and doesn't say which): done (56951c69): agent A: any line comparing process.argv[1] with import.meta.url is a guard, and the failure quotes scratch-template.ts's.
