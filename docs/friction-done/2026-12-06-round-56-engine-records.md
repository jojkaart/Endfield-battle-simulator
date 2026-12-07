# Round 56, engine records and views (2026-12-06)

Task: agent B of friction improvement round 56 (base ab276f8), eight points on engine records, the readings' reach
and the log views: EngineAssumption.simulationOnly, the search's key rules moved to timeline/statekey.ts, `gates
--openers` naming a sibling trigger's firing (WatchedFiring), the several-targets phase table, TAILCUT's whiff,
`stack --at-cast` jump paths, kitWindows' `owner:id` key and BuffTrace.cause. Branch
`worktree-agent-ac529322cf26dc8d1`.

## 1. split-module.ts can't move declarations into another directory

- **What happened:** point 2 moved the search's key rules (KeyRule, KeyRules, SCHEDULED_KEY, BUFF_KEY, STATE_KEY and
  their helpers, about 20 declarations) from packages/engine/src/planning/search.ts to
  packages/engine/src/timeline/statekey.ts. `node scripts/split-module.ts planning/search.ts --to
  ../timeline/statekey.ts=…` was refused: "--to takes <new.ts>=<name>,… with a file name beside …". I moved them by
  hand with two scratch scripts (cut the block by its first and last declaration, write the new file with its
  imports, then fix search.ts's imports and the core.ts façade). The imports took three typecheck rounds, and the
  new file then failed tests/lead-files.test.ts until I `git add`ed it, because lead-files reads `git grep`. All of
  this is what split-module does for a move beside its source.
- **Cause:** split-module resolves every new file in the source's directory (`f.includes("/")` refused). A move
  across a layer is exactly the one CLAUDE.md asks for when a record's rules belong beside the record. That move
  also has to respect the lint rule that planning reaches the timeline only through core.ts / timeline.ts.
- **Suggestion:** let `--to` take a path relative to the source (`--to ../timeline/statekey.ts=…`). Import
  specifiers are computed from the target's directory (the importer rewrite already uses `relative`). The source's
  import of the moved names goes through a named façade when one exists: a `--via <barrel.ts>` option adds `export
  { … } from` lines to that barrel and imports from it, so planning keeps importing from `../core.ts`. Also `git add
  -N` the new file, so git-based tools (lead-files, test-inputs) see it before the commit.
- **Files:** scripts/split-module.ts, tests/split-module.test.ts.
- **Why it helps:** a cross-directory move becomes the checked, one-command move a same-directory split already is.
  The risk is low: a dry run shows the plan.

## 2. A moved declaration's CLAUDE.md citation fails the branch's doc-links test, and CLAUDE.md is the lead's

- **What happened:** after the move in point 1, tests/doc-links.test.ts failed on CLAUDE.md's "A new TimelineState
  field needs its planning/search.ts STATE_KEY rule": the citation checker looks STATE_KEY up in the named file. I
  fixed my own docs' citations (docs/design/assumptions.md, statekey.ts's header). CLAUDE.md is the lead's, so I had
  to ask: the coordinator's answer was to leave it, propose the line, and report premerge's doc-links failure as
  expected. My premerge table carries a known red line, and the lead has to fix it in the merge commit.
- **Cause:** the citation check treats every doc alike, but one doc can't be edited on the branch. A move that
  CLAUDE.md cites can never pass its branch's premerge cleanly.
- **Suggestion:** put a branch's CLAUDE.md proposals in a tracked file, `docs/for-the-lead/<branch>.md` (quoted lines
  with their paragraph, as hand-backs already write them). check-links reads it: a stale CLAUDE.md citation whose
  replacement such a file proposes (the same sentence with the new file) is reported as "proposed for the lead"
  rather than failing. `npm run merge` prints the proposals and deletes the file in the merge commit once applied.
- **Files:** scripts/check-links.ts, tests/doc-links.test.ts, scripts/merge.ts, CLAUDE.md
  (the rule's paragraph in "Friction reports" / docs/friction/README.md point 6).
- **Why it helps:** premerge stays green for a branch that does what the rules ask, and the "For the lead" lines stop
  being prose the lead retypes. The cost is one more file per branch, deleted at merge.

## 3. Finding a cheap log that reads a given reading took a locked scratch probe

- **What happened:** the simulationOnly test (point 1 of the round) needs a development log whose whole check reads
  combo-queue without the guard. The brief's example, c77c, took 85 s in the test and timed out. To find a faster
  one I wrote scratch/simonly.ts: it removes the guard in a copy, traces readings over every development log, and
  needs the lock (with-lock, about 10 min with the queue). e82d took 0.8 s.
- **Cause:** measure's kept answers already hold each log's readings read and its replay seconds (`zmdlogs list
  --costs`, `--variants-read-by`), but no command joins them: "the cheapest log whose plain run reads reading X".
  For a reading that a guard keeps unread (the case simulationOnly is about), only a patched run answers.
- **Suggestion:** `efsim assumptions --cheapest <id> [--n 3]`: from measure's answers at this code, the development
  logs whose plain run read the reading, by replay seconds. Add `--patch <diff>` for a reading a guard hides (a
  measure `--variant-patch` of the guard's removal, kept answers reused).
- **Files:** packages/cli/src/commands/assumptions.ts, scripts/measured-records.ts (or packages/logs answercache.ts),
  tests/engine-assumptions.test.ts.
- **Why it helps:** every new test pinning a reading's reach (assumption-readers, exemption examples) starts from the
  fastest fixture, not an 85 s one, and no lock is needed when the answers are kept.

## 4. tests/target-statuses.test.ts runs about 88 s, mostly 9c6e replays

- **What happened:** I added a synthetic two-target describe (under a second) to tests/target-statuses.test.ts, the
  file that holds the several-target phases' tests. Each run of the file to check my test took about 88 s, almost
  all of it the existing 9c6e replays. I ran it four times while fixing the synthetic kit (undecidable `if` on a hit
  trigger, an energy baseline), so about 6 min went to replays I didn't touch.
- **Cause:** the file mixes synthetic phase tests with whole-log replays, and it is past the ~40 s split threshold
  CLAUDE.md sets.
- **Suggestion:** split it: synthetic phase tests in tests/target-statuses.test.ts, the 9c6e replays in
  tests/target-statuses-9c6e.test.ts (or tests/slow/ if a single test is tens of seconds): `node
  scripts/split-module.ts`-style for tests isn't there, so a hand split and `npm run prune-unused -- <files>`.
- **Files:** tests/target-statuses.test.ts, tests/target-statuses-9c6e.test.ts (new).
- **Why it helps:** the phase table's test (docs/design/timeline.md "A landing on several targets") becomes a
  seconds-long loop for the agent who fixes a phase from the accuracy list.

## What worked well

- `lead-files --record` and the brief's may-touch list made the cross-agent edits (lead-files, a note to agent A)
  clear and small.
- `TimelineScenario.watchTriggers` / ReplayProbe.refusals gave the hook point 3 needed; WatchedFiring was a few
  lines in runTriggers.
- smoke and team-ab after the record points were quick to read ("the same" for every team).
- edit.ts batches for multi-file edits never half-applied.

## Outcome (round 58)

- 1 (split-module.ts can't move declarations into another directory): done (134bf26, b4fb148, 0fb3fb8): `--to` takes a path into another folder, `--via <barrel>` re-exports through a barrel, a cited folder follows the move, the new file joins its folder's default family (agent C).
- 2 (A moved declaration's CLAUDE.md citation fails the branch's doc-links test, and CLAUDE.md is the lead's): done (4bb4b37, b4fb148, e8842fa): docs/for-the-lead/ holds a branch's CLAUDE.md lines as edit.ts blocks; `check-links --propose <slug>` writes a stale citation's line there, doc-links accepts a proposed one, `npm run merge` prints them; split-module leaves CLAUDE.md to it (agent C).
- 3 (Finding a cheap log that reads a given reading took a locked scratch probe): done but its `--patch` part (9d7d02f, 805b8ef): `efsim assumptions --cheapest <id>` from the kept plain runs; a reading a guard hides (the `--patch` part) isn't done and isn't carried, a case seen once (agent B).
- 4 (tests/target-statuses.test.ts runs about 88 s, mostly 9c6e replays): done (b713bfb): split by split-tests.ts into tests/target-statuses-9c6e.test.ts and tests/slow/target-statuses-assignment.test.ts; the main file 6 s (agent C).
