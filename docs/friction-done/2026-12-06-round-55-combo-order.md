# Round 55 agent D: the combo order (2026-12-06)

Task: make the engine assumption `combo-queue` default `queue` (in-game test 126: the oldest icon fires first, a
same-frame tie by team slot order or the scenario's new `comboPriority` list), its tests, the examples' repairs,
team-ab against eea9c69, identity the same for every log, and the docs, on a worktree branch from eea9c69.

## 1. `efsim repair` only moves steps later or drops them; an order rule needs reorders

- **What happened:** under `queue` a step pressing a newer combo while an older icon is up no longer plays. Plain
  `npm run -s efsim -- repair examples/<file> --write` pushes the failing step later or drops it, so for
  examples/ink-melt-zero.json it kept 1,869,469 (several steps dropped). A scratch search
  (scratch/reorder.ts, about 150 lines) that bisects the first failing prefix and tries, for that step, moving it
  later by 1 to 10 slots, moving a later step before it, or dropping its time, and only then falls back to
  `repairRotation`, kept 2,766,448 and repaired the other five examples the same way (antal-focus 618,160,
  endministrator-crystals 330,159, typhoeus-arcane-liino-perlica 5,584,023, its -zero twin 4,332,014). Writing and
  tuning it cost about an hour; si-laevatain-liino-gilberta needed neither, only a `comboPriority` permutation, which
  another scratch script (scratch/priority.ts) found by trying all six orders.
- **Cause:** packages/cli/src/gear.ts repairRotation's moves are "this step later" and "drop it": the right fix for a
  window or cooldown rule that delays a step, the wrong one for a rule about which of two pending steps goes first.
  CLAUDE.md's advice ("look for an earlier step that now starts sooner") is about the opposite direction.
- **Suggestion:** `efsim repair --reorder`: before the later/drop moves, try swapping the first failing step with
  each of the next K steps (and moving it up to K slots later), keep the candidate with the best total that plays
  the whole rotation; `--reorder-depth K` (default 10). scratch/reorder.ts is a working prototype (its `--pivot <i>`
  and `--write <n>` show the moves it needs; it writes through commands/repair.ts withRotation, so the file's
  formatting is kept). A `--priority` option that tries every `comboPriority` order of the team's combo operators
  (at most 24) and reports each total is the other half.
- **Files:** packages/cli/src/gear.ts (repairRotation), packages/cli/src/commands/repair.ts, tests/repair.test.ts.
- **Why it helps:** the next order or tie rule (a priority reading, a new queue kind) repairs its examples in one
  command and keeps their totals comparable; team-ab's numbers then measure the rule, not a worse repair. Cost: a
  repair runs K more simulations per failing step (seconds per example).

## 2. The replay read `combo-queue` through `earliestStart`, though the docs said it never does

- **What happened:** assumptions.md and CLAUDE.md both said the replay never reads `combo-queue` (replayCast). After
  changing the default, identity (23 minutes of lock wait plus its run) said c77c differed: the replay's button
  variants and INSIDE diagnostics call timing.ts `earliestStart`, which calls `windowsAhead`, which reads the
  reading. The fix (`if (ctx.replayed) return [];` in windowsAhead) needed a second identity run, another long wait.
- **Cause:** nothing checks which assumptions a replay reads. "The replay never reads it" is prose; the reading's
  reader list (`efsim assumptions --readers`) names call sites, not whether a replayed fight reaches them.
- **Suggestion:** an engine-assumption flag `simulationOnly: true` (combo-queue's case) and a test that replays one
  development log per kit with `readingOf` instrumented and fails when a `simulationOnly` reading is read in a
  replayed context; or keep a per-log list of the readings each replay read in measure's kept answers, so a
  default change's reach is known before identity runs.
- **Files:** packages/engine/src/assumptions.ts (EngineAssumption), packages/engine/src/timeline/timing.ts,
  tests/assumption-readers.test.ts.
- **Why it helps:** a simulation-only default change knows in seconds whether the replay moves, instead of after a
  queued identity run; and a future caller of earliestStart in the replay can't silently put the reading back.

## 3. team-ab's default teams leave out the owner's Kay team and Ink Melt

- **What happened:** scripts/team-ab.ts `TEAMS` is `estella-si-akekuri-arcane` and `typhoeus-arcane-liino-perlica`.
  The brief asked for the owner's two teams; one of them, `typhoeus-arcane-liino-kay`, needed `--team`, and it moved
  most of all (−4.37 % / −7.90 % against Perlica's −0.30 % / −1.12 %); Ink Melt (−8.99 % / −5.07 %) needed it too. A
  second team-ab run with the right teams cost another 46 minutes in the queue.
- **Cause:** the default list is two constants in the script, not derived from the examples' rules files or the
  owner's stated teams, and nothing says which teams are the owner's.
- **Suggestion:** `TEAMS` reads every `examples/*.rules.json` (each team with a rules file), or a short
  `examples/teams.json` naming the owner's teams that team-ab, the brief template and docs/roadmap.md all read; and
  team-ab prints the teams it skipped that the change's touched kits are in.
- **Files:** scripts/team-ab.ts (TEAMS), examples/ (a teams list), docs/design/tests.md.
- **Why it helps:** one team-ab run answers "the owner's teams" by default; a kit change can't skip the team it
  moves most.

## 4. smoke doesn't run the tests that read examples by directory

- **What happened:** smoke passed after the repairs, then the first premerge (about 20 minutes plus the queue) failed
  on tests/team-order.test.ts (it permutes an example's team; the team order now decides combo ties) and
  tests/repair.test.ts (it asserts a repaired example's total). Both read examples through a directory listing or a
  path string, so smoke's "test files that name what the change touched" didn't list them.
- **Cause:** smoke picks tests by the changed declarations' names; an example file or a timing rule reaches tests
  that load examples by path, which no name links.
- **Suggestion:** smoke (and `test-inputs.ts --related`) count `examples/<file>` as an input of every test file whose
  source contains `examples/` or that reads the examples directory, and run them when an example file or
  packages/engine/src/timeline/ changed.
- **Files:** scripts/smoke.ts, scripts/test-inputs.ts.
- **Why it helps:** an example repair's broken tests show in smoke's two minutes, not in a premerge.

## 5. Kit tests replay the examples' rotations, so an engine rule breaks kit stories

- **What happened:** tests/kit-endministrator, kit-pogranichnik, kit-yvonne, kit-arclight and kit-antal use
  hand-made rotations (some copied from examples) that press a newer combo while an older icon is up. Under `queue`
  they stopped playing; each needed pinning `combo-queue: free` (or an adjusted assertion), five files read one by
  one to tell a kit's story from an order accident.
- **Cause:** a kit test's rotation encodes the engine's order rule implicitly; the test is about the kit, but the
  rule it leans on is the engine's.
- **Suggestion:** a kit-test helper (tests/helpers/) that plays a rotation under the readings the test names and
  says in its failure which step stopped playing and which reading's gate refused it (the gate name from
  timing.ts gatesFrom), so an order failure reads as one at once.
- **Files:** tests/helpers/ (a rotation-playing helper), tests/kit-*.test.ts.
- **Why it helps:** the next timing default shows which kit tests are order accidents without reading each test.

## What worked well

- `node scripts/identity.ts --base <ref>` caught the replay's hidden read of the reading before any snapshot moved.
- `efsim simulate --readings` and `--assume combo-queue=free` made each example's old and new total a one-liner.
- The withRotation writer in commands/repair.ts kept the examples' formatting when a scratch script wrote them.
- snapshots:update's "No log's verdicts moved" made the final check unambiguous.

## Outcome (round 56)

- 1 (`efsim repair` only moves steps later or drops them; an order rule needs reorders): done (0f7307d, bef4905):
  `efsim repair --reorder` tries, at the first failing step, a drop, a later start, a later step before it and the step
  before an earlier one, each scored from the shared prefix state, taking the best while it beats the total
  (ink-melt-zero 2,767,571 against plain repair's 1,869,469 and the hand repair's 2,766,448; antal-focus 722,808
  against 618,160); `--priority` plays every comboPriority order and writes the best (agent C).
- 2 (The replay read `combo-queue` through `earliestStart`, though the docs said it never does): done (3c28ed4,
  a8b56a6): EngineAssumption.simulationOnly marks combo-queue, and a log's traced check fails on a read of one (agent
  B); `efsim assumptions --readers` prints the mark (agent C).
- 3 (team-ab's default teams leave out the owner's Kay team and Ink Melt): done (bc78bd2, 8d5de78): team-ab's teams are
  every examples/ team with a rules file (four now), and `--team` names a left-out team whose kits changed (agent C).
- 4 (smoke doesn't run the tests that read examples by directory): done (dc334fd): smoke names the examples' readers by
  path (agent A).
- 5 (Kit tests replay the examples' rotations, so an engine rule breaks kit stories): done (e3aadb9):
  tests/helpers/rotation.ts playRotation names the step that can't start and any reading it plays under; five kit
  tests adopted it (agent C).
