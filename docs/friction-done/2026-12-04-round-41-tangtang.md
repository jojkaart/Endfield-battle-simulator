# Friction report: round 41, Tangtang and Pogranichnik (2026-12-04)

Agent: round 41's Tangtang / Pogranichnik agent, base d8505f7. Task: Tangtang's one-sided landings (fixed: a
detached series' remainder joins its running cast), Pogranichnik's, Arcane's.

## 1. A queued measure's code is fixed at queue time; a fix found while it waits costs the queue place

**What happened.** I queued `npm run measure -- --base d8505f7` (m1), then, during the 6-minute wait and the slow
run, found a bug in the rule (it counted the key's already placed landings). m1 was measuring the old code, so I
stopped it and queued again: back to the end of a queue of five (about 50 min estimated). An hour later I found a
second false positive (Laevatain, below) and did the same again. Three full queue waits, one measure read.

**Cause.** measure snapshots the tree when it is queued (the right default). `--live` reads the tree when the run
starts, but it has to be chosen at queue time, before you know you will change the code.

**Suggestion.** A way to point a queued, not yet started measure at the current tree, keeping its ticket:
`node scripts/with-lock.ts --repoint <ticket>` or `npm run measure -- --requeue-live`. It would take a new snapshot
and print "re-pointed: snapshot <old> → <new>, queue place kept". If it refuses once the run has started, the
result never mixes two snapshots.

**Why it helps.** A placement or kit agent often finds its next fix while reading the first measure's queue lines.
The lock is the round's scarcest resource (round 36's 1585 min of waits).

- **Files:** scripts/measure.ts, scripts/with-lock.ts, scripts/testlock.ts (the ticket store).

## 2. A new join rule in placeWith has to negate a 200-character condition

**What happened.** The remainder join had to apply only where none of the existing joins applied. The existing
join is one `if` whose condition chains sameUltimate, cooling, ownUncuttable and a nested
`(!superseded || valueKept) && !pressed && !pastChannel && (elapsed <= cur.span + CAST_SLACK_MS || toCome ||
worldToCome || paced)`. I copied that negated sub-expression into `seriesRest`, so it now exists twice. The record's
`by` also has to be worked out again, in a ternary chain, after the `if`.

**Cause.** placeWith's stage 3 joins are inline booleans, not a list of named rules. The twin rules are a list
(twins.ts TWIN_RULES), and their misses are printed rule by rule.

**Suggestion.** Make the cur-join a `JOIN_RULES` list like TWIN_RULES: each entry has an id (the PlacedJoin `by`),
`applies(ctx)` and the failed-condition words. placeWith takes the first that applies. The `notJoined` record and
`casts --choices` print each rule's failed conditions, as twinMissWords does.

**Why it helps.** A new rule becomes one entry. Its order against the others is explicit. Its "why not" lines come
for free, and `--split hunks` keeps one hunk per rule.

- **Files:** packages/logs/src/logcasts.ts (placeWith stage 3), packages/logs/src/placementwords.ts,
packages/logs/src/twins.ts (the pattern to copy).

## 3. A placement rule's reach over other operators: the check exists, but I found it last

**What happened.** My first version also joined Laevatain's Magma Fragment explosions (6339 31.62 s, 8555 133.12 s)
to earlier casts. I found this with a scratch script listing every `joined.by === "remainder"` across the
development logs. `node scripts/cli-ab.ts <ref> --placement --summary` would have shown it in one call (the logs
and operators whose placement moved). I ran it only at the end.

**Cause.** CLAUDE.md names `cli-ab --placement` once, in the long list of diagnosis views, as "every log's cast
placement and the rules that moved". It is not a step before measuring a placement rule.

**Suggestion.** One line in CLAUDE.md's Correctness section: "A placement rule (logcasts.ts placeWith): `node
scripts/cli-ab.ts <base> --placement --summary` before measuring. Each log and operator it moves is either a case
of the rule or a false positive." The tool's own help already calls it "a placement rule's false positives before
a measure".

**Why it helps.** It takes a minute and needs no lock. A false positive found before the measure saves a queue wait
(point 1).

- **Files:** CLAUDE.md.

## What worked well

- `zmdlogs totals <fixtures…> --json` with its `context`, `own.verdict` and `twin` fields: a jq group-by over ten
  fights ranked the causes in seconds.
- `zmdlogs casts --choices` with the `notJoined` reasons ("not within its landings' span … nor to come … nor
  paced") pointed straight at the rule to add.
- A measure of at most three logs (`--logs`) runs outside the lock: the three cases' numbers came in 53 s while the
  full measure waited.
- `commit-hunks --function placeWith,PlacedJoin` committed the shared file's one function cleanly.

## Outcome (round 42)

- 1 (A queued measure's code is fixed at queue time; a fix found while it waits costs the queue place): done
  (6309a9c): `npm run measure -- --repoint [<pid>]` points this worktree's waiting measure at a new snapshot of the
  tree, its ticket's place kept (testlock.ts repointTicket: a `.repoint` file the waiter takes before it may go);
  refused once the run started, for `--at` / `--live`, or a `--split` after HEAD moved (measure.ts repointArgs).
- 2 (A new join rule in placeWith has to negate a 200-character condition): done (7c7abd4): agent B: placeWith's
  stage-3 join is joins.ts JOIN_RULES, each a named list of conditions as twins.ts TWIN_RULES are; PlacedJoin.rule
  names it, `casts --choices` prints each other rule's failed conditions; `cli-ab 3abe499 --placement --summary`: every
  log's placement the same.
- 3 (A placement rule's reach over other operators: the check exists, but I found it last): done (2520ed5): the
  lead's CLAUDE.md commit: a placement rule's `cli-ab --placement --summary` before measuring.
