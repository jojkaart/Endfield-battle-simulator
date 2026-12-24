# Round 87: a lean core, prototyped (2026-12-22)

Task: a second core giving the engine's own hits (prototypes/lean-core/), so
every rule of the timeline had to be read out exactly; branch
worktree-agent-a8a7c68db2af78a8e. Points 1 to 4 are what a migration's agents
will meet again. Point 5 cost the most wall time, points 1 and 3 the most work.

## 1. What each read inside a landing sees is only in landHit's code

- **What happened:** porting landing.ts landHit took the longest of any
  function. timeline.md "A landing's phases" gives the phases' order, but not
  which state each value is read from, and several differ within one landing.
  I worked these out line by line:
  - an `extraScale` condition reads the enemy and buffs as the hit found them
    (`before`), an application's or a hit buff's `if` the current state;
  - `scaleValue` reads `before` with the consumption of the early phase;
  - a reaction's initial hit takes its DMG bonus from after the
    `inflictionApplied` before-damage triggers and before the other ones
    (`beforeTriggers`), its other attacker zones from the end of the landing;
  - a Lift in a landing that also Shatters takes the attacker's side from
    before the Shatter's before-damage triggers (`beforeShatter`);
  - Stagger is read after the status's own damage and its triggers;
  - a buff's values read the state at the event (`atEvent`), the same
    action's `if` the state its earlier actions left.
- **Cause:** each rule was added by a round for one operator's log, as a
  local variable of landHit with a comment at its place. The section has a
  table of this kind for several targets only ("what each phase reads").
- **Suggestion:** a second table beside that one, "what each read sees": a
  row per value (the six above, a hit's SP, energy and Stagger values, a
  tick's snapshot), the state it reads by landHit's variable name, and the
  test or log that decided it. A test on one synthetic landing pins the rows
  no test holds yet, as tests/target-statuses.test.ts does for the other
  table.
- **Files:** docs/design/timeline.md, packages/engine/src/timeline/landing.ts, tests/target-statuses.test.ts
- **Weight:** 2
- **Why it helps:** a port, or an edit that moves a phase, checks a row
  instead of reading 300 lines; two of these rows show only in rare landings
  (a Lift that Shatters), where a short comparison would pass without them.

## 2. An Arts Burst on a Combustion's last frame takes its last tick away

- **What happened:** the in-frame order runs a burst (step 1) before a status
  tick (step 2). landBurstOn also expires the enemy's statuses at its frame,
  and a status is over at `expiresAt`, while its last tick is due at that
  same frame. So the burst removes the Combustion before its last tick. The
  engine's own `advance` on one state, a level 1 Combustion ending at frame
  60 and a Heat burst scheduled at:
  - no burst: ticks at 30 and 60; 59: ticks at 30 and 60;
  - **60: a tick at 30 only**; 61: ticks at 30 and 60.
  A Combustion without a hold always ends on a tick's frame (10 s, a tick a
  second), so any burst on that frame does it. I didn't count how often a
  fight has one. I copied it to match; nothing says whether it is meant.
- **Cause:** two conventions meet. nextTick and tickStatus count a tick due
  at `expiresAt` (`<=`), expireStatus calls the status over there (`>`), and
  timeline.md "Order within a frame" says which step runs first but not that
  a step may expire statuses for the later ones. expireStatus is called at
  nine places in timeline/ and inside status.ts applyToEnemy.
- **Suggestion:** decide which is right (the logs: does a Combustion with a
  burst at its end show 9 or 10 ticks?). If the tick should land, landBurstOn
  leaves a status whose tick is due at that frame; that moves results, so
  identity and a measure first. Either way, a line in "Order within a frame"
  on who expires what, and a case in tests/combustion-ticks.test.ts.
- **Files:** packages/engine/src/timeline/landing.ts, packages/engine/src/status.ts, docs/design/timeline.md, tests/combustion-ticks.test.ts
- **Weight:** 2
- **Why it helps:** either a lost tick is fixed for every Heat team, or the
  next core copies it knowing it is a rule.

## 3. A dozen small rules live only where they are applied

