# Round 64 friction, agent A: measure, identity and team-ab (2026-12-08)

Task: friction round 64, agent A (branch worktree-agent-aa026cb731f184a7a,
base d91f283). Nine tooling points:
- measure's queue-time pricing of totals-routed variants, and a probe that
  checks a routed variant against its own replay;
- fixtureData's error, `--set` for at-commit and with-lock `--at`, and
  measure.ts's outside importers;
- identity's log-reach short-cut, team-ab's reader seeds, and measure's peer
  wait;
- the bias's fallback share.

All of it was behaviour-preserving: snapshots didn't move and premerge
passed.

## 1. The journal check fails premerge only after a full snapshots:update, and main moved meanwhile

- **What happened:** the brief said "no paperwork (a fresh agent does it)",
  and I read the journal entry as part of that.
  - I committed point 9, ran `npm run snapshots:update` (about 70 min, most
    of it waiting for the lock behind two premerges), and then started
    `node scripts/premerge.ts`.
  - Premerge failed in 0 s: "the branch changes code, kits or examples but
    adds no journal entry".
  - In those 70 minutes main had moved 24 commits, so after the journal
    commit I had to merge main and run snapshots:update again (another
    about 50 min) before premerge.
  - Total cost: about two hours of wall time and one snapshots run that
    never counted.
- **Cause:** a fresh paperwork agent is new since round 64, and
  docs/friction/README.md step 5 names "the journal" among its tasks. The
  branch's own journal entry is still the branch's (premerge.ts
  `missingJournal`).
  - The brief's word "paperwork" covers both, and nothing says which.
  - The journal check runs only inside premerge. `premerge --preflight`
    (round 64, agent B) has the checks that cost nothing, but snapshots:update
    runs none of them before it queues.
- **Suggestion:**
  - (a) In docs/friction/README.md step 5 and in the brief template, say it
    in one line: "each branch still writes its own journal entry; the
    paperwork agent writes the round's".
  - (b) Have snapshots.ts run premerge.ts `preflightProblems` (the journal,
    a dirty tree, main having moved) before it queues. Print each problem as
    a "FIX FIRST" line and stop unless `--no-preflight` is given.
- **Files:** docs/friction/README.md, scripts/snapshots.ts, scripts/premerge.ts (preflightProblems)
- **Why it helps:** a snapshots run before a premerge that can't pass costs
  an hour of the shared lock, for this agent and for everyone queued behind
  it.

## 2. edit.ts's block markers are git's conflict markers

- **What happened:** merging main conflicted in scripts/tried.ts's imports:
  my `./set-constants.ts` against main's `printSubcommandHelp`.
  - I resolved it with an edit.ts block whose old text was the conflict
    region, `<<<<<<< HEAD` … `=======` … `>>>>>>> main`.
  - edit.ts read the region's marker lines as its own block delimiters. It
    replaced only part of the region, said "1 block(s) applied", and left a
    file with two `>>>>>>> main` lines and both imports.
  - I had to write a scratch script to rebuild the import lines.
- **Cause:** scripts/edit.ts uses `<<<<<<<`, `=======` and `>>>>>>>` as
  delimiters, the same seven-character lines git writes into a conflicted
  file. CLAUDE.md forbids sed on TypeScript and heredocs, so edit.ts is the
  natural tool for a conflict, and it is the one tool that can't express one.
- **Suggestion:**
  - (a) edit.ts refuses a block whose old or new text holds a line starting
    with seven `<`, `=` or `>`, and names that block's line in the error.
  - (b) A small resolver, `node scripts/resolve-conflict.ts <file> [--hunk n]
    --take ours|theirs|both|<file>`. It lists the conflict hunks with their
    numbers and replaces one hunk with the chosen side, or with a file's
    text written by the Write tool. It refuses to finish while markers
    remain.
  - Add a test for each.
- **Files:** scripts/edit.ts (parseEdits), a new scripts/resolve-conflict.ts, tests/edit-guard.test.ts
- **Why it helps:** every round ends with a main merge. A conflict then is
  the worst time to get a silently half-applied edit, because the next step
  is a merge commit.

