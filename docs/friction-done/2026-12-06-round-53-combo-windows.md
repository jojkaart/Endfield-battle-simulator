# Round 53: combo windows (2026-12-06)

Task: Typhoeus's seven combo presses the replay found shut, and Liino's and Perlica's unused windows (open-problems
"Time gates" items 5 and 6). Branch: the worktree agent-a9dec74855f98d898, base 2c04861.

## 1. A kit trigger fix broke two examples, found only by smoke an hour later

- **What happened:** Liino's combo_on_reaction went from `by: anyone` to `by: teammate` (b8b1162). The measure (no
  verdict moved), the kit and replay tests and team-ab were all clean. Smoke, queued behind about 50 min of the test
  lock, then failed four tests in three files. examples/liino-laevatain.scenario.json and
  si-laevatain-liino-gilberta.scenario.json press a Liino combo that only her own bomb had opened, and
  tests/kit-camille.test.ts and tests/kit-antal.test.ts read the first example. Repairing them took a second smoke
  ticket: another hour in the queue.
- **Cause:** nothing outside smoke says which examples a kit trigger's window or event feeds. Smoke runs every
  example, but only under the lock and only after the measure's ticket. Simulating the examples takes seconds and
  needs no lock.
- **Suggestion:** a `npm run smoke -- --examples` (or `efsim examples --check`) that simulates every example outside
  the lock in seconds and names each example that stops playing, with the step and the error. Have `npm run
  lint:changed` run it when a kit file changed, as it already runs the kit appliers check (scripts/kit-appliers.ts).
- **Files:** scripts/smoke.ts, scripts/lint-changed.ts (or its equivalent), packages/cli/src/commands/examples.ts.
- **Why it helps:** a kit fix's broken examples show in the minute after the edit, not after a queued smoke. The
  risk is small: it only plays the examples.

## 2. `measure` with `--variant` and `--variant-patch` lost its second variant at the end

- **What happened:** `npm run measure -- --base 2c04861 --variant combo-window-cooldown=ready --variant-patch
  scratch/typh-ready.diff` ran its three replays (about 27 min after its wait). After the second variant's
  negative control it ended with `measure: EISDIR: illegal operation on a directory, read` and `EFSIM-DONE measure
  fail`. The first variant's summary was printed; the patch variant's verdicts and time gates never were.
- **Cause:** not traced. The failure came after `variant 2 (patch:…): negative control on 6 verified log(s)`, so
  likely the summary step reads a path that, for a patch variant, is its folder (`variant-<n>/`).
- **Suggestion:** reproduce it with two variants of the two kinds on `--logs` (three logs, outside the lock). Have
  the summary step print each variant's section as soon as it is done, and an error's stack under
  `EFSIM_DEBUG=1`.
- **Files:** scripts/measure.ts and its summary module.
- **Why it helps:** a failed final step costs the whole run (half an hour of lock).

## 3. team-ab `--variant`'s identity check says "differs" for a team the reading can't touch

- **What happened:** `node scripts/team-ab.ts --variant typhoeus-combo-kept=ready` flagged
  estella-si-akekuri-arcane's "one rules seed under typhoeus-combo-kept=ready: differs" for both energies. That
  team has no Typhoeus. The 32-seed table then showed every one of its numbers equal.
