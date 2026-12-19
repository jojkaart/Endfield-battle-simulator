# Round 69 A: cast locks in the unaided simulation (2026-12-09)

Task: accuracy round 69, agent A (base d099c54, branch worktree-agent-ab3e936428cb6db44). Count the unaided
simulation's cast-lock holds as roots and drift, find each root kind's cause, and fix what the logs prove. Kept:
timing.ts chainAfter lets a chain step's chain go on through its action. ChainStep.windowEnd keeps a named chain
head at the window's end. The probe scripts/probes/timing/lock-roots.ts, in-game test 133. Lock holds 2807 (2098 s)
→ 2001 (1105 s); the unaided mean −23.8% → −22.9%.

## 1. The first measure of a timeline change ran before smoke, and smoke made it void

- **What happened:** e2d34a9 (the chain lasting to the step's durationFrames) passed its touched tests. I queued
  `npm run measure -- --base d099c54 --unaided`: about 12 minutes in the lock's queue, then 7 minutes of work. Only
  afterwards did I run `npm run smoke` and `node scripts/team-ab.ts`. They showed three examples no longer playing
  and ink-melt's rules 4.08% lower: a named attack1 now waited for the step's whole action. The fix
  (ChainStep.windowEnd) needed a second full measure, about 35 minutes of queue behind two premerges. The first
  measure's numbers were never used for anything but the comparison.
- **Cause:** CLAUDE.md says to run smoke before premerge after a timeline/ change. It never says to run smoke before
  the first measure. `measure` takes a timeline/ change as it comes; `--with-smoke` exists but is opt-in, and its
  smoke runs after the measure, inside the same ticket.
- **Suggestion:** when the diff against the base touches packages/engine/src/timeline/ or assumptions.ts and
  `--with-smoke` isn't given, `measure` runs `npm run smoke -- --examples` before it queues. That takes seconds
  outside the lock. When an example stops playing, measure prints the failing example and the `efsim repair`
  command, and refuses to queue unless `--no-smoke-first` is given. Add one line to CLAUDE.md's timing paragraph:
  "smoke --examples before the first measure of a timeline/ change".
- **Files:** scripts/measure.ts, CLAUDE.md (the lead's: docs/for-the-lead)
- **Why it helps:** a timing change that breaks an example's legality is caught in seconds, not after a lock
  ticket. Cost: a few seconds per measure of a timeline change.

## 2. Every chain question meant a new scratch script over the unaided JSONL

- **What happened:** after lock-roots.ts gave the root kinds, each follow-up was its own script over
  `zmdlogs unaided --all --kept-from <ref> --json`, all in scratch/r69/:
  - pairs.ts: the presses of one (previous → held) pair with their gate words
  - basicpos.ts: consecutive basic presses X → Y, by Y's gap against X's window (before, inside, after in X's
    action, after X's action), against what Y is (the next step, X again, a chain head, other)
  - skillpos.ts and keepgap.ts: the same through a skill between, against exclusive + 30 and the skill's duration
  - early.ts: next steps logged more than 3 frames before their window, per pair
  - cmp.ts: two runs' means, per-operator means and lock totals

  Each was 30 to 50 lines. Together they took about a third of the round. They share one loop: group the presses by
  operator, sort by the logged frame, walk consecutive pairs, classify the pair against the first skill's
  SkillTiming. `zmdlogs which` names scripts/probes/timing/chain-slack.ts (round 43) as the closest existing tool.
  It gives the lock slack per pair from the gate rows, but not what came next against the window's position, and it
  replays every log under the lock.
- **Cause:** the unaided view prints gates per press. The question "what does the log do after step X, against X's
  timing" has no view: neither `zmdlogs gates` nor `casts --gaps` classifies a pair by its position against the
  previous skill's window and action.
- **Suggestion:** add a lock section to the unaided view, and retire lock-roots.ts in its favour:
  - `zmdlogs unaided --all --kept-from <ref> --locks` gives lock-roots.ts's output: roots by kind, holds by their
    run's root, per operator, per pair. Moving it means moving `rootKind` / `lockRootLines` into
    packages/logs/src/unaided.ts or a lockroots.ts beside it.
  - `--chain-pairs [--through-skill]` gives the basicpos/keepgap table: rows by position against the first step's
    window, its exclusive end + 30 and its duration; columns for what came next. `--operator` and `--list` print
    the pairs.
  - `--against <ref>` gives cmp.ts's per-operator means, so no hand join of two JSONL files.

  The tables read the logged presses only, so they could live in `zmdlogs gates` instead. They belong in unaided
  because the root/drift split needs the simulation's starts.
- **Files:** packages/cli/src/commands/zmdlogs/unaided.ts, packages/logs/src/unaided.ts,
  scripts/probes/timing/lock-roots.ts, scripts/probes/README.md
- **Weight:** 3
- **Why it helps:** the next cast-lock or chain question (test 133's answer, a hit-stop rule) is one command against
  kept records, with no lock and no scratch.

## 3. A placement artifact looks like a lock root, and nothing marks it

- **What happened:** two of the largest remaining roots weren't the engine's at all. Zhuang Fangyi's attack3 →
  attack4 was logged 3 frames apart (39 roots, 28 s) because her attack4 shares chr_0030_zhuangfy_attack2_abilityrange
  with attack2. Arcane's attack4 → attack4 (25 s) is the placement making two casts of one 16-hit attack4 in eight
  fights. I found both by reading `zmdlogs events` and fixture hits by hand. Before that I spent time on a window
  hypothesis for Zhuang (a window at 26 that the log seemed to beat by 23 frames).
- **Cause:** UnaidedPress carries the logged frame but not how the placement chose the skill. The CAST rule
  `zmdlogs casts --choices` prints (anchor, alike, window, restart, first, late) and the key's sharing are lost by the
  time the press reaches the unaided record.
- **Suggestion:** give UnaidedPress a `placedBy` field holding the placement's choice rule. Also add a flag when the
  press's key is shared by two of the operator's skills (logcasts.ts already knows both). lock-roots, or point 2's
  `--locks`, then counts roots whose press was a shared-key choice apart: "placement: shared key".
- **Files:** packages/logs/src/unaided.ts, packages/logs/src/logcasts.ts (read only: the CastsRecord rule),
  scripts/probes/timing/lock-roots.ts
- **Weight:** 2
- **Why it helps:** a root count stops mixing engine errors with the placement's. Round 69's 28 s for Zhuang would
  have been named in one line.

## 4. A new field on a timeline record needed files the brief didn't list

- **What happened:** the brief gave me timing.ts, buttons.ts, casting.ts, schedule.ts and "statekey.ts for a new
  state field". ChainStep.windowEnd also needed:
  - state.ts, where the type is declared;
  - clock.ts shiftOperator, which rebuilds each ChainStep field by field and would otherwise drop the new field
    whenever an operator's clock shifts.

  Neither file was on my list. I edited both, committed them with the timing change, and noted it in the journal
  and the hand-back. clock.ts was found only by grepping ChainStep. No test would have caught a missing shift: the
  field just goes away after a stop.
- **Cause:** `node scripts/lead-files.ts --record state:chainNext` does list state.ts and clock.ts, among the files
  naming chainNext. But a brief that allows "a new state field" names statekey.ts alone. And a sub-record's field
  (ChainStep's, not TimelineState's) has no `--record` form of its own.
- **Suggestion:**
  - A brief that lets an agent add a field names the record and pastes `lead-files.ts --record state:<the field
    holding it>` (here `state:chainNext`) as "may touch with a note".
  - `--record` takes a sub-record type too: `--record type:ChainStep` prints the files that build or copy its
    object literals field by field (clock.ts shiftOperator, timing.ts chainAfter).
  - A test checks that shiftOperator's copy keeps every ChainStep key: a property-count test over a fixture state.
- **Files:** scripts/lead-files.ts, tests/state-key.test.ts (or a new tests/chain-shift.test.ts),
  docs/friction/README.md (the brief rule)
- **Why it helps:** the next field on a nested timeline record comes with its copy sites listed, and the silent drop
  in a field-by-field copy is tested.

## What worked well

- measure's `--unaided` plus `zmdlogs unaided --all --kept-from <ref> --json` gave every fight's presses in seconds,
  so a dozen hypotheses cost no replay.
- `npm run measure -- --with-smoke --with-team-ab <ref>` put the second check in one ticket. team-ab's "every team's
  own fight is the same" line answered the team question without the 32-seed runs.
- `scripts/edit.ts` blocks for doc and test edits, `zmdlogs fixture --jq`, and `zmdlogs events` for a quick look at
  a skill's keys per cast.

## Outcome (round 70)

- 1 (The first measure of a timeline change ran before smoke, and smoke made it void): done (cdc76ff2): agent C: measure plays `smoke --examples` before it queues a timeline/ or assumptions.ts change and refuses a broken example unless `--no-smoke-first`.
- 2 (Every chain question meant a new scratch script over the unaided JSONL): done (712845a5, d4e436ed, cc65a118): agent A: `zmdlogs unaided --locks`, `--chain-pairs`, `--against <ref>` (packages/logs unaidedlocks.ts; lock-roots.ts a thin caller), question rows in docs/design/data.md, a test of the options' refusals.
- 3 (A placement artifact looks like a lock root, and nothing marks it): done (70a4b3b3, 944f2bbb) but telling a placement error from a right choice among the marked roots: an unaided press carries the placement's choice (placedBy, sharedKey, split) and `--locks` marks a root pair the placement chose (200 of 778 roots); which of those are the placement's error is docs/friction/2026-12-19-round-70-unaided-views.md point 5 (its own report, not the backlog).
- 4 (A new field on a timeline record needed files the brief didn't list): done (13134b5e): agent F: `lead-files --record type:<Name>` (a sub-record's declaration, holders and field-by-field copies), and tests/chain-shift.test.ts holds clock.ts shiftOperator's copy to every ChainStep field.
