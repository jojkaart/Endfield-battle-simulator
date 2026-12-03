# Round 34, several targets: Yinglung's Edge in the slug fights, 9c6e's slug split (2026-12-02)

Task: round 34's several-targets agent (base main b0fcc51): 7b54's Yinglung's Edge layers (which casts the set's
CheckSkillType [2] sees, across every log with Si), then 9c6e's slug split after round 33's 5th-shot change.

## 1. A slot press made in one place, explained in another

- **What happened:** to stop 7b54's 24.81 s press being Si's Initial Stroke I added a time limit to
  castassembly.ts `pullingPresses` (the function its docstring and open-problems name as "the first press after the
  battle skill is Initial Stroke"). Nothing changed. A debug print showed the press was never marked there: its
  applying battle skill (2.90 s) had no logged landing, and the press itself is made by replayrun.ts `replayedSkill`'s
  *unseen* branch (`buttonVariants`: a press in a stretch with no hit, made as whatever variant the slot holds). Three
  edits and two layer runs (~25 min) before the right branch.
- **Cause:** the replay's MADE line says "made as normal_skill_1" without naming which rule chose the variant
  (pullingPresses' `as`, the unseen branch's buttonVariants, `leadsTo`, `shows`); the docs name only pullingPresses.
- **Suggestion:** `MADE` lines (and BuffReplay.made) carry the rule that chose the skill (`as`, `unseen`, `shows`,
  `leadsTo`, `chain`), as SKIP lines carry their why; `zmdlogs replay --why-made <s>` or the MADE text itself.
- **Files:** packages/logs/src/replayrun.ts (replayedSkill's return, Made), packages/logs/src/buffreplay.ts (MadeCast),
  the replay view's MADE line.
- **Why it helps:** a press read as the wrong variant is a frequent lead (Si's strokes, Zhuang Fangyi's variants);
  the rule's name points at the function to change.

## 2. Per-combo layer counts need a hand-written grouping

- **What happened:** `zmdlogs hits --all --layers chr_0036_jsspsi:suit_atk02.edge` prints one line per hit; the
  question was per combo (replay count against the implied count, under two readings). I wrote a grouping script
  (now scripts/probes/edge/layer-combos.ts). The `--all` run read every development log (about 12 min under load)
  where `--operator Si` would have read only the 45 with Si: the `--layers` help doesn't say `--operator` narrows
  the logs read.
- **Cause:** `--layers` has no per-cast summary, and its interplay with `--operator`/`--against` isn't documented.
- **Suggestion:** `hits --layers <owner:id> --by-cast` (one line per consuming cast: replay layers, implied mode,
  plain count; with `--against <id>=<r>` both readings side by side, only the casts whose count moved), and the
  `--layers` help line naming `--operator` as the log filter.
- **Files:** packages/logs/src (the hits view's layers mode), scripts/probes/edge/layer-combos.ts (to retire).
- **Why it helps:** every layered-buff question (Edge, Jade Vessel, Melting Flame) is per cast; a reading test across
  logs becomes one command.

## 3. Nothing checks a several-targets assignment against the targets' HP

- **What happened:** 9c6e's question was which of two splits is right. Neither: in a fight where every target dies,
  each target's hits sum to its HP (capped hits), and the sums settle it (scripts/probes/targets/target-hp.ts: 9c6e
  nine targets of 369,801; the slug at 63.34 s split in two; 6339's two Inksoul bursts on one slug, +60,940 over).
  Finding that took a scratch jq pass; no view prints it.
- **Cause:** `zmdlogs targets` prints spans and hit counts, not damage per target.
- **Suggestion:** `zmdlogs targets` adds each target's damage and, where the fight ends in a kill, its difference
  from total / kills (the probe's line); a test bound on the several-targets logs' worst difference once the
  assignment uses it.
- **Files:** packages/logs/src (the targets view), packages/logs/src/targets.ts targetSpans, scripts/probes/targets/target-hp.ts.
- **Why it helps:** a wrong assignment shows as a number at a glance, before any per-hit reading.

## 4. The test lock's queue

- **What happened:** three measures queued within 15 minutes waited 25–35 minutes each behind other worktrees'
  premerge suites and measures (`with-lock --status`: 10 tickets); a `--split commits` measure queued before the
  last two commits existed had to be followed by a `--several-targets` one.
- **Cause:** one lock for every worktree's suites; my own measures each took a ticket.
- **Suggestion:** none beyond what the docs say (one `--split commits` per batch); noting it because the round's
  budget went to waiting.
- **Files:** none.
- **Why it helps:** -

## What worked well

- `zmdlogs hits --layers` itself (implied layers per hit), `replay --trace-buff` for the layer creations, and
  `cli-ab.ts <ref> -- zmdlogs targets|hits|replay` for "what did round 33 change": each answered in one call.
- `scripts/at-commit.ts` for a full trace at the older commit beside cli-ab's diff-only output.

## Outcome (round 33)

- 1 (A slot press made in one place, explained in another): done (051998a): replayedSkill's branches name their rule
  (replayrun.ts MadeRule, MADE_RULES), carried on MadeCast.rule; the MADE line prints `[<rule>: <words>]`, the EVENT
  line "(MADE, by <rule>)".
- 2 (Per-combo layer counts need a hand-written grouping): done (a3344e9): `zmdlogs hits --layers <owner:id>
  --by-cast` (layerCastLines), and --layers reads only the fights whose team has the owner.
- 3 (Nothing checks a several-targets assignment against the targets' HP): already so: round 35 added each target's
  damage and its difference from severalTargets.hp to `zmdlogs targets`.
- 4 (The test lock's queue): no suggestion; round 33's lock work (98e8b60: a second short slot beside an overrunning
  short job, LONG_WAIT_MS 10 min naming the last moved logs) shortens such waits.
