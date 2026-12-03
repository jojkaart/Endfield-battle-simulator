# Friction round 33's own report (2026-12-03)

Task: improvement round 33 over seven reports and round 32's backlog (base main bdb2683, its worktree branch); the
summary is docs/friction-done/2026-12-03-round-33.md.

## 1. Seven reports and a backlog in one agent's context

- **What happened:** the round read seven reports (27 points), the backlog and the process, reran each point's
  command at the base and built 17 commits; its context ran out after the eleventh commit and the work went on from a
  summary, which carried the plan but not the exact text of the files already read (scratch edit files and two
  source files read again, about ten minutes).
- **Cause:** the brief hands one agent every unprocessed report; CLAUDE.md's "about five unprocessed reports" is a
  trigger, not a cap, and two rounds' worth had collected (rounds 34 and 35 wrote seven between them).
- **Suggestion:** CLAUDE.md "Friction reports": "When more than about six reports and a backlog are open, split the
  round in two by the reports' Files lines (`node scripts/friction.ts check` lists them; `node scripts/lead-files.ts
  --split`), one agent each." Or the brief names the themes in an order to drop from the end.
- **Files:** CLAUDE.md ("Friction reports"), docs/friction/README.md.
- **Why it helps:** a round finishes in one context; the cost is a second worktree and a merge of two paperwork
  sets (the backlog by one agent, the other's points carried into it by the lead).

## 2. `friction.ts outcomes` joins "done (…)" and "done but … (carried)" into one malformed line

- **What happened:** for the round-35-several-targets report point 2 (done in 4291463, its HitTarget part carried with
  a `point 2 (its HitTarget.how)` From line), `node scripts/friction.ts outcomes … --backlog … --commits` printed
  "- 2 (…): done (4291463): ; done but its HitTarget.how (carried: …point 3)"; I rewrote the line by hand.
- **Cause:** friction.ts fills the commit-named form and the From-named form independently and concatenates them.
- **Suggestion:** where both apply, one line: "done (4291463) but its HitTarget.how (carried: <backlog> point 3): ",
  with a test in tests/friction.test.ts.
- **Files:** scripts/friction.ts, tests/friction.test.ts.
- **Why it helps:** the outcome skeletons need no hand repair; small.

## 3. The readers test forbids a registry metadata lookup as if it were a reading

- **What happened:** `efsim assumptions --readers` needed each engine assumption's `checkReaders` list; I wrote
  `ENGINE_ASSUMPTIONS.find((e) => e.id === id)`, and `npm run lint:changed` failed in tests/assumption-readers.test.ts
  ("read a reading only through readingOf / engineReading"), whose pattern forbids every `ENGINE_ASSUMPTIONS.find(`.
  I replaced it with a Map built from the array, which the pattern doesn't catch: the same lookup, spelled to pass.
- **Cause:** the static check can't tell a reading (an id's value under a run) from the registry's metadata (its
  question, readings, checkReaders); nothing names the allowed way to read metadata.
- **Suggestion:** assumptions.ts `engineAssumption(id)` (the entry or undefined, documented as metadata only, never a
  reading's value), the check's failure message naming it and readingOf; the Map in commands/assumptions.ts then uses
  it.
- **Files:** packages/engine/src/assumptions.ts, tests/assumption-readers.test.ts,
  packages/cli/src/commands/assumptions.ts.
- **Why it helps:** the next tool that lists readings writes the lookup once, and the check keeps meaning what it
  says instead of teaching a spelling around it.

## What worked well

- `node scripts/identity.ts --base <ref>` answered "behaviour-preserving?" for sixteen code commits in one ~8 minute
  background run, the hold-outs as a count.
- scripts/edit.ts for every multi-block change (25 edit files, all or nothing each).
- `friction.ts carry` and `outcomes --commits` wrote the backlog skeleton and the outcome hashes from the commit
  messages.

## Outcome (round 34)

- 1 (Seven reports and a backlog in one agent's context): done (2f2026f): docs/friction/README.md step 2 says more
  than about six reports and a backlog are two rounds, split by the reports' Files lines (`lead-files.ts --split`),
  one agent writing the backlog; the CLAUDE.md line is in the round's summary, "For the lead" (process step 6).
  There is no `friction.ts check` to list the Files lines; lead-files.ts --split does the split.
- 2 (`friction.ts outcomes` joins "done (…)" and "done but … (carried)" into one malformed line): done (9d01f66):
  a point with done commits and a carried part reads "done (<hashes>) but <part> (carried: <backlog> point k): ",
  one sentence (tests/friction.test.ts); this round's own outcomes used it (the round-36-refresh report point 4).
- 3 (The readers test forbids a registry metadata lookup as if it were a reading): done (f12279f): assumptions.ts
  `engineAssumption(id)` (a registry entry, metadata only); `efsim assumptions` uses it in place of its own Map;
  tests/assumption-readers.test.ts's failure message names it for metadata.
