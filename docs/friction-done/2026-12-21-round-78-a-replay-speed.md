# The log replay path faster (2026-12-21)

Task: speed round 78, agent A. Make the log replay faster (`zmdlogs totals c77c`, d572, measure's replay seconds) with every number unchanged. The proof was identity against base 17fc5628. Branch: worktree-agent-a022cb9dc4f5b2ab3.

## 1. Benches under load can't decide a change of a few percent, and nothing says so

- **What happened:** the last pair of changes was 77eade61 (a refused press's words made only when read, and startsBy for the unlogged step) plus 1f10f60a (heldTicks returns early).
  - The c77c bench gave ×0.98 CPU, below the round's 3% bar.
  - The profile of the same code put makeCast at 4.17 → 2.95 s of a 16.8 s sample (about 7%), and inferredPress's earliestStart at 1.34 s → 0.
  - The load was 6–10 on 4 CPUs. The final bench's two head runs of c77c were 16.9 and 20.6 s, a 22% spread within one side.
  - A locked bench was no way out. identity's queue in the same hour was estimated at ~130 min behind another worktree's exclusive bench.
  - I reported the pair as "below the bar, the lead's call". The lead then kept it on the profile's evidence.
  - It cost one bench pair (~2 min), an extra profile, and a judgement the tools could have made.
- **Cause:** bench prints medians and a ratio. It never compares the difference to the spread of runs within each side, so ×0.98 reads as a measured 2% when it is noise either way. The brief's bar is phrased in bench ratios only.
- **Suggestion:**
  - bench's table adds each side's spread, (max − min) / median. Where the ratio's distance from 1 is less than the larger spread, it prints "undecided under this load: use `--lock`, more runs, or `profile.ts --base` per function" in place of the bare ratio.
  - docs/design/tests.md's speed paragraph says that a sub-3% bench under load is settled by the profile's per-function times at both commits (`node scripts/profile.ts --base <ref> -- <command>`), quoting that function's line.
- **Files:** scripts/bench.ts (its table), docs/design/tests.md.
- **Why it helps:** a speed round's keep-or-drop decision stops resting on noise. The risk is none; it is a printed line.

## 2. No view lists the replays one log's check runs, and why each runs

- **What happened:** to see where c77c's time went, I needed to know how many times replayOnce runs and why.
  - The answers were: c77c 20 runs, 12 of them cutTails reruns; d572 40 runs, 32 of them cutTails reruns; 6271 14 runs, 8 of them cutTails reruns.
  - The reaction-level pass repeats the whole sequence.
  - The lever was here: resuming those reruns from a snapshot gave d572 ×0.84.
  - Getting the numbers took a temporary counter in buffreplay.ts and an `EFSIM_RESUME_DEBUG` print in replayrun.ts. Both had to be removed before each commit.
  - `zmdlogs which "how many replays does one log's check run, and why each"` finds only the several-targets replay count of `hits --targets`.
- **Cause:** the run structure is spread over several functions:
  - replayKitBuffs: main run, inferred-press rerun, cutTails' rounds, holds rerun, unlogged rounds, crit "always" run;
  - logBuffReplay's passes: reaction levels and ramp bounds.
  
  No record of them exists.
- **Suggestion:** a ReplayProbe `runs` sink. replayOnce appends one entry per call: {pass, why: main | inferred | cut k | holds | unlogged k | crit, steps, resumedFrom step or none, ms}. `zmdlogs replay <fixture> --runs` prints the entries and per-reason sums.
- **Files:** packages/logs/src/replayrun.ts (replayOnce, ReplayPass), packages/logs/src/buffreplay.ts (replayKitBuffs, the reasons), packages/logs/src/logcheck.ts (the passes), packages/cli/src/commands/zmdlogs/replay.ts.
- **Weight:** 2
- **Why it helps:** the next speed or replay-structure question is one command, not instrumentation to add and remove. The cost is a few counters, off unless the probe is set.

## 3. replayOnce's loop state lives in many closure locals, so saving and resuming it meant hunting for each one

- **What happened:** the resume change (95ef379b) had to save and restore everything replayOnce's step loop mutates:
  - `st`;
  - the skipped, unlogged and pending arrays;
  - `heldUntil`;
  - the recorder's maps, its Stagger windows and stops (a deep copy);
  - the landing watch's state.

  These are spread over a function of several hundred lines, plus two factories (replayRecorder, landingWatch) that kept their state in closures. I had to add `save()` and a `from` parameter to both. Each missed field would have shown only as a different replay record on some log. That made identity on three logs after every edit the only safety net (about 2 min each, about ten times).
- **Cause:** the loop's state was never one record; it grew local by local.
- **Suggestion:** gather replayOnce's mutable loop state into one `ReplayLoopState` interface. The recorder and the landing watch expose theirs as fields of it, so a snapshot is that record's copy. A test can then check that a resumed run equals a fresh one by comparing records, not whole replays.
- **Files:** packages/logs/src/replayrun.ts (replayOnce, landingWatch), packages/logs/src/replayrecord.ts (replayRecorder).
- **Why it helps:** the next change to the loop (a new mutable local) can't silently break resuming. The risk is a move, so it needs an identity check.

## 4. `zmdlogs list --costs` falls back to main's answers, not to the nearest measured ancestor

- **What happened:** my measure was queued at 9b5bc43e. Two small commits landed while it waited. `zmdlogs list --costs` then printed every log as "measured at main", the base's seconds, though 9b5bc43e's answers were kept and nearly the same code. Getting my head's replay seconds took a second full measure (133 logs, ~33 min of workers estimated at queue time).
- **Cause:** list --costs looks at this tree's code, else HEAD's, else main's. Other views walk back to the nearest kept commit (answercache.ts nearestKeptCommit, as smoke's moved logs and the `--kept-from` views do).
- **Suggestion:** list --costs falls back through nearestKeptCommit before main, and says which commit it read ("measured at 9b5bc43e, 2 commits back").
- **Files:** packages/cli/src/commands/zmdlogs/list.ts (its --costs branch), packages/logs/src/answercache.ts (nearestKeptCommit, read only).
- **Why it helps:** a speed agent sees its replay seconds without measuring again for every small commit. The risk is none: the commit it read is printed.

## What worked well

- `profile.ts --no-lock` with `--children f:d`, `--lines f` and `--alloc` found every hot spot: the JSON signature, sample's per-kit filter, onesided's 3.5 GB quadratic copy, and the reruns.
- identity on three logs at once outside the lock (`--logs c77c,d572,6271`) was a fast check after every edit, and `--full` at the end proved the whole branch.
- `bench --at <ref> --at HEAD` gave paired numbers without a hand-made copy.
- Immutable states and buff lists made identity-keyed WeakMap caches safe with no invalidation logic.

## Outcome (round 84)

- 1 (Benches under load can't decide a change of a few percent, and nothing says so): done (5c8878ff): agent B: bench prints the CPU's ratio pair by pair, its mean's 95% interval and `decided` or `UNDECIDED` with about how many pairs would decide (scripts/bench-noise.ts); a paired interval, not the spread suggested, which never shrinks with more runs. docs/design/tests.md sends an undecided change to the profile's per-function times.
- 2 (No view lists the replays one log's check runs, and why each runs): carried (2026-12-22-backlog-after-round-84.md point 14)
- 3 (replayOnce's loop state lives in many closure locals, so saving and resuming it meant hunting for each one): carried (2026-12-22-backlog-after-round-84.md point 15)
- 4 (`zmdlogs list --costs` falls back to main's answers, not to the nearest measured ancestor): carried (2026-12-22-backlog-after-round-84.md point 16)
