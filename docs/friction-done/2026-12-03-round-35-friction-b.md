# Friction round 35, agent B: placement and view tools (2026-12-03)

Task: agent B of improvement round 35, beside agent A (scripts/, the CLI's
structure, the paperwork). The points: the twin rules moved into
packages/logs/src/twins.ts as named conditions, with `casts --choices`
printing a miss; a `stop` on one-sided rows; spview's stage grant;
the windows view's opener; HitTarget `applied`; and a probe's order
inside a frame (ReplayOptions `orderAt`). Branch: the worktree
agent-a9bba598de7dd26a8, base 60404b2.

## 1. A probe's replay option runs through four files' Picks

- **What happened:** the flip-batches point had to add one field the
  replay forwards to the scenario. That field touched six files:
  - `TimelineScenario` (engine state.ts);
  - `nextDue` (advance.ts);
  - `dueBefore` (schedule.ts);
  - `ReplayOptions` (buffreplay.ts);
  - the scenario literal in replayrun.ts;
  - the two `Pick<ReplayOptions, "assume" | "trace" | "cutCasts">` lists in
    logcheck.ts (`logBuffReplay`'s `opts` and `LogReplayOptions`).

  Four of those files were outside the brief's list, and each needed a
  note in the commit message. When I left the logcheck.ts Pick out, the
  option was dropped without any error: `logBuffReplay(data, fx,
  { orderAt })` type-checked only after both Picks named it.
- **Cause:** each layer copies the options it forwards by name.
  `cutCasts` went through the same chain earlier
  (counterfactual.ts, snapshotentry.ts).
- **Suggestion:** give LogReplayOptions one `probe?: ReplayProbe` member,
  an interface in buffreplay.ts holding the fields only a probe sets
  (`cutCasts`, `orderAt`, later ones). logcheck.ts and replayrun.ts would
  forward it whole, and replayrun.ts would spread it into the scenario
  for the fields the scenario takes. A new probe field would then change
  buffreplay.ts and the reader alone.
- **Files:** packages/logs/src/buffreplay.ts,
  packages/logs/src/logcheck.ts, packages/logs/src/replayrun.ts,
  packages/logs/src/counterfactual.ts,
  packages/logs/src/snapshotentry.ts
- **Why it helps:** a probe field stays inside one agent's files, and no
  layer can drop it. The cost is one rename at the existing `cutCasts`
  readers.

## 2. split-module edits scripts/lead-files.ts, which a brief may forbid

- **What happened:** the brief said "do not touch scripts/" because
  agent A held it. `node scripts/split-module.ts
  packages/logs/src/logcasts.ts --to twins.ts=…` also added twins.ts to
  the placement family in scripts/lead-files.ts, as it is meant to. I
  had to commit that edit on its own, with a message naming agent A, so
  that a conflict would be easy to read at the merge.
- **Cause:** the family lists are code in a script (`FAMILIES` in
  lead-files.ts). Every split, in any part of the tree, therefore edits
  scripts/.
- **Suggestion:** move the families to a data file outside scripts/, for
  example `docs/lead-families.json`, read by lead-files.ts and written by
  split-module.ts. Alternatively, `split-module --reexport` could leave
  the families alone and print the line for the lead.
- **Files:** scripts/lead-files.ts, scripts/split-module.ts
- **Why it helps:** a split by an agent who doesn't hold scripts/ stays
  within its brief, and the families' edits merge as data.

## 3. No test builder for a placement context

- **What happened:** tests/twins.test.ts built `TwinContext`s by hand.
  The batch rule's case took three tries:
  - empty slots made `nextDiffers` true, and the "value" rule took the
    hit;
  - a next slot at frame 30 let the "time" rule take it;
  - only KIT hits in every slot at frames 0 and 3 reached the batch rule.

  Every try was a test run read against the rules' order.
- **Cause:** tests/helpers/ has synthetic kits and logs. Nothing in it
  builds a placement state (a cast, its slots, the hit being placed).
- **Suggestion:** add `twinContext({ slots, hit, several?, placed? })` in
  tests/helpers/placement.ts. Its defaults should make every rule's
  conditions fail except the ones a test names. tests/twins.test.ts would
  be its first reader.
- **Files:** tests/helpers/placement.ts (new), tests/twins.test.ts
- **Why it helps:** a test of one twin rule writes only that rule's
  conditions. The rules' order no longer has to be worked around.

## What worked well

- `node scripts/identity.ts --base <ref>` answered "is the twins move a
  move?" in about 4 minutes, hold-outs included as a count. No measure or
  snapshot step was needed.
- split-module with `--allow-cycle` moved ten functions and their
  importers in one step.
- `zmdlogs casts --choices` already had a place for "why not joined",
  and the twin miss fit beside it.

## Outcome (round 36)

- 1 (A probe's replay option runs through four files' Picks): done (5fe7758): a probe's replay options as one ReplayProbe, forwarded whole (agent B).
- 2 (split-module edits scripts/lead-files.ts, which a brief may forbid): done (d021eb0, 894ea26, 70a2dbe): the families are data, docs/lead-families.json (one file per line), read by lead-files.ts and written by split-module.ts and zmdlogs-move.ts.
- 3 (No test builder for a placement context): done (3e5655d): tests/helpers/placement.ts twinContext (agent B).
