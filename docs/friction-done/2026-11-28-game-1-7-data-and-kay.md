# Game 1.7's data and Kay (2026-11-28)

Task: bump both data submodules to game 1.7, find what 1.7 changes for the existing kits and the logs (stop if
the old logs depend on it), then Kay's analysis, shared mechanisms, kit, logs, examples. Branch
worktree-agent-a8cff7329bd735fb4 (base 9bc3a39).

## 1. Every A/B tool reads one data version: the main checkout's

- **What happened:** the brief's first check was `node scripts/identity.ts --base 9bc3a39` and `npm run measure
  -- --base 9bc3a39` on the bump. Both build each side in a worktree under scratch/at/, and every such worktree
  reads the main checkout's data/ (packages/data/src/sources.ts falls back to it): both sides would have read
  1.6.4 and said "nothing moved". Nothing warns. I found it by reading at-commit.ts, then worked around it:
  the compiled data at both pins dumped by scratch scripts with EFSIM_DATA_DIR, and the measure as
  `EFSIM_DATA_DIR=<worktree>/data npm run measure -- --against-snapshots` (the tree's code on 1.7 against the
  snapshots written on 1.6.4). About an hour, most of it reading code and writing dumps.
- **Cause:** the data's version is a property of the main checkout, not of a commit: the gitlink a commit pins
  is never read by the tools that run that commit's code.
- **Suggestion:** at-commit.ts (and so measure, identity, team-ab, cli-ab) gives each worktree the data its
  commit pins: `node scripts/fetch-data.ts --pins-of <commit> --into <dir>` (a sparse checkout per pin, cached
  under the main checkout's node_modules/.cache/efsim/data/<sha>/ so a pin is fetched once), and
  `EFSIM_DATA_DIR` set for that side. Each tool's summary names the data commits each side read. identity.ts
  `--data` then answers "what does this bump change" by itself.
- **Files:** scripts/at-commit.ts, scripts/fetch-data.ts, scripts/identity.ts, scripts/measure.ts,
  packages/data/src/sources.ts.
- **Closed by worktree-agent-ab46b35b985c6055a (data per game version, 2026-12-01):** scripts/at-commit.ts links each
  tree's data/ to its commit's gitlinks' pins (the pins cache, node_modules/.cache/efsim/pins/, fetched once) and
  fetches every version its packages/data/versions.json keeps; measure, identity, team-ab, cli-ab and verify-at print
  each side's `data …` line; the answer cache keys on the commit's gitlinks.
- **Why it helps:** a pin bump becomes an ordinary measured change; today it can't be measured without knowing
  the fallback. Risk: disk (a pin's sparse fetch is about 60 MB).

## 2. No tool says what a data bump changes

- **What happened:** to list what 1.7 changes I wrote scratch/dump-data.ts (loadGameData canonicalised per
  section and key), compile-dump.ts (compileSkill over every listed SkillData file), buff-dump.ts (readBuffFile
  over every listed BuffData file), dump-diff.ts (a path diff), raw-diff.ts and jdiff.ts (the raw files). The
  raw files differ in 2430 of 2431 (rmxlinux added fields such as iconConfig, atbGainModifier everywhere), so
  only the compiled diff is readable: 14 skills, 432 enemies (scalars 81–83 dropped), 2 kits, 9 buffs.
- **Cause:** the compiled data is only ever hashed (identity.ts), never diffed by part.
- **Suggestion:** `efsim gamedata diff --data-dir <a> --data-dir <b>` (or `identity.ts --data --diff`): the
  compiled GameData, the compiled skills and the normalised buffs, per section and key, paths and values, with
  "nothing reads it" marks where an engine reader list exists (staticAttrs read: context.ts ENEMY_ATTRS).
  scratch/dump-*.ts of this session are a start.
- **Files:** packages/cli/src/commands/gamedata.ts, scripts/identity.ts.
- **Closed by worktree-agent-ab46b35b985c6055a:** `efsim gamedata diff <old> <new>` (packages/cli/src/gamedatadiff.ts):
  two kept versions' compiled data by section and key, `--buffs` every listed BuffData file normalised. The "nothing
  reads it" marks aren't built.
- **Why it helps:** the next patch (1.8) is a five-minute question instead of an hour.

## 3. A new operator's files can't be read before the shared fetch

- **What happened:** Kay's SkillData isn't fetched until her globs are in tables.json and fetch-data.ts runs;
  in my worktree that would have changed the data a queued measure was reading. I copied her files out with
  `git show` (a scratch script: `git -C` into the submodule is refused) and built scratch/data17/, a symlinked
  overlay of the worktree's data plus her files, for every efsim command (EFSIM_DATA_DIR).
- **Cause:** one data folder per checkout, written in place by fetch-data.ts.
- **Suggestion:** `node scripts/fetch-data.ts --into <dir> [--extra-glob <g>…]` that writes a separate sparse
  checkout (or overlay) for analysis; with point 1 the per-pin cache covers it.
- **Files:** scripts/fetch-data.ts, data/README.md.
- **Partly closed by worktree-agent-ab46b35b985c6055a:** a new version's pins (a bump) fetched from a worktree go to
  the pins cache, a folder per pins pair, never the main checkout's data/ (`node scripts/fetch-data.ts`, `--pins
  <rmx>,<555me>`). Still open: new globs for a version a checkout already holds extend only the main checkout's
  sparse paths (data/README.md "Adding a table").
- **Why it helps:** analysis of a new operator starts at once and can't disturb a running measure.

## 4. No command prints an operator's texts

- **What happened:** the skill, talent and potential descriptions (the combo trigger, "If > 3 stacks are
  consumed…") are in I18nTextTable_EN by 64-bit ids; I wrote scratch/texts.ts and i18n-grep.ts (with
  parseJsonExact: JSON.parse rounds the ids).
- **Suggestion:** `efsim gamedata text <operator|weapon|skill id>`: every text an entry's rows name, resolved.
- **Files:** packages/cli/src/commands/gamedata.ts.
- **Why it helps:** every gap report quotes these.

## 5. A burst a kit hit creates is matched only as an engine status

- **What happened:** Kay's combo creates buff_common_natural_natural_triggered itself. Written as a kit hit with
  `reaction: burst` and that event key (as Typhoeus's Power Shot), the replay landed it "replay only" and the
  logged burst stayed NOLAND ("a status the replay didn't deal"): a logged hit under a status's key pairs only
  with the engine's status record (status.ts statusEventKey), never with a kit hit's events. Typhoeus's works
  because her burst has its own key (_typhoea). Built instead: an application `forcedBurst` (status.ts).
- **Suggestion:** the kit loader refuses a hit whose `events` name a key statusEventKey can produce, with the
  message "a status key: write an application (forcedBurst / forcedReaction)".
- **Files:** packages/data/src/kits.ts.
- **Why it helps:** the same trap for the next forced burst (Minghe?) costs one load instead of a replay.

## 6. The lock queue for a short job

- **What happened:** the bump's measure (a "short" job) waited over 40 minutes behind test suites and two
  premerges; its heartbeat's "waiting n min" lagged the clock.
- **Suggestion:** none new (the queue is known); measure's first line could say "a full measure waits for the
  lock; `--logs` ≤ 3 runs at once" so an agent splits its first look into a few unlocked three-log runs.
- **Files:** scripts/measure.ts.

## What worked well

- `efsim zmdlogs screen --fetch`: nine candidates in one call, the kit check the only refusal, accounts kept out.
- The kit loader's data checks: every hand-written difference (attack 3's four projectiles, the snack SP's
  condition) came back as a precise message with the field to mark.
- `zmdlogs fit-build` found 543f's missing attribute nodes in one run (21 of 21 clean).
- `zmdlogs replay` (TAILKEPT, NOLAND lines) explained 543f's ×2.06 bash in one read.

## Outcome (round 26)

- 1 (Every A/B tool reads one data version: the main checkout's): closed earlier by the per-version data round (its line above)
- 2 (No tool says what a data bump changes): closed earlier by the per-version data round (`efsim gamedata diff`); the "nothing reads it" marks not built, not carried (no new report asked)
- 3 (A new operator's files can't be read before the shared fetch): closed in part earlier (the pins cache); the part left, new globs for a version a checkout holds, carried (2026-12-01-backlog-after-round-26.md point 13)
- 4 (No command prints an operator's texts): done: `efsim gamedata text <operator|id>` (packages/cli/src/textview.ts): every fetched table's row keyed by or naming the id, each text reference resolved from I18nTextTable_EN, markup left out (tests/gamedata.test.ts)
- 5 (A burst a kit hit creates is matched only as an engine status): done: engine isStatusEventKey (status.ts, the keys statusEventKey can give); the kit loader refuses a kit hit with such an event: "a status's key …: write an application (forcedBurst / forcedReaction) instead" (tests/cli-overrides.test.ts). No kit had one
- 6 (The lock queue for a short job): done: a long queue prints the narrower form at queue time (backlog after round 25 point 11, narrowerLines)
