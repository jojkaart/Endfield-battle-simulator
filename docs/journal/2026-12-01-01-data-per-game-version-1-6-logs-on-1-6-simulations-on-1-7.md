## 2026-12-01: Data per game version: 1.6 logs on 1.6, simulations on 1.7

**Goal:** the owner's decision of 2026-11-30 (option 1): each log replays with the data of the game version it was
played on, simulations use the newest kept version; adding a version at a patch and retiring one each a short step.
Then the Kay branch (worktree-agent-a8cff7329bd735fb4: game 1.7's data, Kay) on top. Base main at 5790923.

**Done** (design: docs/design/data.md "Game versions"; steps: data/README.md "Game versions"):
- The registry, `packages/data/versions.json`: 1.6 (8b955ea / 2737bc0) and 1.7 (19d202b / e1c9f3a, newest), each
  later version with its release window (`released.after` / `.by`, from the logs: 8f32 at 2026-11-22 11:19 is 1.6,
  af7c at 2026-11-25 21:38 is 1.7). The gitlinks pin the newest (a test checks).
- Where a version's data is: found by its pins (this checkout's data/, the main checkout's, else the pins cache
  `<main>/node_modules/.cache/efsim/pins/<rmx12>-<555me12>/`); `node scripts/fetch-data.ts` fetches every kept version
  (in a worktree only into the pins cache).
- A fixture's version: by its battle's start (`provenance.measured`, the detail's battleStartAt), never its pins; a
  fixture without a date or inside a window names `provenance.dataVersion` (the Zero Sanity stat fixture: 1.6).
  tests/data-versions.test.ts: 84 development logs map to 1.6, 3 to 1.7; the 13 hold-outs all to 1.6 (counts only),
  every one verified on its version's pins.
- Loading: `loadGameData(version?)` per version (`provenance.gameVersion`), the build under `inVersion`, the data
  package's file caches per version; an older version leaves out the kits of operators and weapons its tables lack
  (Kay, Sweet Deal, Raid Comet in 1.6), an error still in the newest.
- Replays: every exported packages/logs function taking the game data and a fixture starts with
  `data = fixtureData(data, fx)` (packages/logs/src/fixturedata.ts: the fixture's version, the same --kit files and
  combo-curve reading; a hand-derived copy of another version is an error); list views per fixture; the raw BuffData
  reads at replay time (`buffFile`, `listedOnce`, `loggedNames`, `notAClock`, `logModifiers`, `layerVariants`) take the
  run's version (RunVersion). tests/fixture-data.test.ts: the sources, and 6339's whole check with the newest data
  poisoned and the default version forbidden, equal to its check on 1.6 (and different as a 1.7 log).
- A/B tools: at-commit.ts links each tree's data/ to its commit's gitlinks' pins and fetches its registry's versions;
  measure, identity, team-ab, cli-ab, verify-at print a `data …` line per side; the answer cache keys on gitlinks.
- `efsim gamedata diff <a> <b>` (the Kay report point 2): 1.6 → 1.7 lists Kay, Minghe, 19 enemies, 73 stages, the SP
  source types, the enemies' dropped scalars 81–85 and Lustrous Carmine's stack group.

**Decisions:** the version by the battle's date, not by pins (the fixtures record no client version; a log imported
on old data would carry old pins), with a release window where the date can't decide; the pins cache under
node_modules (git-ignored everywhere, so a snapshot commit never takes it; CI now runs npm ci before the data);
fixtureData in @efsim/logs, not @efsim/data (a curve reading's copy is moved by its raw data, and the data package's
cache key traces what it imports of the engine: the timeline would have joined it); raw reads threaded explicitly
rather than an ambient version, so no replay reads the newest's files by accident.

**Merging the Kay branch:** one conflict (open-problems.md, both sections kept). Its logs had not run the slow
suite: af7c's Liino ×1.026 (63% of 41 hits, none clean, fit-build undecided) is listed open in OFFSETS_EXPLAINED, and
2ca3's opening ultimates overlap (tests/logcasts-stops.test.ts lists the four pairs); both in open-problems "Kay
(game 1.7)". A reading of Kay's `kay-pickups` for a 1.6 log failed the replay (the readers' test gives every
assumption): `Kits.absentAssumptions` lets a run read an assumption of a kit its version leaves out, reading nothing.

**Checked:** `identity.ts --base 5790923` (each side its own commit's data): 0 of 65 old development logs and 0 of 13
hold-outs differ; the three Kay logs only in the tree; the compiled data differs (1.6's by provenance and the Kay
kits' loader, 1.7 new). `snapshots:update`: Verified, Hold-out, Earlier pending, Several targets unchanged;
Development 0 better, 0 worse, 32 unchanged, 3 new (plain 84.9 → 82.4%, |damage error| 1.2 → 1.6% from the new logs
alone); Kay 43/1 (af7c), 27/0 (2ca3), 33/4 (543f) plain/mismatch, as the Kay branch reported (Typhoeus 105 and Arcane
62 plain in af7c against its 103 and 61: main's round 25 and trigger-offset work since its base). `team-ab --base
5790923`: every team's fight the same (simulations now on 1.7). `npm run smoke`: pass (38 files). Premerge at the final commit.

**Problems:** the replay had no seam where data meets fixture (109 functions, the friction report's point 1); the raw
BuffData reads at replay time behind id-keyed caches (point 2).
