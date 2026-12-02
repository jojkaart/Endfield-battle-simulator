# Round 32: a control ended early, Tangtang's stare freeze (2026-12-02)

Task: accuracy round 32's control-end lead (base main 94e5426, branch worktree-agent-a281333c1709a12cf): an engine
action that ends a control status before its duration and gives the enemy its held time back, applied to Tangtang's
OLDEN STARE at a dive; measured, and the stare found to hold nothing in the logs that decide it.

## 1. `measure --split commits` without `--base` compared HEAD with itself

- **What happened:** after committing the batch, `npm run measure -- --split commits` printed "pinned at queue
  time: --split's base HEAD is 5bada3e63", measured 106 logs (~5 min plus the queue) and ended "No log's verdicts
  moved ... nothing to split: the whole change moved no log's verdicts". The base was HEAD itself, so the run said
  nothing; it took a second full run with `--base 94e5426` to get the split.
- **Cause:** with `--split` and no reference, the base defaults to HEAD (the snapshots' reference applies only
  without `--split`?), and nothing checks at queue time that the base and the measured code are the same tree.
- **Suggestion:** in scripts/measure.ts, when `--split` is given and its base resolves to the measured commit (or
  the same code trees), refuse at queue time with "the split's base is the measured code: name `--base <ref>` (the
  merge base with main is <hash>)", or default the split's base to the merge base with main as a plain measure does.
