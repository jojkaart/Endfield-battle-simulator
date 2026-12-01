## 2026-12-01: Improvement round 26: snapshots from a measure, single-threaded jobs side by side, rolls the log doesn't decide

**Goal:** friction round 26 (seven reports, round 25's backlog, the lead's themes: the lock's queue, random kits, a
broken roster entry, scripting the simulator, briefs and file ownership); base main at 02d180d.
Summary: docs/friction-done/2026-12-01-round-26.md; new backlog docs/friction/2026-12-01-backlog-after-round-26.md.

**Done:**
- The lock: `with-lock --history 96` put the 422 min of waits behind premerge's vitest steps 85, snapshots 72,
  variant measures 65, a search 59, single-threaded probes 40. `snapshots:update -- --from-measure <dir>` takes a
  complete measure's pending and hold-out files (its code checked by codeKeyAt, the verified file compared byte for
  byte); `with-lock --kind single` runs single-threaded jobs side by side (a shared flock, up to the cores but one);
  measure prints the narrower form when the queue is long and checks a kit patch through the kit loader at queue
  time.
- Rolls: TimelineState.rolls (a replayed fight's chance and choose draws, the log's marked), ROLL decision lines,
  measure's re-dealt rolls on the moved logs (hold-outs a count).
- Inputs and probes: rosterOddities at import and in screen (99fb's Purrchena alone); a kit hit under a status's key
  refused; `kit`'s per-hit SP; kit-draft's `_alt<n>`; replayStates, readRules, rewriteFixture.
- Views and docs: `lead-files --split`'s unclaimed files, `gamedata text`, `totals --side --several`,
  `runstate.ts --holdout-reach`, the shared frozen data's rules, a lint rule against module-level cache Maps in the
  data package.

**Decisions:** the rolls recorded only in replays (ctx.replayed), so no simulation carries or keys them, and measure's
answers carry a count and a hash, never a draw; re-dealt rolls named per development log in place of a `--seeds`
run (one comparison instead of three measures). A single job runs beside other single jobs only, never beside a
premerge or a long job (4 cores). The roster check leaves weaponRefine out (null in two sound entries of 41).
Round 25's points 2 and 3 parked (carried twice, no new report).

**Dead ends:** none worth a diff; a first unclaimed-files list by family named every file of six families, replaced by
the term's own files nobody holds.

**Checked:** identity against 02d180d: everything the same (0 of 68 development, 0 of 13 hold-outs); team-ab: every
team's own fight the same; smoke pass; snapshots:update: every group unchanged, no file changed, no key added; a
complete measure's files equal the snapshots' by sha1; `--from-measure` refused a stale measure and took a current
one in under a minute (the pending step skipped); premerge at the commit carrying this entry (its result in the hand-back).
