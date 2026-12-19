# Game data

Game data comes from community extractions of the game's own data tables,
linked here as git submodules. Their data is not republished in this
repository; the submodules pin the exact upstream commit we build and test
against. Evaluation of these and other sources: [`docs/data-sources.md`](../docs/data-sources.md).

| Path | Upstream | Role |
|---|---|---|
| `rmxlinux-EndfieldData/` | [rmxlinux/EndfieldData](https://github.com/rmxlinux/EndfieldData) | Primary. All tables, plus skill timelines (`Json/SkillData`) and buff logic (`Json/BuffData`). |
| `555me-beyondGameData/` | [555me/beyondGameData](https://github.com/555me/beyondGameData) | Cross-check and per-patch history. Each commit message is the game resource version ID. |

**Not in either source** (checked 2026-11-25, remaining-leads report point 5): the AbilityEntity definitions (an
entity's movement, speed, lifetime). A spawned entity's SkillData is there, but not whether it travels: Tangtang's stare
and Arclight's dash have no movement action, so `KitHit.travels` (from LaunchProjectile) can't be decided from the data
for them. Don't brief a lead that needs these tables.

## Fetching

For development and tests, fetch only the tables the code reads (listed in
[`packages/data/tables.json`](../packages/data/tables.json)), at the pinned
commits of every kept game version ([Game versions](#game-versions)):

```sh
node scripts/fetch-data.ts
```

This takes seconds and about 60 MB a version (more on disk with git's
objects). The loader refuses tables not on that list, so add a table there
before using it. For full checkouts:

```sh
git submodule update --init data/555me-beyondGameData data/rmxlinux-EndfieldData
```

`rmxlinux-EndfieldData` is large (about 2.3 GB checked out) and is marked
`shallow` in `.gitmodules`, so only the pinned commit is fetched. Run
`git -C data/rmxlinux-EndfieldData fetch --unshallow` if you need its history.
`555me-beyondGameData` is cloned with full history (about 640 MB), since its
commits are the per-patch snapshots.

## Adding a table

The tables are fetched once into the main checkout's `data/` (a sparse
checkout every worktree reads: `packages/data/src/sources.ts` falls back to
it), so a new table is a change to shared state. The procedure (round 4,
after an agent read `WeaponBreakThroughTemplateTable` with `git show` from a
scratch shell script because it wasn't fetched):

1. **A sub-agent asks the lead** in its report (the table's name, what reads
   it, the question it answers); it doesn't extend the main checkout's
   sparse paths itself. Whether the source has a file at all, fetched or
   not: `node scripts/data-ls.ts <text|glob>` (every kept version's git
   tree, offline; `efsim gamedata who` searches only what is fetched). To
   look at one before it is fetched: `node scripts/data-ls.ts --show
   TableCfg/<Table>.json > scratch/t.json` (round 28: the old `git -C
   data/… show` form is refused in a worktree); without network rights,
   `--show <path> --local`, which reads only what is here and otherwise
   says "not local" with the glob to ask for (round 29). A file the source
   lacks is "not in the source", one it holds unfetched "not fetched":
   never "no data" in a journal or a doc.
2. **The lead (or an agent asked to)** adds the name to
   [`packages/data/tables.json`](../packages/data/tables.json) `tables` (or
   a glob under `json` for SkillData / BuffData files), then runs
   `node scripts/fetch-data.ts` in the main checkout: it extends the sparse
   paths at every kept version's pins (seconds; no other file changes).
   Every worktree sees the file from then on. A SkillData or BuffData glob
   can bring node types `packages/data/src/skillTypes.ts` doesn't list:
   fetch-data prints them (`node scripts/fetch-data.ts --types` checks
   again), and the commit that adds the glob lists them. A worktree's
   skillTypes test reads only the files its own tables.json covers, so the
   fetch breaks no worktree meanwhile (round 29). An agent asked to fetch
   from its worktree runs `node scripts/fetch-data.ts --union`: the union of
   its tables.json and the main checkout's into the main checkout's data/
   and pins folders (additive; round 46). The main checkout's plain fetch
   (the session-start hook's too) keeps every live worktree's tables.json
   entries in its sparse paths, so the union lasts until that worktree is
   removed (`--prune`: its own list alone; round 48). A level script (DungeonTable
   sceneId) is a glob `<sceneId>/*` under `json.LevelScriptData`, read by
   packages/data levelScript.ts (`gamedata enemy` names a boss's signal's
   handler, or the glob).
3. The loader that reads it goes in `packages/data/src/tables/`; the game-data
   cache rebuilds once (its key covers tables.json and the table files:
   `efsim cache` shows why), and `npm run measure` must say nothing moved
   unless the table is meant to change something.

A branch that adds a table to tables.json needs step 2 in the main checkout
before it's merged (a listed table that isn't fetched fails the load): the
merge note says so.

### Game file node types

A SkillData or BuffData node's `$type` comes in two shapes: a nested data
class, `Beyond.Gameplay.Actions.CreateBuffAction+Data, Gameplay.Beyond`
(actions, conditions, finders), and a plain class,
`Beyond.Gameplay.Core.DamageScaleProcessor, Gameplay.Beyond` (damage
processors, among others). A reader matches a node by its short name,
`nodeType(t)` / `isNodeType(node, "DamageScaleProcessor")`
(`packages/data/src/nodeType.ts`), which reads both; never a regular
expression or an `includes` of its own (round 34: a stage reader's first
load failed on a matcher that knew only the `+Data` shape).

## Game versions

Each log replays with the data of the game version it was played on;
simulations use the newest kept version (the owner, 2026-11-30; design:
[docs/design/data.md](../docs/design/data.md#game-versions)). The kept
versions are listed in
[`packages/data/versions.json`](../packages/data/versions.json): each
version's two pins, the window its release falls in, and which is newest.
The submodule gitlinks pin the newest (a test checks they agree). Logs are
replaced at each patch, so only a few versions are kept (1.6, 1.7 and 1.7.2 now).

Where each version's data is: found by its pins, in this checkout's or the
main checkout's `data/` when their submodules are at them, else in the pins
cache, `<main checkout>/node_modules/.cache/efsim/pins/<rmxlinux 12>-<555me 12>/`
(git-ignored, shared by every worktree; a cache: fetched again in seconds).
`node scripts/fetch-data.ts` fetches every kept version: in the main checkout
the newest into `data/` (as before) and the others into the pins cache; in a
worktree only the versions no checkout has, into the pins cache (never the
main checkout's `data/`, which other runs read). A version that isn't fetched
fails with that hint. The A/B tools (measure `--base` / `--at`, identity,
team-ab, cli-ab, verify-at) give each side its own commit's data
(scripts/at-commit.ts) and name the versions each side read.

Which version a fixture is of: its battle's start (`provenance.measured`)
against the release windows; a log inside a window, or a fixture without a
battle date, names it in `provenance.dataVersion`
(tests/data-versions.test.ts checks every fixture, hold-outs as counts).
What a patch changes in the compiled data: `efsim gamedata diff <old> <new>`
(`--buffs` for every listed BuffData file). What it changes in one file,
guards and all (the compiled data may not keep an action's check): `efsim
gamedata tree <id> --against <old>` (the newest's tree against `<old>`'s;
`--version <v>` reads one version's file, for `who`, `find`, `handlers` and
`curve` too; round 31: 1.7 replaced the freezes' control-immune tag check,
188749032, with `countAsControlled` on the dilation, which only a hand diff
of the two pins' JSON showed).

### Adding a version at a patch

1. In a worktree, move the gitlinks to the new upstream commits
   (`git update-index --cacheinfo 160000,<sha>,data/<submodule>` for each),
   and add the version to `packages/data/versions.json`: its `id`, its
   `pins` (the same two commits), `released.after` (the last log known to be
   of the version before: the latest `provenance.measured` of its logs) and
   `released.by` (the first log known to be of the new version, or the
   patch's release time once known); set `newest` to it.
2. `node scripts/fetch-data.ts` (fetches the new pins into the pins cache),
   then `efsim gamedata diff <old> <new>` says what the patch changes;
   adapt the loader where it no longer loads (a new node type in
   `skillTypes.ts`, a dropped table key). Then `efsim gamedata tree <id>
   --against <old>` on each buff a kit's notes read a guard of (the
   freezing controls' debuffs: buff_chr_0027_tangtang_ultskill_debuff,
   buff_chr_0036_jsspsi_normal_skill_hitstop), and the notes say both
   versions where it moved.
3. Measure it as an ordinary change: `npm run measure -- --base main`
   (the old logs replay on their own version, so none should move; the
   examples and team-ab move only by what the patch changed for
   simulations: `node scripts/team-ab.ts --base main`).
4. Import the new version's logs (`efsim zmdlogs screen`, then the import);
   `npm run snapshots:update`. After the merge the main checkout runs
   `node scripts/fetch-data.ts` (its `data/` moves to the new pins, the old
   newest goes to the pins cache).

### An update within a patch

The game ships data updates that keep the client's version number (game
1.7's 2026-12-16 update brought Mimino and Argent Flow and still said 1.7;
the batch-6-mimino report point 2). The default is a new kept version, not a
pin move:

- **Name it `<patch>.<n>`** (1.7's first such update is `1.7.2`) and add it
  as at a patch (the steps above), its `released.after` the newest log of the
  version before and its `released.by` the update's date (the source's commit
  time until a log of it says better).
- **Why not move the old version's pins in place:** every fixture of that
  version, the hold-outs' included, would replay on the new data and its
  `verifiedAgainst` stop matching; logs played before the update would be
  re-dated to data they never ran on. `node scripts/fetch-data.ts --dry-run
  --pins <rmxlinux sha>,<555me sha> [--version <id>]` prints what a pin move
  of that version (the newest by default) would touch, as counts.
- **Read the diff first:** `efsim gamedata diff <old> <new> --buffs` says
  whether the update moves any existing kit (1.7.2 only added rows). An
  update that changes an existing kit's data is a patch's work in full:
  step 3's measure says which logs it would have moved.
- **No development log of it yet:** tests/data-versions.test.ts fails
  naming the version and its release date until a log of it is imported
  (a new operator's logs come with it); import them on the same branch
  rather than exempting the version.

### Retiring a version

When a version's logs have been replaced (or moved to the next version):

1. Delete or re-verify every fixture tests/data-versions.test.ts maps to it
   (`efsim zmdlogs list` and the test's counts; a stat fixture with
   `provenance.dataVersion`: check it on the next version and update its
   `dataVersion` and `verifiedAgainst`). For the oldest version, the next
   one becomes the oldest: delete its `released` window.
2. Remove the version from `packages/data/versions.json`; kit files that
   existed only for operators of that version stay (they're in newer ones).
3. `npm run snapshots:update` (the retired logs' keys go) and the usual
   premerge. Its pins cache folder can be deleted by hand.

## Rights

Upstream repositories grant no rights to the game data itself, which remains
© Hypergryph / Gryphline.
