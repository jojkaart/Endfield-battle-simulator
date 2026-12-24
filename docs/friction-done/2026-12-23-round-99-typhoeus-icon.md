# Round 99: when Typhoeus's combo icon comes up (2026-12-23)

Task: decide from the logs whether a Sign at 8 made during her combo's
cooldown brings the icon at its end, compare the options over every log,
then build the answer. Result: it does, if she holds 8 Signs then (kit
assumption typhoeus-combo-kept, the event `comboCooldownEnded`). Branch: the
worktree agent-a46a907f7e7c02ce6, base 84dd44a4.

## 1. The rule in the table wasn't the rule the engine played, and no test or tool said so

- **What happened:** the table came from an offline probe that lays rules
  over the logged presses (20, 10, 3, 1 or 0 of 70 presses without an icon).
  My first engine form was meant to be its best row. It wasn't: the window's
  end was set at the Sign, and every stop before the cooldown's end moved it
  later, so the icon lasted 7–11 s instead of 6. All my tests passed, since
  none had a stop between the two. The reviewer found it by measuring each
  icon's length in the logs.
- **Cause:** the offline report and the replay never meet. The report reads
  collected rows; nothing compares its windows with those the replay opens
  once the rule is in the engine.
- **Suggestion:** a flag on typhoeus-icon-report.ts and
  cooldown-triggers-report.ts, `--against-replay`: replay a few logs at the
  current code and print each icon the report's named rule and the engine
  (BuffReplay.windowHistory) place or end differently, in world time. And
  one property test over the example fights: a combo window without
  `whileBuff` or `seconds` lasts 180 world frames from its opening.
- **Files:** scripts/probes/timing/typhoeus-icon-report.ts, scripts/probes/timing/cooldown-triggers-report.ts, tests/combo-windows.test.ts
- **Weight:** 2
- **Why it helps:** the gap between a decided rule and its code is where the
  review found all three of its errors.

## 2. A timer set to a future start is quietly wrong

- **What happened:** `comboWindow.until` may be written as "ready frame plus
  6 s" (combo-window-cooldown `ready` still does). Stops shift `until` as if
  the 6 s were already running, and a cooldown that moves later leaves it
  alone. Neither the field's comment nor the reading's says that an end
  counted from a later start breaks on every stop, so I copied the pattern.
- **Cause:** a state holds ends, not lengths, and clock.ts shiftWorld can't
  know that a timer hasn't started.
- **Suggestion:** one sentence at TimelineState.comboWindow and in
  docs/design/timeline.md: an effect that starts later is started later, by
  an event or a scheduled item, never written ahead with a shifted end. Then
  either rebuild engine reading combo-window-cooldown `ready` on
  `comboCooldownEnded` or drop it: the numbers round 94 got for it from the
  engine carry the same error (its offline table doesn't).
- **Files:** packages/engine/src/timeline/state.ts, packages/engine/src/timeline/actions.ts, docs/design/timeline.md
- **Weight:** 2
- **Why it helps:** the next "kept until X" rule starts from the right shape.

## 3. A kit edit's digest needs an environment variable nobody names

- **What happened:** lint:changed ran tests/kits.test.ts, which failed on
  the digest of the kit I had changed on purpose, so the commit guard
  refused the commit. The hint is `npm run snapshots:update`, a locked run of
  many minutes. `EFSIM_UPDATE_SNAPSHOTS=1 npx vitest run tests/kits.test.ts`
  does that file in 2 s; I found it by reading tests/snapshot.ts.
- **Cause:** round 71 let a new kit pass without an entry, not a changed one.
- **Suggestion:** `npm run snapshots:update -- --kits`: the kits' digests
  alone, no lock, named in the test's own message.
- **Files:** scripts/snapshots.ts, tests/kits.test.ts, tests/snapshot.ts
- **Weight:** 1
- **Why it helps:** every kit change that is committed in steps meets it.

## 4. A test that pins one frame of one seed's fight

- **What happened:** tests/policy-combo-cue.test.ts wanted Kay's press on
  exactly the frame after her icon stopped waiting, in one 60 s fight at
  seed 1. Under the new rule she presses two frames after, at each of seeds
  1 to 8. The claim (no second reaction delay) still held. It took a script
  over eight seeds to tell a broken rule from a moved fight.
- **Cause:** the assertion was the first number that worked, not the claim.
- **Suggestion:** done here (three frames, under the smallest delay of
  five). In docs/design/tests.md, next to the rule on examples: a test on a
  played fight asserts its claim's own bound, and names it.
- **Files:** docs/design/tests.md
- **Weight:** 1
- **Why it helps:** any engine change re-deals these fights.

## What worked well

- `measure --logs <three ids>` answers in half a minute, outside the lock,
  and lists the presses whose window turned.
- readySettings: every change of a ready frame already went through one
  function, so marking a cooldown as running was one line.
- The lean compiler refuses an event it doesn't know by name, with no edit.
- The review before the measure: it cost the lock one stopped run, not two
  finished ones on a wrong form.

## Outcome (round 110)

- 1 (The rule in the table wasn't the rule the engine played, and no test or tool said so): in the backlog (2026-12-24-backlog-after-round-110.md, "Waiting": free since round 106 is merged)
- 2 (A timer set to a future start is quietly wrong): in the backlog (2026-12-24-backlog-after-round-110.md, "Waiting": free since round 106 is merged)
- 3 (A kit edit's digest needs an environment variable nobody names): in the backlog (2026-12-24-backlog-after-round-110.md point 20, share 3)
- 4 (A test that pins one frame of one seed's fight): in the backlog (2026-12-24-backlog-after-round-110.md point 21, share 3)
