# Round 47 friction, combo windows and cooldowns (2026-12-05)

Task: round 47's "combo windows and cooldowns" agent (open-problems "Time gates" items 4–6 and the backlog's 6a02
entry: teammates' slow-downs and ready frames, Kay's cooldown cut, combo windows shut at the press, windows opened and
never used), branch worktree-agent-aff9b354f035e3f70 on 735acfc.

## 1. The example repair dropped nine steps where one step's start was enough

- **What happened:** combo-window-cooldown `trigger` made examples/typhoeus-arcane-liino-perlica-zero stop playing
  (Arcane's 25.2 s ultimate short of energy). `efsim repair` moved 16 steps and dropped 9 (Liino's and Perlica's
  combos, two ultimates). The cause was one step: Perlica's 25.2 s combo found its window open (kept from her
  cooldown) and started at 25.27 s, where the base code started it at 26.00 s, so its energy came after Arcane's
  press. Setting that one `at` to 26 played with the same total as before (4,861,534). Finding it took a scratch
  script printing each press's energy (scratch/energy-sim.ts), run once here and once through `at-commit --run`.
- **Cause:** repair only moves the failing step and those after it later, or drops them. It never looks at an
  earlier step whose start moved, and it can't compare with another commit's starts.
- **Suggestion:** `efsim repair <example> --against <ref>`: replay the example at <ref> (scratch/at), take each
  step's actual start frame there, and first try setting each step whose start differs at this code to its start at
  <ref>, one step at a time, earliest first. Print the step that restores play, then fall back to today's repair.
- **Files:** packages/cli/src/commands/repair.ts, scripts/at-commit.ts (reuse its worktree).
- **Why it helps:** a rule change that lets a step start sooner (a window, a cooldown) is the usual reason an example
  stops playing. The minimal fix keeps the owner's hand-written rotation instead of a cascade of drops.

## 2. `simulate` takes no `--assume`

