# Improvement round 27 itself (2026-12-01)

Task: improvement round 27 over four open friction reports and round 26's backlog, every file free, no network;
branch worktree-agent-a25aed71a36dad34e on main at e1ffdf5.

## 1. No record of the ZMDLogs API's shapes, so a tool built without network guesses field names

- **What happened:** `zmdlogs candidates` reads the operators' profile lists and `screen --export` the 64 KB exports.
  With no network this round, the only description of a profile list was one sentence of docs/data-sources.md
  ("`bosses[].rows`: `battleId`, `battleEndAt`, duration"), and nothing said which battle fields an export carries
  (parser, stage, boss, length, start?) or whether a row names its uploader. The raw cache holds 81 details but no
  list or export (the round-28 import worktree that had them was removed). I wrote the reader to try several names in
  order (candidates.ts PROFILE_FIELDS, screen.ts `exportField`) and count what it can't read; checking it is the new
  backlog's point 9, a round with network.
- **Cause:** the importer's tests build their synthetic detail and export by hand from the fields the code reads; the
  API's responses themselves (their keys) were never recorded, and the profile lists only lived in a scratch folder.
- **Suggestion:** when a tool first fetches a kind of response (detail, export, profile list, boss list), keep its key
  tree without values (`jq '[paths(scalars)] | map(map(if type == "number" then "[]" else . end) | join(".")) |
  unique'`) as tests/helpers/zmdlogs-shapes.json, and have the synthetic builders in tests/helpers/zmdlogs.ts check
  their objects against it. No values, so no player data.
- **Files:** tests/helpers/zmdlogs.ts, tests/helpers/zmdlogs-shapes.json (new), docs/data-sources.md.
- **Why it helps:** a tool built offline reads the real field names, and an API change shows as a failing shape test.

## 2. A report's episode wasn't reproducible at the round's base

- **What happened:** the Typhoeus report's point 3 said `zmdlogs decisions --all --kind MISSED` printed nothing; at
  e1ffdf5 (and at the report's base 2747fdf) `--kind` refuses an unknown word (round 25) and MISSED is a decision
  kind: `decisions 2ca3 --kind MISSED` printed 2ca3's two lines. Ten minutes to establish that the point was already
  done; the round then extended the check to the hit views instead.
- **Cause:** a report records the command and its symptom, but nothing asks the round to rerun the command at its base
  before building; the "printed nothing" was likely an `--all` run's output lost in the background.
- **Suggestion:** docs/friction/README.md's process step 2: before building a point, run its quoted command at the base
  (development logs only, one fixture where it takes `--all`); a point that doesn't reproduce is closed as "already
  so" with the command's output in its outcome.
- **Files:** docs/friction/README.md.
- **Why it helps:** no round rebuilds a tool that exists; the outcome says so with evidence.

## 3. A source-scan test that only premerge ran

- **What happened:** a `--kind` check I put at the head of query.ts instancesView, before `data = fixtureData(data,
  fx)`, broke tests/fixture-data.test.ts ("doesn't start with data = fixtureData(data, fx)"); `npm run lint:changed`
  and the test files I ran didn't include it, so the first premerge failed after 20 minutes on a one-line move.
- **Cause:** fixture-data.test.ts (and tests/assumption-readers.test.ts) scan every packages/logs source for a shape,
  so they import no changed module and `vitest related` can't find them; lint:changed runs some such tests for their
  registries, not these.
- **Suggestion:** scripts/lint-changed.ts runs the source-scan tests (fixture-data, assumption-readers, doc-links)
  when a changed file is under packages/logs/src or packages/engine/src: seconds each.
- **Files:** scripts/lint-changed.ts.
- **Why it helps:** a shape rule breaks in seconds while editing, not in premerge.

## What worked well

- `node scripts/edit.ts` files for every multi-block change, across code, tests and docs.
- tests/holdout-blindness.test.ts made each new export of measure.ts and identity.ts (offsetLines, treeKitProblem,
  progressLine) declare itself a printer and prove it never prints a hold-out.
- `friction.ts carry --lists --park --from-add` wrote the new backlog in one call, the round's own --from-add used.
- A CPython vector file next to the TypeScript port (scratch/pyr.py and pyr.ts) settled the draw's compatibility in a
  minute.

## Outcome (round 28)

- 1 (No record of the ZMDLogs API's shapes, so a tool built without network guesses field names): done but the
  export's and the profile list's shapes, recorded once cached (carried: 2026-12-01-backlog-after-round-28.md point
  3). ac680be: `node scripts/zmdlogs-shapes.ts` walks the raw cache's development-log details (hold-outs skipped
  unread) into leaf key paths, no values, in tests/helpers/zmdlogs-shapes.json (249 paths from 63 details);
  tests/zmdlogs-shapes.test.ts holds syntheticDetail to them; docs/data-sources.md names both.
- 2 (A report's episode wasn't reproducible at the round's base): done (24c789f): docs/friction/README.md's step 2 asks
  the round to run a point's quoted command at its base first and close one that doesn't reproduce as "already so"
  with the output. Round 28 did so for the hover report point 1: `zmdlogs casts 00ae --choices` already printed the
  96.42 s join's rule and times; what was missing was its inputs.
- 3 (A source-scan test that only premerge ran): done (f4120d0): scripts/lint-changed.ts REGISTRY_CHECKS runs
  tests/fixture-data.test.ts for a change under packages/logs/src, tests/assumption-readers.test.ts under the four
  packages' sources and tests/doc-links.test.ts under docs, packages and scripts (seconds each;
  tests/engine-assumptions.test.ts pins the selection).
