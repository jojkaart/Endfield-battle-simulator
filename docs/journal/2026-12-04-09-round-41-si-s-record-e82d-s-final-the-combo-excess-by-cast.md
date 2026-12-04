## 2026-12-04: Round 41: Si's record (e82d's final, the combo excess by cast kind)

Goal (round 41 brief, Si's record agent): e82d's −8.7% (Si's combo final at 9.12 s, 941,872 counted against
1,135,323), every other Si recorded burst for one rule, and the combo's "operators' excess" hold split by the delayed
cast's kind.

Done, all findings, no engine change kept:

- **e82d's final is no recorded burst** (the brief's premise): a fallback with its crit unknown, counted at the
  expected crit; crit and no Arcane Doubles fits the logged value to 0.002%. The recorded burst is the capped 11.11 s
  killing blow. Ruled out: a second touch inside a seal ending the second Doubles (cb92 125.41 s keeps it), Si's
  Initial Stroke pulling the Inksoul with or without a second seal (`scripts/probes/kits/si-press-doubles.ts`: 123
  press-run pairs over 36 logs keep the Doubles past the pull). Open-problems' e82d paragraph has what is still
  possible (e82d alone: the first seal 0.89 s old, the second combo pressed in Si's combo event's ms).
- **Every Si recorded burst** (`zmdlogs record`, 88 bursts): the log's own record fits within 0.2% for 76; the rest are
  the log's window (458b, a7a7, f4d7, 8915, 9c0b, 6339's two slugs) or no logged applier. A counted burst's error is
  its window's landings' errors × the rate, except 8056's 74.80 s (−37%): Artful Intent ran out 0.46 s before the log's
  end, its record missing Si's combo final. The next step is a hidden-hold bound from that logged end (not tried: one
  burst, 0.3% of the fight, every hidden hold moves).
- **The combo excess by cast kind** (`scripts/probes/combo-hold/edges.ts --by-kind`): every kind runs late after a
  combo's end (within 0.8 s, median basic 235 ms, battle 236, combo 274, trigger 215; ultimate 40 over six casts,
  undecided), controlled or not; so no per-kind rule and no re-measure of the held-back batched-combo-starts diff.
- **dbae's Xaihi Amp 1.32 s late**: her ultimate read at its stop's end where a press at the event would stop the world
  over others' logged hits (ultimateevent.ts). Measured and dropped: no group moved, dbae mixed (heldStart then moves
  Liino's stop through Xaihi's), f00d mixed, 458b worse (docs/tried/2026-12-04-ultimate-event-press-over-hit.diff).

Problems: the test lock's queue cost about 55 min per locked job (a scratch survey, a measure and a view sweep each
waited behind another agent's flip-batches probe). A scratch survey matched the burst's logged hit by the
operator and ms only and took a combo slash at 458b's 131.44 s; `zmdlogs record` was right.
