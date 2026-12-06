# Round 51 energy: short ultimates and the operators' energy bias (2026-12-06)

Task: find why the replay lacks ultimate energy at some logged ultimates, whether any operator gains energy too
slowly in every fight, and fix what has a game-data mechanism (branch worktree-agent-a8a2a20f6b3819073, base fe7c1b7).

## 1. A kit's explicit teamEnergy drops `detached` and nothing says so

- **What happened:** fc63's three first ultimates after 35.56 s lacked exactly one battle skill's team energy. It
  took a scratch scan (now scripts/probes/resources/team-energy-detached.ts) to find that compileSkill marks
  Arcane's buff_common_obtain_ultimate_sp `detached` (in the file of the entity the skill spawns), while the kit's
  explicit `teamEnergy` had no flag: her combo cut the cast at frame ~10 and the frame-20 grant was dropped.
  Laevatain's and Si's had the same gap. About an hour from the short ultimate to the cause.
- **Cause:** kitMatch (the check that a kit's explicit nodes agree with the compiled data) compares a teamEnergy
  part's frame and ratio only, not `detached`; a teamEnergy part also has no launch frame of its own (the spawn's),
  so a kit can't say "detached once the entity exists" except by the flag.
- **Suggestion:** have kitMatch compare `detached` too (a mismatch reported as the frame ones are), with a kit note
  required where the kit overrides it on purpose (Xaihi's and Last Rite's spawned buffs end with the next skill,
  finishWithNextSkillIfNotInherited; the compiler could read that flag and leave those undetached itself).
- **Files:** packages/data/src/kitMatch.ts, packages/data/src/skillCompile.ts, tests/kits.test.ts.
- **Why it helps:** the next kit that copies a teamEnergy node by hand can't lose the flag silently; the probe
  becomes a test.

## 2. Blocked energy and pre-fight presses are invisible in the resources records

- **What happened:** to rule out a block at each short ultimate I wrote scratch scripts reading
  TimelineState.energyBlocked per press; and the e30b/25db first-ultimate shorts led to replayrun.ts
  withCastBeforeLog, which drops a beforeLog cast's SP spend and team energy (by design). Neither shows in
  `zmdlogs resources` or the UltimateEnergy record, so both took reading the replay's states by hand.
- **Cause:** UltimateEnergy records the bar, the overflow and the gains by source, but not the energy blocked since
  the operator's previous ultimate, nor energy a pre-fight cast would have given.
- **Suggestion:** add `blocked` (energyBlocked since the previous ultimate, by source) to UltimateEnergy and print it
  on a short ultimate's line in `zmdlogs resources`; print a "pre-fight press: <skill> at −n s, SP and energy not
  kept" line for a fight with a beforeLog cast.
- **Files:** packages/logs/src/buffreplay.ts (UltimateEnergy), packages/logs/src/resourcesview.ts, packages/logs/src/replayrun.ts (withCastBeforeLog, its note).
- **Why it helps:** the two questions every short ultimate raises first ("was a gain blocked?", "did a press before
  the log feed it?") answered by the view, not by a scratch script.

## 3. `resources --all` at new code takes the lock; devFixtures' withOperators is an AND

- **What happened:** `zmdlogs resources --all` at my commit took the lock and replayed everything (no kept records
  at that code), refused in the foreground; `--kept-from fe7c1b7` worked for the before side only. A scratch
  `devFixtures({ withOperators: [...] })` meant to list the logs with any of three operators printed nothing: the
  option means all of them (its doc comment says so; the name does not).
- **Cause:** the kept records exist only after a measure at the same code; the option's name doesn't say AND.
- **Suggestion:** have `resources` (and `gates`) say, when it would replay, "no kept records at this code: `npm run
  measure` first (n min), or `--kept-from <ref>`"; rename or document withOperators as `withAllOperators` and add a
  `withAnyOperator`.
- **Files:** packages/cli/src/commands/zmdlogs/resources.ts, packages/logs/src/logs.ts (devFixtures).
- **Why it helps:** saves a queued replay and a confusing empty result.

## What worked well

- `--kept-from <ref>` and the answer cache: the base's 100 resources records in seconds.
- measure's "Ultimate energy the replay lacked" line with moved logs, and `--variant-edits` for a change in another
  agent's file (casting.ts), with `tried.ts new --edits` keeping it without touching the tree.
- compileSkill's teamEnergy parts carrying `file`, `via` and `branch`: the mechanism was readable directly.

## Outcome (round 52)

- 1 (A kit's explicit teamEnergy drops `detached` and nothing says so): done (b4ee42e): kitMatch compares a teamEnergy part's `detached`; Xaihi's and Camille's kits keep theirs on the cast with a dataOverride.teamEnergy saying why. The report's premise was false: finishWithNextSkillIfNotInherited is on 59 of the 61 compiled parts, so it marks nothing (agent B's report point 1).
- 2 (Blocked energy and pre-fight presses are invisible in the resources records): done (435708e): UltimateEnergy.blocked; `resources` adds `blocked sp n` to a short ultimate's line and a `pre-fight press` line (BuffReplay.beforeLog).
- 3 (`resources --all` at new code takes the lock; devFixtures' withOperators is an AND): done (1dd7ff4): the kept-records queue line prints only when the lock is about to be queued; devFixtures `withAllOperators` (AND) and `withAnyOperator`.
