## 2026-12-06: Round 54 agent A: tools and the paperwork

Goal: agent A's points of friction round 54 (tools and the paperwork), beside agent B (views and records), on
56740d8. Only changes that preserve behaviour.

Done, one commit each:
- measure: folderRecords decides a folder's code record as a pure function; summary.txt is written before it, a
  failing record write is one line, and the in-lock catch prints the error's first frames (ea8e892). The EISDIR in
  codeKey itself was round 53's f2e6e7a; these were its leftovers (round-53-laevatain point 2, round-53-stage point
  2, round-53-combo-windows point 2, round-52-tools point 3).
- `measure --with-team-ab-variant <id>=<r>` runs team-ab --variant in the measure's one ticket (2a0f697).
- measure's "Hidden holds placed again" counts the dropped bounds inside a Stagger (HoldsSig.stills, 8b736f4). A
  describing worker field: the blob updated, no format bump. identity `--worker` then said "entry: DIFFER" for the
  new field alone; it now says such a field apart (97163bc).
- team-ab `--identity-only`, and the rules header's `; assuming …` suffix stripped before comparing: that suffix was
  the whole of round 53's "differs" for a team the reading couldn't touch (39685d3).
- lint:changed typechecks the changed files and their direct importers (4667916); `smoke --examples` plays every
  example outside the lock, and lint:changed runs it for a kit change (9b2ff27).
- The bash guard lets a grep or rg of source files name the hold-out folder in its pattern (ada0ebe).
- The kit assumptions' index in docs/design/assumptions.md's head, held to the kits by a test (681bc32). Not an end
  section: assumptionNotes holds every `## ` heading to an engine id (my report's point 1).
- tests/helpers/fixtures.ts devFixture, adopted in 30 test files (b93cf80); the census's unfetched globs (7fc832d);
  `friction.ts size --split … --paperwork` (d23da99).

Carried: the round-53-stage point 1 (a totals-only variant) after reading the worker: a worker loads a tree by path,
so a job could replay at the plain tree and total at the variant's, but the safety check, a job kind, two module
instances' types and measure's routing are a round (the new backlog's point 2). The round-53-laevatain points 1 and
3 move the replay: the accuracy list.

Paperwork: the new backlog docs/friction/2026-12-06-backlog-after-round-54.md (two points), the outcomes, the reports
in docs/friction-done/ with docs/friction-done/2026-12-06-round-54.md, the roadmap's friction line.

Checks: every touched test file; identity `--worker` at 56740d8 the same but for the new field. Under load 8–10,
tests/several-targets.test.ts and tests/replay-only.test.ts timed out at 60 s twice and passed with a 300 s timeout
(my report's point 2). The final snapshots:update and premerge: see the round's hand-back.

Problems: docs/friction/2026-12-06-round-54-tools.md.
