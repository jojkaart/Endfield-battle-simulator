# Round 69 B: the owner's team's chains in the unaided simulation (2026-12-09)

Task: accuracy round 69, agent B (base d099c54, branch worktree-agent-a9888a133514589d4). Find why the unaided
simulation loses Arcane's ultimates, Kay's Naives and Liino's combos, and fix what is a model error. One unaided
fix was kept (unaided.ts judgeFrom: a press its kit makes unavailable waits for the state). Also merged: a held-back
tie-rule diff, in-game test 134, scripts/probes/timing/tie-kinds.ts and the open-problems points 3 and 4.

## 1. A code variant of the unaided simulation on a few fights had no command

- **What happened:** I tried five variants of the combo queue in timing.ts: a reversed slot tie, a refresh keeping
  its icon's place, ties free, the forced-reaction tie, and `combo-queue=free`. Each was judged on 8 or 10
  main-team fights by the unaided error, per fight and per operator. A reading (`--assume combo-queue=free`) runs
  directly in `zmdlogs unaided`. Each code patch needed its own steps:
  - write the diff by hand in scratch/;
  - `node scripts/at-commit.ts d099c54 --patch scratch/x.diff`;
  - `zmdlogs unaided <ids>` inside that copy, into a file;
  - the same on the plain tree;
  - compare the two outputs by eye: the per-operator blocks and the per-fight lines, about 150 lines a side.

  It took about 20 minutes per variant, mostly the comparison. One comparison was wrong at first (a fight's line
  read from the wrong block), and four copies of the tree were left under scratch/at/ to remove.
- **Cause:** `measure --unaided` runs the unaided simulation only at the code and at `--base`, not for a
  `--variant-patch` or `--variant-edits`, and prints one mean a side. `zmdlogs unaided` has no `--against`.
  Nothing pairs two unaided runs by fight and operator.
- **Suggestion:**
  - Add `zmdlogs unaided <fixture…|--all> --against <id>=<r> | --against-patch <diff> | --against-edits <edits
    file>`. It runs both sides, the patch in an at-commit copy as `cli-ab` does, and prints:
    - per fight: error before → after;
    - per operator: mean, median and mean |·|, before → after;
    - the held and dropped presses by gate, before → after;
    - the presses whose gate or start moved (`--presses`).
  - Let `measure --unaided` run each `--variant-patch` / `--variant-edits` too, with a by-operator line of the
    development fights.
  - Neither prints a hold-out, since unaided runs on development logs only.
- **Files:** packages/cli/src/commands/zmdlogs/unaided.ts, packages/logs/src/unaided.ts, scripts/measure.ts,
  scripts/measure-jobs/unaided.ts
- **Weight:** 3
- **Why it helps:** the unaided simulation is now how accuracy leads judge a simulation rule (rounds 65 to 69). A
  rule variant becomes one command with a paired table instead of a hand diff of two text dumps. Rounds 67 A, 67 C,
  69 B and 69 C each did this comparison by hand.

## 2. The tie-order question needed a second probe beside tie-order.ts

- **What happened:** round 67's scripts/probes/timing/tie-order.ts classes same-frame icon pairs only by slot
  order. It found no order, and open-problems ruled out "a tie order the logs show". I suspected the opening event
  mattered, so I copied the probe to scratch/tie-kinds.ts and keyed the pairs by the openers' kinds (the
  WindowOpener's `kind` and `forced`). My first run used the event `type` ("status"), which is too coarse. The
  second found the forced-reaction-first order, 19 of 19. Two near-identical probes now exist
  (scripts/probes/timing/tie-kinds.ts was kept because test 134 cites its count).
- **Cause:** a pair's class is fixed in each probe's code. The question "what orders same-frame icons?" has
  several candidate keys: slot, operator pair, opener kind, the opener's operator, the controlled operator. Each
  key costs a new probe.
