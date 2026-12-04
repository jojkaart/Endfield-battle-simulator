# Round 41 several targets (2026-12-04)

Task: round 41's several-targets leads: f574 (−7.8%), 6339's Combustion on a shielded slug, the batch order's next
rule (forced reaction first), and 9c6e's 94.32 s burst on T7. Branch: the worktree agent-a2f18df8bbbb594a4 at base
d8505f7.

## 1. A landing's per-target facts are recorded before the other targets' applications run

- **What happened:** for 9c6e 94.32 s (a Power Shot's burst on two Wanderers, ×1.3 only where its arrow consumed
  Nature), each other target needed what the hit consumed there. timeline/landing.ts landHit records the LandedHit,
  with its `otherTargets` statuses, through addHits before the loop that runs the hit's applications on the other
  targets, so a hit that consumes with its damage only knows each target's consumption after its LandedHit is in
  `st.hits`. I patched the recorded hit afterwards (find it by identity with lastIndexOf, replace it), and added
  PendingHit.deferred.others for a delayed hit. Round 41's first fix (the other targets' before-damage triggers, 34.69 s
  in f574) went into the same loop. About an hour of reading landHit's order of phases before choosing the patch.
- **Cause:** landHit is one ~300-line function whose order (applications, damage, record, late applications, other
  targets, Stagger, triggers) is implicit, and the other targets were added as an afterthought loop at its end; the
  per-target record (LandedHit.otherTargets) has no single place where a target's facts are gathered.
- **Suggestion:** split the other-target loop into a function (`landOnOthers(ctx, st, hit, kitHit, others)`) that
  returns each target's facts (statuses before, consumption, the events), run it before the LandedHit is built, and
  build `otherTargets` from its result; the late-phase order stays (it runs the late applications on the others too).
  Measure it with `node scripts/identity.ts --base HEAD` (no log should move).
