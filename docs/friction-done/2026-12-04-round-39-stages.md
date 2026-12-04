# Round 39 stages: Hard 18's enrage, Rhodagn, Gloomwald's Rage (2026-12-04)

Task: round 39's stages agent (worktree agent-a7069e5a4567609ec, base 4283614). Lead 1: Hard 18's shield windows
from the boss's enrage skill in place of 8915's fitted stageFactors, a simulation reading it too. Lead 2: Rhodagn's
buffs and poise rules. Lead 3: Gloomwald's Rage's later phases.

## 1. A heading's status text is its anchor: editing a test's status broke a link

- **What happened:** updating in-game test 100's heading (its parenthesised status: "by the data, 2026-12-04: …")
  changed its anchor, and the ready-tests table at docs/in-game-tests.md line 70 linked the old one;
  tests/doc-links.test.ts failed with a 200-character anchor, which I rebuilt by hand (GitHub's slug rules: the
  en dash dropped, "0–9" becoming "09"). A sed fixing the table's reply column was then refused for its backticks, so
  it took an edits file as well. About ten minutes for a one-word status change.
- **Cause:** in-game test headings carry their status, so every status change renames the anchor; check-links only
  says the anchor is gone, not which heading it most likely meant.
- **Suggestion:** have scripts/check-links.ts print, for a missing anchor, the file's heading anchor sharing the
  longest prefix (here "#100-what-makes-rhodagns-…") and offer `--fix` to rewrite such links when one heading
  starts with the same number; or link the table by a stable `<a id="test-100">` per test.
- **Files:** scripts/check-links.ts, docs/in-game-tests.md
- **Why it helps:** every in-game test whose status moves (most rounds touch one) stops costing a hand-built slug.

## 2. A TimelineState key needs planning/search.ts STATE_KEY: said only by the typecheck

- **What happened:** adding the optional `TimelineState.enrage` (the boss's enrage casts and breaks) passed the
  edits but failed `npm run typecheck` at packages/engine/src/planning/search.ts STATE_KEY ("Property 'enrage' is
  missing in type KeyRules<TimelineState>"); the legend is at `KeyRule` (true: all of it; a string: why it doesn't
  count; a function: the part that counts), a screen away from the error's line. Small: a few minutes.
- **Cause:** the state's doc comment (timeline/state.ts TimelineState) doesn't say a new field needs its rule there,
  so it shows only at the typecheck, after the other edits.
- **Suggestion:** one line in TimelineState's doc comment: "a new field needs its rule in planning/search.ts
  STATE_KEY (KeyRule: true, a reason, or the part that counts)".
- **Files:** packages/engine/src/timeline/state.ts, packages/engine/src/planning/search.ts
- **Why it helps:** the next state key (a stage rule's, a status's) goes in at the first edit.

## 3. A stageFactors entry of a second shape: every reader typed `.factor` directly

- **What happened:** a fixture's stageFactors entry may now name a boss skill instead of a factor (StageSkillEntry,
  expanded by packages/logs stage.ts stageFactorsOf). To keep the readers compiling, the new shape had to declare
  `factor?: undefined`, `endsAtBreak?: undefined`, `part?: undefined`, since tests and views read
  `fx.stageFactors` entries' `.factor` and `.endsAtBreak` directly (tests/stage-factors.test.ts, the views' notes).
- **Cause:** the raw fixture field and the expanded windows have one type name; only stageFactorAt goes through
  the expansion.
- **Suggestion:** make `stageFactorsOf(fx)` the one way to list a fixture's windows (tests/stage-factor-readers.test.ts
  already guards stageFactorAt: extend it to any `.stageFactors` read outside packages/logs stage.ts and the
  importer), so the raw entries can become a plain union.
- **Files:** packages/logs/src/stage.ts, packages/logs/src/zmdlogs.ts, tests/stage-factor-readers.test.ts
- **Why it helps:** a third entry shape (another boss's phase skill) won't need placeholder fields.

## What worked well

- `node scripts/data-ls.ts <text>` answered "fetched or not" for every boss file at once (the AI templates
  aiconf_eny_0082/0051/0127: in neither source), and `efsim gamedata tree` read each buff's actions in seconds.
- `npm run measure -- --logs 8915` ran outside the lock in 12 s while the full measure waited 25 minutes in the
  queue: a one-log change's answer at once.
- The stage-rule pattern (stageRules.ts loaders with StageLoad.notRead, EnemyData fields, `gamedata enemy` lines)
  made the enrage a copy of the break phases' shape.

## Outcome (round 40)

- 1 (A heading's status text is its anchor: editing a test's status broke a link): done (0d54fbf): agent A. docs/in-game-tests.md's 120 test headings carry `<a id="test-N"></a>` and its links use them (no test's text changed); check-links refuses a link by the slug of a heading with its own id, names the nearest anchor for a missing one, and `--fix` rewrites both.
- 2 (A TimelineState key needs planning/search.ts STATE_KEY: said only by the typecheck): done (c0fdc38): agent B. TimelineState's doc names STATE_KEY; tests/state-key.test.ts names a field without a rule.
- 3 (A stageFactors entry of a second shape: every reader typed `.factor` directly): done (e051ec2): agent B. Every reader through stage.ts (stageSkillEntries for the raw entries); tests/stage-factor-readers.test.ts refuses another read.
