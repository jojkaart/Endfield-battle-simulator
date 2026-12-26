# Round 128: why the unaided simulation refuses what players did (2026-12-25)

Task: find which rule makes the simulation deal 21% less than the logged fights,
and mend what has a mechanism. Branch: worktree-agent-af751cc34bdf05689, base
c0ff2190, merged in 1632d556. Times are from the run's own record (08:10 to
14:31 UTC, waits included).

## 1. The round looked finished at 13:04 and was at 14:31: what the last checks find, they find one at a time

- **What happened:** from 13:04 I ran the closing sequence (measure with the
  unaided runs, snapshots, premerge) four times over. The snapshots' tests found
  a press lost in 8915 (Liino); the next measure's negative control a missing
  flight in 0eef; the first premerge a double count in 5082 (Yvonne's `barrage`)
  and three outdated bounds; the third premerge point 4 below. Each find was
  right, and each cost another measure and snapshots.
- **Cause:** half mine. measure had named tests/unaided.test.ts among the files to
  run before premerge, for 2ca3 and 5082, and I didn't run them, nor used
  `--with-named-tests`. But the list was 96 files long, with nothing to tell the
  likely ones from the rest. And the double count couldn't be seen there at all:
  the likely-loggedAs screen runs only in tests/slow/pending.ts and `zmdlogs
  differences`, so measure called 5082 "worse (plain 318 → 317)" and not why.
- **Suggestion:** (a) measure prints, beside the negative control, the
  development logs whose unexplained loggedAs pairs (packages/logs loggedas.ts
  `unexplainedLoggedAs`) are new against the base. (b) Its list of test files
  puts first those naming a log that got worse or whose unaided run moved most.
  (c) CLAUDE.md or the brief: a round's last measure takes `--with-named-tests`.
- **Files:** scripts/measure.ts, scripts/measure-worker.ts, packages/logs/src/loggedas.ts, tests/slow/pending.ts
- **Weight:** 2
- **Why it helps:** a kit change's double count shows with its first measure
  (Yvonne's flight had its own at 12:20; premerge ended at 13:48). The new record is one more
  describing extra: kept answers don't have it until `--fresh`.

Closed by round 132, 0fad5859: an early `premerge --only test,logs`, which lint:changed's last lines name after a changed
timing rule, kit or lean core, finds them in one run; (a) and (b) declined for that, one episode each.

## 2. A projectile's landing frame can't be checked with the views we have: they give back what the kit says

- **What happened:** the data gives a LaunchProjectile its frame and no speed, and
  some kits land it on the launch frame. The placement puts a cast where its
  first hit fits the kit's frame, so every view of "hit against its cast" agreed
  with the kit, right or wrong. I first wrote off Liino's volley as unmeasurable
  for that reason, and recorded it so; the negative control went over its bound, and
  it does fly, about 15 frames.
- **Cause:** only prose marks a landing frame as assumed. It stands in the kit like
  a frame read from the data; the notes of seven kits say it is the launch frame,
  for want of a travel time (Yvonne, Xaihi, Estella, Ardelia, Wulfgard,
  Snowshine's heal, Purrchena's gift box). Whether other kits have such hits
  without saying so I haven't counted.
- **Suggestion:** `efsim kit-census` lists the kit hits that come from a
  LaunchProjectile and land on its launch frame, unless the kit says how the
  flight was measured. scripts/probes/timing/flight-times.ts measures one from
  something that doesn't fly (a hit of the same cast, the steps either side, a
  logged buff); docs/kit-process.md should name it as the step for such a hit.
- **Files:** packages/cli/src/commands/kit-census.ts, docs/kit-process.md, scripts/probes/timing/flight-times.ts
- **Weight:** 2
- **Why it helps:** flights came to matter with the own-stop rule, which holds what
  is thrown. A new kit gets it right at once, and the old ones have a list. Not
  every one is wrong: a short flight may lie within the log's 0.1 s.

## 3. A trigger's hits can't say when they were launched, a skill's can

- **What happened:** Liino's volley comes from a trigger. I could give it the frame
  it lands but no `launch`, so her combo, which should stop only the shots not
  yet fired (`cancelHits`), also removes those in the air. It is known model
  error 7 in docs/open-problems.md, left because it needs both engines and a
  review.
- **Cause:** two forms for one thing. A skill's hit has `frames`, `launch`,
  `detached` and `thrown`; a trigger's `hits` action has a delay alone, and
  `cancelHits` drops by trigger whatever hasn't landed.
- **Suggestion:** `launch` on the `hits` action, with a skill hit's meaning,
  carried into the scheduled landing as `launchAt`; `cancelHits` spares what is
  past it. Both engines and the kit compiler, with a test on a made-up kit: a
  combo between launch and landing keeps the shot, one before the launch stops it.
- **Files:** packages/engine/src/events.ts, packages/engine/src/timeline/actions.ts, packages/engine/src/timeline/schedule.ts, packages/data/src/kits.ts, packages/lean/src/compiler/acting.ts, packages/lean/core/src/triggers.rs, packages/lean/core/src/schedule.rs, packages/data/kits/operators/chr_0035_liino.json
- **Weight:** 3
- **Why it helps:** mends a known error, and the next kit whose passive throws
  something needs no workaround.

## 4. A test file's mocks outlive it, and the order of the files decides who is hit

- **What happened:** tests/rule-searches.test.ts failed six tests in premerge and
  passed alone, with my change and without. tests/slot.test.ts had mocked
  `exampleChecks` in ruleruns.ts; the worker's cached guided.ts kept the mock.
  Mended in 5088a17c, but it cost a premerge (15 min) and about 10 min to find.
  My first check at the base even passed, and I nearly took the fault for mine:
  the files had run in the other order there.
- **Cause:** `isolate: false` (vitest.config.ts) shares modules between files.
  The rule in tests/setup-shared-data.ts names data, switches and variables, not
  `vi.mock`. `vi.restoreAllMocks()` looks like the remedy and isn't: in our
  vitest it leaves a `vi.fn()` of a mock factory as it is. And vitest orders files
  by its cache of earlier runs, so the same command means different orders in two
  checkouts.
- **Suggestion:** (a) that header names `vi.mock`, with slot.test.ts as the form: the
  factory's `vi.fn(real.x)`, and `mockReset()` in `afterAll`; a registry test
  fails a file with `vi.mock(` and no `afterAll` that resets. (b) `node
  scripts/test-order.ts <a> <b>`: the named files in one worker in that order,
  and the reverse. I did it with a config of 20 lines whose sequencer sorts by a
  list in a variable, and it reproduced the failure each time. (c) premerge
  names the files that ran before a failing one in the same worker.
- **Files:** tests/setup-shared-data.ts, scripts/test-order.ts (new), scripts/vitest-progress.ts, scripts/premerge.ts
- **Why it helps:** "passes alone, fails in premerge" becomes one command. Only
  slot.test.ts uses `vi.mock` today, so (a) is cheap now.

Closed by round 132, 3cf69b80: ESLint refuses `vi.mock` but where a file says how it gives the functions back; (b) and (c)
declined, since no other file can leave one.

## 5. The journal took a number nobody had measured

- **What happened:** I drafted the entry while the measures were still running and
  filled it in afterwards. One figure ("4,558 → 4,557 landings") I had put in
  without any run behind it. I noticed on rereading, before the merge, and took
  it out; nothing would have caught it.
- **Cause:** my mistake. What made it easy: a draft has no mark for "number to
  come", so a gap and a finished sentence look alike. `npm run journal` refuses
  the template's own placeholder only while the whole entry is unwritten.
- **Suggestion:** a mark for an open number, `(?)`, which `npm run journal` and
  `npm run check` refuse with its line; the template says to write it wherever a
  run hasn't ended.
- **Files:** scripts/journal.ts
- **Why it helps:** the entry can still be drafted early, and an open number can't
  pass as a measured one. It doesn't stop someone from inventing one.

## What worked well

- The checks at the end. The negative control, the double-count screen and the
  8915 test each found a real error of mine that the scoreboard's means hid.
- `measure --variant-patch`: each kit's flight measured alone against one base,
  which showed that attack 2's alone cost the hold-outs.
- The review of the own-stop rule before the merge, and one commit a point.
- `verify-at <base> --test`: it showed that a test I had just written passed
  without the change, so it proved nothing, and I took it out.
- The guard, which stopped a command naming the hold-out snapshot before it ran.

## Outcome (round 133)

- 1 (The round looked finished at 13:04 and was at 14:31: what the last checks find, they find one at a time): done by round 132, 0fad5859; its parts (a) and (b) declined there
- 2 (A projectile's landing frame can't be checked with the views we have: they give back what the kit says): done by round 129, ea7ceef9: `kit-census` lists such hits, docs/kit-process.md names the step
- 3 (A trigger's hits can't say when they were launched, a skill's can): done by round 129, 90e7baa8, with a kit buff in place of a new field: known model error 7 is fixed
- 4 (A test file's mocks outlive it, and the order of the files decides who is hit): done by round 132, 3cf69b80
- 5 (The journal took a number nobody had measured): dropped: a mark only helps whoever thinks of it; since 18ce65ba the code review looks up each number
