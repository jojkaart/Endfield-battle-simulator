# Round 35 several targets: HP check, a buff's applying hit, readings left stale (2026-12-02)

Task: round 35's several-targets leads (an HP check in the target assignment, 7b54's log-only landings, 7b54's
31.89 s Jade Vessel combo, an HP column in `zmdlogs targets`); base main 57931b9, beside the order and freezes agents.

## 1. A reading's evidence went stale when another change landed, and nothing said so

- **What happened:** lead 3 asked what switches Jade Vessel off at 7b54's 31.89 s combo. The answer was that nothing
  does: Camille's `vesperwings-move-cast` default `battle` gave the replay one Yinglung's Edge layer too many. The
  reading's own text still said `battle` was needed for 6339's 28.39 s combo, which stopped being true when round 34's
  Si `death_linkline` (applied after that round's merge) gave that combo its third layer another way. Round 34 had
  measured `none` *before* that commit ("no verdict moves") and left the question open; one
  `measure --variant vesperwings-move-cast=none` after it gave 7b54 plain +11 and nothing else moved. Most of an hour
  went into the Jade Vessel data (asChildBuff, finishWithNextSkillIfNotInherited, stack counts) first.
- **Cause:** a reading's "Measured" claims are prose with a date; nothing reruns the alternatives when a change lands
  that the claim depends on, and a lead's question is phrased from the old claim.
- **Suggestion:** `npm run measure -- --variants-read-by <fixture…>`: every non-default reading (kit and engine) that
  the plain run of those logs reads, as `--variant`s in one run (the plain tree shared, `--plain-from` style), printing
  per reading the logs it moves. Run it once after a rule or kit change that moves a log, and list it in CLAUDE.md
  beside `--several-targets`.
- **Files:** scripts/measure.ts (option and the readings-read collection it already does for `--variant`),
  docs/design/tests.md "Measuring a change".
- **Why it helps:** a reading kept by a now-false argument shows up the round its argument breaks, not two rounds
  later behind a misleading question. Cost: one variant run per reading read (the measure already restricts each to
  the logs whose plain run reads it).

## 2. The second assignment renumbers every target when the first one moves one hit

- **What happened:** to see what the HP check and the applier rule changed, I diffed `zmdlogs hits 7b54 --json`'s
  `target.index` at two codes: hundreds of hits "moved" (14.50 s Arcane, 15.60 s Si slashes, T1 ↔ T0 ↔ T2), though the
  rule had moved one hit (Si's 29.50 s). The second replay's ids (`ids: "landings"`) follow the first assignment, so
  one moved hit renumbers targets everywhere. I had to add a temporary stderr line inside the rule (an env-gated
  `process.stderr.write`) to learn what it moved.
- **Cause:** target ids are labels of one assignment, not identities; no view compares two assignments by what the
  targets are (their kills, their spans).
- **Suggestion:** `zmdlogs targets <fixture> --against <ref>|<id>=<r>`: match the two assignments' targets by their
  kill ms (else first and last hit), then print only the hits whose matched target differs, and the targets whose
  damage against `severalTargets.hp` changed. Also a `how: "applied"` on HitTarget for a hit appliedHitTargets moved,
  so `targets --hits` can show each hit's rule.
- **Files:** packages/logs/src/targetsview.ts, packages/logs/src/targets.ts (HitTarget.how, targetSpans),
  packages/cli/src/commands/zmdlogs/targets.ts.
- **Why it helps:** an assignment rule's effect is read in one command instead of a json diff that is mostly noise;
  the debugging stderr line I needed never has to be written again.

## 3. The test lock's "short" lane held for 15 minutes by another agent's probe

- **What happened:** three of my measures waited 13–20 minutes in the side lane behind one ticket of another worktree
  labelled `short` that held for 15 minutes ("expected ~2 min"), then behind a premerge's suites; a `--logs` measure of
  five fights waited as long as a full one.
- **Cause:** with-lock trusts the waiter's kind; a probe started as `short` (or a measure's `variants hits`) can run far
  past its kind's estimate while others queue behind it in the same lane.
- **Suggestion:** with-lock: a `short` ticket past 3× its kind's estimate moves to the main lane at its next heartbeat
  (or the side lane admits the next short waiter beside it), and `--status` names the overrun.
- **Files:** scripts/with-lock.ts.
- **Why it helps:** short jobs (a five-log measure, a team-ab identity) stay short; the cost is one more process
  beside an overrunning job.

## What worked well

- `measure --variant a --variant b` on top of a rule (one plain run, each variant against it) decided both reading
  defaults in one run; `--split commits` then attributed the branch's moves to each commit, WIP commits included.
- `zmdlogs replay --trace-stack` and `zmdlogs stack` found the missing Melting Flame in two commands, and
  `statuses --inflictions` showed on which target the Heat went.
- scripts/probes/edge/layer-combos.ts with two `--layers` files compared a reading's effect on every combo at once.

## Outcome (round 33)

- 1 (A reading's evidence went stale when another change landed, and nothing said so): done (b9a4ee5): `npm run
  measure -- --variants-read-by <logs>` measures every other reading of each reading the named logs' plain runs read,
  one plain run, and ends with one line per reading (better / worse / none); assumptions.md's checklist names it.
- 2 (The second assignment renumbers every target when the first one moves one hit): done (4291463): `zmdlogs targets
  <fixture> --against <id>=<r>` matches the two assignments' targets by kill, else span, and prints each pair's damage
  and the hits that moved; done but its HitTarget.how (carried: 2026-12-03-backlog-after-round-33.md point 3).
- 3 (The test lock's "short" lane held for 15 minutes by another agent's probe): done (98e8b60): the second short slot
  beside an overrunning short job; `with-lock --status` marks an overrun.
