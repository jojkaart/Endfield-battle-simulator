# Round 36's refresh agent: the 2026-12-03 logs' build offsets and first checks (2026-12-03)

Task: the 2026-12-03 log refresh's first checks (15 development logs): the offsets screen's ten candidates, each
log's first check and a new open-problems section, the ready in-game tests against the logs, snapshots and README.
Branch worktree-agent-a8ca1c829cc75c87d, base main c7da3a3.

## 1. Nothing says a stage's features aren't modelled: Tower 25 surfaced only from a ×1.500 mismatch

- **What happened:** six of the fifteen logs are on Tower 25, a stage new to the fixtures, whose feature text says
  "Combo Skill DMG Dealt +50%", combo cooldown layers and 10 SP per combo. The import's screens passed it; the
  offsets screen's fight-wide factors named kit buffs (Arcane's suit_burst01 boundary, Typhoeus's spellburst) as the
  likeliest counterfactuals for what were the stage's combo hits; `efsim gamedata enemy c77c` printed the text and
  "candidate stage buffs by their keys" but not that the engine models none of them for this stage (for Tower 24 it
  says "stage status rules (modelled: …)"). I found it only after reading c28e's check, where Arcane's combo seals
  mismatched at ×1.4997–1.5001, then confirmed it with a probe (scripts/probes/stages/tower25-combo.ts) and the
  buff file. About 40 minutes before the cause was clear; a round that trusted the counterfactual lines would have
  chased kit buffs.
- **Cause:** a stage's effects enter the engine through three separate readers (stageRules.ts for born buffs,
  enemies.ts stageGainModifier for one SP modifier, the fixture's stageFactors) and no check compares a stage's
  feature lines or its `buff_tower_<n>_*` files against what those readers took.
- **Suggestion:** in `gamedata enemy` (packages/cli enemyview.ts), mark each candidate stage buff "modelled by
  <reader>" or "NOT MODELLED: <its modifiers in one line: damageModifier mask/zone, attribute types, atbGain,
  ability events>", and add the same as a check in `zmdlogs screen` and the import's screens ("the stage has a
  buff no reader takes: a stage round first"), so a refresh's first look names it. A cheap first form: any
  `buff_tower_<n>_*` file of the fight's stage number whose id no reader returned.
- **Files:** packages/cli/src/enemyview.ts, packages/data/src/stageRules.ts, packages/data/src/tables/enemies.ts,
  packages/logs/src/screen.ts (or wherever the screen's checks live).
- **Why it helps:** a new stage's unmodelled rule is the largest error a refresh can bring (here every combo of six
  fights, −13 to −25% of the combo kind) and is a data question, answerable before any hit is read.

## 2. Writing a refresh's fixture fields needs a scratch script each time

- **What happened:** ten candidates meant six fixtures' `buildOverrides` with long `why` texts. Editing the fixtures
  by hand is risky (large JSON), so I wrote scratch/set-fields.ts around `rewriteFixture` that reads a JSON spec
  (`{ "<id>": { "<field>": value } }`) and refuses fields outside the brief's list. The previous refresh agents did
  the same by hand or with their own scripts.
- **Cause:** no repository tool sets a fixture's hand-written fields; rewriteFixture is a library call.
- **Suggestion:** `node scripts/fixture-fields.ts <spec.json> [--only buildOverrides,openOffsets,…]`: sets or
  deletes top-level hand-written fields per fixture id through rewriteFixture (schema-validated), prints which files
  changed, and refuses data fields (hits, team) unless `--allow`. A brief can then name the allowed fields as the
  `--only` list.
- **Files:** scripts/fixture-fields.ts (new), packages/logs/src/logs.ts (rewriteFixture, unchanged).
- **Why it helps:** every refresh and build round writes these; one tested tool instead of a script per agent, with
  the brief's field list enforced.

## 3. The first-checks table is assembled by hand from the verdict JSON

- **What happened:** the open-problems table (per log: plain share, total, per operator plain/hits and mismatches,
  the kinds off) came from scratch/firstchecks.ts over measure's log-verdicts-pending.json, with operator names
  from the game data; the 2026-12-01 section's table was built the same way.
- **Cause:** `zmdlogs check` prints one log at a time in prose; measure's summary lists only the logs that moved.
- **Suggestion:** `npm run measure -- --logs <ids> --table` (or `efsim zmdlogs first-checks <ids>`) printing that
  markdown row per log from the measured verdicts (names, kinds at ±5%, sp short).
- **Files:** scripts/measure.ts (or packages/cli/src/commands/zmdlogs views), scripts/accuracy.ts (the verdict
  reader).
- **Why it helps:** the refresh sequence's step 6 becomes one command; the rows read the same in every refresh.

## 4. A fitted weapon level can't be checked against the breakthrough bounds

- **What happened:** fit-build named weapon level 80 for a8fc's Arcane and 25db's Xaihi (and 73 / 77 for two Kay
  fits, which I rejected by hand). Its header says the level isn't bounded by the skill levels because
  WeaponBreakThroughTemplateTable isn't loaded; `node scripts/data-ls.ts WeaponBreakThrough` shows it not fetched in
  either version, so the bound came from docs/accuracy-plan.md's prose ("skill 1 or 2 at 9 needs stage 4").
