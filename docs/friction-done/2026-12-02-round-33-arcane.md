# Round 33, Arcane: Solemn Phalanx's INT buffs "run once" (2026-12-02)

Task: round 33's Arcane lead, docs/open-problems.md "Arcane's remaining error" item 1 (Solemn Phalanx's INT buffs
listed once in 00ae, a7a7, d7fb; in-game test 118), from main at eb6ed78. Outcome: the buffs are on in the game's
damage at every skill; the export stops listing them. No model change.

## 1. A lead built on a buff's listing, never checked against the damage

- **What happened:** round 31 ranked "the INT buffs run once" as item 1, wrote in-game test 118 for it and named a
  data mechanism (maxTriggerCnt 1, abilityEvent 155). I spent most of the round on that mechanism: the listener's
  BuffData, event 155's two handlers, every maxTriggerCnt listener (130 with 1), five INT fights' runs and
  opportunities, control spans, stages, gear, a slow loop of `replay --against-lanes` over every Solemn Phalanx fight
  (stopped: ~30 s a call), before one `zmdlogs clock --kit-buff chr_0032_lizhiyan:wpn_funnel_0016.int_arts <fixture>
  --by-damage` showed the buffs on in all three fights (0 hits off), and `zmdlogs hits 00ae --from 71.16 --to 71.17
  --json`'s counterfactuals named the real cause of the item's largest run (Tide Surge, removing it fits exactly).
- **Cause:** the open-problems item and the brief read "the log lists it once" as "the game has it once". The views
  that say whether an unlisted kit buff is in the damage (`clock --by-damage`, the hits' counterfactuals) exist, but
  nothing in the lead-writing path asks for them: `replay --against-lanes` prints ENDS DIFFER from the listing alone,
  and a diagnosis brief's "ruled out / still possible" has no "is it the listing or the game?" line.
- **Suggestion:** (a) `replay --kit-buff … --against-lanes`: on each ENDS DIFFER where the replay keeps the buff past
  the log, add the by-damage count over the extra span (the `clock --by-damage` reading: "damage: 39 on, 0 off past
  the listing: a listing gap"), so the line that started the lead also refutes it; (b) docs/open-problems.md's
  header (or CLAUDE.md's diagnosis-brief line): a buff the log stops listing is checked by damage before it's called
  absent.
- **Files:** packages/logs/src/replayrun.ts (or wherever `--against-lanes` prints), packages/logs/src/views.ts (the
  clock reading), docs/open-problems.md, CLAUDE.md (the lead's).
- **Why it helps:** a whole round and an in-game test were spent on an export artifact; the check is one command.

## 2. No view says where an export's listing thins out

- **What happened:** after the damage showed the buffs on, the hits at a7a7 41.19 s and d7fb 40.39 s turned out to
  lack most of their listings (Si's weapon debuff, Hot Work, Kay's lance buffs, Solemn Phalanx's), and 1d91 lists no
  Solemn Phalanx or Liino buff at all. I found that by hand from the hits' `differences`.
- **Cause:** the import keeps each hit's listing as the export gives it; nothing measures how complete it is per log
  or per stretch, so a gap reads as game behaviour (round 31 here; 1d91's Liino Medicant earlier).
- **Suggestion:** `zmdlogs listing <fixture…|--all>`: per log and per 10 s, the share of the replay's engine-only
  kit buffs at hits (the "engine" differences) whose damage fits with them (by-damage on), and the stretches where
  that share jumps: "a7a7 from 22 s: 6 kit buffs engine-only and on by damage: the export's listing thins". A line
  in docs/design/data.md's question table.
- **Files:** packages/logs/src/views.ts (new view), packages/cli/src/commands/zmdlogs.ts, docs/design/data.md.
- **Why it helps:** tells an export gap from a game mechanism before a lead is written; the counts already exist in
  the hit records.

## 3. `replay --against-lanes` one fixture at a time, ~30 s each

- **What happened:** to compare the WILL listener with the INT one across ~45 Solemn Phalanx fights I looped
  `replay <fixture> --kit-buff … --against-lanes` in a scratch script: 18 calls in 9 minutes, then I stopped it and
  wrote a log-only probe (scripts/probes/arcane/susceptibility-firings.ts).
- **Cause:** the lanes summary needs a full replay per fixture and per buff, and takes one fixture.
- **Suggestion:** `zmdlogs lanes --kit-buff owner:id [--kit-buff …] <fixture…|--all>` printing only the summary
  blocks, all buffs from one replay per fixture, on the measure workers.
- **Files:** packages/logs/src/views.ts, packages/cli/src/commands/zmdlogs.ts.
- **Why it helps:** a cross-fight question about one buff in minutes instead of an hour.

## What worked well

- `zmdlogs hits --from/--to --json` with `counterfactuals`: one hit's JSON named the single modifier that makes it
  fit.
- `zmdlogs clock --kit-buff … --by-damage`: decisive for an unlisted buff.
- `measure --variant-patch` for a kit-only change, and `tried.ts new` for keeping it.

## Outcome (round 32)

- 1 (A lead built on a buff's listing, never checked against the damage): done (cd0b477): (a) `replay --kit-buff …
  --against-lanes`' ENDS DIFFER line reads the disputed span by the holder's damage (damageclock.ts damageSideOf,
  split out of damageClocks; the lane pairs moved to kitlanes.ts): 00ae's INT buff "damage over that span: 129 on, 0
  off: on in the game, the export stopped listing it (a listing gap, not the game's end)"; (b) docs/open-problems.md's
  header: a buff the log stops listing is checked by damage before it's called absent, with the three views. The
  diagnosis-brief line of CLAUDE.md is the lead's (round 32's summary, "For the lead").
- 2 (No view says where an export's listing thins out): done (cd0b477): `zmdlogs listing <fixture…|--all>`
  (listinggaps.ts, from the hit records' cache): per log the engine-only kit buffs at hits read by damage (on, off,
  undecided), the 10 s stretches where on outnumbers off, the buffs most often on, totals over the logs; `--what`,
  `--operator`, `--verbose` a line per stretch. 00ae/a7a7/d7fb/1d91: 2960 on by damage against 95 off; a docs/design/
  data.md question line.
- 3 (`replay --against-lanes` one fixture at a time, ~30 s each): done (cd0b477): `zmdlogs kit-lanes --kit-buff
  owner:id[@op] … <fixture…|--all>` (kitlanes.ts kitLanesView): one replay per fight for every buff, the logs without
  a holder left out, per fight a count line and the differing or unpaired pairs (every pair with --verbose), totals
  per buff; ~7 s a fight in one process (00ae, a7a7, d7fb in 25 s: 3 ends differ, 3 on by damage). Not on worker
  threads: the replay views have no worker pool (the hit records' does); `listing --what` answers a cross-fight
  question from the cache.
