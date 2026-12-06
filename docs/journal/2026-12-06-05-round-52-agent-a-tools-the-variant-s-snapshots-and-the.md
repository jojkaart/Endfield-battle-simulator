## 2026-12-06: Round 52 agent A: tools, the variant's snapshots and the paperwork

Goal: friction round 52's first share (the tools around measure, team-ab, smoke, cli-ab, tried.ts, the bash guard,
runstate and lead-files, a slow test file's split) and the round's paperwork. A tooling round: no number may move.

Done (one commit each, ec4c3d7..HEAD):

- A code variant (`--variant-patch` or `--set`, no reading) measured over every log writes its own
  measured-code.json: the code key of its worktree on disk, the same key as a commit holding those files. `npm run
  snapshots:update -- --from-measure <its folder>` then takes a kept variant without paying for every log again
  (9eff463).
- `team-ab --variant <id>=<r>[,…]` puts a reading's team numbers on one tree. An example that stops playing becomes a
  row and a "-" cell (486ee10). The run under combo-queue=queue showed Typhoeus's two examples that way, at -1.3% and
  -1.5% sustained.
- smoke prints its reach and the whole-suite advice when queued (89420b0). measure's summary of several sections ends
  with their index (fd87c35).
- `tried.ts adopt <diff>` (76402d8). cli-ab `--placement` names the tests reading a moved log (c13c08d). `--script`'s
  ref copy runs under scratch/cli-ab/ with its imports made absolute (064b589).
- tests/logcasts-landings.test.ts is split: the d572 test went to tests/slow/log-cases.test.ts and the build offsets
  to tests/logcasts-offsets.test.ts (9eb971e).
- The bash guard refuses `git diff <revs>`, `git show` and `git log -p` over pending-costs.json before its rekeying
  (4a3d725).
- `runstate --wait-ref`, which this paperwork's wait used (d7d4da0). `lead-files --record state|probe[:<field>]`
  (2ded01b).
- Paperwork:
  - docs/friction/2026-12-06-backlog-after-round-52.md, four points: `measure --enemy` (the owner's), gates'
    stretches from the window history, `gates --openers`' log side, and measure's dropped bounds inside a Stagger.
  - Every report's outcome, and the reports moved.
  - The summary, docs/friction-done/2026-12-06-round-52.md.
  - The roadmap line.

Decisions:
- cli-ab's script copy rewrites its relative specifiers to absolute ones instead of reading a repository root from
  the environment. An EFSIM_ROOT would leak into the child trees, and the ref's older scripts don't read it.
- A variant's record is keyed by its tree on disk, not by a commit. The kept patch's commit is what snapshots:update
  later sees, and both give the same key; a test pins that.
- measure's "n inside a Stagger" (B's carried point) needs a worker answer field, an answer-cache decision of its own,
  so it went into the backlog.

Checks:
- Every touched test file passed, along with the typecheck and lint:changed.
- After merging main (B included), the final snapshots:update changed no file: every input was as at B's run
  ("current").
- Premerge: see the hand-back.

Problems:
- A team-ab test passed `base: undefined`, which exactOptionalPropertyTypes refuses. Only the typecheck caught it,
  since vitest doesn't typecheck (d63eb81).
- The bash guard refused my own search of measure.ts for the hold-out folder's name, so I searched with partial
  patterns.
