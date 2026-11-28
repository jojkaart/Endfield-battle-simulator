## 2026-11-28: Trigger-made landings off their logged hits: Arcane's lasers from the data, joined bleed ticks, Combustion ticks from the log

**Goal:** the LOST lines' timing leads (docs/open-problems.md "Logged crits no landing takes", its "Timing leads"):
the replay's unpinned landings off their logged hits by offsets shared by kind (Arcane's ultimate lasers, Liino's
projectiles, Laevatain's and Wulfgard's Combustion ticks, Rossi's bleed ticks). Base main at c29f857.

**Found** (scripts/probes/trigger-offsets/: dump.ts writes every paired unpinned landing of every development log,
offsets.ts by kind, series.ts per firing, tick-gaps.ts a series' logged gaps):
- Arcane's Cluster Strike lasers +1 to +5 frames (108 of 168): the Final Strike path's target_mark (duration 0.1 s,
  triggerInterval 0.033, maxTriggerCnt 1) has waitFirstTriggerInterval false, so its one tick, which makes the laser
  buff, comes at once: lasers at 12, 16, 20, 24 frames (the laser entities at the buff's frames 0, 4, 8, 12, each
  damage at the entity skill's frame 12), as the Finisher path's. The firings with all four logged lasers: 12.0 frames
  to the first on average (9.2–14.0), in every operator's Final Strike but Typhoeus's floating attack 5 in four
  firings (19 frames).
- Rossi's bleed ticks +1 to +3 (63 of 354): the placement joins a tick logged 0.91–0.93 s after a tick logged late in
  a batch to that tick's trigger cast (PlacedHit.joined `span`), and the tick holds read only each cast's start
  (holdinputs.ts loggedTickLandings), so the joined tick had no logged start and the replay's came 1–4 frames late.
- Combustion ticks: each series a constant 2–12 frames off (458b 113.65–117.56 s +9 to +12), its application placed
  off the game's; the logged gaps 0.99 s on average (223 under 1.15 s), the bleed's too.
- Liino's volley: no shared offset; her projectiles' flight isn't in the export, and the logged volleys bunch (four
  hits at one ms, two 3 frames later most often) against the launch frames 24–33.

**Done:**
- Kit: Arcane's cluster_strike lasers at 12, 16, 20, 24 (was 15–27).
- holdinputs.ts loggedJoinedTicks (TickEvents.joined, heldTicks): a joined tick's start brings a tick forward by
  JOINED_EARLY_FRAMES (4, the log's flush grain) at most and holds one within half an interval. Paired bleed ticks at
  their logged frame 274 → 351 of 356.
- Replay assumption `status-ticks` (`own` default, `logged`; holdinputs.ts heldStatusTicks, loggedStatusTicks): the
  Combustion ticks held to their applier's logged ticks, the end moved as far: 15 → 211 of 224 (Laevatain) and 7 → 116
  of 121 (Wulfgard) at their logged frame. buffreplay.ts wires both (a commit of its own, naming the same-ms agent).
- tests/trigger-offsets.test.ts.

**Measured** (`measure --base c29f857 --split files`, `--variant status-ticks=logged`; `npm run snapshots:update`):
the scoreboard's rows the same (development plain 84.7%, mismatch 4.5%, |damage error| 1.2%; hold-outs 82.8%, 5.1%,
5.9%; earlier pending 85.6%; several targets 69.0 → 69.1%); Arcane plain 87.7 → 87.6%, Rossi 79.4 → 79.3%. Better:
3aa6 420 → 423, 5082, 7910, a7a7, 4a64, 9c6e, 7b54; worse, explained: 489c 749 → 746, 79cc 407 → 405, 8915, af7b, c83c,
f978, 012a, d774 by one or two plain: laser firings inside a time stop (the replay holds them 16 frames, the game 19–22;
the old 3-frame lead hid part of it) and Typhoeus's floating Final Strike (19 frames to the first laser); 489c also
through the hidden holds placed from the bleed's clock (`node scripts/cli-ab.ts HEAD --holds 489c`). Hold-outs 3
better, 1 worse (aggregates). The kit part alone: development 2 better, 6 worse; hold-outs 2 better, 1 worse.
`status-ticks` `logged` on top: development 3 better, 1 worse, 2 mixed, hold-outs 1 better, 2 worse: not the default.
team-ab against c29f857 (the lasers move simulated fights): the owner's team (Estella, Si, Akekuri, Arcane) sustained
DPS +0.00% (full energy) / −0.00% (zero), Typhoeus's team (Typhoeus, Arcane, Liino, Perlica) −0.01% / −0.01%; Arcane's
share 6.9 → 7.0% / 7.6 → 7.5% in the owner's. `npm run smoke`: only the examples' snapshot (queued before
snapshots:update; passes after it).

**Decisions:** the lasers from the data, though the verdicts move both ways: the firings outside stops decide the
delay, the ones inside a stop are the stop's hold (a lead of its own). The joined ticks capped at the flush grain: with
half an interval, 8f32's 70.85 s tick came 8 frames early, an unlogged hold after, and its Razor Clawmark ended 1 s
early (seven hits lost its DMG Taken, plain 434 → 427). A later volley slot's landing as a tick start was tried and
dropped (the volleys 4–9 frames early). The Combustion reading registered, not the default (mixed verdicts).

**Left:** the Combustion series' applications (why each phase is off), Typhoeus's floating attack 5 lasers, the
lasers' hold in a stop, Arcane's INT lasers 2 frames late against a cast event the log flushes with the first laser
(a tick taken early leaves the event a combo press), Liino's projectiles' flight.