- **Cause:** the identity check compares something beyond the fight under `--assume` (likely the printed readings
  or the run's header), so any reading "differs".
- **Suggestion:** compare only the hits and the totals in the identity check (as `--base` does), or skip a team
  whose plain run never read the reading (the measure's `--variant` already does this per log).
- **Files:** scripts/team-ab.ts.
- **Why it helps:** fewer needless seed runs, and "differs" means what it says.

## 4. A kit assumption has no home for its evidence

- **What happened:** typhoeus-combo-kept (a kit assumption) needed its readings' evidence and measures written down.
  docs/design/assumptions.md is the engine's (`engineAssumption` ids), so it went under combo-window-cooldown,
  the engine reading it narrows, plus the kit's own `evidence` field.
- **Cause:** CLAUDE.md names docs/design/assumptions.md for "each reading's evidence" without saying whether kit
  readings belong there.
- **Suggestion:** a "Kit assumptions" section at the end of docs/design/assumptions.md (one entry per kit
  assumption id, its kit file, its test), and a line in CLAUDE.md's "Operator kits".
- **Files:** docs/design/assumptions.md, CLAUDE.md (the lead's).
- **Why it helps:** the next kit reading has one obvious place, and `efsim assumptions` readers can link it.

## 5. The forced window a shut press opens has no marker of its own

- **What happened:** scripts/probes/timing/kept-triggers.ts counted the window replayCast opens for a logged press
  that found its window shut as a fresh trigger. The window has no source and no trigger, but nothing marks it.
  A press could then read as "after a fresh trigger" when only the replay's own reconstruction came before it. The
  fix tests that `source`, `by` and `trigger` are all absent.
- **Cause:** WindowTrace (TimelineState.comboWindow's history, packages/logs windowhistory.ts) tells the forced
  window apart from a source-less kit window only by what is absent.
- **Suggestion:** a `forced: true` on the forced window's record (state.ts comboWindow, replayCast). Have
  windowhistory.ts, `zmdlogs gates` and the probes read it.
- **Files:** packages/engine/src/timeline/state.ts, packages/logs/src/windowhistory.ts, replayrun.ts (replayCast),
  scripts/probes/timing/kept-triggers.ts, unused-windows.ts.
- **Why it helps:** a probe can't mistake the replay's own reconstruction for a game event.

## 6. One worktree's four tickets waited one after another

- **What happened:** measure, a second measure (the kit reading), smoke, team-ab `--base` and team-ab `--variant`
  each took a ticket. Each waited 50–55 min, mostly behind the previous one. measure suggested `--split commits`,
  and `--with-smoke --with-team-ab` exists, but only for `--base` team-ab, not a team-ab `--variant`.
- **Cause:** a kit reading's team cost (team-ab `--variant`) can't ride in the measure's ticket.
- **Suggestion:** `npm run measure -- --with-team-ab-variant <id>=<r>` (or have `--with-team-ab` take the
  measure's own `--variant` readings): one ticket for a round's measure, smoke and both team-ab runs.
- **Files:** scripts/measure.ts, scripts/team-ab.ts.
- **Why it helps:** about two hours less of lock waiting for a round that adds a reading.

## Outcome (round 54)

- 1 (A kit trigger fix broke two examples, found only by smoke an hour later): done (9b2ff27): `npm run smoke -- --examples` plays every examples/*.scenario.json outside the lock in seconds, naming the tests that read a failing one; lint:changed runs it when a kit file changed.
- 2 (`measure` with `--variant` and `--variant-patch` lost its second variant at the end): done (ea8e892): the EISDIR in codeKey was already fixed by round 53's f2e6e7a; the leftovers: summary.txt is written before the code record, a failing record write is one line naming measured-code.json, and an error prints its first frames (errorText).
- 3 (team-ab `--variant`'s identity check says "differs" for a team the reading can't touch): done (39685d3): the cause was the rules header's `; assuming <id>=<r>` suffix; team-ab's normalized() strips it, so only a team whose fight moved differs (checked on estella-si-akekuri-arcane under typhoeus-combo-kept=ready).
- 4 (A kit assumption has no home for its evidence): done (681bc32): docs/design/assumptions.md's head indexes the 9 kit assumptions (owner, id, kit file, in-game test), held to the kits by tests/engine-assumptions.test.ts; lint:changed runs it for a kit or that doc's change. Its place is the head, not an end section: the round-54-tools report point 1.
- 5 (The forced window a shut press opens has no marker of its own): done (6a2d795): a forced combo window carries its own mark.
- 6 (One worktree's four tickets waited one after another): done (2a0f697, b3c96cf): `measure --with-team-ab-variant <id>=<r>` (repeatable) runs team-ab --variant after the measure inside its one lock ticket, at its pinned code.
