# Round 68 C: measure, the lock and kept records (2026-12-09)

Task: friction round 68, agent C. Ten points (11 weighted) on measure.ts and its worker jobs, the answer cache and
kept records, the test lock (testlock.ts, with-lock.ts, viewlock.ts) and bench. Branch
`worktree-agent-ab6e2e8873c63a3b1`, base 72f4768, merged into main.

Most points stood alone in my own files. These six points are the friction I hit, most costly first. The last is
work left over from this round.

## 1. A new measure job kind touches eight places, and only two tests notice a missing one

- **What happened:** the `unaided` job kind (the round-67-teammates report point 3) took edits in eight places:
  - scripts/measure-jobs/context.ts: `JOB_KINDS`, the `MeasureJob` fields (`holds`, `strict`) and the
    `MeasureAnswer` union;
  - scripts/measure-worker.ts: the dispatch on `job.what`;
  - packages/logs/src/answercache.ts: `JOB_FORMATS`;
  - scripts/measure-format.ts: `WORKER_FILES`, with its blobs (`node scripts/answer-cache.ts --worker-blob --write`);
  - scripts/identity.ts: `workerChecks`, an entry so that `--worker` runs the kind;
  - tests/identity.test.ts: its expected label list;
  - packages/logs/src/measuredrecords.ts: the view's job builder (`unaidedJobOf`), which has to build the same job
    key as the worker for a view's lookup to find a kept answer.

  Only the answer-cache test (stale blobs) and the identity test (the label list) failed. Each failure cost a test
  run to learn about the next place. Nothing would have caught a missing `identity --worker` entry or a view's job
  builder whose key disagreed with the worker's.
- **Cause:** a job kind has no single declaration. Its name, fields, answer type, format number, worker module,
  identity check and view-side key are spread over three packages' registries, tied together only by convention.
- **Suggestion:** have each `scripts/measure-jobs/<kind>.ts` export one descriptor, e.g. `{ kind, format, fields,
  answer, identity?: { label, jobs } }`. Then:
  - context.ts builds `JOB_KINDS` and the answer union from the descriptors;
  - measure-worker.ts dispatches through a table;
  - answercache.ts's `JOB_FORMATS` and measure-format.ts's `WORKER_FILES` are checked against the descriptors by a
    test, or derived from them;
  - identity.ts reads `identity` from each descriptor, and tests/identity.test.ts compares against the descriptors
    rather than a hand list;
  - a test builds each kind's job with the view's builder (measuredrecords.ts) and with the worker's, and asserts the
    same answer-cache key.
