# Round 48 friction, views and engine records (2026-12-05)

Task: round 48's agent B, views and engine records. Nine points from the round-46-structure, round-47-combo-windows,
round-47-statuses-and-bias and round-47-stage-resources reports: readySets and a window's `by`, COOLDOWN's set, gate
stretches, one reader of cast events, refused inferred presses, checkLog's `logReplay`, `raw --from/--to`, the
placement of short ultimates and TOPUP by stage, and `repair --against` with `--assume`. Branch
worktree-agent-ad57c55c65b84f121 on bb5fe81.

## 1. The brief's file list named commands, and the work lived in other modules

- **What happened:** the brief listed "the raw and away view modules" and "the cli commands … raw, resources". The
  code I had to change was elsewhere:
  - `raw`'s formatter is packages/logs zmdraw.ts.
  - `replay --windows` text is windowsview.ts.
  - The screen's checks are packages/logs screen.ts.
  - `--kept-from` is packages/cli measured.ts.
  - The cast that sets a ready frame is engine casting.ts.

  Each one took a search, and each is an edit outside my list that the lead now has to check against agent A's files.
- **Cause:** a command module (packages/cli/src/commands/zmdlogs/raw.ts) is a thin shell over a logs module. Nothing
  maps a command to the modules that do its work, so a brief written from the reports' command names misses them.
- **Suggestion:** add `node scripts/lead-files.ts --command <name>…`. It prints, for each command or view, its command
  module and the packages/logs or engine modules that module imports directly (zmdlogs raw → zmdraw.ts), marked by
  family. A brief then lists those modules with the command.
- **Files:** scripts/lead-files.ts, packages/cli/src/commands/index.ts (the read side only).
- **Why it helps:** the split by files is checked before the round starts, not found by each agent halfway through.

## 2. No way to know which readings a simulation reads

- **What happened:** to test `simulate --assume`, I needed a reading that moves an example. combo-window-cooldown
  (shut, trigger and ready), sp-regen, sp-start, burst-stops and buff-in-stop gave the same total on
  typhoeus-arcane-liino-perlica-zero and perlica-estella. That includes the reading round 47 said broke the first one
  (that example has since been repaired). Only trial and error found teammate-pause=3.5s.
- **Cause:** readingOf already has a tracer (assumptions.ts `tracer`), and the log views use it (a variant runs only on
  the logs whose plain run read the reading). Simulations don't show it.
- **Suggestion:** add `efsim simulate <scenario> --readings`: the readings the run read, each with its default and the
  total under each other reading. `efsim assumptions --readers` has the call sites; this gives one example's effective
  set.
- **Files:** packages/cli/src/commands/simulate.ts, packages/engine/src/assumptions.ts (the tracer, read only).
- **Why it helps:** "does this reading touch this example" takes one command, and `--assume` gets used on readings that
  matter.

## 3. A test fixture's replay cost is unknown until the test times out

- **What happened:** I wrote the inferred-press reason test on c77c (Arcane's combo with no open window). Its replay
  took 77 s under load and the test timed out. I moved it to dbae (verified, about 6 s), which needed a different case.
- **Cause:** measure knows each log's replay seconds (the answers and tests/slow/pending-costs.json for the pending
  shards), but no view prints a development log's cost.
- **Suggestion:** have `efsim zmdlogs list` show each development log's replay seconds from the latest kept measure
  answers, with "?" where there are none. `--max-seconds n` would pick a fixture for a unit test.
- **Files:** packages/cli/src/commands/zmdlogs/list.ts, packages/logs answercache.ts (read
  only).
- **Why it helps:** a test lands on a cheap log the first time and stays well under the 40 s file limit.

## 4. tests/slow/pending-costs.json lists hold-out paths in plain view

- **What happened:** while looking for replay costs (point 3), `head` on tests/slow/pending-costs.json printed
  hold-out fixture file names with their seconds. These were names and costs, no content or verdicts. Nothing refused
  it.
- **Cause:** the hold-out rule's guards are fixtures/holdout/, the verdict snapshot and the raw cache. The bash guard
  and the `.ignore` files don't cover pending-costs.json, which keys hold-outs by path.
- **Suggestion:** either key hold-outs there by an opaque index (the shard balancer needs only the cost), or add the
  file to scripts/bash-guard.ts's refused names and to tests/snapshots/.ignore's sibling under tests/slow/.
- **Files:** scripts/pending-costs.ts, tests/slow/pending-costs.json, scripts/bash-guard.ts.
- **Why it helps:** the hold-out rule holds by construction, not by each agent knowing which generated files name them.

## 5. One agent, nine points across four reports: summarized after the eighth

- **What happened:** my context was summarized between point 8 and point 9. I lost nothing, because every point was
  committed. Still, the engine-record point alone touched the following, plus the tests of each:
  - state.ts, resources.ts, actions.ts and casting.ts;
  - search.ts;
  - cooldownsview, decisionsview, replayrecord, windowsview and gatesview.
- **Cause:** the size rule counts the reports' numbered points (here 12). A point that adds a TimelineState field
  carries a fixed cost on top: the STATE_KEY rule, identity, smoke and team-ab, and a test per reader.
- **Suggestion:** in docs/friction/README.md's split rule, count a point that adds a TimelineState field or an engine
  record as two.
- **Files:** docs/friction/README.md, scripts/friction.ts (size: a `--weights` line per point, optional).
- **Why it helps:** each agent ends its round with room for the final checks and the report.

## What worked well

- `node scripts/identity.ts --base bb5fe81` gave "same" for the engine records in minutes, and team-ab printed "no
  team's fight changed". The readySets field was safe to add with no measure.
- `scripts/at-commit.ts --run` made `repair --against` a short spawn. Against 735acfc it found round 47's one-step fix
  (Perlica's combo back to 26 s, total 4,861,534) on the first try.
- `node scripts/test-inputs.ts --related` named the tests to run per point.

## Outcome (round 50)

- 1 (The brief's file list named commands, and the work lived in other modules): done (4e9c92b): `lead-files --command <name>` maps a CLI command to its module and the sources whose exports it imports, with their families; `--split` ends with a "For every brief (paste as it is)" may-touch line.
- 2 (No way to know which readings a simulation reads): done (2668317): `efsim simulate --readings` prints the readings the run read and what each other reading of them moves.
- 3 (A test fixture's replay cost is unknown until the test times out): done (0b966ec, d83760b): `zmdlogs list --costs` prints each log's replay seconds from measure's kept answers (measuredrecords.ts keptReplaySeconds).
- 4 (tests/slow/pending-costs.json lists hold-out paths in plain view): done (12a7f86): a hold-out's cost is keyed `holdout:<sha256[:12]>` (pending-costs.ts costKey/costOf, `--rekey`), the file rekeyed, and tests/snapshot-file.test.ts counts that no key names a hold-out path. The file's git history still holds the old names (the round-50-tools report point 1).
- 5 (One agent, nine points across four reports: summarized after the eighth): done (2fba496): `friction.ts size` counts an engine state or record point (timeline/, model.ts, state.ts, TimelineState, STATE_KEY) as two and decides one round or two by the weighted total; docs/friction/README.md says so.
