# Round 96 agent D: the simulated player, in the lean core (2026-12-23)

Task: the player who notices things, not rules (docs/design/rules.md
"Noticing"), in the lean core, beside sets B and C on the shared branch
`lean-stage-2`; branch worktree-agent-a947087a87862d87a. The most costly
points come first. A suggestion says when it was tried.

## 1. Every rule of the player was held, some only by an example team

- **What happened:** I broke 23 places of the player one by one and each was
  noticed, so I called the rules tested. The review found seven held by the
  Akekuri team's comparison alone, and one by nothing
  (`noticing.rs is_noticed`'s `true`). The next edit of that team's list,
  which the searches keep improving, could have dropped those too.
- **Cause:** `lean.ts break` says which test files notice, and I read any name
  there as a pass. Nothing tells a rule's own test from a comparison, whose
  hold on a rule depends on what the example lists happen to do.
- **Suggestion:** `break` ends each place with one of three words: held by a
  rule's test, held by a comparison only, held by nothing; only the first
  exits 0. An option for the test files to run (`--tests <file>`), so that one
  is checked in seconds: my own loop over ten places with one test file took
  about 8 minutes, the 23 places with all of them about 2 minutes each.
- **Files:** scripts/lean-break.ts, scripts/lean.ts
- **Weight:** 2
- **Why it helps:** the brief's "a rule's test seen failing without it" is then
  what the tool answers.

## 2. The mutation test takes 9 to 12 minutes, evenly over 531 fights

- **What happened:** two lines of its UNSEEN list were obsolete with the new
  player. Finding that out and checking it were two whole runs.
- **Cause:** each made-up fight tries every place not seen yet, and every
  listed one each time. No fight is slow; there is no way to ask about a few
  places.
- **Suggestion:** as set A's report point 2 (b), a regex of places. Besides
  it, not tried: the listed places need trying only until one fight sees them,
  so the test could stop playing them once it has.
- **Files:** tests/slow/lean-mutations.test.ts, tests/helpers/lean.ts
- **Weight:** 1
- **Why it helps:** every set of the stage ends with this test.

## 3. The same engine file was rewritten by another round at the same time

- **What happened:** the compiler needs what a list's cues read, so I took that
  out of noticing.ts as `readThings` and moved the delays into tables. Round
  98 meanwhile made `tight` an ordinary profile in the same functions, on a
  branch I could see only after its first commit. The core's player was
  finished and reviewed, and then waited for both that round and round 97.
- **Cause:** the three changes concern one rule, who presses what and when,
  and were given out as three tasks by what they were for, not by the
  functions they change.
- **Suggestion:** before a brief on the player goes out: `node
  scripts/runstate.ts --touching packages/engine/src/planning/noticing.ts`,
  and with a hit, the engine's change first and the core's port after it, by
  the same agent.
- **Files:** docs/friction/README.md, docs/review.md
- **Weight:** 1
- **Why it helps:** one port instead of three, and one review of it.

## 4. A made-up fight's frames are found by running it

- **What happened:** most of my rule tests first failed on the expected
  frames: how long a window lasts, when the skill before lets go, which
  frame's draw is quick enough for `casual`. For the last I printed ten fights
  and picked a frame whose draw was.
- **Cause:** the engine's run gives the frame, so a wrong expectation is only a
  detour; but a test that needs a quick or a slow draw has no way to ask for
  one.
- **Suggestion:** a helper beside `follow` in tests/helpers/lean-rules.ts that
  gives the first frame from f on whose draw lies in a range for that seed
  (`policyDelay` with the stream's hash, one line). And the defaults a made-up
  skill has (30 frames, the next press after 20, the hit on 5; a combo window
  6 s) in the header of scripts/lean-kits.ts.
- **Files:** tests/helpers/lean-rules.ts, scripts/lean-kits.ts
- **Weight:** 1
- **Why it helps:** the test then says "a quick draw" instead of a frame that
  the next change of a stream makes wrong.

## 5. 50 equal random fights had never met the rule they were run for

- **What happened:** 50 fights of random teams with Laevatain or Yvonne were
  equal, and I took the port for proven. Not one had the player take anybody
  back: they started without ultimate energy, and a minute brought none. With
  full energy the second fight differed.
- **Cause:** `random` says how many fights are equal, not what happened in
  them.
- **Suggestion:** its last line counts what the fights had: presses by kind,
  changes of control, reactions, Staggers, rules followed. A zero there is
  seen at once.
- **Files:** scripts/lean-random.ts
- **Weight:** 1
- **Why it helps:** "300 fights equal" is only worth what they contained.

## 6. `lint:changed` names tests it doesn't run

- **What happened:** its line "packages/lean/ changed: … tests/slow/lean-builds.test.ts
  …" ends in `EFSIM-DONE lint-changed pass`, but the four tests/slow files in
  it never ran. I told the lead they had passed; one had been failing since the first
  merge after the port.
- **Cause:** the source-scan list goes to the default vitest configuration,
  which leaves tests/slow out without a word.
- **Suggestion:** say "not run (tests/slow): <files>, <command>" for them, or
  run them within the budget as it does named tests.
- **Files:** scripts/lint-changed.ts, scripts/registry-checks.ts
- **Weight:** 1
- **Why it helps:** a pass line that lists a file is read as that file's pass.

## 7. `lean.ts speed --against` can't cross a change of what the core is given

- **What happened:** the player became an argument of the rule compiler. A
  commit from before it ignores the argument and plays `tight`, this tree the
  player that was asked for, and nothing says so. A time a landing allows for
  other fights, but not for another way of playing them.
- **Cause:** the script calls the old commit's modules with today's arguments.
- **Suggestion:** it prints beside the times what each side played (presses
  and landings a run), so that a difference in how they play is seen, not
  read as speed.
- **Files:** scripts/lean.ts
- **Weight:** 1
- **Why it helps:** speed before and after is asked of every set.

## Outcome (round 110)

- 1 (Every rule of the player was held, some only by an example team): in the backlog (2026-12-24-backlog-after-round-110.md point 3, share 1)
- 2 (The mutation test takes 9 to 12 minutes, evenly over 531 fights): in the backlog (2026-12-24-backlog-after-round-110.md point 6, share 1)
- 3 (The same engine file was rewritten by another round at the same time): in the backlog (2026-12-24-backlog-after-round-110.md point 8, share 2)
- 4 (A made-up fight's frames are found by running it): in the backlog (2026-12-24-backlog-after-round-110.md point 7, share 1)
- 5 (50 equal random fights had never met the rule they were run for): in the backlog (2026-12-24-backlog-after-round-110.md point 4, share 1)
- 6 (`lint:changed` names tests it doesn't run): done (8738e2c0): agent B: lint:changed names the logs suite's files at its end as not run, with their command
- 7 (`lean.ts speed --against` can't cross a change of what the core is given): in the backlog (2026-12-24-backlog-after-round-110.md point 5, share 1)