- **What happened:** to see whether the new reading broke the example, I wanted `efsim simulate <example> --assume
  combo-window-cooldown=shut` against the default. simulate refuses `--assume` ("rules, diagnose, gear, zmdlogs have
  one"), so I compared commits with cli-ab and a truncated copy of the scenario (jq), then wrote a scratch script.
- **Cause:** only the log views and the rule driver read the run's readings from the command line.
- **Suggestion:** give `simulate` and `repair` the shared `--assume <id>=<r>` option (into scenario.options.assume),
  as `rules` has. Also add a `--energy` line per press to `simulate --verbose`.
- **Files:** packages/cli/src/commands/simulate.ts, packages/cli/src/commands/repair.ts.
- **Why it helps:** an engine reading's effect on an example is one command, not a commit comparison.

## 3. `gates --kept-from` keeps the rows' derived flags, so a view change needs a fresh replay behind the lock

- **What happened:** after gatesview.ts stopped judging Camille's Hunter Pursuit (no window to find), `gates --all
  --kept-from 735acfc` still printed her 16 shut presses: the kept record holds each row's `window` flag. Counting
  the fix meant a fresh `gates` over her 19 logs, which took the lock and waited 40 minutes behind other worktrees.
- **Cause:** the kept record stores the view's judgement (GateRow.window), not only the replay's facts it was made
  from.
- **Suggestion:** keep the facts (the made cast's skill, the window state at it) and judge `window` in gatesView at
  print time. Or, simpler: have `--kept-from` print "kept rows predate a change to gatesview.ts (<hash>): --fresh
  for the new judgement" when gatesview.ts differs between the record's code and the tree.
- **Files:** packages/logs/src/gatesview.ts, scripts/measured-records.ts.
- **Why it helps:** a view fix is checked in seconds, and nobody quotes stale counts.

## 4. "Windows opened, used" counts each refresh as a window

- **What happened:** the brief's "Liino 179 opened, 95 used" read like 84 windows the game may not have. In fact one
  long stretch counts several times. 4bfc 148.77–166.43 s is six "windows", each a refresh of the last, with no press
  in them. Splitting the unused ones by opener and reaction kind took a scratch probe (scratch/unused.ts: per window,
  the reactions at its opening frame and the next press), behind the lock for the Liino logs.
- **Cause:** gatesview.ts counts a window per opening or refresh (a trace whose `from` changed), not per stretch
  between two presses, and gives no event detail per opener.
- **Suggestion:** count per stretch (from an opening after a press or after the window had ended, to the next press
  or end), and per opener add the event kinds at the opening (a reaction's status and its operator, forced or not).
  Move scratch/unused.ts to scripts/probes/timing/unused-windows.ts as the per-window listing.
- **Files:** packages/logs/src/gatesview.ts, scripts/probes/timing/unused-windows.ts (new).
- **Why it helps:** the number a brief quotes is the number of chances the player let pass. The split by event kind
  (Liino's Cosmovoice windows 0 of about 35 used) is the first thing a lead needs.

## 5. A window's opener without an element source was unnamed

- **What happened:** Ardelia's, Liino's and Rossi's windows printed "no source" in `replay --windows` and "?" in
  `gates`. The trace recorded only an element or physical-status source (windowSourceOf), and a Final Strike or a
  stance trigger has neither. Fixed this round: the trace names the kit triggers that fired in the step
  (WindowTrace.fired, f2ef389) and `gates` names the openCombo trigger (b824f9a). Rossi's 15 of 53 "?" are still
  source-less: her combo 3's own window (seq2_open, a cast trigger whose count the trace's step doesn't see change).
- **Cause:** the replay's window record was built around elements (Arcane's touch reads them), not around the
  trigger that opened it.
- **Suggestion:** record the opening trigger's id on TimelineState.comboWindow itself (`by: "<trigger id>"`), set in
  actions.ts openCombo, so every view reads it without diffing trigger counts.
- **Files:** packages/engine/src/timeline/actions.ts, packages/engine/src/timeline/state.ts,
  packages/logs/src/replayrecord.ts, packages/logs/src/gatesview.ts.
- **Why it helps:** no unnamed opener is left, and Rossi's combo-3 windows get named too.

## 6. Smoke passed, and premerge then failed six tests of the same engine rule

- **What happened:** after the combo-window-cooldown change, `npm run smoke` passed with the kit, search and loop
  tests fixed. The first premerge (an hour of lock with the queue) then failed six more files that pin a window
  shut by its cooldown. Four were in the default suite (batch4-skills S7, burst-applied, combo-windows, policy) and
  two in tests/slow (the loop CLI tests). A second premerge cost another half hour.
- **Cause:** smoke covers kit tests, loop searches and examples, not the synthetic-kit and log tests that read the
  same rule. CLAUDE.md's `vitest related` advice names a changed default reading (assumptions.ts) but I read it as
  being about view tests. A new reading whose default changes behaviour moves both.
- **Suggestion:** have smoke print, for a changed timeline/ file or a changed assumptions.ts default, the
  `node scripts/test-inputs.ts --related <files>` list beside its own, with the tests/slow files among them. Or have
  lint:changed name them.
- **Files:** scripts/smoke.ts (or its package script), scripts/test-inputs.ts, CLAUDE.md's smoke paragraph.
- **Why it helps:** one related run (minutes) instead of a failed premerge (an hour with the queue).

## What worked well

`measure --explain-worse` named the cause of the first variant's losses at once (Si's combo_p2_atk count 0.14 →
0.17 on every moved hit). `--variant-edits` measured four tries in one queued run. `--logs a,b,c` outside the lock
checked the fix in five minutes. `zmdlogs stack` and `replay --trace-trigger` decided the Kay and Typhoeus cases
without a probe.

## Outcome (round 48)

- 1 (The example repair dropped nine steps where one step's start was enough): done (31e894a): agent B; `efsim repair
  <example> --against <ref>` first tries each step whose start moved since the ref at its old start, earliest first
  (scripts/probes/timing/step-starts.ts through at-commit.ts --run); round 47's typhoeus-arcane-liino-perlica-zero
  example comes back in one step.
- 2 (`simulate` takes no `--assume`): done (31e894a): agent B; `simulate` and `repair` take `--assume <id>=<reading>`
  (scenario.options.assume, as `rules` does); the casts table already gave each cast's energy.
- 3 (`gates --kept-from` keeps the rows' derived flags, so a view change needs a fresh replay behind the lock): done
  (6b71fc2): agent B; the windows and a skill that needs none are judged at print time from the kept windows and rows;
  `--kept-from` names a record module that differs between the ref and the tree (measured.ts keptFromNote).
- 4 ("Windows opened, used" counts each refresh as a window): done (6b71fc2): agent B; gatesView counts a window per
  stretch (windowStretches: openings and refreshes with no logged press between; 4bfc's Liino 148.77–166.43 s is one
  window of six openings); scripts/probes/timing/unused-windows.ts per stretch.
- 5 (A window's opener without an element source was unnamed): done (ef1f565): agent B; comboWindow entries carry
  `by`, the opening trigger's id; TracedWindow.by names it in `gates` and `replay --windows` (Rossi's seq2_open).
- 6 (Smoke passed, and premerge then failed six tests of the same engine rule): done (d626515) for the tool half:
  agent A; smoke prints the engine and data files changed since the merge base, the test files outside its own that
  name what they changed (`--named` runs them in its queue slot), and for a timeline/ file or assumptions.ts that the
  whole suite reaches them, with the commands to run before premerge; docs/design/tests.md says it. The six failures
  named no changed declaration, so only that last line would have caught them: the round-48-tools report point 2
  (per-test coverage) is the rest.
