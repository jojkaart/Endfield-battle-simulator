# Purrchena's level, second events and chance outcomes (2026-12-01)

Task: Purrchena's accuracy (round 27): 99fb's exported level, her second cast events, and delayed triggers'
conditions (her kit, Xaihi's, the rule for Kay's); branch worktree-agent-af4aa3f039322fb45.

## 1. The replay's chance outcomes were seed 1's rolls, silently, and a measure judged a placement rule by them

- **What happened:** taking Purrchena's second ultimate and combo events for entity events (a rule the data and
  every log support) measured 99fb plain 222 → 191, as the round-26 attempt had (docs/tried/2026-11-28-entity-events.diff
  read it as "the second cast's effects are what the log lists"). Only after reading the hits did it show: her
  Prezzies' rolls (`choose` actions, actions.ts) draw from one seeded stream, so removing a cast before them re-dealt
  every later roll; at seed 1 the Ambassador whose Arts Susceptibility and set DMG the log lists on teammates was no
  longer rolled. A hand-made seed patch measured both rules at seeds 1, 7 and 13 (99fb 191 / 225 / 193 against
  222 / 224 / 223): the "loss" was luck plus the extra rolls a bogus second cast gets. About an hour, and the earlier
  round dropped a right rule on it.
- **Cause:** nothing tells that a replay landing came from a roll (the replay view says "replay only", not "rolled");
  the replay's `choose` and `chance` outcomes weren't read from the log at all; measure has no way to say a change's
  effect is seed-dependent.
- **Suggestion:** (a) the replay view marks a landing whose path came from a roll (`ROLLED` on LAND lines, with the
  trigger and option), and `decisions` counts rolled landings per operator; (b) `measure --seeds 1,7,13` (the
  replay's scenario seed: replayrun.ts replayOnce options) prints each log's change per seed, so a rule's effect
  that flips with the seed shows before a diff is dropped; (c) the log-read outcomes this round added
  (packages/logs/src/choices.ts, TimelineScenario.loggedChoices) extended to `chance` triggers (actions.ts's other
  draw) where the log shows their effect.
- **Files:** packages/logs/src/views.ts, packages/logs/src/decisionsview.ts, scripts/measure.ts,
  packages/logs/src/replayrun.ts, packages/logs/src/choices.ts, packages/engine/src/timeline/actions.ts.
- **Why it helps:** a placement or cast change near a random kit is judged on what it does, not on the rolls it
  shifts; a dropped diff's header can say "seed-dependent" with numbers.

## 2. A broken roster entry isn't flagged at import

- **What happened:** 99fb's Purrchena is exported at level 1, promotion 0, potential 4. Her raw roster entry is
  unlike every other cached development roster (the only non-null weaponLevel, the only null weapon icon); she is
  level 90-ish and P5 by her hits (her Ambassador ×1.2000, the listed susceptibility 0.024). The fixture carried
  "level 1 (a build input)" for two months; the import kept it without a note.
- **Cause:** zmdlogs.ts rosterBuild trusts characterLevel and characterPotential; nothing compares an entry's shape
  with the others.
- **Suggestion:** at import (and in `zmdlogs screen`), a note on a roster entry whose fields are shaped unlike the
  rest (weaponLevel set, iconUrl null, a level under 20 beside skill levels ≥ 7), and `offsets` printing
  `fit-build --levels` for such an operator.
- **Files:** packages/logs/src/zmdlogs.ts (rosterBuild, notes), packages/logs/src/buildoffsets.ts.
- **Why it helps:** the build fit starts from the right question; a suspect potential is checked too (P5's own
  multipliers are a second witness the fit can't see).

## 3. The test lock's queue: a two-log variant measure waited 40 minutes

- **What happened:** after the container restart, a three-variant measure of every log ("short") queued behind
  two other agents' premerges and their slow suites, 40+ minutes, while two `--logs` measures of three logs or fewer
  ran at once.
- **Cause:** a full measure with variants is one queue slot behind every premerge step; no way to measure only the
  logs a change can move unless it's a kit-only diff.
- **Suggestion:** `measure --changed placement` already finds the logs whose casts moved; a `--changed replay`
  (the logs whose replayed landings differ, seconds per log) would let a replay-side rule measure only those, outside
  the lock when they're three or fewer, then a full measure once at the end.
- **Files:** scripts/measure.ts.
- **Why it helps:** the iteration loop for a rule that touches one operator stays minutes, not an hour.

## What worked well

- `fit-build` was easy to extend (one screened loop), and its "one constant, many explanations" framing made the
  level/node ridge plain.
- `measure --variant-patch` with several patches in one run answered the seed question in one go.
- The raw detail cache (node_modules/.cache/efsim/zmdlogs) let the roster entry be read without a download.

## Outcome (round 26)

- 1 (The replay's chance outcomes were seed 1's rolls, silently, and a measure judged a placement rule by them): done but (c): the engine records a replayed fight's draws on the chance stream (TimelineState.rolls: a trigger's chance, a choose's option, whether the log decided it; ctx.replayed only, no simulation carries it); `zmdlogs replay` and `decisions` print a ROLL line per undecided draw (`--kind ROLL`); measure names the moved development logs whose undecided rolls a change re-dealt against the reference's code, the moved hold-outs as a count only (rerolledLines), in place of (b)'s `--seeds` (carried: the accuracy list's "chance triggers read from the log")
- 2 (A broken roster entry isn't flagged at import): done: zmdlogs.ts rosterOddities (a level under 20 beside skill levels of 5 or more; a weaponLevel or iconUrl set or null unlike every other entry): a fixture note at import naming `zmdlogs fit-build --levels`, and `zmdlogs screen`'s soft "roster" check; over the 41 cached development rosters it flags 99fb's Purrchena only (weaponRefine left out: null in two sound entries). `offsets` doesn't print it (the note and the screen do)
- 3 (The test lock's queue: a two-log variant measure waited 40 minutes): carried (2026-12-01-backlog-after-round-26.md point 12: `--changed replay`); the queue-time narrower form and the single lane are this round's
