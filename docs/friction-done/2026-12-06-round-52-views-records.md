# Round 52, agent B: views, records and the engine's records (2026-12-06)

Task: friction improvement round 52, agent B (views, records and the engine's records). Twelve points from the
backlog after round 50 and the round-50/51 reports: a combo window's history record, trigger refusals, decoded listed
values, teamEnergy `detached` in kitMatch, blocked energy and pre-fight presses, kept-records queue line and
withAllOperators, the still span in placeHolds' conflicts, a skill dilation for timeDilation, `zmdlogs raw` offline,
gates --openers, stack listing in `efsim kit`, and the zmdlogs module list. Branch: the round 52 agent B worktree
(agent-a4e199ce09f1ae8e5), base ec4c3d7.

## 1. A report's data claim was false and nothing checked it before the build

- **What happened:** the round-51-energy report point 1 said Xaihi's and Last Rite's teamEnergy parts are created
  with finishWithNextSkillIfNotInherited, so the compiler "could read that flag and leave those undetached itself". I
  built that (TeamEnergyPart.endsWithNextSkill, kitMatch accepting either form there), and the test for Arcane then
  failed: a census showed the flag on 59 of the 61 compiled parts, Arcane's included. It distinguishes nothing. That
  cost a compiler change, its revert and about 20 minutes. The actual fix was a dataOverride on two kits.
- **Cause:** a report's statement about the data ("these parts have flag X") is written from the cases in front of
  the reporter. No step runs the census of that flag over the data before a later round builds on it.
- **Suggestion:** a report's suggestion that rests on a data field names its census command and its result (a
  `gamedata find --enabled` count, or a scratch line). Better, add a census view, `efsim gamedata census <$type>
  <field> [--where <file glob>]`: the distribution of a field's values over the fetched SkillData/BuffData nodes of
  that type, e.g. `gamedata census CreateBuffAction finishWithNextSkillIfNotInherited --where '*'` → true 1203, false
  88. The friction README's report template would ask for it on a data claim.
- **Files:** packages/cli/src/commands/gamedata.ts (a census subcommand beside `find`), docs/friction/README.md (the
  template's Suggestion line).
- **Why it helps:** a false premise dies in one command at the report's writing, not after an implementation.

## 2. The compiled kit drops notes, so a view that needs them reads the kit file

- **What happened:** `efsim kit`'s new Stacks section names each stack's game buff. StackDef has no such field: it
  lives in the stack's `note`, and the compiled kit keeps no notes (`Object.keys` of a loaded stack: id, label,
  visible, max, initial). kit.ts now reads `packages/data/kits/operators/<id>.json` itself. The same gap showed for
  `dataOverride` (tests/kits.test.ts could not read a skill's override through `data.kits`, and the test was reduced).
- **Cause:** loadGameData strips prose and loader-only fields on purpose (identity hashes the data without notes),
  and no accessor reaches the raw kit file.
- **Suggestion:** export `rawKitFile(operatorId)` from @efsim/data (the kit file as written, cached, refusing an
  unknown id; equipment kits too), and use it in kit.ts stackLines. Give StackDef an optional `gameBuff` written in
  the kits where the note names one (22 stacks today), so the link isn't parsed out of prose.
- **Files:** packages/data/src/kits.ts (an export), packages/cli/src/commands/kit.ts (stackLines),
  packages/engine/src/model.ts (StackDef.gameBuff), schemas/kit.schema.json, the 13 kit files with stacks.
- **Why it helps:** views stop re-reading JSON by path, and "which buff is this stack" becomes data, not regex over
  a note.

## 3. "Does the log record this buff at all?" isn't answerable offline

- **What happened:** for the round-50-signs report point 3 (does any log list a stack's buff?), fixtures turned out to
  keep only buffs that a hit's effects name. Every one of the 22 stacks reads "never listed", and that answer is
  only about the fixture. Whether the export has a lane for arrow_energy at all needs the raw detail, and
  `zmdlogs raw 1d91` is "not cached" (offline this round). 4e5e was cached but has no Arcane.
- **Cause:** import keeps the hits and their effect listings, not the set of buff lane keys the detail carried; the
  raw cache holds only some development logs.
- **Suggestion:** have `zmdlogs import` / `refresh` write a fixture field `lanes: { buff: string[] }` (every buff lane
  key in the raw detail, sorted, ids only), and have `efsim kit`'s stack lines and `zmdlogs events --listed` read
  "has a lane in n logs" from it. A refresh of the development logs fills it once.
- **Files:** packages/logs/src/zmdlogs.ts (LogFixture), packages/logs/src/import (the importer), packages/logs/src/eventsview.ts
  (stackListings), schemas/ (the fixture schema).
- **Why it helps:** "the export never records Signs" becomes a fact any agent reads offline, and briefs stop
  describing the replay's counts as logged ones.

## 4. Twelve points with three engine records ran the context out after the third

- **What happened:** my share was twelve points, three of them engine records (the window history, trigger refusals,
  and later the decoded values touching expr.ts). The context was summarized after point (j), the third, mid-way
  through the fourth, which was then rebuilt from the summary.
- **Cause:** the friction README weighs an engine record as two points, but the split gave agent B about 15 weighted
  points against the documented ceiling of about 15 for one round, plus identity, smoke, team-ab, merge, snapshots and
  premerge.
- **Suggestion:** have `node scripts/friction.ts size --split <agent>=<points>` print each agent's weighted total, and
  refuse a split where one agent's total exceeds 12 (the paperwork agent's 10).
- **Files:** scripts/friction.ts (size --split), docs/friction/README.md (the ceiling per agent).
- **Why it helps:** fewer summaries mid-change; each agent's last checks run with context left.

## 5. A unit test of an evaluation needs a TimelineContext built by hand

- **What happened:** tests/value-decode.test.ts needed Gilberta's EvalContext (her build's skill values and panel).
  That took createContext with a hand-written scenario, which failed type checks twice (`options` missing, then
  `options.crit`) before it ran.
