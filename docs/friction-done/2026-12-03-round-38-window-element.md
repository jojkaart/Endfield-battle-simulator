# Round 38 combo window element: adopting `window-reaction` press (2026-12-03)

Task: round 38's combo window element agent (base 778220a). Adopt round 37's held-back same-instant rule for engine
assumption `window-reaction`, find the instant's tolerance from the logs, and explain 6271's worsening, fc63's
mismatches and Tangtang's late combo pairs. Branch worktree-agent-afd8f94cfaa23b21b.

## 1. The tolerance question had no view: a press's distance from its window's last opener, over every log

- **What happened:** the lead was "look for the instant's tolerance in the game". The answer is a table: every
  Arcane combo press whose window a reaction opened or refreshed last, with three columns. The frames between that
  reaction and the placed cast. The element the logged touch took (applied or consumed). The element the replay gave.
  `zmdlogs replay <f> --windows Arcane` prints one fight's WINDOW and press lines, so I wrote scratch/windows-all.ts.
  It runs the view per fixture, parses the text, and pairs each press line with its last WINDOW line and the logged
  touch's status. Writing and debugging it cost about 40 minutes. The parse broke once when a press line's
  "(natural infliction)" wording changed under the new default.
- **Cause:** the windows view is per fight and its lines are prose. The press line says which window it found, but
  three things are missing: whether the window's source is an opening or a refresh, the frames since that source,
  and the element the replay's touch took.
- **Suggestion:** add `--json` to `zmdlogs replay --windows`, one object per press with these fields: `pressFrame`,
  `windowFrom`, `sourceKind` (infliction / reaction / status), `opened|refreshed`, `framesSinceSource`,
  `consumedSource`, `elementTaken` and the logged touch's element. Also accept `--all`. A question like "how far
  after its opener is a press that took the consumed element" is then one jq line.
- **Files:** packages/logs/src/windowsview.ts, packages/cli/src/commands/zmdlogs.ts (its `--windows` usage),
  tests/combo-windows.test.ts.
- **Why it helps:** every round that touches a combo window's element or timing (rounds 30, 37 and 38 so far) can
  read the distribution without a scratch parser, and the parser can't drift from the view's wording.

## 2. A replayed cast has no logged press time, so a "logged press" rule needed its own plumbing

- **What happened:** one candidate rule was "the reaction at the logged press's ms". To try it I had to thread a
  `pressedAt` from logcasts.ts through ReplayedCast, ReplayCastOptions and castSkill's parameters. That is three
  files outside my list, kept as docs/tried/2026-12-03-window-reaction-refresh-or-logged-press.diff, about 30
  minutes. The rule then failed 6a02.
- **Cause:** the engine's cast carries only its placed frame. The log's event time is lost once the placement has
  run. A rule that compares the two can't be tried without new plumbing.
- **Suggestion:** keep the logged event's frame on the cast the replay places, as an optional field that only
  replay-assumptions readers read. It goes on the scheduled cast record logcasts.ts already builds, never read by a
  simulation.
- **Files:** packages/logs/src/logcasts.ts, packages/engine/src/timeline/casting.ts (the castSkill options),
  packages/engine/src/replay-assumptions.ts.
- **Why it helps:** "placed vs logged" readings (window element, cooldown slack, late presses) become a one-file
  variant. Risk: a simulation path might read it by mistake; a lint or type split keeps it log-check only.

## 3. `hits --against` says "0 hits changed" when a reading only moves replay-only landings

- **What happened:** 6271 got worse under the new default (1.8 → 2.1%). `zmdlogs hits 6271 --against
  window-reaction=consumed` printed no changed hit. The cause was two replay-only landings: a Solidification at
  100.73 s under `press`, and a Cryo burst at 105.03 s under `consumed`. I found them only by diffing `zmdlogs totals
  6271 --side replay` under both readings by hand.
- **Cause:** `hits --against` lists logged hits whose verdict or landing moved. A replay-only landing has no logged
  hit, so it is invisible there, and that is exactly where a status-chain change shows first.
- **Suggestion:** after the logged hits, `hits --against` adds a "replay-only" section: each landing present on one
  side only, with its time, operator, event and damage, matched by key and nearest time. measure's `--hits` gets the
  same lines.
- **Files:** packages/cli/src/commands/zmdlogs.ts (the `hits` branch), packages/logs/src/replayedhits.ts, scripts/measure.ts
  (`--hits`).
- **Why it helps:** a reading that changes the status chain (window element, burst order, consumption) is diagnosed
  in one command instead of two totals runs and a manual diff.

## 4. The lock queue: team-ab waited over half an hour, smoke and snapshots each about as long

- **What happened:** with four agents in the round, my measure, smoke, snapshots:update and team-ab each queued
  behind other agents' suites. team-ab waited 34 minutes and more before its 32-seed runs started. The measures of
  three logs (`--logs`) ran at once and carried most of the work. Already known (earlier reports' lock points).
- **Cause:** one lock for every heavy job. team-ab's seeds are a single kind of CPU job that could share the
  machine with a measure.
- **Suggestion:** let team-ab's seed runs take `--kind single` (with-lock's single-threaded slots, up to three side
  by side) when the identity check found one or two changed teams.
- **Files:** scripts/team-ab.ts, scripts/with-lock.ts.
- **Why it helps:** the last step before premerge stops costing half an hour of queue for a two-team run.

## What worked well

- The tried diffs: `tried.ts refresh` re-made round 37's held-back diff on the new base in one step, and `new
  --edits` kept both dropped variants with their Base lines.
- `measure --logs` (at most three, outside the lock) with `--variant file:CONST=value` answered each tolerance and
  rule question in a few minutes.
- `zmdlogs cooldowns … --within` put the Tower 25 COOLDOWN pairs of three operators side by side, which settled
  Tangtang's pairs as the stage's and not her kit's.

## Outcome (round 36)

- 1 (The tolerance question had no view: a press's distance from its window's last opener, over every log): done (24ff58d, f255c7b): windowPresses records, `zmdlogs replay --windows <op> --json / --all` (agent B).
- 2 (A replayed cast has no logged press time, so a "logged press" rule needed its own plumbing): done (43569e2): LoggedCast.pressedAt reaches castSkill as CastSkillOptions.pressedAt, read by nothing yet (agent B); the rule is the accuracy list's.
- 3 (`hits --against` says "0 hits changed" when a reading only moves replay-only landings): done (45a306b): after the logged hits, per fight the replay-only landings one side has alone or whose damage moved (replayedhits.ts replayOnlyChanges); 6271 under window-reaction=consumed names its two.
- 4 (The lock queue: team-ab waited over half an hour, smoke and snapshots each about as long): done (986f637): team-ab's seed runs take a short slot when one or two teams changed (seedsKind).