- **Suggestion:**
  - Merge both into one probe: `scripts/probes/timing/tie-order.ts --by slot|pair|kind|opener|controlled[,…]`
    (several keys at once give their cross table).
  - Keep the 1 s split and `--list`, and read pairs from measure's kept gate rows where possible (GateRow.icons
    already holds the older icon), so it runs over `--kept-from <ref>` without a replay.
  - Retire tie-kinds.ts and point test 134 and open-problems at the merged form.
  - A view (`zmdlogs gates --ties --by …`) would serve as well; `zmdlogs which "icons lit on one frame, which
    pressed first"` finds neither today.
- **Files:** scripts/probes/timing/tie-order.ts, scripts/probes/timing/tie-kinds.ts, scripts/probes/README.md,
  docs/open-problems.md, docs/in-game-tests.md
- **Weight:** 2
- **Why it helps:** "the logs show no order" was a ruling made on one key. The next ordering question (Typhoeus's
  aerial combo, test 131; the cooldown icons, test 128) runs on the same tool without a copy.

## 3. A press the unaided run drops for "other" doesn't say which condition refused it

- **What happened:** Arcane's Gloompurge Arcana showed as "other 113 dropped" in `zmdlogs unaided --all`. To learn
  why, I wrote scratch/ult2.ts to list the drops with their words. The words were the engine's error text,
  "isn't available at frame n", which doesn't name the kit's `available` condition. I then read each case's
  states by hand to find that `buffActive gloompurge_arcana` was the failing part, and in five of nine cases why
  the buff was absent: no Stagger for the finisher-made Cluster Strike. My round's fix makes such a press wait,
  but the words still only say "unavailable to frame n".
- **Cause:** earliestStart's availability refusal is a string. skillAvailable answers a boolean, not the failed
  sub-predicate (situation.ts decideAt evaluates the expression whole). Every gate other than this one names its
  cause.
- **Suggestion:**
  - Have `skillAvailable` (or a sibling, `unavailableBy(ctx, st, op, skill, frame)`) return the failed leaf of
    the kit's `available` expression, e.g. `buffActive chr_0032_lizhiyan:gloompurge_arcana`.
  - Use it in earliestStart's error and in UnaidedPress.words.
  - Give `zmdlogs unaided --all` a line per skill: dropped or held as unavailable, by failed leaf.
- **Files:** packages/engine/src/timeline/timing.ts, packages/engine/src/timeline/situation.ts,
  packages/logs/src/unaided.ts, packages/cli/src/commands/zmdlogs/unaided.ts
- **Weight:** 2
- **Why it helps:** a state-gated skill's drop names the state at once (Arcane's array, Laevatain's Twilight
  battle skill: C's 8555 9.80 s was the same kind), instead of a per-case read of states.

## 4. Two agents adding an in-game test always conflict in the queue table's rank column

- **What happened:** I inserted test 134 as queue row 3 in docs/in-game-tests.md, which renumbered rows 3 to 21.
  Agent C appended test 135 as row 21. The merge of main conflicted on the whole table. I resolved it with a
  scratch script, and its renumbering was off by two, which I caught by eye. The coordinator then had to resolve
  the queue again at the branch's merge.
- **Cause:** the table carries an explicit `#` rank column. A rank insert rewrites every later row, so any two
  insertions in a round conflict, whatever their places.
- **Suggestion:**
  - Drop the `#` column: the rows' order is the rank. An insert is then one added line, and two agents' inserts
    at different places merge cleanly.
  - If a rank must be printed, `node scripts/check-links.ts` could print it (`--queue`), or tests could keep it
    generated.
  - Also say in the README's "The process" that an agent appends its row at its rank, with no renumbering.
- **Files:** docs/in-game-tests.md, scripts/check-links.ts
- **Why it helps:** every round with two test-adding agents loses a hand resolution of the table at the agents'
  merges and again at the lead's (this round, twice).

## 5. Per-press kit state in the simulation (Kay's Naives) needed its own scratch script

- **What happened:** "does the simulation have the Naives the check has at each three-Naive bash?" needed
  scratch/kay-naives.ts:
  - the check's stack came from `zmdlogs stack`;
  - the simulation's came from reading unaidedRun's presses and replaying states;
  - the two were paired by the logged frame.

  It took about 30 minutes. Agent C did the same for Melting Flame (its report point 1, UnaidedRun.stackAt, now
  merged).
