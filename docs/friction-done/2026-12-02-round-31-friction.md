# Improvement round 31 itself (2026-12-02)

Task: improvement round 31 over four open friction reports and round 30's backlog, every file free, no network; branch
of agent-af475bcb5f81dc553 on main at 5746a94.

## 1. The identity check covers the default readings only, and its data line names no kit

- **What happened:** merging Tangtang's olden_stare_dive_aura into olden_stare_dive as an action with a reading
  passed `node scripts/identity.ts --base 5746a94` ("replay records: 0 of 85 differ"), because the merged action is
  off under the default reading. Only a hand-run `node scripts/cli-ab.ts 5746a94 -- zmdlogs replay 9c13 --assume
  tangtang-stare-freeze=dive` (one per deciding log, about a minute each) showed a Combustion tick at 47.67 s moving
  from 8350 to 9603 under `dive`. The same identity run said "compiled data and kits: DIFFER" for the round's note
  edits and kit reshapes, with no word of which kit or whether only notes moved, so a real data change would have read
  the same.
- **Cause:** identity.ts hashes each log's default replay record and one sha1 per version's loadGameData; a kit's
  non-default readings, and the parts of the compiled data, aren't hashed apart.
- **Suggestion:** identity.ts `--assume <id>=<r>` (repeatable; the readings given to both sides' replays) and
  `--kit-readings` (each kit assumption's other readings on the development logs whose team has the kit, a line per
  reading); and the data line split per section and per kit (`kits: chr_0027_tangtang (notes only)`, `kits:
  chr_0040_sweetpie (triggers)`), development data only, which names no log.
- **Files:** scripts/identity.ts, scripts/measure-worker.ts (the identity job), tests/holdout-blindness.test.ts.
- **Why it helps:** a kit refactor under a reading is checked in one run, and "the data differs" says whether it is
  the change meant.

## 2. A kit file can't be edited by script without rewriting its format

- **What happened:** merging two triggers of chr_0027_tangtang.json took a line-based scratch script (find the
  trigger's span by its `"id"` line, splice lines, re-encode the notes), because `JSON.stringify(kit, null, 2)` doesn't
  give the file back (inline objects such as `"reading": { "assumption": …, "reading": … }` and one-line arrays): a
  JSON round trip would have rewritten the whole file. Two attempts (the first found the buff `olden_stare` before the
  trigger of the same id), about 15 minutes; the schema's 20 action kinds took another such script.
- **Cause:** kits and the schema are hand-formatted JSON with no canonical form, and scripts/edit.ts edits text only.
- **Suggestion:** `node scripts/kit-edit.ts <kit> <jq-like path> --set/--delete/--move` that edits the parsed JSON and
  writes back only the changed node's lines in the file's own style (indent of the node, inline when the original was
  inline); or a canonical kit format (a formatter the lint checks) so a JSON round trip is the file.
- **Files:** scripts/kit-edit.ts (new), packages/data/kits/, schemas/kit.schema.json, eslint or a test for the format.
- **Why it helps:** structural kit edits (merging, moving, renaming triggers) become one command, not a scratch script
  per edit.

## 3. Which triggers see a trigger's events before the next trigger acts isn't written down

- **What happened:** "every trigger judges its condition before any acts" is in the control-end report and the kit
  note; what the merge showed is the other half: an action in the dive trigger's list acted earlier, relative to the
  triggers the dive trigger's own events set off, than the same action as the next trigger of the event. I found it
  only by the measured difference, not in docs/design/timeline.md or rules.md.
- **Cause:** runTriggers' event order (the matched triggers, their emitted events, when those dispatch) is in the code
  only.
- **Suggestion:** a paragraph in docs/design/timeline.md (or rules.md "Assumption switches") stating the order:
  conditions judged for every matched trigger at the event, then each trigger's actions in kit order, and when the
  events a trigger's actions emit reach other triggers; a test pinning it on a synthetic kit.
- **Files:** docs/design/timeline.md, packages/engine/src/timeline/actions.ts (its comment), a test under tests/.
- **Why it helps:** a kit author can tell whether an action may move from one trigger into another without a measure.

## What worked well

- `node scripts/cli-ab.ts <ref> -- <efsim args>`: one command found the one moved line among thousands.
- scripts/edit.ts with `<<<<<<< end` for the five outcomes and every multi-block doc edit.
- tests/holdout-blindness.test.ts made each new measure.ts export a decision, and `--status` / `runstate` kept the
  three locked runs (identity, smoke, team-ab) readable while queued.

## Outcome (round 32)

- 1 (The identity check covers the default readings only, and its data line names no kit): done (6969e31, 56d90cb):
  `node scripts/identity.ts --base <ref> --assume <id>=<r>` (both sides' replays under the readings; measure-worker.ts
  identityOf passes them, its default calls unchanged so ANSWER_FORMAT stays) and `--kit-readings
  changed|all|<operator,…>` (per kit assumption and each reading but its default, the development logs whose team has
  the kit, a line each); a "data-parts" job hashes each section and each kit's fields with and without notes, so the
  DIFFER line is followed by "data parts that differ: kits: chr_0027_tangtang (triggers; game 1.6, 1.7); …: notes
  only". Checked at the base: `identity.ts --base 5746a94 --data --kit-readings Tangtang --logs 9c13` named
  Tangtang's, Typhoeus's and Sweetpie's changed kit fields and "tangtang-stare-freeze=dive (chr_0027_tangtang): the
  same in 1 log(s)".
- 2 (A kit file can't be edited by script without rewriting its format): done (56d90cb): `node scripts/kit-edit.ts
  <file.json> <path> --set | --delete | --insert | --move <to-path> [--dry-run]`, a jq-like path with `[id=…]`; only
  the changed node's lines are written (inline where it was inline, a moved node's text re-indented), and a result
  that doesn't parse to the original with the edit made is refused. No canonical format (the kits' styles differ per
  file: Tangtang's expands objects, Endministrator's keeps them inline). tests/kit-edit.test.ts parses every operator
  kit's spans and pins a trigger action's move between triggers.
- 3 (Which triggers see a trigger's events before the next trigger acts isn't written down): done (0925b7d):
  docs/design/timeline.md "Which triggers see a trigger's events" (the queue, what each check reads, where emitted
  events go, the three things that act inside an action); actions.ts' comment points there; tests/timeline.test.ts
  "a trigger's emitted events reach triggers after every trigger on its event has acted". Round 31's moved
  Combustion tick isn't traced to one of the two differences the paragraph names; it says so.
