# Trigger-made landings off their logged hits (2026-11-28)

Task: the LOST lines' timing leads (Arcane's ultimate lasers, Liino's projectiles, Laevatain's and Wulfgard's
Combustion ticks, Rossi's bleed ticks): each kind's offset over every development log, its mechanism, a fix per
mechanism. Branch worktree-agent-ab80130454f352f8b, base c29f857.

## 1. No view lists a trigger's landings against their logged hits per firing

- **What happened:** the first question (per kind, the offset of every unpinned landing from its paired logged hit,
  and, per firing, the landings' frames from the trigger's frame against the logged ones) had no command. `zmdlogs
  followups` answers a kit trigger's landings against its firing events, `hits --json` one log's hits, the LOST lines
  only the landings that lost a crit. I wrote scripts/probes/trigger-offsets/dump.ts (every log's replay once, a JSON
  line per paired unpinned landing: 5 min under the lock), then offsets.ts and series.ts over the file. The dump wrote
  its file only at the end, so a 5-minute run gave nothing to look at until it finished; the first version also lacked
  `--assume`, and a second full dump was needed for the reading.
- **Cause:** the pairing (BuffReplay.landing / statusLanding) is per logged hit; nothing exports "landing frame −
  logged frame" with the landing's trigger and firing frame across logs, though the crits agent needed the same
  breakdown a round earlier (lost-crits.ts) and wrote its own.
- **Suggestion:** a `zmdlogs offsets-by-kind <fixture…|--all> [--trigger <id>] [--firings] [--assume]` view (the dump's
  rows grouped as offsets.ts does, `--firings` as series.ts), cached per fixture as `hits --json` is.
- **Files:** packages/logs/src/views.ts (or a new offsetsview.ts), packages/cli/src/commands/zmdlogs.ts,
  scripts/probes/trigger-offsets/.
- **Why it helps:** every timing lead starts with this table; with a cache the second question (a reading, a subset)
  takes seconds instead of a 5-minute dump.

## 2. A replay's pinned and unpinned landings of one firing are split across two records

- **What happened:** Arcane's lasers per firing looked like "3 lasers at 19, 23, 27" in some firings: the first laser
  was pinned (the placement put it in her ultimate's cast as a landing), so the dump of unpinned landings dropped it,
  and I first read those firings as fitting the old kit frames. Only reading the fixture's hits around the firing
  showed four lasers.
- **Cause:** a trigger's hit (cluster_strike's laser) carries the ultimate's skill id, so the placement may pin a laser
  logged inside the ultimate's span to the ultimate cast; the landing then has a `ref` and no `fired`, and nothing
  says it is a trigger's landing.
- **Suggestion:** LandedHit keeps `fired` for a pinned trigger landing too (or the placement's PlacedHit says the slot
  is a trigger's), and the NOLAND / pairing views print "pinned to <cast>" beside a trigger's hits.
- **Files:** packages/engine/src/timeline/state.ts (LandedHit), packages/logs/src/castassembly.ts.
- **Why it helps:** a firing's landings read as one series; an offset study can't miss a pinned member.

## 3. Ticks the placement joined to the tick before are invisible to the tick holds

- **What happened:** Rossi's bleed ticks +2 to +4 frames came from placed trigger "casts" that span two ticks
  (PlacedHit.joined by `span`, 0.91 s apart): heldTicks read only each cast's start, so the second tick had no logged
  start. Finding it took a scratch script over loggedTickLandings and placeHits.
- **Cause:** a trigger group's cast is a pairing device (logcasts.ts groupsOf's comment), but holdinputs.ts reads its
  starts as ticks; the join rule doesn't know a tick-fired group's landings are one per firing.
- **Suggestion:** placeWith never joins a landing of a `trigger:` group on a buffTick to a cast whose slots it has
  used up (each tick its own cast), or `zmdlogs casts --choices` flags such joins.
- **Files:** packages/logs/src/logcasts.ts (placeWith's join), packages/logs/src/holdinputs.ts.
- **Why it helps:** the tick holds then read every logged tick without loggedJoinedTicks' separate cap.

## What worked well

- `measure --variant` with `--hits`: one run gave the reading's own effect and every moved hit with its landing's
  move, which is what found 8f32's Razor Clawmark end.
- `node scripts/at-commit.ts HEAD --run scratch/x.ts`: the same scratch script at the base in one command.
- `gamedata tree` / `who` on the laser buffs: target_mark's `waitFirstTriggerInterval false` was one jq away.

## Outcome (round 25)

- 1 (No view lists a trigger's landings against their logged hits per firing): done. `zmdlogs landings <fixture…|--all>` by operator, kind and key with the offsets' counts (all, alone), `--firings <trigger>` per firing; from the hit records' cache (HitRecord.landing keeps `ref` and `fired`).
- 2 (A replay's pinned and unpinned landings of one firing are split across two records): done in the view: a pinned landing is kind `pinned` (HitRecord.landing.ref), and `--firings` prints the pinned landings of the same skill and hit within a firing's span beside it (`p`). A pinned trigger hit is the cast's own landing in the replay, so it has no firing to keep as `fired`.
- 3 (Ticks the placement joined to the tick before are invisible to the tick holds): not friction work: it moves the placement (accuracy list, 2026-11-28-backlog-after-round-25.md "A trigger group's tick joined to the tick before").
