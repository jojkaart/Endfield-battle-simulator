## 2026-12-07: Round 60 agent A: measure's kept records

**Goal:** friction improvement round 60, agent A (base b4e3b2b): what measure keeps and what the views read back
without a replay, and the totals-only measure's seam (the backlog-after-round-58 point 2; the round-58-records-views
report points 1–2; the round-59-combo-windows report points 1, 7, 8; the round-59-cooldowns report points 2–3).

**Done:**

- measure's section headings name a variant's after side ("→ variant 1 (…)"), not "measured" (a48c9ba).
- A view at a tree whose code kept no records names the newest commit among HEAD and its 29 ancestors whose code
  did (measuredrecords.ts keptElsewhere; keptMissingLine says it before the lock's queue), and `--all` says it leaves
  out the several-targets logs (fd699ba).
- `zmdlogs decisions` reads measure's kept decision lines (a new view record, `decisions`; `--kept-from`, `--fresh`);
  checked equal to a fresh replay's lines on 3f78, 79cc, 4bfc, 40d9 and 1d91; `--all --kind COOLDOWN` gives round
  59's 31 in seconds (feebb4a).
- The gate rows' older icons carry their class (PressIcons.why: `pressed`, `slow-down`, `cooldown`, `other`);
  measure's Time gates line sums them per group ("older icon up") and lists the development classes by operator
  that moved; combo-order.ts reads the kept rows (`--fresh` replays). At 18b8eb0 over the 100 development logs: 240
  presses with an older icon up, 37 of them only behind windows a press already ran in (combo-order's replay counts
  those as no icon), 73 inside one slow-down, 73 opened inside the cooldown, 57 other (6a48d29). combo-order
  `--fresh` (its own replay) at the same code: 230 (80, 85, 65): the two agree press for press on 79cc, 4bfc and
  1d91 but not over every log (the engine's icon queue reads an operator's own-skill windows by their own skill,
  the probe by every combo of the operator: Rossi's 9 "opened inside its cooldown" are the probe's alone).
- docs/design/tests.md "The time-gate counters": the six counters side by side (0b7c546).
- snapshotentry.ts entryOfCheck (825a5af) and scripts/probes/totals/cross-tree-entry.ts (8107d27): a variant
  tree's entryOfCheck on this tree's check gives the variant's own entry (LEAVING_EDGE_MS ×4 on 3aa6, 9c6e, e82d,
  40d9), 0.01–1.0 s against 0.3–18 s.

**Decisions:** the decision lines are a describing record (no JOB_FORMATS bump: an answer kept without it reads as
missing). The `pressed` class keeps the engine's icon queue (GateRow.icons) and combo-order's count reconcilable
instead of changing either. The totals-only worker job, its safety check and measure's routing are carried (a
round's work); the variant tree needs its own GameData (its fixtureData refuses another module instance's).

**Checks:** identity against b4e3b2b the same (every replay record, the data); measure against b4e3b2b: no log's
verdicts moved; snapshots:update unchanged.
