# Liino's reach: how often her follower projectiles land (2026-11-28)

Task: estimate from the logs how often Liino's song beats, finale and volleys land by the controlled operator's
reach, and give simulations a reading for it (engine assumption `follower-reach`). Branch
worktree-agent-af410bb8997303a19, base 92a7613.

## 1. The replay's landings looked like a denominator and weren't one

- **What happened:** the first count (scratch, about 15 min of replays over 24 logs) took every replay landing of
  Liino's beats as "due" and `replay.landing(hit)` as "landed". It gave 0.72 overall and kept 4360's song at 2 of 2,
  9c6e's at 0 of 4 while the log has 2 beats and a finale. Only reading the kit's notes showed why: kit buff
  cosmovoice_song is `ticksShownByHits`, so the replay takes each beat and the song's end from the logged beats
  (a song whose last beats missed ends early in the replay), and several-target twins go log-only. The count had to
  be rebuilt from the log alone (the ultimate's cast events every ~3.3 s), a second 15-minute run.
- **Cause:** nothing on the replay's side says which of its landings are copies of the log (pinned, shown by hits,
  a song ended at its last logged beat): a LandedHit carries `ref` for a pinned one, but not "this landing exists
  because the log shows it". docs/design/data.md's "Common misreadings" box has no line for it.
- **Suggestion:** a record flag on such landings (`LandedHit.fromLog: "pinned" | "ticksShown" | …`, set where
  replayCast / the ticksShownByHits path makes them) and a line in data.md's misreadings box: "a landing count of
  the replay is not a due count where the kit takes its ticks or its end from the log (ticksShownByHits, silentExits):
  count due slots from the log's own events".
- **Files:** packages/engine/src/timeline/state.ts (LandedHit), packages/logs/src/replayrun.ts, docs/design/data.md.
- **Why it helps:** any "how often does X land" question (the next one is other operators' buff projectiles) starts
  from the right denominator; the cost is one optional field.

## 2. A replay per log to get due times costs 40 s a log

- **What happened:** the probe needs only the replay's volley firings (the stance's 10 s timer), yet runs
  `logBuffReplay` per log: 24 logs ≈ 16 min per probe run, three runs in this task.
- **Cause:** the per-fixture hits cache (`zmdlogs hits --json`) keeps logged hits with their landings, not the
  replay's own landings that no logged hit stands for (replay-only ones), so a probe of one-sided landings must replay.
- **Suggestion:** cache the replay's landing list (operator, skillId, hitId, frame, fired, matched hit) per fixture
  and code hash beside the hits cache, read by a `replayLandings(data, fx)` helper in @efsim/logs.
- **Files:** packages/logs/src/hitexport.ts (or the hits cache module), packages/logs/src/index.ts.
- **Why it helps:** one-sided-landing probes drop from minutes to seconds; the cache's key already exists.

## 3. The operators' reach wasn't in the compiled data or any view

- **What happened:** the brief asked for a reach class "from the data"; the weapon type split nothing (all four
  controlled operators are arts units), and the SkillData fields that do (`attackRangeType`, `castData.castDistance`,
  `useCustomCastDistance`) were found by grepping a raw file. A first version read castDistance without
  useCustomCastDistance and classed Perlica at 0 m.
- **Cause:** packages/data read only the SkillData fields some rule already used; `efsim kit` prints no reach.
- **Suggestion:** done here for `efsim kit <operator>` (each basic attack's `reach ranged (castDistance 15 m)`, from
  SkillTiming.reach, new this round); left: a reach column in `efsim find --operators`.
- **Files:** packages/cli/src/commands/find.ts.
- **Why it helps:** the next question by operator class (who stands where) starts from a table, not a grep.

## What worked well

- `controlSpans` (query.ts) gave the controlled operator at every moment in one call; `awayWindows` / `killGaps`
  dropped the away slots.
- The landed-count modifier in landing.ts was the pattern to copy: the share became one multiplicative modifier with
  its source named, so heals and buffs stayed whole without any other change.
- `node scripts/edit.ts` for the JSON kit, schema and doc edits: exact, all or nothing.

## Outcome (round 25)

- 1 (The replay's landings looked like a denominator and weren't one): done as a record and a doc line: HitRecord.landing.ref marks a pinned landing, `zmdlogs landings` says pinned and `[shown]` (a trigger on ticks the log's hits show), and docs/design/data.md's misreadings box has "a count of the replay's landings is not a count of what was due". No engine flag (LandedHit.fromLog): the ref and the kit's ticksShownByHits say it.
- 2 (A replay per log to get due times costs 40 s a log): carried (2026-11-28-backlog-after-round-25.md point 10)
- 3 (The operators' reach wasn't in the compiled data or any view): done. `efsim find --operators` has a reach column (melee, ranged, far, the cast distance).