- **Cause:** the table isn't in packages/data/tables.json.
- **Suggestion:** add TableCfg/WeaponBreakThroughTemplateTable to tables.json (one fetch-data run by the lead) and
  let buildfit.ts drop candidates outside the stage the logged skill levels allow, printing the allowed range.
- **Files:** packages/data/tables.json, packages/logs/src/buildfit.ts.
- **Why it helps:** fewer wrong fits (73 and 77 were the second-best fits) and a why line that cites the table, not
  a doc.

## 5. The worktree started at the commit before the brief's base

- **What happened:** the brief said the worktree starts at main c7da3a3; it was at e160536 (its grandparent, before
  the refresh's import), so the 15 fixtures weren't there until a `git merge --ff-only c7da3a3`.
- **Cause:** the worktree was created from an older main than the brief's base.
- **Suggestion:** the lead's brief template: "first `git log --oneline -1`; if it isn't <base>, `git merge --ff-only
  <base>`", or create worktrees after the import commit lands.
- **Files:** CLAUDE.md (the lead's brief lines) or the lead's worktree creation.
- **Why it helps:** a minute here, but an agent that didn't check would have screened the wrong fixture set.

## 6. snapshots:update's tests over every development log miss a test that passes devFixtures options

- **What happened:** snapshots:update ran the tests over every development log for the new logs and I fixed the one
  it failed (logcasts-stops.test.ts's overlap list); premerge then failed 18 minutes in on tests/stage-sp.test.ts,
  whose list of development fixtures with a stage SP setting lacked the four new Tower 21 logs.
- **Cause:** scripts/snapshots.ts testsOverEveryLog matches `devFixtures()` with no arguments (or the words "over
  every development log"); stage-sp.test.ts calls `devFixtures({ dirs: ["verified", "pending"] })`.
- **Suggestion:** match `devFixtures(` with any argument that has no `ids:` (or every `devFixtures(` call, the few
  `ids:` ones being cheap), and add a test in tests/ that every test file listing fixture short ids in an
  `toEqual([...])` over devFixtures is caught by the matcher.
- **Files:** scripts/snapshots.ts (testsOverEveryLog), tests/snapshots-script.test.ts (or wherever it's tested).
- **Why it helps:** the refresh's snapshots run is meant to surface every list a new log changes before premerge;
  a miss costs a premerge (about 20 minutes) per refresh.

## What worked well

- The offsets screen's own hints were right and enough: "4 of 4 operators off: first zmdlogs differences" and the
  listedSkillLevels line pinned c28e's skill level in one step (plain 6 → 549).
- The answer cache made the base and the 15-log variant measures cost a minute; `zmdlogs totals --json` gave every
  one-sided landing of 15 logs as jq lines for the other agent's list.
- `zmdlogs cooldowns` across logs gave Tower 25's cooldown evidence (99 of 190 pairs early) in one call.

## Outcome (round 34)

- 1 (Nothing says a stage's features aren't modelled: Tower 25 surfaced only from a ×1.500 mismatch): done (f8878fb,
  a0ddf1d): packages/logs/src/stagereads.ts names each stage param's reader (stage SP, the SP gain modifier, the
  team buff, a resistance the enemy's attributes already hold, the status rules); `efsim gamedata enemy` marks the
  fight's params "read: …" or "NOT READ" with a "NOT MODELLED" line; `efsim gamedata stages --census` lists every
  unread param over the development logs; `zmdlogs screen` has a "stage rules" check; accuracy-plan.md's sequence
  names them. The census's one finding, Tower 19's `shieldstack` 3 in four logs, is on the new backlog's accuracy
  list.
- 2 (Writing a refresh's fixture fields needs a scratch script each time): done (d509e7e): `node
  scripts/fixture-fields.ts <fixture> <spec.json> [--only …] [--allow …] [--append] [--dry-run]` writes the
  hand-written fields (HAND_FIELDS) of a development fixture, refusing other fields and hold-outs.
- 3 (The first-checks table is assembled by hand from the verdict JSON): done (ae94c50): `node
  scripts/first-checks.ts [--from <measure dir>] <fixture…>` prints the table (stage, team, plain/assumed/fallback,
  largest kinds, off by more than 5%), development logs only (isHoldoutKey).
- 4 (A fitted weapon level can't be checked against the breakthrough bounds): done (e04bf52) but the --pairs
  search's bound (carried: 2026-12-03-backlog-after-round-34.md point 4): @efsim/data weaponLevelBounds reads
  WeaponBreakThroughTemplateTable (via WeaponBasicTable.breakthroughTemplateId); fit-build tries only the levels a
  stage holding every logged skill level allows (and the exported one) and says so ("weapon levels tried: 80–90
  (skill levels 9/9/4 allow breakthrough stage 4 …)"). buildChanges (`--pairs`) builds its own list: carried.
- 5 (The worktree started at the commit before the brief's base): done (b4d5e35): setup-worktree.ts prints the
  worktree's commit, main's and how far behind or beyond main it is, with the `git merge --ff-only <base>` hint.
- 6 (snapshots:update's tests over every development log miss a test that passes devFixtures options): done
  (77cabb1): testsOverEveryLog also takes a `devFixtures({…})` whose argument names no `ids:`
  (tests/premerge.test.ts: stage-sp, hitexport's withOperators, an ids case left out).
