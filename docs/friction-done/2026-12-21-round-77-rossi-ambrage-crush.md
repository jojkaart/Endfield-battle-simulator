# Rossi's Wolven Ambrage and the Endministrator's Crush (2026-12-21)

Task: the brief asked me to fix Rossi's battle skill so that its Wolven
Ambrage needs Vulnerable from before the skill. It said the engine gave
her the Ambrage from her own Lift. Then measure the change, check the
logs, and re-run the owner team's rules lists. Mid-round the lead added
three requests:

- compare Crush with Rossi's battle skill per press and per SP;
- a Crush-at-4-stacks variant;
- a Crush-before-Mimino's-combo variant.

Branch: worktree-agent-acde2cf0090028d8c, base 17fc5628 (merged as
bb6eb024).

## 1. The brief stated a model error the engine didn't have, and nothing on the lead's side ran the test that already pinned it

- **What happened:** the brief said the kit's jump was read at frame
  37, after the skill's own `lift` hit at frame 35, so a clean enemy got
  the Ambrage from her own Lift. That was wrong:
  - casting.ts castJumps decides a kit jump's `if` at the cast's start,
    before any of her hits;
  - tests/kit-rossi.test.ts already had "on an enemy without
    Vulnerable: two charges and the Lift (its first Vulnerable stack),
    no Wolven Ambrage", and it passed at the base;
  - the owner team's simulation agreed: 96 of 96 presses on a
    Vulnerable enemy had wolves, and the one press without Vulnerable
    had none;
  - the logs agreed: 33 of 33 logged Ambrages matched, with no
    one-sided wolves.

  Finding that out took about a third of my first context. I wrote a
  test for the brief's case, and it passed on the unchanged code. I then
  read castJumps and the IN_FRAME order to learn why. The real gap was
  smaller, and only my own test's edge case showed it: the cast judged
  at frame 0, while the data checks at frame 35. A Vulnerable stack that
  runs out between the two frames (pressed at 630, the stack ending at
  635, the check at 665) gave wolves the game wouldn't give. The fix is
  the new judgeJump trigger action.
- **Cause:** two tools that would have answered this in seconds don't
  say it:
  - `efsim kit Rossi`'s paths line reads "kit: jump at frame 37 if
    {"enemyVulnerable":1}". It names the frame the playhead jumps at,
    not the frame the condition is judged at. "at 37" reads like
    "judged at 37", which is what the brief assumed.
  - `node scripts/lead-status.ts "Wolven Ambrage"` already lists
    tests/kit-rossi.test.ts's line with "no Wolven Ambrage" in its
    title. It doesn't run that test, and nothing in CLAUDE.md's lead
    section asks for a claimed model error to come with a failing check.
- **Suggestion:**
  - (a) In packages/cli/src/commands/kit.ts, where the `kit: jump at
    frame …` text is built: append "(its if judged at the cast's start,
    casting.ts castJumps)". Where a trigger of the kit has a `judgeJump`
    action for that skill and frame, print "(judged again at frame <the
    trigger's delay> by <trigger id>)" instead.
  - (b) A `--run` option for scripts/lead-status.ts. It runs the tests
    it lists, by file and title (`npx vitest run <file> -t "<title>"`),
    and prints pass or fail beside each one. A brief claiming a model
    error then sees "a test pinning the opposite passes" before it is
    sent.
  - (c) A line in CLAUDE.md's lead paragraph: a brief that states a
    model error names the check that shows it at the base. That is a
    failing test, a probe's line, or a log's hit. When the error is
    stated from the game's text and the kit's note alone, the brief
    says so, so the agent checks it first.

  I tried the commands that check this:
  - `node scripts/lead-status.ts "Wolven Ambrage"` prints the
    test's line;
  - `npx vitest run tests/kit-rossi.test.ts -t "on an enemy without
    Vulnerable"` passes in 1.7 s on a tree where that test is unchanged
    since 17fc5628;
  - both forms pass `node scripts/bash-guard.ts --check-file`.
- **Files:** packages/cli/src/commands/kit.ts, scripts/lead-status.ts,
  CLAUDE.md.
- **Why it helps:** it turns a mistaken brief into a two-minute check
  on the lead's side, instead of an agent's investigation. It also keeps
  a round from "fixing" behaviour a test already pins. Risk: `--run`
  costs a vitest start per listed file, so it should run each file once
  with all of its titles.

## 2. No census of kit jumps whose condition the skill's own earlier hits can change

