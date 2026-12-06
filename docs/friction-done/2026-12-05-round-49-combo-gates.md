# Round 49 combo gates (2026-12-05)

Task: the combo windows the replay finds shut at a logged press (in-game test 60's rest, `trigger` against `ready`;
Typhoeus's Sign windows; the rest by opener), on the round 49 gates branch from 742795d.

## 1. Measure, smoke and team-ab each wait 10–25 minutes for the lock, one after another

- **What happened:** a kit change (Typhoeus) and an engine reading (combo-window-press) each took a measure, a
  variant measure, a second variant measure after a refinement, `npm run smoke` and `node scripts/team-ab.ts --base
  742795d`, then a final measure for the round-43 gate rows: seven locked jobs from one worktree, each queued behind
  other agents' premerges and snapshots (waits of 10, 11, 13, 20 and 24 min in this round's logs), about two hours of
  wall time for under 40 minutes of work. The first smoke waited 13 min and ran after the change it was meant to check
  had already been refined.
- **Cause:** every one of these jobs takes the shared lock in full; a worktree's tickets queue one behind the other
  (with-lock says "each one behind the others"), and the variant run replays the plain tree again when an earlier
  run of the same code at another snapshot (the kit-only one) can't be reused because one engine file differs.
- **Suggestion:** let `npm run measure -- --variant <id>=<r>` also run smoke's kit tests and team-ab's identity step
  for the variant's code in the same ticket (`--with-smoke`, `--with-team-ab <base>`), so a reading's whole
  evaluation is one queue wait; and let with-lock's `--status` say for each of this worktree's tickets which later
  ticket would make it redundant (same code, a superset of work).
- **Files:** scripts/measure.ts, scripts/team-ab.ts, scripts/smoke.ts, scripts/with-lock.ts.
- **Why it helps:** a reading or kit change is measured, smoked and team-abbed after one wait instead of three; the
  cost is a longer single run.

## 2. A kit trigger on `hit` of a combo skill fires on its entity's later ticks

- **What happened:** to end the max-Signs window when the combo converts the Signs I put the end on `{"event":
  "hit", "skills": [<the two combo skills>]}`; 1d91's window then closed at 14.43 s, long before the next combo,
  because Typhoeus's Barrage Array ticks are hits of the combo skill id. The other obvious form, a condition "her
  Signs below 8", was refused by the schema (`stackAtLeast` minimum 1, no `below`). The working form, a `cast`
  trigger with `delay: 35` (the arrowreload's frame), took three replays to reach.
- **Cause:** a hit's skill id is its cast's, whatever entity or tick dealt it, and neither the kit docs nor `efsim kit`
  says which hits of a skill are its entity's ticks.
- **Suggestion:** `efsim kit <operator>` lists per skill the hit ids its entities and ticks deal under it ("ticks:
  barrage_array tick ×18, under combo_skill"), and the trigger schema takes `hitIds` / `notTicks` on a hit event;
  docs/kit-process.md says that a `hit` trigger on a skill fires on its entities' hits too.
- **Files:** packages/cli/src/commands/kit.ts, packages/data/src/kits.ts (the trigger schema), docs/kit-process.md.
- **Why it helps:** a trigger meant for a skill's own hit isn't fired by its ticks; one replay instead of three.

## 3. The windows view infers a press from a window disappearing

- **What happened:** after the press reading left the window open (`pressed`), tests/combo-windows.test.ts failed:
  `replay --windows` said "the window from 1.33 s ran out at 9.07 s unused" for a window a press had used. windowsview.ts
  windowLines diffs successive window states and calls a window "used" only when it vanishes at a press; I added a
  branch for the `pressed` mark and threaded it through replayrecord.ts TracedWindow.
- **Cause:** the window traces record states, not events, so every view re-derives what happened (opened, refreshed,
  pressed, expired, closed by its buff) from two snapshots, and a new state field breaks that derivation silently.
- **Suggestion:** the engine's openCombo and the press record a window event (kind, frame, the trigger or cast) on
  the trace (replayrecord.ts WindowTrace `event`), and windowLines prints the events instead of diffing states.
- **Files:** packages/engine/src/timeline/actions.ts, packages/engine/src/timeline/casting.ts,
  packages/logs/src/replayrecord.ts, packages/logs/src/windowsview.ts, packages/logs/src/gatesview.ts.
- **Why it helps:** a window rule changes without a view guessing it wrong; the gates' window stretches could read
  the same events.

## 4. A fixture field by id needs its directory, and a glob over fixtures/ is refused

- **What happened:** `jq … fixtures/*/zmdlogs-9c6e*` was denied (the glob reaches fixtures/holdout); I then wrote a
  scratch script over devFixtures for each question (the logged hits and casts around a moment).
- **Cause:** the fixture's directory (pending, root, holdout) isn't known from its id, and the safe readers
  (devFixtures) need a script.
- **Suggestion:** `efsim zmdlogs fixture <id> [--jq <expr>] [--around <s> --span <s>]`: a development fixture by id
  (refusing a hold-out unread), its JSON or a jq expression over it, and `--around` the logged hits and casts near a
  moment (the probe this round kept in scratch/before-press.ts).
- **Files:** packages/cli/src/commands/zmdlogs/ (a new view), packages/logs devFixtures.
- **Why it helps:** no glob near the hold-outs, no scratch script for a look at a log.

## What worked well

- `zmdlogs replay --windows <op>` with its "the window's last opening, −11.75 s from the logged press" made each shut
  press's cause readable in one call; `zmdlogs gates --kept-from <ref>` gave the base's shut list without a replay.
- `--variant` beside the plain tree separated a reading's own effect; the first form's hold-out loss showed up at
  once and the refinement reran the same way.

## Outcome (round 50)

- 1 (Measure, smoke and team-ab each wait 10–25 minutes for the lock, one after another): done (877c463, bf7e101): `measure --with-smoke` and `--with-team-ab <ref>` run smoke and team-ab after the measure inside its one lock ticket, at its pinned code (smoke takes `--at`); `with-lock --status` names a ticket another of the worktree's tickets makes redundant.
- 2 (A kit trigger on `hit` of a combo skill fires on its entity's later ticks): done (eca0b11): `efsim kit` marks a world-clock hit as its entity's ticks (a `hit` trigger fires on each); the kit schema and docs/kit-process.md say so.
- 3 (The windows view infers a press from a window disappearing): carried (2026-12-05-backlog-after-round-50.md point 2): it needs a TimelineState field and its STATE_KEY rule, outside agent B's files.
- 4 (A fixture field by id needs its directory, and a glob over fixtures/ is refused): done (246138f): `efsim zmdlogs fixture <id> [--path] [--jq expr] [--around s [--span s]]` reads a development fixture by its id (a hold-out refused).
