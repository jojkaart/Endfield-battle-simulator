## 2026-12-03: Improvement round 34

**Goal:** the four open friction reports (round 33's own, the round-36 refresh, error-kinds and stage reports) and
round 33's backlog, on main at 9f02f5c; no verdict to move.

**Done** (docs/friction-done/2026-12-03-round-34.md has every point's outcome and the commits):

- One value assembled once: the fight-wide modifiers (engine stage.ts `fightModifiers`, read by createContext and
  by checkLog's listing readings through enginecheck.ts `unlistedModifiers`), a game file node's type in both
  `$type` shapes (@efsim/data `nodeType` / `isNodeType`), a skill's jump paths (engine paths.ts `skillPaths`, read
  by pathElapsed and castsFromKillingStatuses).
- A constant measured without editing the tree: `measure --only-decided <KIND[:detail]>` (the variant only on the
  logs whose plain run has those decisions) and `tried.ts new|run --set`.
- The log refresh: stagereads.ts (each stage param's reader; `gamedata enemy`'s NOT READ, `gamedata stages
  --census`, screen's "stage rules" check), the bare hex battle id in candidates and screen, fit-build's weapon
  level bounded by WeaponBreakThroughTemplateTable (`weaponLevelBounds`), `scripts/fixture-fields.ts`,
  `scripts/first-checks.ts`, snapshots.ts's every-log test detection, setup-worktree's base line.
- `efsim examples --against <enemy>` and `zmdlogs replay <fixture…|--all> --sp --summary`.

**Decisions:** the lead's note kept bash-guard as it is and changed the printers instead (an id the next command
takes no longer trips the raw-cache pattern). `--pairs` (buildChanges) is left unbounded and carried: it builds its
own change list, and bounding it means the skill level changes move the bound too. skillGraph.ts keeps its own type
matcher (a view that falls back to the whole string). skillPaths reads playedSpans, which also stops a path at the
skill's ends, where castassembly's enumeration didn't: identity says no log moved.

**Found:** the census's one unread stage param over the development logs is Tower 19's `shieldstack` 3 (489c, 9847,
9c0b, db87): on the backlog's accuracy list. The error-kinds report point 5 was already so (lint:changed runs
tests/fixture-data.test.ts since round 28).

**Checks:** identity (0 of 100 development logs and 0 of 29 hold-outs differ, compiled data the same) and team-ab
against 9f02f5c the same; smoke passed; snapshots:update: no verdict moved, docs/accuracy.md unchanged. The new
`replay --all --sp --summary`: 22 casts short in 12 of 100 fights, 374.9 SP.
