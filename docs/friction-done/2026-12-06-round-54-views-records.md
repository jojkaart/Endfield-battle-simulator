# Round 54, views and records (2026-12-06)

Task: agent B of friction round 54. Nine points on views and records: gates' window stretches from the window history,
`gates --openers`' log side, a forced combo window's mark, the data census, StackDef.gameBuff and rawKitFile, buff
lanes offline, evalContextFor, a `zmdlogs gating` view with a ReplayProbe field, and `stack --at-cast`'s next-frame
changes. Branch of worktree agent-a82a779587987398c, base 56740d8.

## 1. `BuffReplay.kitWindows` takes `owner:id` under the name `kitBuff`, and an id alone gives no windows

- **What happened:** the first run of the new `zmdlogs gating` printed no window for 1a77, whose Laevatain casts her
  ultimate. `replay.kitWindows("twilight", owner)` returned `[]`: the method keys its map by `${kitBuff}|${operator}`,
  and `kitBuff` must be `owner:id` (`chr_0016_laevat:twilight`). It took reading buffreplay.ts's implementation and
  damageclock.ts's caller to find. `kitInstances`, `traces` (BuffTrace.buff) and ReplayOptions.trace use the same
  `owner:id` key under different names.
- **Cause:** the parameter's name and its doc (`kitWindows(kitBuff: string, operator: string)`) don't say the key's
  form, and a key that matches nothing is an empty list, not an error.
- **Suggestion:** name the parameter `key` with a doc line "`owner:id` (kitBuffKey)", and refuse a key without a colon
  (`throw new Error("kitWindows takes owner:id, not <x>")`). Better: a branded `KitBuffKey` type from `kitBuffKey`,
  taken by kitWindows, trace and the views' specs.
- **Files:** packages/logs/src/buffreplay.ts (BuffReplay.kitWindows, its implementation), packages/logs/src/replayrecord.ts.
- **Why it helps:** a wrong key reads as "the buff never ran", which is a believable answer for a gating buff. That
  answer is wrong, and only reading the code catches it.

## 2. A traced expiry change's cause is free text, so a view parses `step` with regular expressions

- **What happened:** the gating view splits the holds on a buff's expiry by kind (own skills, others' ultimates,
  others' casts, hidden holds). BuffTrace has only `step`, so gatingview.ts stepKind matches `^cast (\S+)` and then
  looks the skill id up in every team member's kit. It also matches `/hidden hold/`. The same Stagger cut of Twilight
  (-1.70 s) reads "the log's calm hit" in 1a77 and "time to the next sample (pauses, stops, holds)" in f00d. The view
  groups those under two kinds.
- **Cause:** the replay knows what each step is (a cast and its operator, a placed hold, a Stagger step, a sample)
  when it records the trace, but it keeps only the words.
- **Suggestion:** BuffTrace gets a `cause` field: `{ kind: "cast", operator, skillId } | { kind: "hold" } |
  { kind: "stagger" } | { kind: "sample" }`, set where the traces are made. `step` stays the printed words, and
  gatingview.ts stepKind reads `cause`.
- **Files:** packages/logs/src/replayrecord.ts (BuffTrace), packages/logs/src/buffreplay.ts or replayrun.ts (where
  traces are recorded), packages/logs/src/gatingview.ts.
- **Why it helps:** `clock`, `trace-buff` and gating all ask "which kind of step held this buff". One field answers it,
  so no view parses step text and none splits one cause into two kinds.

## 3. fixture-data's scan refuses a view that hands its fixture to a function which itself starts with fixtureData

- **What happened:** gatingView(data, logs, …) called gatingWindows(data, d.fx, …), and gatingWindows starts with
  `data = fixtureData(data, fx)`. tests/fixture-data.test.ts failed with "gatingview.ts gatingView: takes fixtures
  (logs: readonly DevFixture[]) but never calls fixtureData nor passes them on". The scan accepts only a literal
  `(data, logs` call or a fixtureData call in the body. The fix was stackView's form,
  `gatingWindows(fixtureData(data, d.fx), d.fx, …)`, which calls fixtureData twice.
- **Cause:** a source-text scan can't follow a call, and its message doesn't name the form it accepts.
- **Suggestion:** the message names the fix: "call `fixtureData(data, d.fx)` at the call (stackView's form), or pass
  `(data, logs)` on whole". Or the scan accepts a call to an exported function of packages/logs that the same scan
  found starting with fixtureData.
- **Files:** tests/fixture-data.test.ts.
- **Why it helps:** every new multi-fixture view hits this once. The message alone would save a look at another
  view's code.

## 4. A point that asks to store a data field doesn't first compare it with what is stored already

- **What happened:** the round-52-views-records point 3 asked for a fixture's buff lanes offline (no network). I added
  a fixture field and a reader first. Then a comparison over the 84 cached development logs showed the lanes, with the
  `::packet/…` suffix cut, equal the hits' listing except 28 keys in 6 buffs (buff_common_affixes_combo_trigger in 21
  logs) and 1 buff listed with no lane. The field was reverted. What shipped is the comparison itself:
  zmdraw.ts buffLanesAgainstListing, `zmdlogs raw --lanes` with a fixture. The reverted fixture field cost about a
  third of the point.
- **Cause:** docs/friction/README.md asks a data claim for its census (`gamedata find --count`) and a view
  suggestion for `zmdlogs which`. It asks nothing of a suggestion that stores a log field, which may duplicate an
  existing one.
- **Suggestion:** one line in docs/friction/README.md's "What a report contains", beside the census sentence: "a
  suggestion that stores or exports a log's field quotes how it differs from what the fixture already has (`zmdlogs
  raw --lanes <fixture>`: the buff lanes against the listing)".
- **Files:** docs/friction/README.md.
- **Why it helps:** the point would have been the comparison from the start. A future "store X offline" point gets
  its answer in one command before any fixture edit.

## What worked well

- `node scripts/kit-edit.ts` set `gameBuff` on 13 stacks in 9 kits, rewriting only those lines.
- `zmdlogs which` found the gating row in data.md at once, and the zmdlogs module layout made the new view three
  edits: the module, index.ts, and lead-families.json.
- `node scripts/identity.ts --base` said that no replay record moved (0 of 100, hold-outs 0 of 29) and named the
  kits whose compiled stacks differed. That answered "is this a move" for nine points in one run.

## Outcome (round 56)

- 1 (`BuffReplay.kitWindows` takes `owner:id` under the name `kitBuff`, and an id alone gives no windows): done
  (11ce677): it takes `key: KitBuffKey` and refuses one without its owner (agent B).
- 2 (A traced expiry change's cause is free text, so a view parses `step` with regular expressions): done (7aca71f,
  fc93267): BuffTrace.cause is a replay step as a record, and gatingview.ts stepKind reads it (agent B).
- 3 (fixture-data's scan refuses a view that hands its fixture to a function which itself starts with fixtureData):
  done (85de4d2): the scan accepts a list-taker handing its data to an exported function it found starting with
  fixtureData, and a refusal names the three accepted forms (agent C).
- 4 (A point that asks to store a data field doesn't first compare it with what is stored already): done (9a1b71e):
  docs/friction/README.md "What a report contains" asks such a suggestion to quote its difference from the fixture,
  `zmdlogs raw <fixture> --lanes` (agent C).
