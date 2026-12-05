# Round 46 friction, measure and paperwork (2026-12-05)

Task: friction round 46's agent A (measure's answers and the views that read them: the answer cache as a package
and the worker split per job kind, kept gate windows and `--kept-from`, a measure's cost said up front, first
ultimates by stage kind, and the round's paperwork), branch worktree-agent-aeab81ecc1931718e on 85b8119.

## 1. measure.ts keeps a run's results in a dozen parallel per-slot maps

- **What happened:** a kit-only `--base` run takes the base's results for the logs without the kit. Copying one
  log's results from the base slot into the code's slot meant finding every map `measureTree` fills, keyed by slot
  and then by log: `perHit, hitRows, holdRows, partRowsBy, sharesBy, decisionsBy, detailsBy, threwBy, rollsBy,
  holdsSigBy, readBy, extrasBy`, plus `measured` and `slotSource`. No type lists them. I found them by reading
  measureTree's ~200 lines (scripts/measure.ts), and a map added later won't be copied unless someone remembers this
  loop.
- **Cause:** a slot's answers are spread over module-level `Map<slot, Map<key, …>>` variables, one per describing
  extra, not one record per (slot, log).
- **Suggestion:** a `SlotAnswers` record per log (`{ entry, perHit?, hitRows?, holdRows?, parts?, shares?,
  decisions?, details?, threw?, rolls?, holdsSig?, read?, extras? }`) in one `Map<slot, Map<key, SlotAnswers>>`.
  measureTree writes it whole, the printers read its fields, and the kit-reach fill becomes one `set`.
- **Files:** scripts/measure.ts, tests/measure.test.ts, tests/answer-cache.test.ts.
- **Why it helps:** the next "take these logs from another slot" (a reading variant's unread logs do the same
  today by hand) is one line, and a new describing extra is one field that every copy carries. It's a large
  mechanical move inside measure.ts, so check it with a `measure --at` of two commits (the summary lines the same).

## 2. Nothing checks that a move of the measure worker keeps its answers

- **What happened:** splitting scripts/measure-worker.ts into scripts/measure-jobs/ (one module per job kind) is
  behaviour-preserving only if every job kind answers the same. identity.ts hashes the replay records and the
  compiled data, not the worker's answers (entry, placement, negative, hits, identity, data-parts). I wrote
  scratch/workercmp.ts to run the old worker (from `git show`) and the new one side by side on 6339 and 7b54 for
  every kind: 11 of 11 the same. That took about 20 minutes, mostly getting the old worker to import its own tree.
- **Cause:** the answer cache trusts WORKER_FILES' blob decisions (a change bumps a format or doesn't), but nothing
  compares a refactored worker's answers with the old one's.
- **Suggestion:** `node scripts/identity.ts --base <ref> --worker [ids…]`: run each job kind's answer at both trees'
  workers on a few development logs (default: the verified ones and one several-targets log) and report "the same"
  or the first differing field per kind. It's the check `tests/answer-cache.test.ts`'s WORKER_FILES test asks for
  when it says "decide ANSWER_FORMAT or not".
- **Files:** scripts/identity.ts, scripts/measure-jobs/context.ts, tests/identity.test.ts.
- **Why it helps:** a worker change's "no format bump" becomes a measured claim instead of a reading of the diff.

## 3. A count of hold-outs per kit is a team-composition split the blindness test can't see

- **What happened:** the first version of the kit-only reach ran teamReaches over every fixture, the hold-outs
  included, and printed "70 of 129 logs whose team has one (22 of them hold-outs)". That tells a blind agent how
  many hold-outs field a given operator. tests/holdout-blindness.test.ts passed, because it checks printed ids,
  not counts. I caught it myself, and the reach now measures every hold-out at the code without reading its team
  (kitReachKeys).
- **Cause:** the rule "aggregates only, never split by cast, skill, operator or rule kind" is about a hold-out's
  *change*. A count of hold-outs by operator selection isn't a change, so neither the docs nor the test name it.
- **Suggestion:** one sentence in docs/design/tests.md "What a hold-out output may say": a count of hold-outs
  selected by their team (an operator, a weapon or a gear set) is a per-operator split, and a reach includes every
  hold-out instead. holdout-blindness's NOT_PRINTERS entries for reach functions name it ("every hold-out whatever
  its team").
- **Files:** docs/design/tests.md, tests/holdout-blindness.test.ts.
- **Why it helps:** the next reach rule (an enemy's, a stage's) doesn't print the same kind of count.

## What worked well

- The answer cache made every verification cheap. A measure of df7954d against its parent, kit-reach and
  `--no-kit-reach`, ran in a minute each from kept answers, and the summary lines could be compared line for line.
- `node scripts/edit.ts` batches let me apply ten-block edits to measure.ts exactly, after the context summary too.
- identity.ts `--base` as the first check of the package move: four minutes, and it said "a move".
