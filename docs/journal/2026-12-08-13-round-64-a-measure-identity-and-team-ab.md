## 2026-12-08: Round 64 A: measure, identity and team-ab

Goal: friction round 64's agent A, nine points on measure, identity, team-ab
and the bias tools. Behaviour-preserving: snapshots:update left the scoreboard
unchanged, and no log's verdicts moved.

Done:
- measure prices a totals-routed variant as part of one shared replay at
  queue time (variantRoutes mirrors the run's routing from text,
  measure-totals.ts totalsOnlyOf and applyFileHunks; a variant it can't decide
  is priced as a full replay). scripts/probes/totals/totals-route.ts checks a
  routed variant's totals answers against its own replay. END_MS=3000 and
  LEAVING_EDGE_MS=2000 on 3aa6, 9c6e and e82d came out the same.
- measure waits for a live ticket measuring the same commit and readings
  (coveringPeers; `--no-wait-peer`; PEER_WAIT_MAX_MS 90 min).
- identity runs log-reach first: only the compiled data, outside the lock,
  when the pending logs' check reads nothing changed, and "same" when no data
  input changed either. `--full` keeps the old run.
- team-ab runs the smallest team's seeds when team-ab.ts or the rules
  command's files differ from the base (READER_FILES).
- `--set <file>:<CONST>=<value>` for at-commit.ts and with-lock --at. The set
  helpers moved out of measure.ts into scripts/set-constants.ts.
- fixtureData's error names another module instance's GameData as a cause.
  tests/measure-importers.test.ts requires an "Also imported by" line on each
  measure.ts export that another script imports.
- OperatorBias.fallback gives, per kind, the share of |counted − logged| that
  "fallback" parts carry. operator-bias.ts prints it, and mismatch-causes.ts
  takes `--class mismatch,fallback`. Camille now: 5 fallback hits, 2 of them
  passed by her own Bloodfount at −4.00%.

Decisions: peer-wait matching reads tickets' command words. A subset or
patched ticket never counts as covering. identity's `--worker` and
`--kit-readings` always run in full. CLAUDE.md lines are proposed in
docs/for-the-lead/round-64-a.md.

Problems: tests/measure-importers.test.ts isn't in lint-changed.ts's
REGISTRY_CHECKS (another agent's file this round); carried.
