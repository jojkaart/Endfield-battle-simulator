## 2026-12-07: Round 56 agent C: CLI tools and the paperwork

Goal: friction round 56, agent C's ten points (base ab276f8): the CLI tools, measure's shut-press list, a kit-test
helper, docs and test messages; then the round's paperwork after A's and B's merges. No number was to move.

Done, a commit each (the round summary, docs/friction-done/2026-12-06-round-56.md, lists the hashes):

- `efsim repair --reorder` (packages/cli/src/gear.ts reorderRotation). At the first failing step it tries a drop, a
  later start, a later step before it, and the step before an earlier one. Each try is scored from a shared prefix
  state, and the best is taken while it beats the total. ink-melt-zero gives 2,767,571, against plain repair's
  1,869,469 and the hand repair's 2,766,448; antal-focus 722,808 against 618,160. `repair --priority [--write]`
  plays every comboPriority order.
- team-ab's teams are every examples/ team with a rules file (four), and a `--team` that leaves out a changed kit's
  team says so.
- tests/helpers/rotation.ts playRotation names the step that can't start and the readings it plays under. Five kit
  tests use it.
- tried.ts: the help says `--commits HEAD..<x>`; `new --kit-edit`. kit-edit.ts takes `[*]` and `[?f=v]` paths.
- gear `--keep` takes names; `--also none` works and a missing file is refused.
- measure lists the development combo presses whose window turned. It reads the kept gates records; the key is
  measure.ts's own, so gatesview.ts was untouched. Under the round-55 Typhoeus diff: 00ae 75.23 and 94.23 s, fc63
  99.03 s turned shut.
- docs/design/assumptions.md ends with `# Kit assumptions`, where assumptionNotes now stops.
- fixture-data's scan accepts a hand-off to a function that starts with fixtureData, and its message names the
  accepted forms.
- A friction README line. `assumptions --readers` marks a simulation-only reading (B's carry).

Decisions:

- The reorder tries no variants by default and has no cap on repairs. Variants gave worse totals, and a cap of 8 lost
  ink-melt's best move. Typhoeus took 230 s before the shared context and prefix states; it is still the slowest.

Paperwork: six reports and round 54's backlog are in docs/friction-done/ with their outcomes. The new backlog is
docs/friction/2026-12-06-backlog-after-round-56.md: points 1–2 carried whole, point 3 is smoke's part of the
round-55-typhoeus-team point 3, and the accuracy list gains the first-target landing phases. The roadmap's friction
line is updated. The three round-56 reports stay open for the next round.

Final checks after main's merge (b7f2a71, A's and B's branches): snapshots:update said every group unchanged and "No
log's verdicts moved", and left the snapshots and docs/accuracy.md byte-identical; premerge passed ("ready to merge
into main").

Problems: landing-value-readers flagged the reorder's `.exact` sum two commits late. I had run only repair.test.ts
for that commit; lint:changed would have caught it. The context ran out once before the paperwork. Both are in
docs/friction/2026-12-06-round-56-cli-paperwork.md.
