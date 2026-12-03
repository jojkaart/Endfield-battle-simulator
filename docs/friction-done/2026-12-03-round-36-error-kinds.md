# Round 36 error kinds: the hold-outs' cast tails and killing statuses (2026-12-03)

Task: chase the hold-outs' two biggest one-sided kinds ("cast tail · kit hit" and "no landing: a status the replay
didn't deal near the logged hit (none within 5 s)") in the development logs, fix what has evidence, and record the
rest in docs/open-problems.md. Branch worktree-agent-aaa493a6b8b011bc0.

## 1. A constant's variant replays every log, though only a few can move

- **What happened:** measuring TAIL_CUT_ROUNDS 12, 16 and 32 and TAIL_END_MS 0 (`npm run measure -- --variant
  packages/logs/src/replayrun.ts:TAIL_CUT_ROUNDS=16 …`) replayed all 129 logs per variant (about 300 s each, plus
  19 min in the lock's queue). Only the logs whose plain run kept a tail by `rounds` (TAILKEPT `rounds`: 10 or so
  development and earlier logs) or by `fight-end` could move. Two measures of about 25 min each went on that, and one
  was lost to a container restart.
- **Cause:** a reading's variant runs only the logs whose plain run read it (measure's reading registry), but a
  `--set` constant has no such record, so measure can't tell which logs read it.
- **Suggestion:** let a `--set` / `--variant <file>:<CONST>=<v>` name the decision lines its constant guards, for
  example `--only-decided TAILKEPT:rounds`. measure would then replay only the logs whose plain run's decisions have
  such a line, and copy the plain answers for the rest. A constant could also declare that set beside itself, in a
  comment measure reads.
- **Files:** scripts/measure.ts, scripts/measure-worker.ts, packages/logs/src/replayrun.ts (TAIL_* comments).
- **Why it helps:** a guard constant's variant costs seconds instead of minutes per value. Risk: a constant read
  outside the guard it names would be under-measured, so measure should print the restriction on its first line.

## 2. Views take no `--set`: counting a constant's effect meant editing the source

- **What happened:** to learn whether 32 rounds leave any tail kept by `rounds`, I had to edit replayrun.ts to 32 in
  the worktree and run `zmdlogs decisions --all --kind TAILKEPT` under with-lock (several minutes, in the queue).
  A queued measure fixes its code, but a with-lock job reads the tree when its turn comes. Storing the dropped
  TAIL_END_MS diff in docs/tried/ needed the same trick: edit, `tried.ts new`, revert.
- **Cause:** `--set` exists only in measure. The views and `tried.ts new` read only the tree or a ref.
- **Suggestion:**
  - A global `--set <file>:<CONST>=<value>` for `efsim zmdlogs` views, applied the way measure applies it (a patched
    snapshot under scratch/).
  - `node scripts/tried.ts new <slug> --set <file>:<CONST>=<value>`, writing the diff measure printed as "Variant n's
    patch".
- **Files:** packages/cli/src/commands/zmdlogs.ts (option parse), scripts/measure.ts (its set-patch code, shared),
  scripts/tried.ts.
- **Why it helps:** no hand edits to the source while background jobs read it, and a dropped constant's diff in one
  command.

## 3. No shared helper for a skill's paths and the frames on each

- **What happened:** castsFromKillingStatuses (castassembly.ts) needs a skill's first hit on each of its paths
  (timing jumps, conditional or not). KitSkill.jumps has no `to`, so I read `data.skills[id].timing.jumps` and wrote
  the path enumeration and the frame shift by hand. My first version ignored the paths: d572's Rossi was placed
  0.47 s early and gained a replay-only hit (+0.53%). Finding that cost one measure cycle.
- **Cause:** the timeline knows the paths (PATH and JUMPDROP decisions), but no exported function gives "the paths of
  a skill and each hit's frame on them" to the log side.