- **Cause:** tests/helpers has plainBuild but no helper that gives a build's panel or EvalContext.
- **Suggestion:** add `evalContextFor(data, build, opts?)` to tests/helpers/synthetic.ts (createContext on a minimal
  scenario, then evalContext with the build's panel), and use it in value-decode and the kit tests that build one.
- **Files:** tests/helpers/synthetic.ts, tests/value-decode.test.ts.
- **Why it helps:** a value or predicate test takes one line of setup.

## What worked well

- `node scripts/edit.ts` with `<<<<<<< end` appends did every multi-line edit that bash-guard refused as printf/sed.
- `npm run -s efsim -- zmdlogs holds 9847` showed the new still-span conflicts directly. The first hits --json on
  9847 showed the decoded counts (log 2, replay 0) with no probe.
- identity's "Everything hashed is the same" plus its list of related engine tests was the quickest check after each
  engine record.

## Outcome (round 54)

- 1 (A report's data claim was false and nothing checked it before the build): done (697d148, f8557c5): the census already existed as `gamedata find <type> --count <field>`; its usage moved under find, named as a field's census, and docs/friction/README.md's Suggestion line asks a data claim to quote it.
- 2 (The compiled kit drops notes, so a view that needs them reads the kit file): done (e97d77e): StackDef.gameBuff and rawKitFile; `efsim kit` reads no kit file.
- 3 ("Does the log record this buff at all?" isn't answerable offline): done (29ccfb2), in another form: the buff lanes equal the listing but 28 keys in 6 buffs (mostly buff_common_affixes_combo_trigger), so there is no fixture field; `zmdlogs raw --lanes <fixture>` (buffLanesAgainstListing) answers it from the cache.
- 4 (Twelve points with three engine records ran the context out after the third): done (d23da99): `friction.ts size --split <agent>=<refs> --paperwork <agent>` prints each agent's weighted total and refuses a split over 12 weighted points (10 for the paperwork agent); docs/friction/README.md names the ceiling.
- 5 (A unit test of an evaluation needs a TimelineContext built by hand): done (e4c0280): tests/helpers evalContextFor, a build's EvalContext in one line.
