# Round 47: stage events and resources (2026-12-05)

Task: model the Si boss's revival as its level script runs it (ResetComboSkill, the team's SP set to its start),
then look at indie_hard032_s's short first ultimates and Tower 24's Endministrators (base 735acfc; this worktree's
branch).

## 1. No time window on `zmdlogs raw`: what the log records inside an away stretch took a scratch script

- **What happened:** the question "when does the cutscene end?" needed every raw record of the nine Si fights from
  just before the life's end to just after the boss's return, including buff lanes spanning the life's end. `zmdlogs
  raw` filters by key regex only (`--buffs`, `--events`), so I wrote scratch/si-raw-back.ts, which spawns `zmdlogs
  raw` per fixture, parses its text lines back into times and filters them. That found the deciding evidence (the
  team's presses inside the stretch: 4a64 at +4.2 s, 0c14 +11.1 s, 8056 +13.9 s), but parsing a view's prose output
  is brittle and took three tries.
- **Cause:** `raw` has no `--from/--to`, and `away` (which knows the stretches) prints clocks, not the records inside
  them.
- **Suggestion:** `zmdlogs raw <fixture> --from <s> --to <s>` (records whose start lies in the window, lanes that span
  it marked as such) and `zmdlogs away <fixture…|--all> --events` (each stretch's logged cast events and hits inside
  it, with their offset from its start and end).
- **Files:** packages/cli/src/commands/zmdlogs/raw.ts (or the module that holds the raw view),
  packages/logs/src/awayview.ts (or wherever `away` lives).
- **Why it helps:** a stage-event question (revivals, cutscenes, phases) starts with "what does the log show in the
  gap"; one command instead of a parser.

## 2. `resources` doesn't show how a short ultimate was placed

- **What happened:** c703's Endministrator "first ultimate short at a start at 0" (round 45's open item, a start-bar
  question) turned out to be a placement case: `zmdlogs casts c703` showed the cast placed from a
  `buff_common_originum_frozen` hit taken as the ultimate's frame-50 hit. Round 45 had listed it as a possible stage
  start; it took `resources`, then `replay --energy`, then `raw`, then `casts` to see it.
- **Cause:** `zmdlogs resources`' "short ultimates" list says the bar and the gains, not what the cast was placed
  from.
- **Suggestion:** on each short ultimate's line, the placement's key(s) and whether its hits are logged under the
  ultimate's own key (`placed from buff_common_originum_frozen at 3.50 s`), so a misplaced cast reads as one.
- **Files:** packages/logs/src/resourcesview.ts.
- **Why it helps:** separates the energy questions from the placement ones at the first look; two of round 45's
  "start bar" leads were placement.

## 3. A per-stage-kind SP view

- **What happened:** to test "a boss rush starts with full SP" I picked the boss-rush fights among the TOPUP list by
  hand and ran `resources c3c7 543f b657 --assume sp-start=full`.
- **Cause:** `resources --by-stage` covers first ultimates only.
- **Suggestion:** `resources --by-stage` also prints per stage kind and stage the TOPUP fights, casts and SP, and
  whether the team's SP reached its cap before the first TOPUP (a start's +100 carries only until then).
- **Files:** packages/logs/src/resourcesview.ts, packages/cli/src/commands/zmdlogs/resources.ts.
- **Why it helps:** a stage's start (SP or energy) is read across a stage kind; the evidence then comes in one table.

## 4. `test-inputs.ts --related` on an engine file lists nearly the whole suite

- **What happened:** `node scripts/test-inputs.ts --related` over the twelve source files of the change printed
  about 300 test files, which is no narrower than `npm test`. I ran eleven by hand (`rg -l` on the changed function
  names), as CLAUDE.md's fallback says.
- **Cause:** resources.ts, state.ts and model.ts are imported (through the barrels) by everything.
- **Suggestion:** with `--related`, also print the files naming a changed exported identifier (the `rg -l` CLAUDE.md
  suggests), first, as "named", then the rest as "imports only"; a `--named` flag for the first list alone.
- **Files:** scripts/test-inputs.ts.
- **Why it helps:** the minute-scale check before a long measure, without guessing names.

## What worked well

- `node scripts/tried.ts new <slug> --edits <file>` then `measure --variant-patch` kept the ruled-out placement (the
  set at the return) as a measured diff without touching the tree while other runs read it.
- `efsim gamedata enemy <fixture>` printing the level script's handler and the stage's text made the data side of the
  question a two-minute read; `levelScript.ts` was easy to extend.
- `gates|resources --kept-from <ref>` read the base without a replay.

## Outcome (round 48)

- 1 (No time window on `zmdlogs raw`: what the log records inside an away stretch took a scratch script): done
  (73aabc7): agent B; `zmdlogs raw --from/--to` and `away --events` (the log's events inside each away stretch).
- 2 (`resources` doesn't show how a short ultimate was placed): done (4723012): agent B; ResourceRecord.placements,
  printed on the short line (c703's Endministrator: "placed from buff_common_originum_frozen at 3.50 s").
- 3 (A per-stage-kind SP view): done (4723012): agent B; `resources --by-stage` adds per stage kind and stage the
  fights, those with a TOPUP, the casts and SP, and how many went past the SP cap before the first TOPUP.
- 4 (`test-inputs.ts --related` on an engine file lists nearly the whole suite): done (d626515): agent A; `--related`
  lists the "named" test files first (those naming a top-level declaration whose text changed since `--since`, the
  merge base with main by default; an unexported one through the exported declarations that use it; an array's changed
  element by its id), then "imports only"; `--named` prints the first list alone with its commands.
