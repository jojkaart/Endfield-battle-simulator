# Round 30: the stages against their BuffData (2026-12-01)

Task: check each modelled stage rule against the newly fetched `buff_tower_*` BuffData (Tower 24's conversions,
Tower 21's SP rate, the Tower 24 guards, Hard 11's leftovers) and model what the data settles; branch
worktree-agent-a135144743a0b9421.

## 1. "Not fetched" data can't be read in a round without the network, and the earlier round wrote it as "no data"

- **What happened:** Hard 11's boss buffs (buff_eny_0091_wgshoal_hdg010, its born buff, and
  buff_eny_0090_wgabyss_State_*_hdg010) were the obvious lead for 8bca's and c627's in-phase bumps. `node
  scripts/data-ls.ts wgshoal` lists them "(not fetched)"; `data-ls --show` would fetch the blob from the source
  (the network), which this round's brief forbids. A scratch `git cat-file` with `GIT_NO_LAZY_FETCH=1` confirmed
  the blobs aren't local. The stages round's journal had written "its born buff has no BuffData", which read as
  "not in the game" until data-ls showed otherwise (about 15 minutes to establish).
- **Cause:** tables.json's globs fetch by prefix, a round's diagnosis discovers which other files it needs only
  midway, and nothing tells "absent from the source" from "absent here" in a doc's wording.
- **Suggestion:** (a) `data-ls --show --local` (GIT_NO_LAZY_FETCH=1 in its spawn) so an agent without network
  rights can try a read safely and get "not local: ask the lead to add <glob> to tables.json"; (b) the lead adds an
  enemy's own buffs (`buff_eny_<template>_*`) to tables.json whenever a stage round imports a new boss; (c) the
  journal template's "Dead ends" asks to say "not fetched" vs "not in the source" (data-ls's word).
- **Files:** scripts/data-ls.ts, packages/data/tables.json, docs/journal/README.md or CLAUDE.md's "Journal" lines.
- **Why it helps:** the next stage diagnosis reads the boss's own buffs at once instead of guessing from the logs.

## 2. No link from a stage to its team buffs, so which buff is which tower is inference

- **What happened:** DungeonTable has no buff list (levelId empty); Tower 24's team buff is named
  buff_tower_023_* (not 024), Tower 24's enemy born buff is the only table link. I matched the rest by their
  blackboard keys against each stage's paramList (Tower 21's `atb`, Tower 22's `poise`/`cd`, Tower 25's
  `dmg`/`cd`/`max_stack`/`atb`): a script over DungeonTable plus a `gamedata tree` per buff, about 20 minutes.
  `gamedata enemy` shows the born buffs but not the candidate team buffs.
- **Cause:** the level configs that attach the team buffs aren't in either source.
- **Suggestion:** `gamedata enemy` (packages/cli enemyview.ts) prints, for the fight's stage, the `buff_tower_*` /
  `buff_<stage>_*` files whose blackboard keys cover the stage's paramList keys ("candidate stage buffs by their
  keys"), marked as an inference.
- **Files:** packages/cli/src/enemyview.ts.
- **Why it helps:** the stage-to-buff map is one command, with its evidence, for the next tower.

## 3. Small: the I18n table's ids lose precision in a plain JSON.parse

- **What happened:** a scratch reading DungeonTable featureDesc ids with JSON.parse printed empty texts: the ids
  are 64-bit (−1093930985638891526). The repository's readTable (parseJsonExact) handles them; I'd reached for
  JSON.parse in a scratch.
- **Cause:** scripts/scratch-template.ts names many helpers but not `readTable` for raw tables.
- **Suggestion:** one line in scripts/scratch-template.ts: "raw tables: `readTable("rmxlinux", "DungeonTable")`
  (@efsim/data; exact 64-bit ids), never JSON.parse".
- **Files:** scripts/scratch-template.ts.
- **Why it helps:** saves a confusing empty result.

## What worked well

`data-ls` (and its "not fetched" mark), `gamedata tree` / `gamedata handlers abilityEvent <n>` (it showed at once
that events 212/213 have one listener), `zmdlogs stagger` for the Stagger windows before and after, and `measure
--split commits` with the answer cache (the base cost nothing).

## Outcome (round 29)

- 1 ("Not fetched" data can't be read in a round without the network, and the earlier round wrote it as "no data"):
  (a) done (529e8b0): `node scripts/data-ls.ts --show <path> --local` reads with GIT_NO_LAZY_FETCH=1 and says "in the
  source but not local … ask the lead to add Json/BuffData/buff_eny_0091* to packages/data/tables.json" (at the base
  `--show` fetched from the source); (c) done (529e8b0): the journal template and data/README.md say "not fetched" or
  "not in the source", never "no data"; (b) proposed for the lead (an enemy's own buffs into tables.json when a stage
  round imports a boss: round 29's "For the lead"). The fetch for analysis itself stays carried
  (2026-12-02-backlog-after-round-29.md point 2). Hard 11's boss buffs are fetched since (the lead, 2026-12-01).
- 2 (No link from a stage to its team buffs, so which buff is which tower is inference): done (cd4df92): `gamedata
  enemy` prints under a stage with params its candidate buffs by their blackboard keys (outside operators', weapons',
  gear's, enemies' and common files; those whose every key is the stage's first; dynamic keys marked; an inference).
  802e's Tower 21 leads with buff_tower_021_atb_gain_up [atb*], as the round matched by hand.
- 3 (Small: the I18n table's ids lose precision in a plain JSON.parse): done (529e8b0): scripts/scratch-template.ts
  names `readTable("rmxlinux", "DungeonTable")` for raw tables (and data-ls --show --local for a file not here).
