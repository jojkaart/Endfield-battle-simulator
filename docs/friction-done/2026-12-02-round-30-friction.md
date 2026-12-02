# Improvement round 30 itself (2026-12-02)

Task: improvement round 30 over four open friction reports and round 29's backlog, every file free, no network; branch
of agent-aabfd5e8a2efc4e4b on main at 42654f4.

## 1. A kit buff's duration has no one resolver outside the timeline

- **What happened:** `--against-starts`' refresh marks needed the duration of the kit buff a trigger applies. Solemn
  Phalanx's is `"duration"` (a ValueExpr naming the weapon skill's blackboard key), so `typeof def.duration ===
  "number"` gave nothing. Finding how the timeline resolves it took reading actions.ts (the action's own `duration`,
  else the buff's), buffs.ts applyBuff (resolveValue with a skill id) and events.ts triggerSkillId (which skill a
  trigger's values come from): three files and a scratch script, about 15 minutes.
- **Cause:** the resolution is spread over the application path (addBuff → applyBuff → resolveValue), with the skill
  id chosen by the caller; no function answers "how long does this kit buff last for this build when this trigger
  (or hit) applies it".
- **Suggestion:** `kitBuffSeconds(data, build, kit, { trigger | hit }, buffId, situation?)` in packages/engine
  buffs.ts, used by actions.ts and landing.ts where they apply a buff and by triggerstarts.ts triggerBuffDuration;
  bufftiming.ts's "duration …" text could print the resolved seconds beside the expression too.
- **Files:** packages/engine/src/buffs.ts, packages/engine/src/timeline/actions.ts, packages/engine/src/timeline/landing.ts,
  packages/logs/src/triggerstarts.ts, packages/logs/src/bufftiming.ts.
- **Why it helps:** a view or probe that reasons about a buff's length gets the timeline's number in one call; engine
  timing (smoke, team-ab) must stay the same, so it is a move with an identity check.

## 2. LandedHit.loggedCrit's three values aren't named where a view reads them

- **What happened:** the LAND line's crit tag tests `l.loggedCrit !== undefined` and prints `yes` / `no`; in 94e2 every
  tag read "crit no", and my first critReading returned nothing because the value was `null`, not `false`. A scratch
  script printing the landing's fields showed it.
- **Cause:** `loggedCrit?: boolean | null` mixes "the landing took no logged crit flag" (null) with "the log says no
  crit" (false) and "no logged hit" (undefined); the view collapses null into "no" without saying so.
- **Suggestion:** document the three values on LandedHit.loggedCrit (or a named union, `"crit" | "no crit" | "unknown"`)
  and print `[crit unknown → no: …]` for null on the LAND line.
- **Files:** packages/logs/src/replayrun.ts (or wherever LandedHit is declared), packages/logs/src/views.ts.
- **Why it helps:** the next view over crit-unknown logs doesn't mistake null for the log's own "no".

## 3. `friction.ts outcomes --commits` matches a commit message's example text

- **What happened:** the commit that built `--commits` quoted the convention ("the round-31-arcane report point 2",
  "round 29's own report point 1") as examples, and the tool then credited that commit with both points; two outcome
  lines were fixed by hand.
- **Cause:** the matcher reads every mention in the message, quoted or not.
- **Suggestion:** skip mentions inside quotation marks (`"…"` or backticks) in commitsNaming, or only read a message's
  lines that start a paragraph with the mention (the form round commits use).
- **Files:** scripts/friction.ts, tests/friction.test.ts.
- **Why it helps:** small; the outcomes stay trustworthy without a second look.

## What worked well

- scripts/edit.ts for every multi-block edit, `<<<<<<< end` appending the five outcomes in one go.
- `measure --logs a,b,c --variant …` outside the lock checked the reading reach end to end in under a minute.
- traceReadings already existed for the assumption-readers test, so the reading reach was a few lines in the worker.
- tests/holdout-blindness.test.ts made the new measure line's classification a required step.

## Outcome (round 31)

- 1 (A kit buff's duration has no one resolver outside the timeline): done (351123c): engine buffs.ts
  kitBuffSeconds(data, build, panel, skillId, buff, application?, situation?), the application's own duration else the
  buff's; applyBuff takes it (the same expression) and triggerstarts.ts triggerBuffDuration reads it. Not built:
  landing.ts and actions.ts keep their `{ ...def, duration }` application (a move of engine timing code for no reader),
  and bufftiming.ts's sources have no build to resolve with. Structural, no command to rerun.
- 2 (LandedHit.loggedCrit's three values aren't named where a view reads them): done (56787b9): state.ts documents the
  three values; the LAND line says "crit unknown (the replay's: crit|no crit)" for null (views.ts loggedCritWords), and
  critReading compares with the crit the landing took (loggedCritTaken). Rerun at the base: c703 111.20 s read "[crit
  no: none; …]" with the log giving none.
- 3 (`friction.ts outcomes --commits` matches a commit message's example text): done (3e502a2): commitsNaming reads a
  message without its quoted text (unquoted: "…", “…”, backticks); tested.
