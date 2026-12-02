## 2026-12-02: Round 33 Arcane: Solemn Phalanx's INT buffs don't run once, the export stops listing them

**Goal:** round 33's Arcane lead (base eb6ed78): docs/open-problems.md "Arcane's remaining error" item 1, Solemn
Phalanx's INT buffs listed once in 00ae, a7a7 and d7fb (refreshed in af7c and 8915), and in-game test 118.

**Found:** the game has the buffs at every later skill; only the export stops listing them.
- By damage (`zmdlogs clock --kit-buff chr_0032_lizhiyan:wpn_funnel_0016.int_arts|int_atk <fixture> --by-damage`)
  both are on at every replayed refresh in 00ae, a7a7, d7fb and 8915, 0 hits off (00ae: 191 of her 237 hits plain
  with them unlisted). At those hits the export lists few buffs of anyone (a7a7 41.19 s: Si's weapon debuff and Hot
  Work unlisted too); 1d91's lists no Solemn Phalanx buff in the whole fight, its will_susc on by damage (36 on, 0 off).
- maxTriggerCnt 1 isn't a per-fight cap: the WILL listener buff_wpn_funnel_0016_will has the same fields (lifeType 1,
  maxTriggerCnt 1, stackingType 7) and is listed at every Susceptibility of hers in every WILL fight
  (scripts/probes/arcane/susceptibility-firings.ts). Event 155's meaning is still unknown, and no longer needed.
- The once-per-fight reading (`maxCount` 1 on both INT triggers) measured worse, the three "once" fights included:
  development plain 85.9 → 84.3%, 00ae plain 705 → 574, a7a7 408 → 285, hold-out |damage error| 6.8 → 7.9%
  (docs/tried/2026-12-02-solemn-int-once.diff).
- The item's largest run, 00ae 66.71–77.86 s ×0.860 (33 hits, 75% of her non-plain error there), is Tide Surge's Arts
  DMG (suit_burst01.arts): without it the hits fit exactly. The replay refreshes it at 64.83 s, the game doesn't: item
  4's one-ms order (her battle skill's Nature against Typhoeus's shot and Gilberta's stack), now noted there.

**Changed:** no kit or engine change (the replay was right). Tests pin a late battle skill in 00ae, a7a7 and d7fb as
plain with both buffs unlisted (tests/kit-arcane-int-listing.test.ts, tests/arcane-int-logs.test.ts); test 118
decided by the logs and taken from the queue; open-problems item 1 shrunk; docs/design/data.md's question table: "a
buff the log stops listing: the game or the export?" → `clock --by-damage`.

**Dead ends:** most of the round went to the data mechanism (event 155's handlers, the 130 maxTriggerCnt-1
listeners, stages, gear, control spans, a slow `--against-lanes` loop over every Solemn Phalanx fight) before one
damage check refuted the premise; the friction report's first point. No smoke, team-ab or snapshots: no code changed.
