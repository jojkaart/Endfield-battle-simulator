# Round 31: Tangtang, Last Rite and Kay (2026-12-02)

Task: accuracy round 31's lead "what round 30 left on Tangtang, Last Rite and Kay" (94e2's Mirage, Tangtang's
one-sided error, Kay's 2495 values), base main 63aa0c0, worktree branch of agent-a27c5bee1e4cf6675.

## 1. No record says why a landing opened a new cast instead of joining the running one

- **What happened:** 9c13's 40.68 s Waterspout tick (the twelfth of Tangtang's 33.57 s battle skill, across her own
  ultimate's stop) became a new battle skill at 39.91 s that used up her Whirlpool. `zmdlogs casts 9c13 --choices`
  printed only the new cast's opening choice ("window: the chain step after combo_skill@36.29"); why the join to the
  running cast failed took reading placeWith's join stage (onTime, onItsWay, rekeyed, superseded, entityLate, toCome,
  worldToCome, pressed, pastChannel, used) and working out by hand that `elapsed` leaves out the operator's own stops
  (`others`), so toCome was false (about 40 minutes).
- **Cause:** PlacedJoin records a join that happened, never one refused; the join stage has a dozen conditions whose
  values exist only inside the loop.
- **Suggestion:** a refused-join record per landing that opened a cast while its key had a running cast (the running
  cast, elapsed / due, and which condition failed: superseded, toCome false with entityElapsed, pressed, pastChannel,
  used), printed by `zmdlogs casts <fixture> --choices` beside the opening choice ("JOIN? refused: toCome (elapsed 5.8
  s > longest 4.5 s + slack; own ultimate stop not counted)").
- **Files:** packages/logs/src/logcasts.ts (placeWith's join stage, a `refused` field next to PlacedJoin),
  packages/logs/src/views.ts or the casts view's formatter.
- **Why it helps:** every placement lead of a landing "placed as another cast" starts with that question; the
  answer would be one line instead of a read of 300 lines.

## 2. A LAND line's replayed value isn't the check's reading in a crit-unknown log

- **What happened:** in 94e2 (no crit flags in the log) every Last Rite and Tangtang LAND line read ×1.5 below its
  logged value (ultimate 100,104 against 150,157), so I first hunted a missing 50% buff; `zmdlogs differences 94e2`
  and `zmdlogs check` showed all of them plain. The LAND value is the non-crit reading; the check took the crit one.
- **Cause:** `[crit no: none]` on the LAND line says the landing took no crit flag, not that the value shown is the
  non-crit reading of a hit whose crit the log doesn't give.
- **Suggestion:** where the logged hit's crit is unknown, the LAND line names the reading the check matched (`=
  logged 150157 (crit reading ×1.50)`), or prints both values.
- **Files:** packages/logs/src/buffreplay.ts or the replay formatter (formatBuffReplay's LAND line).
- **Why it helps:** a ×1.5 everywhere reads as a missing buff; one word saves a detour.

## 3. Per-command help: `efsim zmdlogs hits --help` prints the whole CLI usage

- **What happened:** to find the trace option I tried `--trace` and `--trace-kit-buff` (both silently printed
  nothing) before grepping `zmdlogs replay --help`'s full output for "trace" (`--trace-buff`).
- **Cause:** an unknown option of `zmdlogs replay` is ignored, not refused, and `--help` on a subcommand prints the
  entire usage.
- **Suggestion:** refuse an unknown option of a zmdlogs view with the nearest known ones ("--trace-kit-buff: unknown;
  did you mean --trace-buff, --kit-buff?"), and `efsim zmdlogs <view> --help` prints that view's lines only.
- **Files:** packages/cli/src/commands/zmdlogs.ts (its option parsing and usage).
- **Why it helps:** silent no-ops on a misspelled option cost a rerun each and can mislead (an empty TRACE reads as
  "never changed").

## 4. Only one fixture lacks Stagger, and nothing says so

- **What happened:** 94e2's Mirage never fired because the replay made every basic cast's operator controlled; it took
  `zmdlogs control 94e2`'s first line ("no basic hit with Stagger names the controlled operator") and a jq scan of
  every fixture to learn that 94e2 is the only log without a single hit with Stagger (Ruan Yi's guard).
- **Cause:** the fallback (each basic cast's operator controlled) is silent in `zmdlogs replay` and in measure.
- **Suggestion:** `zmdlogs replay`'s header names the control source (Stagger, a trigger's landing, or the fallback
  "every basic cast's operator"), and `zmdlogs screen` flags a log with no hit with Stagger.
- **Files:** packages/logs/src/buffreplay.ts (formatBuffReplay's header), packages/logs/src/screen.ts.
- **Why it helps:** control decides Final Strike triggers, SP and poise; a log on the fallback should be visible
  before its numbers are read.

## What worked well

- `zmdlogs replay --trace-trigger` and `--trace-buff` found both mechanisms in minutes (the Mirage never firing; the
  spout Susceptibility's +120 frames at the stare).
- commit-hunks for one function of logcasts.ts at a time, and `measure --split commits` for the batch.
- `--kit-buff <b> --against-lanes`'s ENDS DIFFER lines laid the spout Susceptibility's ends out across five logs in
  one loop.

## Outcome (round 30)

- 1 (No record says why a landing opened a new cast instead of joining the running one): done (fae7011):
  LoggedCast.notJoined (placeWith's join stage, a record) and `casts --choices`' "not joined to …" on the CAST line:
  the running cast, elapsed and entity elapsed against its span and whole action, and each condition that failed.
  Rerun at the base first: 9c13's 40.68 s tick already joined the 33.57 s cast (round 31's entity-clock rule); the
  record covers the next such case (c3c7 60.64 s in the test: "past its channel's end").
- 2 (A LAND line's replayed value isn't the check's reading in a crit-unknown log): done (85a6cf6): where the logged
  value is the landing's other crit reading (within 3%), the crit tag says so (94e2 33.90 s: "the logged value is its
  crit reading (×1.50 the replay's, the operator's crit damage ×1.50): the check tries both").
- 3 (Per-command help: `efsim zmdlogs hits --help` prints the whole CLI usage): done (ab80630): `efsim zmdlogs <view>
  --help` prints that view's usage blocks (49 lines for replay, not 718), an unknown option's refusal names the
  nearest options, the view's first, and the unread warning names the views that take it. Rerun at the base first:
  `--trace-kit-buff` and `--trace` were refused on stderr ("zmdlogs has no option --trace"), not silently ignored;
  the refusal named no option near it. The per-subcommand option parse stays the backlog's
  (2026-12-02-backlog-after-round-30.md point 1).
- 4 (Only one fixture lacks Stagger, and nothing says so): done (85a6cf6): `zmdlogs replay`'s header says where the
  control comes from ("Control: from the log, 1 span(s) (0 shown by a basic hit with Stagger, 1 by a controlled-only
  trigger's landing: the log has no hit with Stagger)" in 94e2, or the fallback), and `zmdlogs screen` flags a log
  with no hit with Stagger (a preferred check).
