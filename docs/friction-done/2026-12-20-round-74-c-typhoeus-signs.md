# Typhoeus's unaided deficit: locks against Signs (2026-12-20)

Task: round 74 agent C: decide which of Typhoeus's cast-lock holds in the unaided simulation are roots and of which
kind, and how much of her −30.3% (22 fights at 63499072) they make against her dropped combos and her hover's end;
fix a lock or chain rule with a mechanism. Branch worktree-agent-adf1b6062c31c811b. Outcome: no rule; her deficit is
her Power Shots through her combos' Signs (docs/journal/2026-12-20-06-round-74-agent-c-typhoeus-s-unaided-deficit-signs-not-locks.md).

## 1. An unaided bound for one operator takes a hand-written engine patch and a locked copy

- **What happened:** the question "how much of her deficit do her locks make, and her shut windows" has a cheap
  answer: run the fights with the gate off for her alone. No option does that, so I wrote two one-line patches that
  hard-code `chr_0034_typhoea` into engine and logs code (timing.ts actionGate's `cur`, unaided.ts unaidedRun's
  `enemyOnly` set: docs/tried/2026-12-20-unaided-typhoeus-no-lock.diff and
  docs/tried/2026-12-20-unaided-typhoeus-forced-combo-windows.diff) and ran `zmdlogs unaided <22 ids> --kept-from
  63499072 --against-patch <diff> --operator Typhoeus`. Each run went through scripts/unaided-at.ts's copy and the
  test lock (single lane), about 10 min each in the queue and replay, and a third run (`--against
  combo-queue=free`) the same. The bounds decided the question (no-lock −30.3 → −30.8%, forced windows → −24.5%,
  queue free → −25.0%), but the patches are throwaway code in another agent's file (timing.ts was mine this round,
  unaided.ts is shared), kept only as tried diffs.
- **Cause:** the unaided run's gates (UnaidedOptions) have no per-operator switch; a "what if this gate never held
  this operator" question is only expressible as a code variant.
- **Suggestion:** an unaided-only bound option, `zmdlogs unaided … --bound <gate>:<op>[,…]` with gates `lock`
  (the operator's own current action holds nothing: the actionGate's `cur` read as undefined, through a
  TimelineScenario field the unaided run alone sets, like clockHolds), `window` (its combo window forced at each
  logged combo: the enemyOnly set of unaidedRun extended) and `queue` (its combo outside the icon queue), paired
  with the plain runs as `--against` pairs them (unaidedab.ts UnaidedAb), in-process, no copy. Never a simulation
  reading: a bound, its lines saying so.
- **Files:** packages/logs/src/unaided.ts, packages/logs/src/unaidedab.ts, packages/cli/src/commands/zmdlogs/unaided.ts, packages/engine/src/timeline/timing.ts, packages/engine/src/timeline/state.ts
- **Weight:** 3
- **Why it helps:** the first question about any operator's unaided error ("is it the locks, the windows or the
  queue?") becomes one command of a few minutes per bound, without code in engine files; the risk is a scenario
  field the simulations must never set (a test that rulesScenario and the examples leave it unset).

## 2. Nothing splits an operator's unaided deficit by skill and hit, count against value

- **What happened:** the per-operator line of `zmdlogs unaided` gives the kinds (basic −32.6%, combo −33.5%, …) and
  the modifier census (scripts/probes/unaided/modifier-census.ts) gives the matched hits' modifiers, but neither
  said what turned out to be the answer: her Power Shots' Nature bursts 372 → 283, 21.7 M of the 26.7 M gap, and
  her plain shots 31 → 71 (a dropped combo leaves her hovers with no Hunting Arrows). I wrote a scratch script
  that replays each fight and runs unaidedRun with `landings: true`, then promoted it to
  scripts/probes/unaided/skill-counts.ts. It needs a replay and an unaided run per fight under the lock (minutes),
  because the kept unaided runs (`measure --unaided`) don't keep landings.
- **Cause:** the kept unaided record holds presses and totals, no per-hit counts; the kind split hides a count
  change inside one kind (bursts and plain shots are both "basic").
- **Suggestion:** keep per (operator, skill, hit) the simulation's landing count and value in the kept unaided run
  (a few hundred numbers a fight), and the check's from its kept entry; then `zmdlogs unaided --by-hit [--operator
  <op>] --kept-from <ref>` prints skill-counts.ts's table with no replay, and the `--against` pairing gains the
  same split.
- **Files:** packages/logs/src/unaided.ts, packages/logs/src/measuredrecords.ts, scripts/measure-jobs/unaided.ts, packages/cli/src/commands/zmdlogs/unaided.ts, scripts/probes/unaided/skill-counts.ts
- **Weight:** 2
- **Why it helps:** "fewer hits or weaker hits" is the first split of every operator's unaided error (round 69's
  census found count the larger part over all fights); kept, it costs seconds. Risk: the kept record's size budget
  (docs/design/tests.md), and ANSWER_FORMAT / JOB_FORMATS bumps.

## 3. `--chain-pairs` gives each pair's position, not its offset from the window

- **What happened:** to tell whether her chain steps' early presses (1–3 frames before the window) were a window
  off by a constant or a grain shared by every operator, I needed each pair's gap less the window's first frame,
  over every operator. `--chain-pairs --json` rows carry `gap` and `position` ("before the first's window") but not
  the window's frames, so a scratch script re-derived the windows from the kits over the kept runs' JSON (`zmdlogs
  unaided --all --kept-from 63499072 --json`) and printed a histogram per operator. A first try with jq on the rows
  failed on the shape, costing another script.
- **Cause:** unaidedlocks.ts computes the window to classify the pair and drops it from the row.
- **Suggestion:** add `windowFrom`, `windowTo` and `offset` (gap − windowFrom) to the chain-pair rows, and a
  `--chain-pairs --offsets` summary: per operator and pair of steps the count at each offset from −4 to +4 (the
  table in docs/open-problems.md unaided point 5's round-74 paragraph is that summary).
- **Files:** packages/logs/src/unaidedlocks.ts, packages/cli/src/commands/zmdlogs/unaided.ts
- **Why it helps:** a window question ("is this operator's window late?") answered from kept runs in seconds, across
  operators, which is what rules a window shift in or out.

## What worked well

- `zmdlogs unaided --locks` and its root kinds: the roots against drift answered half the question at once.
- `--kept-from 63499072`: the lead's base unaided run made every first look seconds, not lock time.
- `--against-patch` pairing per fight and operator: the bounds' output needed no post-processing.
- `zmdlogs which`: found `--kit-buff <owner:id>` per press (time left on both sides), which would have answered my
  hover-end ties directly; I had written a scratch script for them before asking.
- `node scripts/runstate.ts wait … --limit 9.5` for every background job: no lost runs.

## Outcome (round 84)

- 1 (An unaided bound for one operator takes a hand-written engine patch and a locked copy): carried (2026-12-22-backlog-after-round-84.md point 9)
- 2 (Nothing splits an operator's unaided deficit by skill and hit, count against value): done (c6e88373): agent D: every kept unaided run carries its hits (UnaidedRun.byHit), and `--by-hit [--operator <op>]` splits the gap exactly in count, value and the check's own error; scripts/probes/unaided/skill-counts.ts is gone.
- 3 (`--chain-pairs` gives each pair's position, not its offset from the window): done (ebeebe29): agent D: ChainPair carries the window's frames and the offset; `--chain-pairs --offsets` counts the presses from -4 to +4 per operator and pair of steps.