- **Files:** packages/engine/src/timeline/landing.ts, packages/engine/src/timeline/state.ts.
- **Why it helps:** the next per-target fact (HP for Chen's Shadowless, Stagger per target) is a field in one record
  instead of another patch of a recorded hit. Risk: the other targets' events then come before the main target's late
  applications; the identity check says whether any log cares.

## 2. The log check swaps only status modifiers for a twin on another target

- **What happened:** enginecheck.ts atItsTarget reads a twin's hit at its own target's Corrosion / Electrification /
  Breach only; the consumption (an extra scale's `consumedAtLeast`) had to be added by hand, and f574's Chen at
  22.03 s (×1.209, Shadowless's "below half HP" likely per target) can't be read per target at all: replayrun.ts
  loggedEnemyHp is one HP fraction for the fight, and the situation's enemyHp isn't per target either.
- **Cause:** a landing's Situation (its predicates' inputs) is the first target's; nothing says which of its fields
  are per target.
- **Suggestion:** name the per-target fields of Situation (enemy statuses, consumed, enemyHp, staggered) in one type
  (`TargetSituation`), record it per other target on the landing, and have atItsTarget replace that part of
  `situation` / `modifierSituation` wholesale; loggedEnemyHp per target from the assignment's targets.
- **Files:** packages/engine/src/damage.ts (Situation), packages/engine/src/timeline/state.ts,
  packages/logs/src/enginecheck.ts (atItsTarget), packages/logs/src/replayrun.ts (loggedEnemyHp).
- **Why it helps:** each per-target fact stops being a separate fix in two packages; Shadowless per target becomes
  measurable.

## 3. Two order probes didn't answer `--help`

- **What happened:** `node scripts/probes/order/flip-batches.ts --help` started a full run (it ignores unknown
  arguments) inside a pipe to `head`, beside the run already holding the lock; flip-rules.ts read `--help` as its
  input file and threw ENOENT. CLAUDE.md says every script answers `--help`. Fixed for those two (scripts/usage.ts
  printHelp, as the scripts use it).
- **Cause:** tests/script-help.test.ts reads only the top level of scripts/ (`readdirSync(DIR)`), and only files with
  the `resolve(process.argv[1]) === …` entry guard; the probes have neither.
- **Suggestion:** extend tests/script-help.test.ts to scripts/probes/** (every file with a header comment, entry guard
  or not: a probe is always run as a script), requiring a printHelp / wantsHelp call before its work.
- **Files:** tests/script-help.test.ts, scripts/probes/** (about forty probes to give a printHelp line).
- **Why it helps:** a probe of an hour's CPU can't be started by a `--help`.

## 4. The brief named the wrong enemy for f574

- **What happened:** the brief and the round's data fetch were about the babyents (eny_0128), but f574 is Woodcraft
  Slugs (eny_0129_slwood_hdg033); `efsim gamedata enemy f574` says so at once. I read the babyents' fetched files first.
- **Cause:** the lead's stage check names an enemy from the stage's name (Hard 33), not from the fixture.
- **Suggestion:** CLAUDE.md's lead paragraph: a stage lead names the enemy as `efsim gamedata enemy <fixture>` prints
  it, and the glob to fetch from that output (it lists the unfetched files).
- **Files:** CLAUDE.md (the lead paragraph).
- **Why it helps:** no fetch round for the wrong enemy, no time reading its files.

## 5. Order variants and the flip probe compete for the lock for over an hour

- **What happened:** the flip probe (466 frames, ~1 h with 3 workers) and a three-variant measure ran one after
  the other in the lock with other worktrees' jobs; the variant measure's answer came about 1 h 40 min after queueing,
  the split measure an hour after that.
- **Cause:** each FIRST_IN_FRAME variant replays every log, though an order rule only moves logs with a frame where two
  operators' landings meet with the kinds it reads; the probe already knows those frames per log.
- **Suggestion:** a measure option `--only-frames <probe output>` (or an order rule's own pre-filter): the logs with
  at least one frame the rule orders differently than the plain run, the rest taken as the plain run's answers.
- **Files:** scripts/measure.ts, scripts/probes/order/flip-batches.ts.
- **Why it helps:** an order rule's variants measure in minutes; each round since 35 has measured one.

## What worked well

`zmdlogs hits <fixture> --from --to`, `--layers owner:id` and `zmdlogs targets` gave every f574 and e2db finding in a
few seconds each; `measure --logs a,b` outside the lock decided the `fromStart` question in two minutes; `tried.ts
new --set` wrote the dropped variants' diffs without touching the tree.

## Outcome (round 42)

- 1 (A landing's per-target facts are recorded before the other targets' applications run): done (0280acc,
  7c7abd4): agent B: landHit's other-target loop is landOnOthers, returning each other target's facts (TargetLanding)
  joined to the landing's record by its index (withOtherTargets), no field patched in by another; landHit's doc
  lists its phases; docs/design/timeline.md "A landing's phases". Behaviour-preserving.
- 2 (The log check swaps only status modifiers for a twin on another target): done but the situation's enemy per
  target (0280acc, 039828c, 6be3fed): agent B: damage.ts TARGET_SITUATION_KEYS / TargetSituation (enemy, consumed,
  staggered, enemyHp), LandedHit.otherTargets, enginecheck.ts atTargetSituation applying a target's part in one
  place. Setting the situation's `enemy` per target moved no verdict on the six several-targets logs and is an
  accuracy change: carried to the accuracy list of docs/friction/2026-12-04-backlog-after-round-42.md ("A twin's
  situation read wholly at its own target", docs/tried/2026-12-04-target-situation-enemy.diff), with loggedEnemyHp
  per target.
- 3 (Two order probes didn't answer `--help`): done (9361d3e): every probe answers `--help` from its header before
  any work (136 probes, each run with `--help`: exit 0, no run); tests/script-help.test.ts checks scripts/probes/**
  too (a printHelp call ahead of the work), and lint:changed runs it when a script changed.
- 4 (The brief named the wrong enemy for f574): done (458d8c1): the lead's CLAUDE.md commit: a stage lead names the
  enemy as `efsim gamedata enemy <fixture>` prints it.
- 5 (Order variants and the flip probe compete for the lock for over an hour): done (6309a9c, abadb68, 9493b1f): the
  plain run's decisions carry `ORDER:meets` and `ORDER:tiered` (scripts/order-meets.ts), so an order rule's variant
  runs with `--only-decided ORDER:tiered` on the logs it can move (10 of 20 sampled development logs at 3abe499,
  probes/order/meets-sample.ts); flip-batches runs under `with-lock --workers 3`, taking three single slots instead of
  the main lane.
