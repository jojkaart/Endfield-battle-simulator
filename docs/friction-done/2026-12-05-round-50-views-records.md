# Round 50, agent B: views, records and data readers (2026-12-05)

Task: friction round 50's agent B: fourteen points of the round-48 and round-49 reports on the views, records and data
readers diagnosis runs on (stagereads' table version, a cached readTable, fightTotals' split, the leave-outs on the
snapshot entry, kit-view notes, window events, trigger refusals, groups' classes, layerRows, operator-bias, an events
view, decoding a listed value, simulate's readings, list's costs). Branch: the worktree agent-a05b0348da0104e55, base
180812b. Eleven points done, three carried (window events, trigger refusals, decoded values).

## 1. The engine-record points name a file the brief gives to nobody

- **What happened:** two of the three points I carried need a field or a hook outside the listed files. The trigger
  refusal record (the round-49-statuses report point 1) is "a refusal record in ReplayProbe", and ReplayProbe is
  declared in packages/logs/src/buffreplay.ts, the held-back agent's read-only file. It is also read through
  replayrun.ts, which no agent holds. The window events (the round-49-combo-gates report point 3) need a TimelineState
  field (state.ts) with its STATE_KEY rule (planning/search.ts); the brief listed actions.ts and casting.ts only. I found
  both after reading the code, about 15 minutes each, and carried them rather than editing four unlisted files.
- **Cause:** a point's Files line names where its suggestion lands, not the files a record has to pass through on its
  way to the view: the state, the STATE_KEY rule, the replay's options and BuffReplay.
- **Suggestion:** for a point that adds an engine record, `node scripts/lead-files.ts --record <TimelineState field
  or ReplayProbe>` could print the path a record takes: state.ts, search.ts STATE_KEY, replayrun.ts (the scenario),
  buffreplay.ts (BuffReplay or ReplayProbe) and replayrecord.ts. The brief then lists that path whole, or names it
  "may touch with a note". Failing that, the backlog point says it in its Files line.
- **Files:** scripts/lead-files.ts, docs/friction/README.md (the brief's file lists).
- **Why it helps:** an engine-record point is either built in its round or carried at the start, not after reading.

## 2. A view taking the data only for names fails fixture-data at lint time

- **What happened:** `eventsView(data, logs, …)` read GameData only for operator names. tests/fixture-data.test.ts
  failed: "takes fixtures but never calls fixtureData". I changed the view to take a name function. CLAUDE.md's rule
  says "a view needing only the log's id takes id: string", but nothing names the case of a view that needs names only.
- **Cause:** the rule's wording covers a view that needs the id, not one that needs the operator names.
- **Suggestion:** one clause in CLAUDE.md's "Game versions" paragraph: "a view needing only names takes a `name(op)`
  function (eventsview.ts)".
- **Files:** CLAUDE.md (the lead's).
- **Why it helps:** saves one lint round-trip per new log-only view.

## What worked well

- `npm run measure -- --base 180812b` confirmed fightTotals' split and the leave-outs' move ("No log's verdicts
  moved"; the leave-out lines identical) in one run.
- The answer-cache test's message said exactly what to decide for a worker edit, and `answer-cache.ts --worker-blob
  --write` set the blob.
- `scripts/edit.ts` edits files made several-block TypeScript changes (backticks and all) safe.

## Outcome (round 52)

- 1 (The engine-record points name a file the brief gives to nobody): done (2ded01b): `node scripts/lead-files.ts --record state[:<field>]` and `--record probe[:<field>]` print the files a TimelineState or ReplayProbe field passes through on its way to a view; docs/friction/README.md says an engine-record point's brief lists them.
- 2 (A view taking the data only for names fails fixture-data at lint time): already so (9bfc615, before the round): CLAUDE.md's "Code layout" names it (a view needing only the log's id takes `id: string`, one needing only names a `name(op)` function, eventsview.ts).
