# Round 55 agent B: Typhoeus's team (2026-12-06)

Task: accuracy round 55's owner's-team share. The leads were Typhoeus's three shut presses (00ae 54.97 s, 9c6e 26.13
and 53.47 s), Arcane's bias spread and then Typhoeus's and Kay's, and Liino's one-sided share in 8bca. Later the
coordinator added test 127's strict reading as a measure. Worktree branch from 9f17737.

## 1. Premerge was killed by the Bash tool's 2 h limit while it waited for the lock

- **What happened:** the first `node scripts/premerge.ts` (background, the maximum 2 h) waited 53 min for the
  lock, then ran the default suite (313 files, one real failure). It then queued again for the slow suite and was
  killed 41 min into that second wait ("killed by SIGTERM while waiting for the test lock"). The hand-back had to
  say "premerge did not finish", and the coordinator asked for a second run. That run took 99 min: the lock's turn
  came after 26 min for the default suite, 22 min for the timeout re-run and 15 min for the slow suite. It passed,
  but only about 20 min under the limit.
- **Cause:** premerge takes the test lock once per suite: the default suite, the re-run of timed-out files, and
  the slow suite. Each time it goes to the back of the queue behind other worktrees' suites. The Bash limit counts
  every wait. The estimate it prints at the start ("~58 min, give it at least ~86") covers only the first suite's
  wait.
- **Suggestion:**
  - Premerge keeps its lock ticket from the default suite through the re-run and the slow suite. A ticket that
    already ran its first suite goes to the head of the queue for the next one.
  - When the time left under its own deadline (an `--deadline` argument, default 2 h from its start) is below the
    next suite's estimate, premerge ends cleanly. It prints "EFSIM-DONE premerge incomplete" and the command to run
    it again; its reuse of passed suites already makes that run cheap.
  - Its first estimate sums all three suites' waits and runs.
- **Files:** scripts/premerge.ts, scripts/testlock.ts (the ticket's place), scripts/with-lock.ts (`--status`
  showing a kept ticket).
- **Why it helps:** an agent's final step finishes in one run, or says plainly that it needs another. A silent kill
  near the end of a round costs one more message from the lead and another one to two hours of queue. Risk: a held
  ticket delays other premerges by the slow suite's length. Promoting the ticket at each step, without holding the
  lock between suites, avoids that.

## 2. `gates --openers` showed one trigger's refusal of an event another trigger took