- **What happened:** Rossi's case is a kit jump judged at the cast's
  start, where the data checks later, after a hit of the same skill
  could have changed the state it reads. I found it from her alone.
  Afterwards I counted the kit jumps with an `if` at a frame after 0
  (jq over packages/data/kits/operators/*.json). There are seven:
  - Wulfgard battle at 31 (combustion or electrification);
  - Ikut battle at 4 (electrification);
  - Laevatain battle at 30, and her Twilight battle at 24
    (melting_flame ≥ 4);
  - Ardelia ultimate at 171 (a potential);
  - Rossi battle at 37;
  - chr_0031_mifu at 7 (super armor).

  At least one more may share Rossi's shape. Wulfgard's `shot3` lands
  at frame 23 and applies a Heat infliction, which can make Combustion
  on an enemy carrying another element's infliction. Her jump at 31 is
  still judged at the cast's start. I didn't check whether the data's
  check sits at 31 or at the start: it was outside my brief.
- **Cause:** a kit jump's `if` has one implicit judging time (the
  cast's start). The data's own check frame (a
  CheckBuffStackNumAdvanced or similar before the JumpToAction) is
  never compared with it. kits.ts validates a jump's frame, not when
  its condition is read.
- **Suggestion:**
  - A section in `efsim kit-census` listing each kit jump with an `if`
    and `at > 0`. For each, it gives the data's check action and its
    frame when the skill's SkillData has one before the jump (the
    judging frame), and the same skill's hits before that frame that
    apply what the `if` reads (a status, an infliction, a stack).
  - A jump with such a hit and no judgeJump trigger is flagged. Each
    flag is then a kit decision: a judgeJump trigger at the data's
    frame, as for Rossi, or a note saying why the cast's start is
    right.
  - Measure each kit decision.
- **Files:** packages/cli/src/commands/kit-census.ts,
  packages/data/src/kits.ts, packages/data/kits/operators/chr_0006_wolfgd.json.
- **Weight:** 3 (a census over the SkillData, then a measured kit
  change per flagged jump).
- **Why it helps:** the error is a resource and branch error (a skill's
  extra damage and its SP or energy taken or not). CLAUDE.md weighs
  those first, and a census finds them without waiting for an owner's
  in-game remark.

## 3. A trigger timed in kit frames meets the replay's pinned landings, and only tests/tail-cuts.test.ts said so

- **What happened:** my first judgeJump re-judged Rossi's jump at kit
  frame 35 in the log replay too. In 0c14 at 187.95 s, her logged Lift
  landing was pinned 3 frames before kit frame 35. So the re-judgement
  read the Vulnerable stack from her own Lift, which is exactly the
  error being fixed. The result was a new TAILCUT. Only
  tests/tail-cuts.test.ts caught it, in the related-tests run. I added
  a guard: in the replay, if one of the cast's own landings whose kit
  frames fall between the trigger and the jump has already landed, the
  cast's judgement stands. It cost one fix cycle and a re-measure.
- **Cause:** the replay moves a cast's logged landings to their logged
  frames, but triggers with a `delay` still fire at kit frames. Any
  trigger that reads state at a kit frame can therefore see effects of
  its own cast's later hits. No helper names this, and
  docs/design/timeline.md doesn't warn about it. The guard lives in the
  judgeJump case of actions.ts, written by hand with hitCount/hitAt.
- **Suggestion:**
  - Move the guard into hitlog.ts as `castLandedWithin(st, cast,
    fromKitFrame, toKitFrame)`, with the frame map it needs. It
    returns whether a landing of that cast with kit frames in the range
    has already landed.
  - Have judgeJump call it.
  - Add a sentence to docs/design/timeline.md's trigger section: a
    delayed trigger that reads its own cast's effects uses it.
- **Files:** packages/engine/src/timeline/hitlog.ts,
  packages/engine/src/timeline/actions.ts, docs/design/timeline.md.
- **Why it helps:** the next kit-frame check (point 2's Wulfgard, if it
  needs one) reuses the rule instead of finding it again through a
  TAILCUT.

## 4. operatorId refuses "Endministrator" even where the team holds only one of the two

- **What happened:** my Crush probe took `<operator>:<button>` presses.
  `operatorId(data, "Endministrator")` threw `"Endministrator" names 2
  operators`, because the game has two (the female and the male
  version). The scenario's team holds only one of them. I wrote a
  team-relative lookup in scripts/probes/planning/press-value.ts
  (pressOf).
- **Cause:** packages/data/src/operatorIds.ts operatorId searches every
  operator. A script about a scenario has the team at hand but no way
  to narrow the search with it.
- **Suggestion:**
  - Add an optional third argument, `among?: readonly string[]`, to
    operatorId. When it is given, the search runs over those ids first,
    and over every operator only when none of them matches.
  - press-value.ts and scripts/scratch-template.ts's comment then use
    `operatorId(data, name, scenario.team…)`.
- **Files:** packages/data/src/operatorIds.ts,
  scripts/probes/planning/press-value.ts, scripts/scratch-template.ts.
- **Why it helps:** every team probe that takes the Endministrator by
  name works without its own lookup. The refusal of a truly ambiguous
  name stays.

## What worked well

- measure's answer cache: the base cost nothing. `--with-smoke
  --with-team-ab` gave smoke, team-ab and the moved-logs check in one
  ticket.
- smoke's list of the tests that replay the logs a change moves. It led
  straight to tests/tail-cuts.test.ts in point 3.
- `zmdlogs totals --all --operator Rossi --by event` from the kept
  answers: the 33-of-33 Ambrage check over 16 fights in seconds, with
  no replay.
- `efsim rules <scenario> <a> <b>…` with several lists: every variant
  paired on the same 32 seeds in one run.
- `node scripts/runstate.ts wait`: a sub-agent can wait for a locked job
  without missing its end.

## Outcome (round 84)

- 1 (The brief stated a model error the engine didn't have, and nothing on the lead's side ran the test that already pinned it): carried (2026-12-22-backlog-after-round-84.md point 10)
- 2 (No census of kit jumps whose condition the skill's own earlier hits can change): carried (2026-12-22-backlog-after-round-84.md point 11)
- 3 (A trigger timed in kit frames meets the replay's pinned landings, and only tests/tail-cuts.test.ts said so): carried (2026-12-22-backlog-after-round-84.md point 12)
- 4 (operatorId refuses "Endministrator" even where the team holds only one of the two): carried (2026-12-22-backlog-after-round-84.md point 13)
