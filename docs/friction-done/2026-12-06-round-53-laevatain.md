# Round 53, the Laevatain agent (2026-12-06)

Task: three Laevatain leads over all 23 of her development logs: Twilight's length (f00d's FORCED battle skill), her
combo lock (test 121), and 1a77's Melting Flame. Worked on a worktree branch from 2c04861.

## 1. A tail cut can't say "the cast ran on, its landings found nothing"

- **What happened:** 1a77's 60.46 s battle skill was the empowered one. Its extra hit at frame 104 found no enemy:
  3 of its fragment's 10 ticks are logged, and no one hits from 61.98 to 65.49 s. The data's use-up
  (FinishBuffAction at frame 104) runs without a hit, and the 82.04 s Scorching Heart restart shows it ran. The
  replay's tail cut at the last logged tick (61.53 s) ends the cast there, use-up and all. The replay then keeps
  4 Melting Flame for 25 s. It misses the 82.04 s Scorching Heart, so three hits at 82.9–86.0 s are 1/1.2 low:
  Laevatain's −2.70% bias in 1a77, the largest of her fights but db87's. Tracing this took an hour of
  `--trace-stack`, `raw --buffs` and the bias probe's parts, ending in a design gap rather than a fix.
- **Cause:** replayrun.ts tailCuts has two outcomes. It cuts the cast at a frame (ReplayCastOptions.endsAt), or the
  noEnemy variant cuts it the frame before the tail's first landing. Both end the cast's own actions with its
  landings. Nothing expresses "the landings whiff, the cast's own actions (a FinishBuffAction, an ObtainCost)
  run". A kit that ties a cast action to a hit (`consumeAt: "hit"`, which is how the kit models frame 104) loses
  it with the hit.
- **Suggestion:** a ReplayCastOptions field `whiffFrom: frame`. From that frame the cast plays on, its landings
  land nowhere (no damage, statuses or gains), and its non-landing actions and the consumptions its kit ties to
  them happen. tailCuts picks it over a cut when the log shows the cast went on: a later effect that needs the
  cast's consumption, or the enemy absent while the cast's own frames run. A first rule could be the noEnemy case
  alone. The CLAUDE.md whiff rule ("a replay-only hit is a whiff only by its own kit effects") then has an engine
  form.
- **Files:** packages/logs/src/replayrun.ts (tailCuts), packages/engine/src/timeline/drivers.ts (replayCast),
  packages/engine/src/timeline/advance.ts, packages/engine/src/model.ts (ReplayCastOptions), tests/decisions.test.ts.
- **Why it helps:** a whole class of log-only reconstructions (a cast whose landings missed but whose state changes
  happened) stops showing up as kit errors in the bias and the Mismatch shares.

## 2. A `--variant-patch` over every log fails at its end with EISDIR

- **What happened:** `npm run measure -- --variant-patch scratch/l53/vA-launched-only.diff` replayed all 129 logs
  for the variant, printed "negative control on 6 verified log(s)", then `measure: EISDIR: illegal operation on a
  directory, read` and `EFSIM-DONE measure fail`, with no summary. The rerun took every answer from the cache, then
  queued 25 minutes for the lock and failed the same way. `--live` is refused with `--variant-patch`. `--patch`
  measured the same diff (a third queue).
- **Cause (likely):** round 52's variant record (measure.ts `variantRecord`) calls snapshots.ts `codeKey(vtree)` on
  the variant's scratch/at worktree. codeKey reads every untracked file `git ls-files --others` lists with
  readFileSync. In an at-commit worktree that includes the linked packages, which are directories (symlinks).
- **Suggestion:** codeKey skips what isn't a regular file (`statSync(f).isFile()`), with a test on an at-commit
  worktree. measure writes the summary before the variant record, so a failure there costs the record alone.