- **What happened:** the brief called Arcane's 47.73 s Nature burst in 9c6e "refused" as Typhoeus's Sign. It took
  that from `zmdlogs gates --openers`, which listed talent_sign_own's `by self` refusal of the burst. In fact
  talent_sign_team took the same burst as her 5th Sign; the Sign she lacked was a plain shot's on its second target.
  About 40 min went to chasing a trigger cooldown and the burst's source before a stack trace (`replay --trace-stack
  chr_0034_typhoea:signs`) showed the 5th Sign. b69cdd5 adds the refusal reason `openCombo` (a watched trigger that
  fired but whose window condition failed). That closes half of the problem: the view still prints a sibling's
  refusal with no sign that the event counted.
- **Cause:** TriggerRefusal records only refusals, so a view that lists them can't say "another trigger of the same
  owner took this event". The three Sign triggers (own, team, burst) split one game mechanic by source, so the
  same event is always refused by at least one of them.
- **Suggestion:** gatesview.ts's openers block prints a watched event's refusal line followed by
  "(taken by <owner>:<trigger> at the same frame)" when another watched trigger of the same owner fired on that
  event. It can read this from the stack changes (`stacks` events at the frame) or from a `TriggerFiring` record
  beside TriggerRefusal (state.ts; a record point: its STATE_KEY rule, its test). The cheaper first step needs no
  record: under each refusal, print the owner's stack values before and after the frame for the stacks its
  `openCombo` condition reads.
- **Files:** packages/logs/src/gatesview.ts (the openers block), packages/engine/src/timeline/state.ts and
  actions.ts runActions (only for a firing record), tests/trigger-refusals.test.ts.
- **Why it helps:** "refused" stops meaning "didn't count" in a brief. A lead quoting the view checks the stack
  line before writing the brief.

## 3. A replay change that moves no verdict surfaced a broken test only in premerge, two hours later

- **What happened:** landing.ts gainsOnOthers (52fe4f5) moved no verdict or total in its measure. Smoke passed
  apart from one example snapshot, and the four outside tests smoke named passed. Premerge's default suite then
  failed tests/replay-only.test.ts. It counts Typhoeus's power shots in 9c6e's kill gap: 3 → 4, because her 4th
  hover shot became a power shot with the Sign the rule added. The test reads 9c6e through `devFixture("9c6e")`.
  The measure showed 9c6e's shut presses moving (targets 6 → 5), but nothing pointed at that test. The fix took a
  minute; finding the failure took two premerge runs' worth of queue.
- **Cause:** `vitest related` on landing.ts reaches most of the suite, so an agent skips it.
  `scripts/test-inputs.ts --related` names tests by declarations, not by the fixtures they replay. measure prints
  "test files naming the moved logs" only for cli-ab `--placement`, and only for logs whose verdicts moved.
- **Suggestion:** measure (and smoke) print the test files that name a development log whose replay moved, even
  when no verdict moved. "Moved" means its hits record or its gates record differs between base and tree; both are
  in the answer cache. The test files are found by a scan for `devFixture("<id>")`, `fixture("<id>")` and the
  fixture's file name. This should be a `--named` line to run, as smoke's.
- **Files:** scripts/measure.ts (the summary's last section), scripts/test-inputs.ts (a `--fixtures <id…>`
  mode), scripts/smoke.ts.
- **Why it helps:** a replay-wide rule's test fallout shows before premerge, in seconds, from records measure
  already keeps.

## 4. Several-targets reads: which landing phases see only the first target is nowhere in one place

- **What happened:** the 9c6e 53.98 s press came down to landHit's gains phase reading only the first target's
  `consumed`. landOnOthers already ran each other target's applications and recorded `TargetLanding.consumed`; the
  gains simply never read it. Finding that took reading landing.ts end to end: the phases are functions of a
  `LandingScope`, and the split between landHit (first target) and landOnOthers (the rest) shows only in the code.
  docs/design/timeline.md says the landing reads a target's own facts. It doesn't list which phases do: statuses
  and consumption per target, but gains, triggers and SP from the first target.
- **Cause:** the per-target rule grew phase by phase (round 41's atItsTarget, round 55's gainsOnOthers). There is
  no table of "phase → which target it reads", and no test that fails when a new phase reads only the first target.
- **Suggestion:**
  - docs/design/timeline.md gets a short table of landHit's phases and the target each reads (first only, each, or
    the most of any).
  - A test in tests/target-statuses.test.ts walks a two-target landing whose second target alone meets each kind
    of condition (a gain's `if`, a trigger's `inflictionConsumed`, an SP grant's condition) and pins which ones fire.
  - The next agent checks the trigger events on the other targets first: an `inflictionConsumed` trigger (Typhoeus's
    sign_window) fires from landOnOthers' consumption only if the event is emitted there, and I did not verify that.
- **Files:** docs/design/timeline.md, tests/target-statuses.test.ts, packages/engine/src/timeline/landing.ts
  (only if the test finds a phase to fix).
- **Why it helps:** the three several-targets fights hold a large share of the one-sided damage (2.45% undecided).
  A table turns the next "why didn't the second target count" from a read of landing.ts into a lookup.

## 5. A reading per action of a kit took a scratch regex to measure

- **What happened:** test 127's strict reading needed `"onCooldown": "shut"` on the four openCombo actions that
  read typhoeus-combo-kept `trigger`, across three triggers and sign_window. `scripts/kit-edit.ts` takes one jq-like
  path per call, and `--variant <id>=<r>` only picks a reading the kit already has. So I wrote
  scratch/shut-variant.ts (a regex over the JSON), ran it, kept the diff with `tried.ts new` and restored the kit by
  hand. That was three steps and a restore that is easy to forget before a commit.
- **Cause:** kit-edit has no selector that matches several nodes, and a variant patch made from a kit edit needs a
  tree edit and a restore.
- **Suggestion:**
  - kit-edit.ts accepts a filter path that matches several nodes, e.g.
    `triggers[*].actions[kind=openCombo][reading.reading=trigger]`, with `--set onCooldown='"shut"'`, and refuses
    a path that matches nothing.
  - `node scripts/tried.ts new <slug> --kit-edit '<kit> <path> --set …'` writes the diff without touching the tree,
    as `--set` does for a constant.
- **Files:** scripts/kit-edit.ts, scripts/tried.ts.
- **Why it helps:** a kit reading's strict or loose form is measured in one command, and the tree is never left
  with a stray variant.

## 6. Which presses a variant shut needed two `gates --all` runs and a diff

- **What happened:** measure's "Time gates" line gave combo window shut 20 → 28 per group, but the coordinator
  asked which presses depend on the edge. I ran `tried.ts run <diff> -- zmdlogs gates --all --operator Typhoeus`
  and the plain view, then diffed their "with the window shut (…)" lines (two background runs, about 10 min).
- **Cause:** measure keeps each development log's gates record for both sides but prints only the counts.
- **Suggestion:** under the Time gates line, for the development group only, measure lists each press that turned
  shut or open (log, time, operator), at most 20, and then a count. Hold-outs stay counts only.
- **Files:** scripts/measure.ts (the Time gates section), packages/logs/src/gatesview.ts (a row key to compare).
- **Why it helps:** a window rule's variant names its cases in the same run that counts them, which is what a
  report to the owner needs.

## What worked well

- `zmdlogs replay --trace-stack owner:stack` and `casts --event-lags --verbose` decided the two Typhoeus leads in
  minutes once I used them.
- `npm run measure -- --variant-patch` on a kit-only diff measured just her 25 logs and the hold-outs. The answer
  cache made the plain side free.
- `node scripts/at-commit.ts <ref> --run scratch/x.ts` gave the base's view of 9c6e's kill gap in one command.
- team-ab's identity step said "unchanged" without a 32-seed run.

## Outcome (round 56)

- 1 (Premerge was killed by the Bash tool's 2 h limit while it waited for the lock): done (7126f60): premerge's one
  ticket and budget (agent A).
- 2 (`gates --openers` showed one trigger's refusal of an event another trigger took): done (f1218dd): a refusal names
  the sibling trigger that took its event, WatchedFiring (agent B).
- 3 (A replay change that moves no verdict surfaced a broken test only in premerge, two hours later): done (dc334fd,
  a2c921b) but its smoke part (carried: 2026-12-06-backlog-after-round-56.md point 3): measure's moved-logs section
  names the test files that replay them, `test-inputs.ts --fixtures` a log's test files; smoke replays no log (agent
  A).
- 4 (Several-targets reads: which landing phases see only the first target is nowhere in one place): done (62ce821): a
  table in docs/design/timeline.md and a two-target test pinning it (agent B); the phases that may need each target
  are on the backlog's accuracy list (they move verdicts).
- 5 (A reading per action of a kit took a scratch regex to measure): done (c9171d0): kit-edit paths take `[*]` and
  `[?field=value]` (one edit, several nodes, a diff printed), and `tried.ts new --kit-edit` keeps such an edit as a
  tried diff (agent C).
- 6 (Which presses a variant shut needed two `gates --all` runs and a diff): done (1c5b030): measure lists the
  development combo presses whose window turned shut or open after its Time gates lines, from the kept gates records
  (00ae, 1d91 and fc63 under the round-55 Typhoeus diff: 3 shut, 0 open) (agent C).
