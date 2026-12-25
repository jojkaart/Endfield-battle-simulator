## 2026-12-25: Round 132: what a change breaks, asked for early and found in one run

Goal: seven friction points of rounds 124, 128 and 129 with one theme: what a change breaks shows only in premerge, one
failure at a time, 15 to 30 minutes each.

**Two causes underneath.** What was at risk was only named, in lines of up to 319 test files in the middle of
lint:changed's output, and smoke, the tests that play whole fights, was asked for after a timing rule but not after a
kit or the lean core. And tests of the tools pinned what one fight of today's kits happens to deal, so a right change
turned them red. Of these the ladder's test (tests/rule-searches.test.ts, "has no rung on which its own player cuts an
ultimate short") still depends on today's kits: another change can take its cut away, and it then says so and asks for
another list.

**What was done**

- smoke runs the slot, rule-list and repair tests too, each part to its end whatever failed before (50 → 53 files,
  179 s here at a load of 5).
- lint:changed ends with what is still to run. For a change that moves fights (a timing rule, a kit, the lean core) these are
  always two commands in order: smoke, then `premerge --only test,logs` before the last measure, every failure in one
  run, its passes premerge's. For any other change, the files it reaches without a pass: a few by name, more by that run.
  smoke names the same command, in place of two without the lock.
- The made-up kits' fights about who acts when (600) run at lint:changed for a changed timing rule, compiler or core
  (tests/lean-made-up-fights.test.ts). The file fails at 21c6cb75, the commit round 129 had to undo, and passes at 62a59c1f.
  A quarter of their skills have a channel now, round 129's case: 1,000 fights, one different, as meant.
- repair's test compares with the total of the same code; the ladder's test says when its fight no longer shows the cut.
- ESLint refuses `vi.mock`, whose module stays mocked for the worker's later files; the guard refuses a job started with `&`.
- What a taken jump's frame says stands at the field in both engines, no more: only a teammate's pause reads it as "how
  long ago", so two fields weren't clearer.

**Against the past** (the premerges kept since 2026-12-24, eight red suite runs, 63 min, 12 failing files): smoke as it is
now has 5 of them (search-beams, repair, rule-searches, slot, the synchronized loop) and the `vi.mock` rule prevents one
(rule-searches again). Four of the eight runs would have been green, 30 min. The other 6 (account, policy-combo-cue,
unaided, a pending log, the core's mutations and its random lists) only the early run of both suites finds, all at once.
**Added to an ordinary lint:changed:** nothing; for a changed timing rule, compiler or core about 20 s (32 at a load of 6.5).
Both runs still have to be started by whoever makes the change.

**The code review** found that the last line said nothing of the early run for a kit alone, where nothing names a test,
though six of the twelve files are found by it only; that smoke named other commands for it; that repair's second test took any total;
that no made-up kit had a channel though a doc said so; and `&` in arithmetic and a `case` refused. All fixed. Four faults
put in (a channel's frame in a stop, no channels in the core, the two others) are each noticed.

**Declined**

- A record of the kits each test plays (round 129 point 1a's own suggestion): a hook in both engines, and by name one
  kit already leads to 104 files. The tests that play whole fights are the group that matters.
- A helper that takes the first of several fights that shows a condition (1b): it fits one of the three tests; the other
  two needed another list and another kit.
- One function for the frame a skill is on (point 2b): it moves both engines, and belongs with known model error 9.
- `measure --clean` (point 4): measuring an uncommitted tree is its normal use, and premerge refuses one in seconds. One
  sentence for CLAUDE.md instead: read a commit's answer before the next call.
- New double counts in measure, and its test files by what got worse (round 128 point 1): one episode; the early run has both.
- A script for two test files in a given order, and the files that ran before a failing one (round 128 point 4b, 4c): with `vi.mock`
  refused, no known way is left for one file to reach another but the switches tests/setup-shared-data.ts names.
- premerge running the likely files first and stopping at a red: in the same history about 23 min won and 8 lost, and
  one failure at a time again.

Round 124's points 2 and 5 were done in round 127; the first is carried on here.

**Dead end:** the made-up fights say nothing of round 124's red (they pass at bac1e955): its fault was in the random
lists' cues, which stay in the logs suite (92 s).

**After the merge: the round's own report, points 1 to 3**

- **A commit of docs alone** ran 88 of 448 test files again (2,018 s of file time, tests/slow/lean-mutations.test.ts 733 of
  them), so the early run of both suites was half lost by the journal entry that follows it. Two modules named docs/ for
  nearly every test. A doc named from a module's own place ("../../docs/x.md") is now that one file in the key, as one
  named from the top is, and scripts/edit.ts takes `damagedText` from scripts/damaged-text.ts, which names no doc. Now: 49
  files, 277 s, none of the lean core's.
- **Against a pass kept that should have run again:** three tests on this checkout's own files (tests/test-inputs.test.ts "a
  doc of this checkout, changed": a changed assumptions.md, a file in a scanned folder, a journal entry). And once by hand:
  the 34 tests of the default suite that lost the folder, run in a copy where docs/ held only the two files their keys
  still name. 33 passed; the last failed for the new words of point 3, in its own expectation. The slow five weren't
  run so; they reach docs/ by the same imports.
- **Dead end that showed an old hole:** the same rule for every folder would have taken a scenario for one file, and a
  scenario names its builds' files. Six tests that name a scenario from the top were already so: a changed build left
  them their pass (tests/enemy-attacks.test.ts and catcher-p5.json). An example is now always its folder.
- premerge's step record names the files that failed (`StepRun.failed`), and `friction.ts summary` prints them.
- The made-up fights' last line counts the presses with a jump, a channel and a stop; their test asks that none is 0.
