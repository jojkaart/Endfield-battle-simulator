# Round 33's stages agent: Hard 11's phase start, Hard 33's slug shield (2026-12-02)

Task: decide from the newly fetched game files where Hard 11's ×0.1 phase starts and which Hard 33 unshielding gives
the 20 SP, then the Hard 11 leftovers (branch worktree-agent-a2db1bb5cd22be012, base eb6ed78).

## 1. The raw battle detail read from the cache directory, beside the hold-outs'

- **What happened:** to see whether a log records the Hard 11 boss's actions, I read the raw details with `jq` on
  node_modules/.cache/efsim/zmdlogs/btl_upload_<id>.json, and first ran `ls … | head` on that directory to find the
  file names. That directory holds every cached battle's detail, the hold-outs' included, so the listing printed battle
  ids I may not see (names only, no content opened). Only afterwards did `zmdlogs which` point me to `efsim zmdlogs raw
  <fixture>` (its buff lanes and events), which answers the question by fixture id and refuses no development log.
- **Cause:** CLAUDE.md's hold-out paragraph names fixtures/holdout/ and the verdict snapshot, not the raw cache, and its
  long view list doesn't name `zmdlogs raw` for "does the log record X"; ripgrep's .ignore files don't cover `ls` or
  `jq` either, and the bash guard doesn't know the cache path.
- **Suggestion:** (a) CLAUDE.md's hold-out paragraph: "nor list or open node_modules/.cache/efsim/zmdlogs/ (every
  cached battle's raw detail, the hold-outs' too): `efsim zmdlogs raw <fixture>` reads one development log's"; (b)
  scripts/bash-guard.ts refuses a command naming `.cache/efsim/zmdlogs` or `fixtures/holdout` (it knows no hold-out
  path today), its safe form `zmdlogs raw <fixture>`; (c) `zmdlogs raw --lanes` prints a log's lane types and sources in one line (the
  "is there an enemy lane?" question took three jq calls).
- **Files:** CLAUDE.md, scripts/bash-guard.ts, packages/logs/src/zmdraw.ts (or the raw view's module).
- **Why it helps:** closes a hold-out leak that no guard catches today, and the view is the shorter path anyway.

## 2. A cross-log question about breaks needed an uncached hit-record pass

- **What happened:** "is the Stagger ×1.3 on for every hit of a break's ms?" needed every development log's hit
  records near each logged break: `hitsOf` per log, ~10 min under with-lock for 80 logs (the cache was cold for this
  code), then a probe (scripts/probes/stages/break-ms-hits.ts). The answer (19 hits ×1 where the replay has Stagger, 12
  ×1.3 where it hasn't) is a two-line table.
- **Cause:** no view selects hits by their place against the log's Stagger breaks; `zmdlogs stagger` and `clocks
  --around break` look at windows and clocks, not at the verdicts of the hits at the break's ms.
- **Suggestion:** `zmdlogs hits <fixture…|--all> --at-breaks [ms]`: the hit records at each logged break's ms and
  within [ms] after it, with each hit's listed bar, class and error, and a summary by class and error (×1.3 / ×1/1.3
  counted); the probe's logic moves into it.
- **Files:** packages/logs/src/views.ts (or a breaks view module), packages/cli/src/commands/zmdlogs.ts,
  scripts/probes/stages/break-ms-hits.ts.
- **Why it helps:** the break's ms comes up in every Stagger round (rounds 23, 32, 33); a view keeps the answer one
  command and cached with the hit records.

## 3. `zmdlogs hits --json`'s `target` is an object, undocumented in the view's help

- **What happened:** `jq -r '[.target, .t] | @tsv'` failed on every line ("object is not valid in a csv row"): the
  field is `{index, how, drop, kills, landing, replay, replays}`; I found `.target.index` by printing one record.
- **Cause:** the help lists `--json` without its fields.
- **Suggestion:** `zmdlogs hits --help` names the JSON record's fields with one line each (the HitRecord type's
  docstrings, packages/logs/src/hitexport.ts), `target` with its `index` first.
- **Files:** packages/logs/src/hitexport.ts, packages/cli/src/commands/zmdlogs.ts.
- **Why it helps:** one fewer probe call per tabulation; small.

## What worked well

- `efsim gamedata tree` / `who` / `--against 1.6`: the boss's skill and the slug's shield paths were readable in
  minutes, and `who` named the one creator of State_Cold_hdg010 directly.
- `node scripts/data-ls.ts --show <path> --local` said exactly which glob to ask for (the slug's SkillData).
- `zmdlogs targets` (round 31) made the chain check a five-minute probe.

## Outcome (round 32)

- 1 (The raw battle detail read from the cache directory, beside the hold-outs'): done (9594738, d38edb1): (b)
  scripts/bash-guard.ts holdoutRefusal refuses a command naming the raw-detail cache (`.cache/efsim/zmdlogs`,
  `btl_upload`, a recursive listing or search of node_modules/.cache), `fixtures/holdout` or the hold-out verdict
  snapshot, except an excluding pathspec (`':!fixtures/holdout'`, `:(exclude)`, `--exclude=`), `git add`, a quiet
  commit, a checkout or restore (tests/edit-guard.test.ts); (c) `zmdlogs raw <fixture> --lanes` (per lane type its
  count, sources and targets: "skill: 818; from chr_0034_typhoea 342, …"), the safe form the refusal names; `raw`
  moved into zmdlogs/raw.ts. (a) CLAUDE.md's hold-out line is the lead's (round 32's summary, "For the lead"). Hold-outs'
  raw details weren't moved apart: the guard covers the path and the import reads the cache by battle id.
- 2 (A cross-log question about breaks needed an uncached hit-record pass): done (9594738): `zmdlogs hits
  <fixture…|--all> --at-breaks <ms>` (breakhits.ts: the probe's breaks and hits from the hit records' cache, each hit's
  listed bar, error shape ×1.3 / ×1/1.3 / fits, counts at the ms and after; several-targets fights left out, as the
  probe did); the probe's header and its README line point to it; a docs/design/data.md question line.
- 3 (`zmdlogs hits --json`'s `target` is an object, undocumented in the view's help): done (9594738): `zmdlogs hits
  --help` names every field of the --json record, `target` as an object with `jq .target.index`.
