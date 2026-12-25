## 2026-12-25: Round 124: an ultimate logged after another operator's stop

Goal: f00d's unaided run was −30.9%; its first cause was Laevatain's
ultimate, placed 2 s late.

- **The rule** (packages/logs ultimateevent.ts `ultimateEventRead`): a
  hitless ultimate's cast event is its press or its stop's end. Where
  another's stop covers half of its own, it was always read as the press.
  Now, where that other stop has ended and a teammate's hit comes well
  inside the stop a start at the event would make, it is the stop's end.
- **Against round 41's dropped diff**
  (docs/tried/2026-12-04-ultimate-event-press-over-hit.diff): that one
  read events still inside the other stop the same way (dbae's Xaihi).
  They show the same evidence and are read wrongly still; the placement
  then moves Liino's stop to where her beats refute it, so they stay out.
- **Moved, 2 casts of the development logs:** f00d 60.78 s, plain 855 →
  870, unaided −30.9 → −7.3%, an ultimate 140 energy short no longer is,
  Twilight on its own clock now has the kit's 15 s inside. 04d4 139.87 s,
  plain 919 → 920, but landings of triggers, statuses and teammates' own
  that the log lacks 13 → 15, and Snowshine's hit at 140.06 s reads 603
  for 507, as Purrchena's projectile now lands 0.3 s early (at 358.52 s
  too). The hold-outs unchanged.
- **What it uncovered:** f00d's damage 0.1 → −0.5%, one burst of Si's.
  About 2 s of hold is missing before 65.6 s, near the 1.93 s during which
  the two ultimates' stops overlap (docs/open-problems.md "f00d's clocks").
- The review (another agent) found that a start clamped to the other
  stop's start let the new stop run past the event; fixed with a made-up
  case as a test. The older branch beside it (logged at the other stop's
  end) did the same and takes the same fix: one cast, 4d60's Zhuang Fangyi
  at 157.42 s, plain 989 → 991, damage +1.7 → +1.5%; no other development
  log and no hold-out moves.
