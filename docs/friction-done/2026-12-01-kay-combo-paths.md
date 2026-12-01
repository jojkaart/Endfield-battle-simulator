# Kay's combo paths by distance (2026-12-01)

Task: round 27's "Kay's combo paths" lead: model Kay's combo paths by distance (G3), then apply the held-back
salvage fix, then what else her one-sided error is; base main 52d6ea2, branch of worktree agent-a629bdecedc62b3cb.

## 1. A kept previous cast lands the hits its own jumps would have dropped, silently

- **What happened:** with the three path hits in Kay's kit, 543f's replay landed her 5.64 s combo's 4–6 m and
  under-4 m hits at 18.77 and 26.87 s (replay-only, +0.5% of the fight), though the far path's jump 184 → 504 skips
  them. The cause took a measure, the totals view and two scratch scripts tracing `replay.stateAt(f).scheduled` frame by
  frame: her attack 3 was placed one frame after the combo, the combo's logged landing came after it, so the attack 3
  cast kept what the combo had to come (castSkill `keepPrevious` "uncast"), and a cast that is no longer the operator's
  current one never takes its scheduled jumps (casting.ts takeJump works on the current cast only). The kept items
  include the hits past those jumps; nothing says so (the only trace was a TAILKEPT line naming the wrong landing).
- **Cause:** keepPrevious keeps every scheduled item of the old cast, its pending jumps included, but the jumps are
  dead once another cast takes over: the old cast's hits past a jump land as if no jump existed.
- **Suggestion:** when a cast keeps the previous one's future (endCurrentSkill with `keep`), run the kept cast's
  pending jumps on its kept items at once (jumpCast over the kept part, as castJumps' plannedLandings does) or drop
  the items a pending jump of it skips; at least a decisions line (KEPTPAST: a kept cast's hit past a jump it will
  never take). I fixed only the case where the landings decide the path (drivers.ts: the other paths' hits dropped).
- **Files:** packages/engine/src/timeline/casting.ts (endCurrentSkill), packages/engine/src/timeline/drivers.ts,
  packages/logs/src/decisionsview.ts.
- **Why it helps:** any skill with a jump whose cast is kept (Rossi's sequences, Arclight, Pogranichnik's paths) can
  land the skipped part's hits unseen; a measure of the general fix would show where.

## 2. A skill's SP goes to its first hit unless every hit names it, silently

- **What happened:** the new path hits got no SP: the loader fills a hit's SP from the data only when the data's SP
  places add up to the skill's (kits.ts `spPlaced`), else the engine gives the skill's atb to its first hit. On the
  jumped paths the first hit (projhit) is dropped, so those combos gave no SP and no Sweet Deal ATK layer. I found it
  only from `"sp":0` in a scheduled-hit dump; `efsim kit` prints no per-hit SP.
- **Cause:** a default that is right for one-path skills, applied without a word to skills whose hits are on exclusive
  paths.
- **Suggestion:** `efsim kit` prints each hit's SP (its key, before or after damage, "the skill's atb on its first
  hit" when defaulted); the loader warns (or requires `sp` on each hit) when a skill's hits lie on paths a conditional
  jump makes exclusive (paths.ts playedSpans gives the paths) and only the first gets the SP.
- **Files:** packages/data/src/kits.ts, packages/cli/src/commands/kit.ts.
- **Why it helps:** the SP decides Sweet Deal's layers on every teammate: af7c went from 222 to 353 plain largely on
  it; a silent default there costs a measure round to find.

## 3. kit-draft's hit names don't follow the keys

- **What happened:** for the combo, kit-draft names the frame-16 alternative of the distance-5 branch `projhit_2`
  and the hit logged as `combo_skill_projhit_2` (frame 209) `projhit_2_2`; I first took the draft's `projhit_2` for the
  4–6 m path.
- **Cause:** draft ids are numbered per site, not taken from the hit's key.
- **Suggestion:** name a draft hit after its logged key's suffix when the key is the skill's own (`projhit_2` for
  `combo_skill_projhit_2`), and an alternative at one site `<id>_alt<n>`.
- **Files:** packages/cli/src/kitdraft.ts.
- **Why it helps:** a draft read against the log's keys at a glance.

## What worked well

- The paths machinery (engine paths.ts, `zmdlogs casts` with its EVENT lines, `zmdlogs decisions`, `zmdlogs totals
  --kinds`) made each step visible; a measure of three logs outside the lock in under a minute kept the loop short.
- The held-back diff in docs/tried with its "what would make it work" paragraph: applying it after the paths was
  mechanical and its test came with it.

## Outcome (round 26)

- 1 (A kept previous cast lands the hits its own jumps would have dropped, silently): carried: the KEPTPAST decisions line (2026-12-01-backlog-after-round-26.md point 10), the engine's fix on the accuracy list ("A kept cast's pending jumps": engine timing, team-ab)
- 2 (A skill's SP goes to its first hit unless every hit names it, silently): done but the loader's warning: `efsim kit` prints each hit's SP (before its damage or not) and, where no hit names it, "SP: no hit names it, so the engine gives the skill's own … to its first hit …: a path that skips that hit gives none" (tests/kit-view.test.ts) (carried: 2026-12-01-backlog-after-round-26.md point 11)
- 3 (kit-draft's hit names don't follow the keys): done: a second hit at one id is `<id>_alt<n>`, never a key's own suffix: Kay's combo drafts projhit, projhit_2, projhit_3 and projhit_alt2 (tests/batch4-data.test.ts)
