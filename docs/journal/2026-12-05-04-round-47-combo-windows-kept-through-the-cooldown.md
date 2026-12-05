## 2026-12-05: Round 47: combo windows kept through the cooldown

Goal (round 47, "combo windows and cooldowns" agent; open-problems "Time gates" items 4–6 and the backlog's 6a02
entry): when each combo window opens, when each combo is ready again, against the logs.

Done:

- **6a02's moved ready frames are Tower 25's layers, not slow-downs.** Every move the cooldowns view called "at
  others' stops" (134 pairs, all in Tower 25 logs) is a layer of buff_tower_025_combo_cd_down a teammate's combo
  added (rebaseCooldowns); clock.ts's world-clock readyAt shift moved none. The view names a combo-rate buff's start
  or end (a6fa4ea), `decisions --kind COOLDOWN` the rate's layers (2d5b10e).
- **Kay's cooldown cut traced:** Tower 25's layers in c77c and 6271 (32–40 by then; additive 1 + 0.04n fits the
  players' gaps, the compound and a duration cut don't), the ×0.85 gear in 8bca and aff7.
- **Shut windows' openers:** the window trace names the kit triggers that fired (f2ef389) and `gates` a source-less
  window's opener (b824f9a). Fixed: Camille's 13 Hunter Pursuits need no window (6636362); Kay's Nature application
  that forms a reaction opens hers (`reactions`, 76e166d: 2495 19.10 s); Ardelia's window is judged after her Final
  Strike's triggers (9b2cef2: 79cc, Laevatain's absorb of the Heat Infliction).
- **A combo trigger during the cooldown opens the window** (engine assumption combo-window-cooldown, default
  `trigger`, 9766495; in-game test 60 decided by the logs): most remaining shut presses came at or just after an
  event the cooldown kept shut (Arcane 13 of 16, 3f78 19.17 s at the kept event's frame). A window kept from inside
  the cooldown is replaced, not merged, by a later event: merged, Si's finisher read a count from inside her
  cooldown (9c0b, f4d7 worse; docs/tried/2026-12-05-combo-window-cooldown-merged.diff). Measured beside the plain
  tree: shut presses development 92 → 31 of 1202, hold-outs 60 → 23 of 566, plain unchanged; one hold-out worse by
  its totals only, abfd mixed (plain +3, its totals' error up: an offset undone). `ready` (from the cooldown's end)
  closes 8 more but reads two hold-outs' totals worse: kept as a reading.
- Unused windows split by opener: Liino's Cosmovoice windows 0 of about 35 used (d774 shows the game opens one);
  Rossi's source-less ones are her combo 3's.

Smoke: the Typhoeus team's zero-energy example needed Perlica's 25.2 s combo at 26 s (where it started before; the
same total); the unvalued Laevatain search +1.6%; the loop tests pin `shut` (a kept window crosses a round's
boundary at another offset). Smoke missed six more tests that premerge found (batch4-skills S7, burst-applied's
shut-window words, combo-windows' 3f78 lead, policy's Typhoeus dive, the two slow loop CLI tests): each now reads
`shut` or checks both readings; `npx vitest related --run packages/engine/src/timeline/actions.ts` before the first
premerge would have found them. team-ab against 735acfc, sustained DPS: estella-si-akekuri-arcane +11.62% (full
energy) and +8.44% (zero), typhoeus-arcane-liino-perlica +4.21% and +4.05% (a trigger during a combo's cooldown
now leaves a window to press at its end); the scenarios' 60 s timelines are unchanged.

Scoreboard (docs/accuracy.md): development 87.2% plain, 2.5% mismatch, 0.9% damage (unchanged; 2ffa better);
hold-outs 76.0% plain, 8.8% mismatch, 3.5% damage (unchanged; |matched| 1.7%); earlier pending damage 1.1% → 1.2%
(abfd). README's table is unchanged.

Open: `ready` against `trigger` (test 60's rest: 1d91's Typhoeus); Typhoeus's Sign windows the replay lacks (no Sign
in the 6 s before four presses); Liino's and Perlica's unused windows; 9c13's 5.00 s Kay cooldown.