## 3. tests/measure-importers.test.ts reads scripts/ as text but isn't in REGISTRY_CHECKS

- **What happened:** point 5's test scans scripts/ for imports of measure.ts
  and checks each export's "Also imported by" doc line.
  - It is a source-scan test: an import graph never names it, so `vitest
    related`, lint:changed and premerge's reuse key miss it when another
    script starts importing measure.ts.
  - The place to register it is scripts/lint-changed.ts REGISTRY_CHECKS,
    which was agent B's file this round, so I left it unregistered. Only its
    literal "scripts" folder name keys it in premerge.
  - tests/test-inputs.test.ts's `unregisteredScan` check didn't flag it: it
    requires registration only for a test that scans a packages/ folder
    (`SCAN_PACKAGES_FOLDER`).
- **Cause:** registration is a list in one central file, and the guard on it
  covers packages/ only. A scanner of scripts/ is neither required nor easy
  to add when another agent owns that file.
- **Suggestion:**
  - (a) Register tests/measure-importers.test.ts (files `scripts/**/*.ts`,
    `scan: true`).
  - (b) Extend `unregisteredScan` to tests that read a scripts/ folder, so
    the next one fails tests/test-inputs.test.ts.
  - (c) Let a test register itself with a header line, `// scans: scripts/`.
    registryChecks would merge these with REGISTRY_CHECKS, so a new scanner
    needs no edit of lint-changed.ts.
- **Files:** scripts/lint-changed.ts (REGISTRY_CHECKS, registryChecks), scripts/test-inputs.ts (unregisteredScan, SCAN_PACKAGES_FOLDER), tests/test-inputs.test.ts, tests/measure-importers.test.ts
- **Why it helps:** a scanner that isn't run when its inputs change only
  fails at the next full suite, often in another agent's premerge.

## 4. measure's queue-time routing duplicates the run's routing