- **Files:** scripts/measure-jobs/context.ts, scripts/measure-jobs/*.ts, scripts/measure-worker.ts,
  packages/logs/src/answercache.ts, scripts/measure-format.ts, scripts/identity.ts, tests/identity.test.ts,
  packages/logs/src/measuredrecords.ts, tests/answer-cache.test.ts
- **Weight:** 2
- **Why it helps:** the next job kind (a kept record of another view, a probe's run) becomes one module plus one
  line. A kind whose kept answers a view can't find fails a test instead of silently replaying. The risk is
  answer-format churn: the descriptors must keep today's job keys, so `node scripts/identity.ts --base <ref>
  --worker` should answer "same".

## 2. testlock.ts still re-exports the queue model moved to lockqueue.ts: 34 names, 10 importers to repoint

- **What happened:** for the round-66-lock report point 4, I moved testlock.ts's queue model into
  scripts/lockqueue.ts with `node scripts/split-module.ts … --reexport`. That way no file of agents A, B, D or E
  changed in the middle of the round, premerge.ts in particular. testlock.ts now ends with two re-export lines, an
  `export { … } from "./lockqueue.ts"` and an `export type { LockKind, Ticket, TicketAnswers, Past } from
  "./lockqueue.ts"`, for 34 names (the other 15 moved names had no importer outside testlock.ts). The CLAUDE.md
  block the lead applied names lockqueue.ts as the queue's home, but the cleanup is undone.
- **Importers reading moved names through testlock.ts,** found by a scratch scan of each importer's `import { … }
  from "…testlock.ts"` against the re-export lines:
  - scripts/bench.ts: commandMs, Past;
  - scripts/measure.ts: commandMs, measuredCommits, recordedMs, Past, Ticket, TicketAnswers;
  - scripts/premerge.ts: recordedMs, Past;
  - scripts/smoke.ts: recordedMs;
  - scripts/team-ab.ts: recordedMs;
  - scripts/with-lock.ts: jobLabel, LOCK_KINDS, singleLane, LockKind;
  - tests/bench.test.ts: commandMs, expectedMs, shellLabel;
  - tests/measure.test.ts: Ticket;
  - tests/testlock-hold.test.ts: expectedMs, Past;
  - tests/testlock.test.ts: 26 names, the whole queue model's tests.
- **Cause:** split-module.ts has a `--reexport` mode for a split beside other agents' files, but no follow-up mode
  that drops the re-export once they have merged. The importers have to be repointed by hand.
- **Suggestion:**
  - Now: repoint those ten files' imports of the listed names to `./lockqueue.ts` (`../scripts/lockqueue.ts` in
    tests), then delete testlock.ts's two re-export lines. tests/testlock.test.ts's queue-model tests could move to a
    tests/lockqueue.test.ts with `node scripts/split-tests.ts`. `npx vitest related --run scripts/lockqueue.ts
    scripts/testlock.ts` covers them.
  - Generally: add `node scripts/split-module.ts --drop-reexport <original.ts>`. It would rewrite each importer's
    specifiers for the re-exported names (the same rewriteImporter the plain split uses), delete the re-export lines,
    and refuse while any of those importers is changed on another live worktree's branch (`runstate.ts --touching`
    knows).
- **Files:** scripts/testlock.ts, scripts/lockqueue.ts, scripts/bench.ts, scripts/measure.ts, scripts/premerge.ts,
  scripts/smoke.ts, scripts/team-ab.ts, scripts/with-lock.ts, tests/bench.test.ts, tests/measure.test.ts,
  tests/testlock-hold.test.ts, tests/testlock.test.ts, scripts/split-module.ts, tests/split-module.test.ts
- **Why it helps:** one home for each lock name. A future reader of testlock.ts won't find 34 names that only pass
  through it, and the `--reexport` step of a split becomes a two-step move rather than a debt.

## 3. split-module.ts reads a local variable as a reference to the module's own declaration of that name

- **What happened:** the first `node scripts/split-module.ts scripts/testlock.ts --to scripts/lockqueue.ts=… --dry-run`
  refused the split as a cycle: lockqueue.ts would import `main` from testlock.ts. `jobLabel` (moving) had a local
  `const main = …` of its own, and testlock.ts has a top-level `function main` (staying). The tool took the local
  for a reference to the top-level function. I renamed the local to `cli`, committed that alone (c06f845, because the
  tool refuses a tree that differs from HEAD), and then the split went through. It cost about three tries and a
  commit that exists only to work around the tool.
- **Cause:** splitPlan's reference walk (scripts/split-module.ts, the `visit` inside the `refs` loop) counts every
  identifier whose text names a top-level declaration, skipping only property names. It doesn't resolve scopes, so
  any parameter, local variable or inner function that shadows a top-level name counts as a reference. Common names
  (`main`, `out`, `data`, `key`) make this likely in big modules.
- **Suggestion:** resolve each identifier through a TypeScript checker. Make a `ts.createProgram` over the source
  file alone (noResolve is enough), and count `n` only when `checker.getSymbolAtLocation(n)` is the top-level
  declaration's symbol. A cheaper fallback is a scope walk that skips identifiers bound by an enclosing parameter,
  variable or function declaration inside the statement. Add a test to tests/split-module.test.ts: a moved function
  with a local `main` beside a staying top-level `main` plans no import.
- **Files:** scripts/split-module.ts (splitPlan), tests/split-module.test.ts
- **Why it helps:** a split no longer needs a rename commit first, and the cycle refusal names only real cycles. The
  cost is a checker per split, a second or so on a 1,200-line module.

## 4. measure.ts main still decides each variant's reach inline

- **What happened:** for the round-66-tests-reach report point 1, I moved main's selection (`selectKeys`) and its
  variant routing (`routeVariants`) into tested functions. The holdout-blindness and measure tests now call them
  instead of matching main's source text. Inside the variants loop, though, main still decides each variant's logs
  inline in about 70 lines:
  - the kit reach of a kit-only `--variant-patch`;
  - the reading reach of a variant of readings alone;
  - `--only-decided`.

  Each is interleaved with `await plainOnce()` and reads of the plain run's fields. I left them, because pulling them
  out meant a larger change than the point's weight. A test of when a variant is measured on every log still has to
  run a measure.
- **Cause:** the decision (which logs) and the effect (run the plain tree first, read its answers) live in the same
  loop body.
- **Suggestion:** add a `variantReach(v, { order, assume, plain: { read, decisions, details, extras }, kitReach,
  isHoldout, readFixture })` that returns `{ which, line }`. It is pure, given the plain run's fields, so main calls
  `plainOnce()` first only where the variant needs it (the same three conditions). Test it in measure.test.ts with
  fake plain fields: a reading never read, a kit patch with hold-outs (each taken unread), `ORDER:` with an older
  answer.
- **Files:** scripts/measure.ts (main's variants loop), tests/measure.test.ts, tests/holdout-blindness.test.ts
  (NOT_PRINTERS)
- **Why it helps:** it finishes the point's aim, every selection rule measure applies tested by a call. It also keeps
  the hold-out rule for kit reach checked by a function call instead of the regex over kitReachKeys's source that
  holdout-blindness still uses.

## 5. lead-files.ts `--record ticket` names testlock.ts as the Ticket's file after its move

- **What happened:** after merging main, `node scripts/lead-files.ts --record ticket` (agent E's new record of this
  round) printed "a field of the test lock's Ticket (scripts/testlock.ts)". Its own lines below it correctly find
  the record in scripts/lockqueue.ts, the file my split moved it to in the same round. The header and the file header
  comment (lead-files.ts line 58, "testlock.ts Ticket") are fixed text, so a brief pasting the header would send an
  agent to the wrong file.
- **Cause:** the record's `about` text names a file by hand, while its file lists are found by a search. Nothing
  checks one against the other, and two agents changed the two sides in one round.
- **Suggestion:** build the header from where the search finds the declaration (`the test lock's Ticket (${file})`).
  Or add a test in tests/lead-files.test.ts that each record's `about` names the file its declaration search
  returns.
- **Files:** scripts/lead-files.ts (the `ticket` record's `about`, its header comment), tests/lead-files.test.ts
- **Why it helps:** a brief made from `--record` names the record's real file, after any later move too.

## 6. The kept-records views still pass `quiet: true` where `rest` now says what happens to the logs left

- **What happened:** for the backlog-after-round-66 point 5, I gave keptLine a `rest` option, "replayed" (the
  default) or "left out". A view reading another commit's records can then print the same line as the others: "n of
  m logs kept at <ref>; the rest left out". Three views still pass `quiet: true` and print no kept line, or one of
  their own:
  - packages/cli/src/commands/zmdlogs/totals.ts (its `matched` records, line 96);
  - packages/cli/src/commands/zmdlogs/gates.ts (`gateWindows`, line 75);
  - packages/cli/src/commands/zmdlogs/unaided.ts (`bias`, line 136).

  I didn't switch them, because totals.ts and gates.ts weren't in my file list. An agent reading `totals --all --by
  event --kept-from <ref>` can't tell how many logs the commit kept records for.
- **Cause:** `rest` came after these views. Each had solved "don't claim a replay" with `quiet` instead.
- **Suggestion:** replace `quiet: true` with `rest: "left out"` in the three views (unaided.ts's bias column already
  prints its own count line, so drop that line there), then check each view's `--kept-from` output on a commit
  `npm run measure -- --at <ref>` kept.
- **Files:** packages/cli/src/commands/zmdlogs/totals.ts, packages/cli/src/commands/zmdlogs/gates.ts,
  packages/cli/src/commands/zmdlogs/unaided.ts, packages/cli/src/measured.ts
- **Why it helps:** every kept-records view says, in one shared form, how many logs its numbers rest on.

## What worked well

- After the container restart, `node scripts/runstate.ts --where` named the killed base measure, its code and its
  `--rerun` line in one call. Rerun, it read all 129 plain entries from the answer cache and paid only for the
  unaided runs.
- `node scripts/identity.ts --base <ref>` gave the tooling round's "nothing moved" in about 4 minutes, and
  `split-module --reexport` let a 49-name move land without touching another agent's file.
- `node scripts/runstate.ts wait <file> <job> --limit 9.5` made the sub-agent's foreground waits on snapshots and
  premerge (in the queue behind three other worktrees) painless.

## Outcome (round 70)

- 1 (A new measure job kind touches eight places, and only two tests notice a missing one): done (7a7afa91, be0e2ff4): agent C: a job kind is one scripts/measure-jobs/context.ts JOB_KIND_SPECS entry; the worker's dispatch, identity's `--worker` checks (workerChecks) and the view builders read it, and tests/answer-cache.test.ts names each missing piece.
- 2 (testlock.ts still re-exports the queue model moved to lockqueue.ts: 34 names, 10 importers to repoint): done (31d1a93c, a72cb3fa): agent D: testlock.ts re-exports none of lockqueue.ts; its importers, measure.ts among them, import the queue's names from lockqueue.ts.
- 3 (split-module.ts reads a local variable as a reference to the module's own declaration of that name): done (fe17ed44): agent E: a local of a top-level name's name is no reference to it.
- 4 (measure.ts main still decides each variant's reach inline): done (d0a73022): agent C: measure.ts variantReach / variantNeedsPlain, tested by a call (tests/measure-reach.test.ts).
- 5 (lead-files.ts `--record ticket` names testlock.ts as the Ticket's file after its move): done (13134b5e): agent F: the ticket header comes from the Ticket's declaration, and `--record type:<Name>` names a sub-record's declaration, holders and copies.
- 6 (The kept-records views still pass `quiet: true` where `rest` now says what happens to the logs left): done (fc275369, 78df75dc): agent C: `zmdlogs totals --by event` and `zmdlogs unaided` say their kept count in keptLine's words; `gates` keeps `quiet` for its second record of the same answers.