- **What happened:** the core is about 16,600 lines of comments and code in
  48 files. I read nearly all of it, with the comments stripped by a
  scratch script (all of packages/engine/src: 23.5k → 14.5k lines), because
  rules that change numbers are in no list. Examples:
  - a buff a cast uses up moves to the end of the list, with a new
    `appliedAt`, and ends one frame after the cast's last own hit
    (casting.ts settleCastBuffs);
  - layers that run out give an event each, layers ended together one event
    (advance.ts buffExpiry, buffs.ts buffEndedEvents);
  - a buff with `instances` tells its end only when no other instance runs;
  - the cast's own SP goes to its first landing, the earliest frame's;
  - a Shatter set off by a Lift is credited to whoever began the Vulnerable
    stacks, not to the Lift's operator (status.ts applyToEnemy);
  - SP snaps to fifteenths (resources.ts spAt);
  - a status a cast makes in a running stop starts at the stop's end, but an
    infliction and Vulnerable don't (clock.ts holdNewStatuses).
- **Cause:** timeline.md describes subsystems and their history, and
  `efsim assumptions` lists the open readings. A settled rule is in neither
  unless a round wrote a section on it.
- **Suggestion:** a section "Settled rules a second core copies", a line each
  with its function, from the list above and prototypes/lean-core/core.ts,
  whose functions each name the engine function they follow. The migration's
  first round writes it as it ports, so no reading is done twice.
- **Files:** docs/design/timeline.md, prototypes/lean-core/core.ts
- **Weight:** 2
- **Why it helps:** the later migration rounds port from a list, and a rule
  change has a place that says a twin exists.

## 4. The assumptions a run prints describe an older engine

