# Improvement round 25 itself (2026-11-28)

Task: improvement round 25 over eight open friction reports and round 24's backlog, every file free; branch
worktree-agent-a93c7fe31009a0118 on main at 10bd42c.

## 1. A fixture read for a rewrite comes back with its overrides applied

- **What happened:** to write the new `stage` field into the development fixtures I read them with `devFixtures()`
  and wrote each back with the field added. The first run rewrote 76 files with each team's buildOverrides merged
  into the exported builds (2fd9's Rossi gained `attributeNodes` and a `food` in `team`): readLogFixture applies
  withBuildOverrides and withEndminVariant, and devFixtures returns that. Only the diff's size (2365 insertions for a
  one-line field) showed it; the files were checked out again and rewritten from the raw JSON.
- **Cause:** every listing helper (devFixtures, readDevFixture) returns the fixture as the check reads it; the raw form
  is readLogFixtureRaw, which no listing helper offers, and nothing warns a writer.
- **Suggestion:** a `rewriteFixture(file, (raw) => raw')` helper in packages/logs/src/logs.ts (reads the file as
  written, validates the result against the schema, keeps the key order and the format `JSON.stringify(x, null, 1)`)
  for every tool that edits fixtures; devFixtures' entries could carry `raw: () => LogFixture` beside `fx`.
- **Files:** packages/logs/src/logs.ts (rewriteFixture, devFixtures), scripts/scratch-template.ts (a line naming it).
- **Why it helps:** a one-field migration can't silently bake the overrides into the export; the hold-out migration
  the lead runs (the `stage` field) needs the same helper.

## 2. A kit variant's patch is checked only after the plain tree was measured

- **What happened:** to see the kit-variant scoping work I measured a Si kit variant (a buff's duration set to 12 s).
  measure queued, measured the plain tree over all 78 logs (2.5 min), then refused the variant: "buff durations
  differ from the compiled SkillData (fix the kit, or mark the buff's dataOverride.duration)", EFSIM-DONE measure fail.
- **Cause:** the patched kits are compiled only when the variant's worktree first loads the game data, inside the
  run; the queue-time checks (options, readings, --set) don't compile them.
- **Suggestion:** at queue time, for a --variant-patch or --patch touching packages/data/kits/, apply it in a scratch
  copy of the kits and run the kit compiler's cross-checks (loadGameData with withKitFiles, or the data package's kit
  validation alone), failing in seconds with the same message.
- **Files:** scripts/measure.ts (the entry point's checks), packages/data/src/kits.ts (a validation entry).
- **Why it helps:** a kit variant is the commonest variant (same-ms report point 2); a typo in one costs a queue wait
  and a plain run otherwise.

## 3. zmdlogs' one options namespace bent a new option's name

- **What happened:** `decisions --kinds COOLDOWN,LOST` (the cooldowns report's name) was taken: `totals --kinds` is a
  boolean in the same options object, so decisions reads the comma list from `--kind`, which `hits` and `instances`
  read as one reaction or instance kind. The new subcommand modules' merge refuses such a clash at load, but can only
  push a view to another name, not let it have its own.
- **Cause:** cli.ts parses one options object per command; the subcommand modules (round 25) merge into it.
- **Suggestion:** the rest of the backlog's point 1: cli.ts picks the subcommand by the second positional and parses
  with the global, the command's and that subcommand's options only.
- **Files:** packages/cli/src/cli.ts, packages/cli/src/command.ts, packages/cli/src/commands/zmdlogs/subcommand.ts.
- **Why it helps:** each view names its options as its report asks; `--kind` stops meaning three things.

## What worked well

- `node scripts/identity.ts --base 10bd42c` after the first five commits: "Everything hashed is the same" in about
  five minutes, so the fixture, record and view changes were known to be moves before the final snapshots run.
- `node scripts/edit.ts` for every multi-block change, and `friction.ts carry --lists` / `outcomes` for the paperwork.
- The lock history's existing durations (500 runs) were enough to rank the jobs by lock time at once, once a report
  printed them.

## Outcome (round 26)

- 1 (A fixture read for a rewrite comes back with its overrides applied): done: @efsim/logs rewriteFixture(file, edit) (the raw fixture, checked, written in the fixtures' own format, unchanged files left alone); scripts/scratch-template.ts names it (tests/probe-api.test.ts). devFixtures' entries keep no `raw`: the helper is the one way
- 2 (A kit variant's patch is checked only after the plain tree was measured): done: at queue time a --patch / --variant-patch of operator kit files is applied to a scratch copy of those kits and loaded through withKitFiles (the loader's checks, as `efsim --kit`), failing in seconds with the loader's message (measure.ts kitPatchProblem). Equipment kits aren't checked there (withKitFiles replaces operator kits only)
- 3 (zmdlogs' one options namespace bent a new option's name): carried (2026-12-01-backlog-after-round-26.md point 1: the per-subcommand parse)
