# Friction round 38, the slow-downs agent: placement moves exposing other errors, holds the placement can't read (2026-12-03)

Task: round 38's lead 1 (trigger and entity hits held into a combo's slow-down) and lead 2 (Liino's one-sided share),
on branch worktree-agent-aa8d8de9303f4ba6a from 778220a. Found Si's combo starts 8 frames late (batched slashes),
the fix held back (docs/tried/2026-12-03-si-batched-combo-starts.diff); added engine assumption fight-opening; one
advance.ts fix.

## 1. A worse log's cause took one cli-ab run each, by hand, for seven logs

- **What happened:** the batch rule's first measure listed 6 worse and 4 mixed development logs. For each I ran `node
  scripts/cli-ab.ts 778220a --hits-zones <fixture>` (and `-- zmdlogs totals`, `-- zmdlogs casts`) to learn why: c83c
  was an engine bug the old placement hid by coincidence (a tail cut's detached landing, fixed in advance.ts), db87 a
  teammate's press now placed after Si's combo (a Yinglung Edge layer lost), 6a02 and c7dd Corrosion a tick off.
  Each cli-ab run rebuilt both sides (2–4 min); the seven took most of an hour, while the lock queue held the next
  measure.
- **Cause:** measure names a worse log and its counts, never what moved in it; the zones view exists but per fixture
  and outside the measure.
- **Suggestion:** `npm run measure -- --explain-worse` (or a default for at most ~8 worse development logs): after the
  run, per worse or mixed development log, the `--hits-zones` summary (the modifiers that differ, counted, as
  `grep '^    [~+-]' | sort | uniq -c` gave me) and the totals' one-sided lines that moved, from the two replays the
  measure already made (no rebuild). Development logs only (hold-outs stay counts).
- **Files:** scripts/measure.ts, scripts/measure-worker.ts, scripts/cli-ab.ts (its hits-zones diff as a function).
- **Why it helps:** "keep, refine or drop" needs each loss's cause; the run has the data, so the answer comes with
  the measure instead of an hour later. Cost: the worker keeps each replay's hit zones for the worse logs.

## 2. The placement's held start doesn't read the hold readings the replay reads

- **What happened:** db87's Laevatain, pressed at 40.78 s before Si's combo (40.90 s), her frame-13 hit at 42.00 s:
  logcasts.ts heldStart walks back through Si's stop by its scales and puts her start at 41.53 s, after Si's cast.
  To test "teammates are held longer than the curve" I measured combo-operator-hold `4f` and `plateau-0.7`, but those
  readings change only the replay's clocks (timeline/clock.ts); the placement kept placing her at 41.53 s, so the
  variant couldn't fix the case it was meant for, and its measure answers a different question.
- **Cause:** combo-operator-hold (and the curve readings' operator part) live in clock.ts slowDown; castStart /
  heldStart / castTimeStops read only SkillTiming's scales (and combo-curve through withCurveReading).
- **Suggestion:** heldStart and newCastStart take the run's readings (readingOf, as the rest of the log check does)
  and apply combo-operator-hold's extra frames or curve to the stops of operators other than the stop's own; or, at
  least, `efsim assumptions --readers` marks a reading the placement doesn't read ("replay only") so a variant's
  author knows.
- **Files:** packages/logs/src/logcasts.ts (heldStart, castStart, newCastStart), packages/engine/src/timeline/clock.ts
  (the extra-frames rule as a shared function), packages/cli/src/commands/assumptions.ts.
- **Why it helps:** a hold reading measured once answers for both the placement and the replay; today a variant can
  look worse because the casts it would move stay where the old model put them.

## 3. "Enemy away" removes a landing's effects with its damage; the totals have no damage-only leave-out

- **What happened:** fight-opening `absent` (the enemy away before the first logged hit) cut the opening landings'
  SP and statuses too (b657 plain 149 → 134, its SP topped up 32 → 117; 7b54 −38 plain), while the evidence (Liino's
  volley checks CheckSquadInFight) speaks only of what isn't logged. The coordinator's general reason, "a replay-only
  hit whose effects the log also lacks", and the several-targets agent's cast tails need the same: a landing left out
  of the totals with its effects kept where the log shows them, decided per hit.
- **Cause:** fightTotals' only leave-out is `isAway` (enemyAway spans the replay also acts on); there is no
  totals-only list of landings with a reason.
- **Suggestion:** fightTotals takes a list of left-out landings with a reason kind (`opening`, `whiff`, ...) that the
  replay doesn't read, printed by `zmdlogs totals` as its own part ("left out: n landings, reason"), and measure's
  kind table counts it; each agent adds a producer, one shared consumer.
- **Files:** packages/logs/src/enginecheck.ts (fightTotals, openingAway), packages/logs/src/replayrun.ts,
  packages/logs/src/onesided.ts and views.ts (the totals view's parts), scripts/measure.ts (the kinds).
- **Why it helps:** two agents in one round wanted the same exemption shape and built none; a single place makes a
  reading like fight-opening measurable on the totals alone.

## What worked well

- `cli-ab --hits-zones`: one command named the kit buff behind each moved hit (db87's suit_atk02.edge 0.4 → 0.2).
- `zmdlogs casts --passes` and `casts --event-lags --all` settled in minutes that the placement, not the replay, put
  Laevatain late, and that Si's combo cast event is batched (+0.67 s median).
- The existing tail-cuts test already pinned c83c's final at its frame range, so the advance.ts fix had a test.

## Outcome (round 36)

- 1 (A worse log's cause took one cli-ab run each, by hand, for seven logs): done (0ab0a59): `measure --explain-worse`, per worse or mixed development log one digest from the rows --hits keeps: the moved hits by verdict change, the modifiers that differ tallied by kit buff and zone, the landings' moves, the totals' landings that moved most.
- 2 (The placement's held start doesn't read the hold readings the replay reads): done (0a50c44, 2389ac8): clock.ts operatorHeldStops, read by logcasts.ts placeWith (agent B); the readings' new measure is the new backlog's accuracy list.
- 3 ("Enemy away" removes a landing's effects with its damage; the totals have no damage-only leave-out): done (436a8c8): enginecheck.ts totalsLeaveOuts, fight-opening's `damage` reading its first producer (agent B); its measure is the accuracy list's, its kind line the new backlog's point 2.