- **Files:** scripts/snapshots.ts (codeKey), scripts/measure.ts (the variant's write order), tests/measure-*.test.ts.
- **Why it helps:** a variant of code over every log is the standard check of a change against the hold-outs.
  Today it can't finish.

## 3. Two places decide "what a jump skips", by different rules

- **What happened:** schedule.ts jumpCast skips items by `castBound` (a launched hit by its launch frame, a
  detached item never). drivers.ts replayCast's `contradicted` judged the same jump by each landing's frame. So a
  Magma Fragment tick spawned at frame 4 and landing past frame 30 dropped her 30 → 80 jump (JUMPDROP), the
  empowered path. The disagreement surfaced only as f879's Scorching Heart starts off by a cast, three files away.
- **Cause:** no shared predicate. Each reader re-derives "is this item inside the jump's skipped part".
- **Suggestion:** a schedule.ts `skippedBy(jump, item)` used by both jumpCast and `contradicted` (and by any later
  path or cut reader), with a test that they agree on a launched hit, a detached item and a cast-bound hit.
- **Files:** packages/engine/src/timeline/schedule.ts, packages/engine/src/timeline/drivers.ts,
  tests/decisions.test.ts.
- **Why it helps:** a new kind of scheduled item gets one answer to "does a jump skip it", not two that drift.

## 4. Bracketing a gating buff's windows by the casts it allows needs a kit edit and two scripts

- **What happened:** Twilight's length is read from her casts: the last enhanced cast and the first plain cast
  after it. Each window's holds by kind come from `replay --trace-buff`. To keep an early end from dropping later
  holds, the kit's duration had to be set to 60 s, which the data build refuses ("buff durations differ from the
  compiled SkillData") until a `dataOverride` is added. So: a scratch kit edit, two scratch scripts parsing
  `replay --trace-buff` and `casts --operator` text, a fit script, and a revert. The 2026-11-18 and 2026-11-22
  rounds wrote the same scripts (scratch/twilight2.ts, dneed.ts, holds.ts, scratch/twl/fit.ts), now gone with their
  worktrees.
- **Cause:** nothing gives the windows of a buff that a skill's `available if {"buffActive": …}` reads, against
  the casts that read it. A replay can't take a kit value override (measure's `--set` is for constants in code).
- **Suggestion:**
  - A zmdlogs view `gating --kit-buff owner:id <fixture…|--all>`: per window, the press, the replay's end, the last
    cast that needed the buff and the first of the same kind without it, the bracket on the end, and the holds by
    kind (own skills by id, others' ultimates, others' casts, hidden holds) up to each bound.
  - `--long` to run the buff with no expiry, so no early end drops a later hold: a ReplayOptions probe field, no
    kit edit.
- **Files:** a new packages/cli/src/commands/zmdlogs/gating.ts, packages/logs (a ReplayProbe field for the buff's
  duration), docs/lead-families.json.
- **Why it helps:** Twilight's question is asked every few rounds (18th, 22nd, 53rd). Others with a gating state
  (Wulfgard's, Liino's stance) could use it at once.

## 5. `zmdlogs stack --at-cast` prints a lost use-up and a late one alike

- **What happened:** `stack chr_0016_laevat:melting_flame --at-cast normal_skill` printed "4 → 4" for 1a77 60.47 s
  (the use-up lost) and for 7b54 34.47 s (the use-up at 36.83 s, the frame of her next cast: "4 → 0 at cast
  chr_0016_laevat_combo_skill" falls outside the row's span). Telling them apart took a `--trace-stack` of each.
- **Cause:** the row's span ends just before the operator's next cast, and a change on that cast's frame belongs to
  the next row.
- **Suggestion:** end the span at the cast's last frame or the next cast's frame inclusive, or mark a row whose
  value didn't change while the skill's kit uses it up ("no use-up").
- **Files:** packages/cli/src/commands/zmdlogs/stack.ts, its test.
- **Why it helps:** a survey for lost consumptions ("which casts at the cap used nothing") is one command, not one
  plus a trace per hit.

## What worked well

- `zmdlogs kit-lanes --kit-buff chr_0016_laevat:wpn_sword_0006.valid` over ten logs split the Twilight scatter
  into the clock's share (Forgeborn's) and Twilight's own in one call.
- The bias probe's `--fights` parts named the three −16.67% hits that led straight to the missing Scorching Heart.
- measure's "moved hold-outs' replay decisions" line (JUMPDROP −7) named the kind of change in the hold-out
  without opening it.

## Outcome (round 54)

- 1 (A tail cut can't say "the cast ran on, its landings found nothing"): carried (2026-12-06-backlog-after-round-54.md's accuracy list, "A tail cut whose cast's own actions run on"): it moves the replay, an accuracy round's job.
- 2 (A `--variant-patch` over every log fails at its end with EISDIR): done (ea8e892): codeKey itself already so (f2e6e7a, round 53); the summary is written before the record, a failing record is one line, an error prints its frames.
- 3 (Two places decide "what a jump skips", by different rules): carried (2026-12-06-backlog-after-round-54.md's accuracy list, "What a jump skips, one rule"): it moves the replay (docs/tried/2026-12-06-launched-landing-no-jumpdrop.diff).
- 4 (Bracketing a gating buff's windows by the casts it allows needs a kit edit and two scripts): done (9e7c54c): `zmdlogs gating`, a gating buff's windows bracketed by the casts it gates.
- 5 (`zmdlogs stack --at-cast` prints a lost use-up and a late one alike): done (db9abd6): a row that changed nothing names the next cast's frame's changes.