- **What happened:** for point 1 the queue-time minutes had to know which
  variants the run would route to the totals job.
  - The run decides that from built variant trees (measure-totals.ts
    `totalsOnly`, which reads files from an at-commit copy). At queue time
    no copy exists.
  - I wrote `totalsOnlyOf` (the decision over file texts),
    `diffSections`/`applyFileHunks` (a variant's text from its patch), and
    `variantRoutes` in measure.ts. variantRoutes mirrors the run's other
    reasons: readings differ, `--no-totals-job`, `--live`, or patches that
    overlap.
  - Mirroring that list by reading the run's branch took most of the point.
    The two lists can drift: a new reason added to the run but not to
    variantRoutes would price wrongly, without failing anything.
- **Cause:** the routing decision is spread inline through the run path
  instead of living in one function that both callers use.
- **Suggestion:** have the run take its routes from `variantRoutes` too,
  passing the built trees as the `show` reader. Then a test that runs both on
  one argv (as tests/measure.test.ts's variantRoutes cases do with a fake
  verdict) pins them together.
- **Files:** scripts/measure.ts (variantRoutes, the variant run's routing), scripts/measure-totals.ts (totalsOnly, totalsOnlyOf), tests/measure.test.ts
- **Why it helps:** one routing rule, which the pricing, the run and
  totals-route.ts all read.

## 5. Lock tickets carry only a command string

- **What happened:** for point 8, finding a peer ticket that computes the
  same answers meant parsing each ticket's `command` words back into a
  commit, a base and readings (`ticketAnswers`).
  - It has to exclude `--logs`, `--patch`, `--set` and variant runs by
    pattern.
  - A measure queued under an alias, or with an option it doesn't know,
    simply never matches.
- **Cause:** testlock.ts `Ticket` has `kind`, `worktree` and `command`, but
  nothing structured about what a job computes.
- **Suggestion:** add an optional `answers` field to Ticket
  (`{code, base?, assume, whole: boolean}`), written by measure when it takes
  its ticket. coveringPeers would read that field and fall back to the
  command words only for older tickets.
- **Files:** scripts/testlock.ts (Ticket, holdLock), scripts/measure.ts (ticketAnswers, coveringPeers)
- **Why it helps:** the peer wait becomes exact. The same field would let
  `with-lock --status` say "redundant with …" for measures, not just for
  premerges.

## 6. split-module left a type declared in both files

- **What happened:** `node scripts/split-module.ts scripts/measure.ts --to
  scripts/set-constants.ts=…` moved the set helpers. It left a duplicate
  `type DecisionCounts` in measure.ts and a stray copy in set-constants.ts,
  and the next typecheck failed on both. The fix was small, but it cost one
  round of typecheck plus hand edits on a move the tool calls safe.
- **Cause:** a type alias the moved code reads, and that the original file
  keeps using, was copied into the new file. The original's copy was also
  not deduplicated against an existing declaration.
- **Suggestion:** split-module typechecks the two files it wrote, plus their
  importers, before it reports success. It also handles a type both sides
  read as `--copy` does (copied, never declared twice in one file), or
  refuses the split and names the type.
- **Files:** scripts/split-module.ts, tests/split-module.test.ts
- **Why it helps:** a move stays one command, and `identity --base HEAD` is
  the only check it needs.

## 7. A Monitor watch ends at 30 min, but lock waits are longer

- **What happened:** each snapshots:update waited 30–50 min for the lock, so
  the `until grep -q '^EFSIM-DONE …'` Monitor CLAUDE.md suggests expired
  three times and had to be re-armed each time. A background Bash until-loop
  with the 2 h limit gives a single notice and needs no re-arming.
- **Cause:** CLAUDE.md "Long runs" names Monitor as the way to wait, and
  Monitor is capped at 30 min.
- **Suggestion:** in CLAUDE.md "Long runs" (a for-the-lead block), say:
  "wait on a locked job with a background Bash `until grep -q
  '^EFSIM-DONE <job> ' <log>; do sleep 30; done` (2 h limit), not Monitor:
  its 30 min cap is shorter than the lock's waits."
- **Files:** CLAUDE.md (Long runs), docs/for-the-lead/
- **Why it helps:** fewer turns spent re-arming during the longest waits of
  a round.

## What worked well

- The answer cache together with the lead's base measure: a measure of my
  own code never replayed the base.
- `node scripts/tried.ts` and `scripts/set-constants.ts`'s single `--set`
  implementation made at-commit and with-lock `--set` a thin layer.
- test-inputs.ts `logReach(treeAt(a), treeAt(b))` was exactly the primitive
  identity's short-cut needed.
- holdout-blindness's PRINTERS/NOT_PRINTERS list made each new export state
  whether it prints logs.
- `node scripts/edit.ts --dry-run` on the for-the-lead file confirmed the
  blocks still applied after the merge.

## Outcome (round 66)

- 1 (The journal check fails premerge only after a full snapshots:update, and main moved meanwhile): done (fea4598) but part (a), the friction README's line on the branch's own journal entry (carried: 2026-12-08-backlog-after-round-66.md point 3): agent B: snapshots:update runs premerge's preflight before it queues, each problem a "FIX FIRST" line, `--no-preflight` to run anyway
- 2 (edit.ts's block markers are git's conflict markers): done (fb7275c): agent B: edit.ts takes `@@` markers beside git's; resolve-conflict.ts wasn't built, the `@@` markers cover it
- 3 (tests/measure-importers.test.ts reads scripts/ as text but isn't in REGISTRY_CHECKS): done (346d39f) but option (c), a test registering itself by a header line (carried: 2026-12-08-backlog-after-round-66.md point 4): agent B: measure-importers registered over scripts/, and unregisteredScan flags a scripts/ scanner as it did a packages/ one
- 4 (measure's queue-time routing duplicates the run's routing): done (f3970dd): agent B: measure.ts variantRoute, one routing list for the queue's estimate and the run
- 5 (Lock tickets carry only a command string): done (b4b09b9, 573340c): agent A: a ticket carries what its job computes (Ticket.answers), and measure's peer wait reads them
- 6 (split-module left a type declared in both files): done (11801f6): agent E: split-module keeps a statement among the imports out of the import block
- 7 (A Monitor watch ends at 30 min, but lock waits are longer): done (a2a4270): agent A: `runstate.ts wait`, called again on exit 75