- **Suggestion:** export `skillPaths(timing): { jumps, frameOn(f): number | null }[]` from the engine (beside the
  timeline's own jump handling), and use it in castsFromKillingStatuses and in any placement rule that asks "where
  is this hit on the shortest path".
- **Files:** packages/engine/src/timeline/timing.ts (or casting.ts), packages/engine/src/model.ts (KitSkill.jumps'
  `to`), packages/logs/src/castassembly.ts.
- **Why it helps:** one definition of a path's frames for every rule that infers a cast's start from a hit.

## 4. The brief's kind numbers weren't the base's

- **What happened:** the brief quoted hold-out "cast tail · kit hit" at 1.94% and the status kind at 1.29%. measure's
  table at the base c7da3a3 read 1.47% and 1.04%. For a while I wasn't sure which code the brief's numbers came from.
- **Cause:** probably the snapshots' code (91c9672), which measure names as differing from the merge base. The brief
  didn't say where its numbers came from.
- **Suggestion:** a brief that quotes the kind table quotes it from the lead's `measure --at <base>` run at the
  round's start, naming the run. That is a line for the lead's paragraph in CLAUDE.md.
- **Files:** CLAUDE.md (the lead paragraph; the lead's).
- **Why it helps:** the agent's first measure checks against the brief's numbers directly.

## 5. The fixtureData rule surfaced only in premerge

- **What happened:** the new exported castsFromKillingStatuses(data, fx, …) didn't begin with `data =
  fixtureData(data, fx)`. Nothing caught it until tests/fixture-data.test.ts failed in the first premerge, which cost
  about 15 minutes plus the rerun. The rule is in CLAUDE.md, but `npm run lint:changed` and `vitest related` on the
  changed file don't run that test: it reads source text and imports nothing from castassembly.ts.
- **Cause:** a test that checks source text is invisible to `vitest related`, and lint:changed's extra tests don't
  include it.
- **Suggestion:** lint:changed runs tests/fixture-data.test.ts whenever a packages/logs/src file changed (it takes
  5 s), or an ESLint rule flags an exported function with (data: GameData, fx: LogFixture) that doesn't start with
  the call.
- **Files:** scripts/lint-changed.ts (or eslint.config.js), tests/fixture-data.test.ts.
- **Why it helps:** the miss shows up in seconds instead of at premerge.

## What worked well

- measure's per-group "One-sided landings by kind" table, with the hold-out means, told me directly whether a fix
  reached the hold-outs' kind. Its "offset undone" lines explained e2db and aff7 at once.
- `node scripts/runstate.ts --where` after the restart showed the lost run, its command and the commits in one call.
- `verify-at <base> --test` confirmed the new test tells the change apart, without leaving the tree.

## Outcome (round 34)

- 1 (A constant's variant replays every log, though only a few can move): done (bfd97e8): `npm run measure --
  --variant … --only-decided <KIND[:detail]>,…` replays the variant only on the logs whose plain run has those
  decisions (the worker's answer carries each decision's detail, a describing extra: WORKER_BLOB, no format bump);
  its line counts the logs reached, hold-outs as a count (holdout-blindness classifies decidedIn and
  decidedReachLine).
- 2 (Views take no `--set`: counting a constant's effect meant editing the source): done (cbb7cff): `node
  scripts/tried.ts new <slug> --set <file>:<CONST>=<value> [--at ref]` keeps a constant's value as a tried diff, and
  `tried.ts run [<diff>] --set … -- <efsim args>` runs any view under it at a worktree of its base (checked:
  `tried.ts run --set packages/logs/src/replayrun.ts:TAIL_CUT_ROUNDS=32 -- zmdlogs decisions 0c14 --kind TAILKEPT`).
- 3 (No shared helper for a skill's paths and the frames on each): done (5ab3936): the engine's timeline/paths.ts
  `skillPaths(timing)` (each path with `frameOn(f)`, from playedSpans); pathElapsed reads it and
  castsFromKillingStatuses uses it in place of its own enumeration (measure of c703, 1b17, d572: unchanged; the
  round's identity check and team-ab: the same). KitSkill.jumps' `to` was left as it is: the helper reads the data's
  timing.
- 4 (The brief's kind numbers weren't the base's): a line for the lead's paragraph of CLAUDE.md, in the round's
  summary ("For the lead"): a brief quotes the kind table from the lead's `measure --at <base>` run, naming it.
- 5 (The fixtureData rule surfaced only in premerge): already so: scripts/lint-changed.ts has run
  tests/fixture-data.test.ts for any change under packages/logs/src/ since round 28 (its REGISTRY_CHECKS entry,
  "the source-scan tests import no changed module"); the round's own `npm run lint:changed` ran it. The episode
  was a premerge run without `lint:changed` first, which CLAUDE.md already lists.
