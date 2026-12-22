# Round 74 agent B: the unaided simulation's Stagger shortfall (2026-12-20)

Task: decide how much of the unaided simulation's missing Stagger (Hard 11's never-ended ×0.1 phase, the census's
"Staggered" key) is the cascade of dropped and held presses and how much a Stagger rule; fix a rule and measure it.
Branch: the worktree agent-a4ebe904357a8aa7c (base 63499072).

## 1. No view shows the simulation's Stagger bar against the log's

- **What happened:** the first question ("when does the simulation's bar fall behind the log's?") had no view. I wrote
  scratch scripts for it (a per-press bar printer through unaidedRun's `atPress` hook, then a poise budget and a gaps
  script), and ran the printer again at the base through `node scripts/at-commit.ts 63499072 --run …` to compare.
  It took most of the diagnosis's first half and one context summary. `zmdlogs which "the unaided simulation's
  Stagger bar against the log's bar at each press"` names only my new probe (sums to the first break, no
  timeline) and the `--stack` / `--kit-buff` per-press options, which read a kit stack or buff, not the bar.
- **Cause:** unaidedstate.ts's per-press rows cover kit stacks, kit buffs, triggers and statuses; the enemy's Stagger
  (TimelineState.stagger, breakPhase) has no row kind, though it decides every Staggered multiplier and a break phase.
- **Suggestion:** `zmdlogs unaided <fixture…> --stagger`: per press, the simulation's bar, Staggered or not, in a
  break phase or not, beside the log's last listed bar at or before that ms (LogHit.poise.bar) and the difference;
  with `--kept-from`/`--against <ref>` as the other state rows. A row kind of unaidedstate.ts read through
  `atPress`, no record field of its own (CLAUDE.md's rule for new state questions).
- **Files:** packages/logs/src/unaidedstate.ts, packages/cli/src/commands/zmdlogs/unaided.ts, tests/unaided-questions.test.ts
- **Why it helps:** a Stagger lead (round 71 called the 476/606/430 left "still possible") is one command instead
  of three scratch scripts; it showed at once here that the simulation tracked the log within a point until the
  interrupts' 150 drops.

## 2. An enemy's attribute buffs the engine doesn't read are invisible

- **What happened:** the simulation dealt about 50 Stagger too much before Hard 11's phase (×1 where the log reads
  ×0.2). `efsim gamedata enemy <fixture>` printed the break phase and its ×1.5 but nothing about the calm state:
  buff_eny_0090_wgabyss_State_Normal_hdg010 (attribute 24, formulaItem 4, 0.2) reaches the boss through its passive
  skill → State_Normal → an asChildBuff created on its start. I found it by hand with `gamedata who` and `gamedata
  tree` over four buffs. `zmdlogs which "an enemy's buffs that change its attributes which the engine doesn't
  read"` names nothing that answers it.
- **Cause:** stageRules.ts's loaders each follow one known shape (born buffs, a break phase's buff); nothing lists
  the attribute modifiers every buff reachable from an enemy's born buffs and passive skills carries, read or not.
  A stage rule of a new shape stays unread silently.
- **Suggestion:** a `gamedata enemy` section "attribute buffs": walk the enemy's born buffs and its template's passive
  SkillData `buffs`, following CreateBuffAction (on start, ability events, asChildBuff) to a fixed depth, and print
  each buff's attribute modifiers with the loader that reads it (loadStageBornBuffs, loadBreakPhases'
  damageTaken/poise/calm, …) or NOT READ, as its stage-param lines already say "read by" / NOT READ. `gamedata
  stages --census` could count the NOT READ ones over the fought enemies.
- **Files:** packages/cli/src/enemyview.ts, packages/data/src/stageRules.ts, tests/gamedata.test.ts
- **Weight:** 2
- **Why it helps:** an enemy-side Stagger or damage scalar is a team-comparison error in every simulation against
  that boss; the view would have shown this one in the first call of a stage lead.

## 3. A change's unaided regressions take four steps to explain

- **What happened:** the measure said 7e19 −19.3 → −35.5% and 8056 −35.1 → −42.6% after adding Stagger, which looked
  wrong. To explain 7e19: `zmdlogs unaided … --kept-from <a> --against <b>` (per operator: Chen Qianyu), `--json`
  with jq per kind at both refs (her ultimate 562k → 183k), `--hits --operator Chen` (the 36.12 s final hit has no
  unaided landing), then the bar printer at the base through at-commit (the simulation now breaks during her
  ultimate; the break hold pushes the final hit past the fight's end). Four commands and a guess for one hit.
- **Cause:** the `--against` pairing compares totals by fight and operator; nothing pairs the two runs' landings, so
  a hit one side lost (here past the fight's end) needs `--hits` at the code, which has no `--kept-from` partner.
- **Suggestion:** under `zmdlogs unaided <fixture> --kept-from <ref> --against <ref>` (one fixture), list the largest
  landings one run has and the other lacks (skill, hit, frame, damage), and mark a landing whose frame is past the
  other run's last frame "past the fight's end". It reads both kept runs' landings (UnaidedRun.landings), nothing
  replayed.
- **Files:** packages/logs/src/unaidedab.ts, packages/cli/src/commands/zmdlogs/unaided.ts, tests/unaided-ab.test.ts
- **Why it helps:** a variant's "worse" fight is often an offset undone or an edge effect; naming the moved hits
  tells which in one call.

## What worked well

- `measure --unaided` with `--repoint`: a second commit joined the queued ticket without losing its place.
- `zmdlogs unaided --kept-from <a> --against <b>` over `--all` (background mode): every fight's move in seconds.
- `npm run lint:changed` ran the related tests (it caught tests/stage-factors.test.ts's exact breakPhases record).
- `gamedata who` / `gamedata tree` made the data chain traceable, once I knew to follow it.

## Outcome (round 84)

- 1 (No view shows the simulation's Stagger bar against the log's): done (196de3d3): agent D: `zmdlogs unaided <fixture…> --stagger` (unaidedstate.ts unaidedStaggerRows): the bar at each press against the log's last listed one, and each side's spans of Staggered landings.
- 2 (An enemy's attribute buffs the engine doesn't read are invisible): carried (2026-12-22-backlog-after-round-84.md point 8)
- 3 (A change's unaided regressions take four steps to explain): done (ecb68f72): agent D: after `--against <ref>` or a variant, the landings only one run has, those past the other run's end marked (unaidedbyhit.ts runLandingMoves).
