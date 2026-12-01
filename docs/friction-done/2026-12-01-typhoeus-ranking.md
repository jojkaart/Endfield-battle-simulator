# Typhoeus's mismatches ranked by cause (2026-12-01)

Task: round 28's Typhoeus lead: her mismatches and "as other kit hit" matches grouped by cause and ranked by hits and
damage, a fix where the mechanism is clear (base main 2747fdf; the worktree branch of agent a134c0104bbd61343).

## 1. No view ranks an operator's non-plain hits by run, class and damage

- **What happened:** the brief asks for groups "by hits and by damage". `zmdlogs groups --operator Typhoeus` gives the
  mismatches per log, by skill event and by difference, but not where they sit in time, not their damage, and not the
  listing-only (155), assumed (151) or unquantified (75) hits, which were most of her non-plain hits (2ca3's 84
  listing-only matches were her largest own group). I wrote four scratch scripts over scratch/hits-cache (ty-classes,
  ty-clusters, ty-diffs, ty-diffcount): classes per log, runs within 2 s with n, median ratio, |logged − verdict
  reading| and the top differences, per class. About an hour before the ranking existed. `zmdlogs which` names no
  view for it.
- **Cause:** groups is built around the mismatch verdict; the other non-plain classes and a time/damage view of them
  live only in the hits JSON.
- **Suggestion:** `zmdlogs groups --operator <op> --runs [--classes mismatch,fallback,assumed,unquantified]`: per run
  (same log, hits within 2 s) its span, hit count, the classes, median logged ÷ verdict reading, summed |error| and
  share of the operator's, its events and its top three differences, sorted by error; the summary line already has
  the per-log counts.
- **Files:** packages/cli/src/commands/zmdlogs (the groups view), packages/logs/src (the groups module).
- **Why it helps:** the first step of every operator lead ("rank the groups by hits and by damage") becomes one
  command instead of a day's scratch scripts each round.

## 2. Moving a kit hit's frames off the data's path reports the wrong field

- **What happened:** I moved Typhoeus's battle-skill arrows from frames 2 / 7 to 5 / 10 with a `dataOverride` on
  `frames`. The loader then refused the kit with "arrow1 factor: kit 1, data 0.5" (and the measure I had queued failed
  after its start). The factor was never changed: the loader fills factor, events and detached from the data only when
  the kit's frames lie on the data's path (kitMatch.ts: `matches` / DATA_FIELDS "fills in where a kit leaves them
  out"), so off the path the kit's absent factor reads 1. Three edits and a failed measure to find out.
- **Cause:** the fill-in is silent and conditional; the message names the symptom (factor) not the cause (frames off
  the path).
- **Suggestion:** when a hit's frames are overridden off the data's path, say so once: "frames [5] are off the data's
  path [2, 7]: the fields the loader filled from it (factor 0.5, events, detached) must now be written in the kit",
  listing their data values. And check the working tree's kits at measure's queue time as it does for a
  `--variant-patch`.
- **Files:** packages/data/src/kitMatch.ts, packages/data/src/kits.ts, scripts/measure.ts.
- **Why it helps:** a deliberate frame change (a landing past its launch) costs one edit, not a measure slot.

## 3. `zmdlogs decisions --kind` takes any word

- **What happened:** to list the replay's inferred missed shots across logs I ran `zmdlogs decisions --all --kind
  MISSED` (several minutes): `--kind` is a reaction kind, MISSED a replay line kind; it printed nothing, no error.
- **Cause:** the option isn't validated; MISSED lines exist only in `zmdlogs replay`.
- **Suggestion:** refuse an unknown `--kind` (listing the valid ones), and add MISSED / MADE to the decisions rows (or
  `replay --all --lines MISSED,MADE`).
- **Files:** packages/cli/src/commands/zmdlogs (decisions, replay).
- **Why it helps:** a question about the replay's own inferences across logs gets an answer instead of silence.

## 4. Which hits cache is current

- **What happened:** scratch/hits-cache holds one directory per code hash; after a kit edit my scripts read the old
  one by `readdir` order and printed numbers from before the change, twice.
- **Cause:** no stable name for the current code's cache.
- **Suggestion:** a `scratch/hits-cache/latest` link (or `zmdlogs hits --cache-dir` printing the current one), and the
  probe API (`replayStates` and friends) a `hitsOf(fixture)` that reads it.
- **Files:** packages/logs/src (the hits cache writer), scripts/probes/README.md.
- **Why it helps:** scratch tabulations stop reading stale verdicts after an edit.

## What worked well

- `zmdlogs replay --trace-trigger <id>` showed at once which casts fired Umbra's trigger (the hover's idle steps).
- `zmdlogs ends <fixture> --at <s>` decided 543f's maxup end in one call; `casts --event-lags --all` pointed at the
  battle skill's 0.14 s.
- `measure --split files` and `--variant-patch` on three logs outside the lock made each kit change's effect clear
  in minutes.

## Outcome (round 27)

- 1 (No view ranks an operator's non-plain hits by run, class and damage): done (f6d8610): `zmdlogs groups --operator
  <op> --runs [--classes …] [--top n]`: runs of one log's hits within 2 s, span, classes, median logged ÷ reading, Σ
  |logged − reading| and its share, events and differences, by damage (packages/logs/src/runsview.ts);
  tests/runs-view.test.ts; data.md's questions table.
- 2 (Moving a kit hit's frames off the data's path reports the wrong field): done (f6d8610): the factor message says
  "(none written)" and, for frames off the data's path, that the loader filled no field from the data, with the data's
  factor, events and detached (kitMatch.ts); measure loads the working tree's kit edits at queue time (measure.ts
  treeKitProblem); tests/kit-messages.test.ts.
- 3 (`zmdlogs decisions --kind` takes any word): already so (round 25, ba25d3d: an unknown kind is refused; MISSED and
  MADE are decision kinds: `decisions 2ca3 --kind MISSED` lists 2ca3's two MISSED lines at e1ffdf5); round 27
  (f6d8610) refuses an unknown `--kind` where it is a hit kind (hits and every records view: hitexport.ts
  HIT_RECORD_KINDS, before any log is checked) and in `instances`.
- 4 (Which hits cache is current): done (f6d8610): scratch/hits-cache/latest links this code's directory at each
  write (the cache's cleanup leaves it), `zmdlogs hits --cache-dir` prints it, `hitsOf(data, fixture)` (@efsim/logs)
  reads one log through the cache; scratch-template.ts and scripts/probes/README.md say to use it.