- **What happened:** I started from rules.ts TIMELINE_ASSUMPTIONS, the text
  simulate returns with its result, and three of its lines contradict the
  defaults:
  - a combo trigger is "ignored while on cooldown" (combo-window-cooldown's
    default is `trigger`: it opens the window);
  - teammates pause "6.5 s" (teammate-pause's default is `6s`);
  - "Hit-stop … slow-downs aren't modelled" (`timeDilation` actions have held
    clocks since round 34, clock.ts dilateClocks).
  Checking the rest against the code cost more than skipping it would have.
- **Cause:** the text is written by hand beside a registry that holds the
  same facts. The SP line shows the way out: it reads its numbers from SP and
  names its readings.
- **Suggestion:** fix the three lines. Where a line restates a reading, build
  it from the registry's text of the run's own reading (assumptions.ts
  `engineReading` and the entry's `readings`), and let
  tests/engine-assumptions.test.ts refuse a line that names no reading but
  holds a number a constant already has.
- **Files:** packages/engine/src/timeline/rules.ts, packages/engine/src/assumptions.ts, tests/engine-assumptions.test.ts
- **Why it helps:** the text a user and a newcomer read first is true.

## 5. A five-minute bench waited 66 minutes for an exclusive ticket

- **What happened:** the final bench (seven sides, `--expect 5`) queued behind
  two premerges, a 55-minute job and rule searches. Its ratios were 40 to 80,
  far above any noise: unlocked runs at load 4 to 10 had already read ÷65 to
  ÷100. The premerge then queued again.
- **Cause:** `bench --lock` is always one exclusive main-lane ticket, whatever
  the effect's size. The side lane's short jobs were passing meanwhile.
- **Suggestion:** `bench --lock --shared`: a short single-threaded ticket in
  the side lane, for commands of one thread and an effect the caller declares
  above 2×; the table then says "shared ticket, load a–b" and refuses to
  print a ratio below 1.5 as a result. Not tried. `with-lock --kind single`
  around an unlocked bench may do it today; I didn't try that either.
- **Files:** scripts/bench.ts, scripts/testlock.ts
- **Weight:** 2
- **Why it helps:** a large effect is quoted in minutes, and exclusive tickets
  stay for the few-per-cent questions that need them.

## 6. A commit chained after anything skips the unlinted-TypeScript check

- **What happened:** I ran `git add …; npm run -s lint:changed | tail -5; git
  commit -F … -- prototypes`. lint:changed failed and the commit went in
  (b9d2bbc4), fixed in the next one. CLAUDE.md says to commit in a call of
  its own; the guard is there for when one forgets.
- **Cause:** bash-guard.ts commitPathspecs returns nothing for a chained
  command, so commitPathsRefusal never runs. Tried with `--check-file` on an
  unlinted change: the commit alone is refused, `git add prototypes; git
  commit …` passes, and so does the form above.
- **Suggestion:** refuse a `git commit` with pathspecs chained after another
  command, naming the reason ("the checks before it can't stop it: commit in
  a call of its own"). `git add` alone before it may pass, once the pathspec
  check runs on the commit's segment. Not tried.
- **Files:** scripts/bash-guard.ts, tests/edit-guard.test.ts
- **Why it helps:** the check covers the one form in which it is needed most.

## 7. The heredoc guard takes a shift operator for a heredoc

- **What happened:** three one-line commands were refused: twice a `sed -i`
  whose single-quoted text held `(1 << opOf.get(…))`, and, writing this
  report, a grep for two less-than signs with another quoted argument after
  it. Each refusal also cancelled the commands chained in the call, and I
  rewrote the first as a Python file.
- **Cause:** the HEREDOC pattern asks only for `<<` and a word or a quoted
  string after it. Code with bit masks, as a lean core has, is full of them.
- **Suggestion:** also ask for a later line: a heredoc has a body, so
  `command.indexOf("\n", match.index) >= 0`. Tried in a scratch script on six
  commands: the real heredocs (plain, quoted, `<<-`) are still refused, the
  one-line `sed` and grep pass.
- **Files:** scripts/bash-guard.ts, tests/edit-guard.test.ts
- **Why it helps:** one-line edits of bit-mask code go through.

## 8. The compiler reached past the engine's façade

- **What happened:** the kit compiler needs what the engine works out once per
  build, and imports five functions by path from timeline/ modules, since
  neither timeline.ts nor core.ts exports them: context.ts `timingOf` and
  `enemyAttr`, resources.ts `spGrantOf`, teammates.ts `teammateStartFrames`
  and `teammatePauseFrames`. As a package of its own it couldn't.
- **Cause:** the façade exports what drivers and packages/logs needed. "What a
  build decides before the fight" isn't a set anyone has asked for.
- **Suggestion:** the migration's first round adds those five to timeline.ts
  under a comment naming the compiler, and the lint rule that keeps the
  planning code to core.ts covers the new package too.
- **Files:** packages/engine/src/timeline.ts, prototypes/lean-core/compile.ts, eslint.config.js
- **Why it helps:** the boundary is right from the first commit.

## 9. The check that the comparison can fail was left in scratch/

- **What happened:** no tool compares two runs of a fight landing by landing
  (`zmdlogs which "compare two engines' landings one by one"` offers the log
  check's views; identity hashes). I wrote match.ts, and it matched at the
  first run, which proves little until the comparison is seen to fail. A
  scratch script changed one table entry at a time and listed the tables
  whose changes went unseen. It goes with this worktree.
- **Cause:** it was written as a one-off, and its output needs reading (a gate
  table is rightly unseen by a press replay).
- **Suggestion:** a `mutate` command in run.ts: per table, how many changed
  entries the press replay sees and how many the rule run sees, and the tables
  neither sees. For the migration, that list per team says which rules a
  comparison over the examples never exercised.
- **Files:** prototypes/lean-core/run.ts, prototypes/lean-core/match.ts
- **Weight:** 1
- **Why it helps:** "every landing matches" comes with what it covers.

## What worked well

- **The order documentation.** "Order within a frame", "Which triggers see a
  trigger's events" and the clocks' table were exact: the first full
  comparison (3,126 landings and the end state) matched.
- **Pure rule functions.** eventMatches, causeMatches, evaluate, test and
  pathSlowdowns answer on synthetic inputs, so the compiler asks them instead
  of repeating their rules, and NeedsSituation separates a constant of the
  build from a value of the fight without any list.
- **The readings registry** (`efsim assumptions`): one place to pin which of
  42 reads in timeline/ the core is written for, and to refuse any other.
- **edit.ts** for batches of edits, and `runstate.ts wait` for the queue.

## Outcome (round 110)

- 1 (What each read inside a landing sees is only in landHit's code): closed: lean-core.md "Settled rules" has what each read sees
- 2 (An Arts Burst on a Combustion's last frame takes its last tick away): closed: a burst leaves the last tick (e638cb2f, status.ts `withDueTicks`)
- 3 (A dozen small rules live only where they are applied): closed: lean-core.md "Settled rules"
- 4 (The assumptions a run prints describe an older engine): closed: rules.ts `timelineAssumptions` words the run's own readings (78eb6401)
- 5 (A five-minute bench waited 66 minutes for an exclusive ticket): closed: a short job under with-lock does it, as the history's lean-cost.ts runs show; once (hit by one report, and a fix costs more)
- 6 (A commit chained after anything skips the unlinted-TypeScript check): done (1131da99): agent B: every `git commit` of a call is judged, one of TypeScript behind another command than git's refused
- 7 (The heredoc guard takes a shift operator for a heredoc): done (727e25ef, fd7dc5f7): agent B: a heredoc has a line after its `<<`, so a shift operator in a one-line command passes
- 8 (The compiler reached past the engine's façade): closed: packages/lean replaced that prototype's compiler
- 9 (The check that the comparison can fail was left in scratch/): closed: tests/slow/lean-mutations.test.ts
