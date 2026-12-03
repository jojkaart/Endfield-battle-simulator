# Round 34: a hit-stop holding its hitter's clock (2026-12-02)

Task: model a kit's own hit-stop once (a TimeDilationAction on the hitter and its target), replace Typhoeus's
hand-written 5th-shot offsets with it, check Si's and Last Rite's "hitstop" buffs; round 34's hit-stop branch.

## 1. A hit's trigger runs before the same frame's other landings of its cast

- **What happened:** the hit-stop as a trigger on the 5th arrow's hit held the hover's end but not the Power Shot
  burst's damage: the burst is a second KitHit of the same skill at the same frame, listed after the arrow, so it
  landed (and scheduled its damage) after the trigger had shifted the enemy's clock. Found only by a failing
  assertion (burst at +10, not +18); one test cycle and a read of landing.ts's `landHit` order to understand. The fix
  was `afterHits` with `delay` 0 (the trigger's actions after the frame's hits), which the loader refused until then
  ("afterHits needs a delay").
- **Cause:** docs/design/timeline.md "Order within a frame" (schedule.ts IN_FRAME) lists the steps of scheduled
  items, but an immediate trigger's actions run inside the hit step, between that frame's hits; nothing says so, and
  a kit's hit order inside one skill silently decides what a trigger at that frame sees.
- **Suggestion:** one line in schedule.ts's IN_FRAME comment and timeline.md: "a trigger without a delay acts inside
  the step of the event that fired it (after that hit, before the frame's later hits); `afterHits` with `delay` 0
  runs it after them". `efsim kit <op>` could print, per skill, the hits that share a frame in their landing order.
- **Files:** packages/engine/src/timeline/schedule.ts, docs/design/timeline.md, packages/cli/src/commands/kit.ts.
- **Why it helps:** the next same-frame interaction (a buff a hit's trigger applies, read by a sibling hit) is
  decided by reading, not by a failing test.

## 2. `KitHit.enemyDelay` is read as the logged delay by the placement

- **What happened:** after moving 8 of the burst's 18 frames into the hit-stop (enemyDelay 18 → 10 + the hold), the
  log check placed every late-logged 5th shot 8 frames late (tests/buffreplay-typhoeus.test.ts fc63 46.82 s: hover
  end 47.60 s against < 47.48 s): logcasts.ts `loggedFrames` computes a delayed hit's logged frame as kit frame +
  enemyDelay. Added `KitHit.enemyHeld` (the loader derives it from the cast's hit-stop) and `loggedFrames` adds it;
  views.ts's slot-frame line (`(logged: kit frame … + delay …)`) still subtracts enemyDelay alone, so `zmdlogs`
  views print the 5th shot's burst slot 8 frames off (not my file this round; nothing judges by it).
- **Cause:** one fact (where a delayed hit's damage is logged) is computed in two packages from a raw kit field.
- **Suggestion:** an engine-core function `loggedDelay(h: KitHit) = (h.enemyDelay ?? 0) + (h.enemyHeld ?? 0)` used by
  logcasts.ts `loggedFrames` and views.ts's slot frame (and any later reader).
- **Files:** packages/engine/src/model.ts (or a small helper module of core), packages/logs/src/logcasts.ts,
  packages/logs/src/views.ts.
- **Why it helps:** a kit timing change can't move the placement and the views apart again.

## 3. No helper reads a BuffData file's actions of a type

- **What happened:** the loader's `dilationOf` (kits.ts) walks a buff's raw JSON for its enabled TimeDilationAction;
  buffData.ts `perfectDodgeData` does the same walk for the dodge's; my scan of every targeted dilation in the data
  (to tell the shared family: 105 of them, mostly layer-1 self-dilations at ultimates and the physical statuses'
  attacker freezes) was a third copy in scratch/.
- **Cause:** RawBuffFile (buffData.ts readBuffFile) keeps the parsed modifiers and stacking, not the actions.
- **Suggestion:** `buffActions(id, typeIncludes)` in buffData.ts: the enabled actions of a type with their path; and
  `efsim gamedata find TimeDilationAction --targeted` (or `gamedata dilations --all`) listing every enabled targeted
  dilation with its layer, length, lowest scale and targets.
- **Files:** packages/data/src/buffData.ts, packages/data/src/kits.ts, packages/cli/src/commands/gamedata*.ts.
- **Why it helps:** the next hit-stop family (the Crush/Fracture attacker freezes, the ultimates' self-dilations)
  starts from a list, not a scratch walker.

## 4. A queued measure can't take a later fix

- **What happened:** I queued `measure --split commits` and found the burst ordering bug while it waited ~20 min in
  the lock queue; the run was of the code at queue time, so I stopped it and queued again (another ~25 min wait).
- **Cause:** measure fixes its code at queue time (right for reproducibility); the queue was long (three agents).
- **Suggestion:** none structural beyond the existing `--live`; the habit "run the touched test files once before
  queueing a measure" belongs in CLAUDE.md's measure paragraph.
- **Files:** CLAUDE.md.
- **Why it helps:** saves a queue wait per round.

## What worked well

- `efsim gamedata who` / `tree --path` / `curve` answered every data question (where each hitstop buff is created,
  on whom, its curve) in minutes; skillData.ts `dilationCurve` was reusable as-is.
- `npm run measure -- --base HEAD --logs a,b,c` outside the lock gave the Last Rite answer in a minute.
- The perfect dodge's `shiftOperator` self-hold was the precedent the operator half needed.

## Outcome (round 33)

- 1 (A hit's trigger runs before the same frame's other landings of its cast): done (41256ab): schedule.ts IN_FRAME's
  comment and timeline.md "Order within a frame" say it, and that `afterHits` with `delay: 0` runs after the frame's
  hits. The optional `efsim kit` listing of same-frame hits is not done (the doc says the kit's order decides).
- 2 (`KitHit.enemyDelay` is read as the logged delay by the placement): done (56eca46): model.ts `loggedDelay(h)`
  (enemyHeld's delay or none), read by logcasts.ts loggedFrames and views.ts.
- 3 (No helper reads a BuffData file's actions of a type): done (b4cf396): buffData.ts `actionsOfType` /
  `buffActions` (paths, disabled subtrees skipped or not), read by kits.ts dilationOf and perfectDodgeData.
- 4 (A queued measure can't take a later fix): already so: CLAUDE.md's measure paragraph says "the touched test files
  first: a queued run keeps its code" (and `--live`).