- **Files:** scripts/measure.ts (the --split base resolution), docs/design/tests.md "Measuring a change".
- **Why it helps:** one wasted queue slot (~10 min with the lock's wait) per agent that splits its batch.

## 2. A variant run's second patch measured the live tree, and the kit schema's error was a wall of text

- **What happened:** `measure --variant-patch a.diff --variant-patch b.diff` was queued on a clean tree ("the code
  is fixed at queue time"); while it waited I edited the engine and Tangtang's kit (an action with a `note`). Variant
  1 ran; the next step failed with "kits/operators/chr_0027_tangtang.json: data/triggers/5/do/2 must NOT have
  additional properties, ... must match exactly one schema in oneOf" repeated over ~2,000 characters, and the game-
  data rebuild line named my uncommitted packages/data/src/kits.ts and events.ts: a later part of the run read the
  working tree, not the queued snapshot. The variant-1 results were left without a summary.
- **Cause:** (a) some step of the variant run (the base or the second worktree's data build?) resolves the game-data
  cache from the main tree's files; (b) Ajv's `oneOf` over the trigger actions reports every branch's failure, so a
  one-field mistake (an action may not carry `note`) reads as dozens of unrelated errors.
- **Suggestion:** (a) build every part of a variant run from its own snapshot worktree (as smoke and team-ab do:
  scratch/at/<hash>), and print the summary of the variants that finished when a later one fails; (b) in
  packages/data/src/kits.ts, for a failed action under `oneOf`, report only the branch whose `kind` const matches
  (e.g. "triggers[5].do[2] (endControl): property `note` not allowed; actions carry no note, put it in the
  trigger's").
- **Files:** scripts/measure.ts, packages/data/src/kits.ts (the schema error text).
- **Why it helps:** "keep editing while it waits" is the documented promise; a broken promise cost a 15-minute run.
  The readable error would have saved two edit-and-rebuild rounds.

## 3. The 1.7 data dropped the freezes' control-immune check, and nothing said so

- **What happened:** packages/data/src/enemyFacts.ts's header, clock.ts controlImmune's comment, Tangtang's and Si's
  kit notes all say the freeze's dilation runs only while the enemy lacks tag 188749032. `gamedata tree
  buff_chr_0027_tangtang_ultskill_debuff` (1.7) shows no such check; a `grep -rl 188749032` over data/ found nothing,
  and only a diff of the two pins' JSON (`diff <(python3 -m json.tool …pins/8b955…/…) <(… data/…)`) showed that 1.7
  replaced the check with `countAsControlled: true` on the dilation, in both buffs. That is central to the question
  (all three deciding logs are 1.7), and was found late, by accident.
- **Cause:** `gamedata tree` reads the newest version only, and `gamedata diff --buffs` compares the compiled data's
  normalised buffs, which may not keep an action's guard; no doc lists the per-version changes to a kit's own
  buff files.
- **Suggestion:** `efsim gamedata tree <id> --version <v>` (the pins cache's file), and `--against <v>` printing the
  lines that differ between two versions' trees; a kit test that fails when a kit note names a tag or key the
  newest version's file no longer has would be a stretch, but a line in data/README.md "Game versions" ("after a new
  version, `gamedata tree --against` each freezing control's buff") is cheap.
- **Files:** packages/cli/src/commands/gamedata.ts (tree), data/README.md, packages/data/src/enemyFacts.ts (the
  header to fix: 1.7's `countAsControlled`).
- **Why it helps:** a data change that decides a mechanism is found in one command, not by a hand diff.

## 4. A kit reading gates whole triggers only

- **What happened:** to make the stare's freeze a kit assumption I had to duplicate the 76-frame stare trigger
  (olden_stare / olden_stare_frozen, differing in one `freezes` flag) and copy the dive trigger's event, `by` and
  condition into a second trigger (olden_stare_dive_aura) for one 8-frame application, relying on "every trigger
  judges its condition before any acts" and on kit order for endControl to run first.
- **Cause:** `reading` exists on triggers and conditional jumps, not on a trigger action (actions have `if`, whose
  predicates can't name a reading).
- **Suggestion:** an action-level `reading` ({ assumption, reading }) in the kit schema and kits.ts flatActions,
  checked in actions.ts runActions beside `if`; or a predicate `{ "reading": { "assumption": …, "reading": … } }`.
- **Files:** schemas/kit.schema.json, packages/data/src/kits.ts, packages/engine/src/timeline/actions.ts, expr.ts.
- **Why it helps:** a reading that changes one value of one action stays one line, not a duplicated trigger whose
  copies can drift.

## 5. commit-hunks can't take a function's hunks with the import line they need

- **What happened:** actions.ts needed two functions (runTriggers, runActions) and one import line changed together;
  `node scripts/commit-hunks.ts … --function runTriggers --dry-run` took 1 of 3 hunks, leaving the import out, so the
  staged file wouldn't typecheck; I committed the whole file with both functions named in the message, against the
  brief's "one function, committed alone".
- **Cause:** commit-hunks selects hunks by declaration; an import hunk belongs to none.
- **Suggestion:** `--with-imports`: also stage the import-line hunks whose added names the selected hunks use (or
  whose removed names they no longer use), then typecheck as now.
- **Files:** scripts/commit-hunks.ts.
- **Why it helps:** the shared-file rule (one function per commit) stays possible for the common case of a function
  that calls something new.

## What worked well

- `zmdlogs replay <fx> --trace-buff owner:id` gave every hold of a buff's expiry with its cause: the hand bound on
  the stare's hold (0–0.12 / 0.19–0.51 / 0.30–0.43 s) came straight from it.
- `measure --variant-patch` with `--plain-from` put the dive reading, the no-freeze reading and Si's no-freeze side by
  side on one plain tree; `measure --hits` named the exact hits (9c13's 54–58 s lost Susceptibility) behind a worse
  damage error.
- `zmdlogs statuses --controls --all` listed every freeze in every log with whether it froze.

## Outcome (round 31)

- 1 (`measure --split commits` without `--base` compared HEAD with itself): done (bd56da5): a queued split with no
  --base takes HEAD only when the tree has changes, the merge base with main when it is clean, and is refused on main's
  commit (splitBaseDefault); main() refuses a base with the measured code's tree. Rerun at the base: pinRefs gave
  `--base HEAD` whatever the tree.
- 2 (A variant run's second patch measured the live tree, and the kit schema's error was a wall of text): done
  (09215c7): (b) the kit loader's schema error names the field ("triggers[0].do[0] (kind openCombo): property `note`
  isn't allowed here"; at the base 3,539 characters of oneOf errors). (a) Not reproduced as a live-tree read: the
  rebuild line compares with the last entry any checkout wrote, so a snapshot tree's rebuild named the working tree's
  edits; it now names both checkouts. Beside it: a code-and-kit patch's kits are checked against the patched schema at
  queue time (the likelier cause: kitPatchProblem skipped a patch that edits code too), the worker refuses a tree whose
  @efsim links leave it, and a later failure prints the finished variants' summaries first.
- 3 (The 1.7 data dropped the freezes' control-immune check, and nothing said so): done (af3e2f9): `gamedata tree <id>
  --version <v>` and `--against <v>` (Tangtang's debuff: 1.7's countAsControlled against 1.6's tag check at once);
  data/README.md "Game versions" and the new-version steps; enemyFacts.ts, clock.ts, damage.ts, model.ts, timeline.md
  and Si's kit note say both versions.
- 4 (A kit reading gates whole triggers only): done (5f3c1b6, 02f8a7d): a trigger action's own `reading` (events.ts,
  the schema, kits.ts checkReadings; the timeline marks another reading's action `off`, runActions skips it, the
  others keep their places). Tangtang's olden_stare holds both applies, one per reading; olden_stare_dive_aura stays a
  trigger, since as the dive trigger's last action it acted before the triggers that trigger's events set off (9c13's
  47.67 s Combustion tick moved under `dive` until 02f8a7d put it back). Replays identical under both readings.
- 5 (commit-hunks can't take a function's hunks with the import line they need): done (4a590f3): `--with-imports`
  takes the import hunks that add a name the chosen hunks use (or drop one they stopped using); the typecheck still
  decides.