- **Cause:** the same as C's point 1: no view prints the simulation's state at a press.
- **Suggestion:** C's `zmdlogs unaided --stack <owner:stack>` (its point 1) covers this. Count it with that point,
  not apart. Kay's stack (`chr_0040_sweetpie:naives`, read at her battle skill) is a second test case for it.
- **Files:** packages/cli/src/commands/zmdlogs/unaided.ts, packages/logs/src/unaided.ts
- **Why it helps:** joins C's point 1; a second team's case shows the view is general.

## 6. A wait on a job without an EFSIM-DONE line ran its whole limit

- **What happened:** I ran a plain `zmdlogs unaided` job (no lock, no done line) in background mode, then
  `node scripts/runstate.ts wait <file> <job> --limit 9.5`. The job had finished within a minute, but the wait
  ran the full 9.5 minutes looking for a done line that never comes.
- **Cause:** runstate wait looks only for `EFSIM-DONE <job>`. A view that doesn't take the lock prints none, and
  nothing tells the agent so before the wait starts.
- **Suggestion:** runstate wait checks at its start whether the file's writer process is still alive (it already
  knows STOPPED for `--where`). If the writer has exited without a done line, it says so at once and exits 1,
  naming the file's last line. Tried: no.
- **Files:** scripts/runstate.ts
- **Why it helps:** a sub-agent's foreground wait costs seconds instead of the limit when the job had no done line
  or died.

## What worked well

- `zmdlogs unaided --all --kept-from <base>` read the base in seconds, and `measure --base … --unaided` gave the
  before/after mean with the scoreboard in one ticket.
- The opener's `kind` and `forced` on WindowOpener (round 68) made the tie classification possible without new
  engine records.
- `tried.ts new <slug> --edits <file>` kept a held-back change in another agent's file without touching the tree.
- team-ab's identity step said "unchanged" in one short ticket instead of 32-seed runs.

## Outcome (round 70)

- 1 (A code variant of the unaided simulation on a few fights had no command): done (f7fd2741, e78265ed) but one record for both comparisons (carried: 2026-12-19-backlog-after-round-70.md point 3): agent B: `zmdlogs unaided --against <id>=<r> | --against-patch | --against-edits | --against-set` (unaidedab.ts unaidedAb); agent C: `measure --unaided` per `--variant…` and `--split` part (measuredrecords.ts compareUnaided), a second pairing of the same runs.
- 2 (The tie-order question needed a second probe beside tie-order.ts): done (c72f2c71) but an exact kept count: tie-order.ts `--by slot|pair|kind|opener|controlled` from measure's kept combo windows, tie-kinds.ts retired; the kept windows can't tell an `ahead` opening (by slot 97 of 308 kept, the replay's 96 of 307 in round 67), which docs/friction/2026-12-18-round-70-measure-records.md point 5 carries (its own report, not the backlog).
- 3 (A press the unaided run drops for "other" doesn't say which condition refused it): done (e033e8ea, 3b3d2339) but the per-skill line by failed part in `zmdlogs unaided --all` (carried: 2026-12-19-backlog-after-round-70.md point 2): agent B: timing.ts unavailableBy / unavailableWords on situation.ts failedPart (expr.ts failingLeaf); earliestStart's error and the view's "unavailable to frame n (…)" name the part.
- 4 (Two agents adding an in-game test always conflict in the queue table's rank column): done (f00154e4): agent F: the queue table has no rank column; the order is the rank.
- 5 (Per-press kit state in the simulation (Kay's Naives) needed its own scratch script): done (1339065c): agent A: `zmdlogs unaided --stack <owner:stack>` (as the round-69-fire-chains report point 1).
- 6 (A wait on a job without an EFSIM-DONE line ran its whole limit): done (2fd8b20b): agent D: runstate wait stops (STOPPED, exit 3) once no process has the file open and it is quiet 5 s.
