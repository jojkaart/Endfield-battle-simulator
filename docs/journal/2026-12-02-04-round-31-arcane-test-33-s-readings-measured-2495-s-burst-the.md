## 2026-12-02: Round 31, Arcane: test 33's readings measured, 2495's burst, the INT weapon buffs that run once

**Goal:** accuracy round 31's Arcane lead (56 fights, plain 85.2%, mismatch 3.2%, own one-sided 7.3%): test 33's
"first opener" reading, 2495's statuses at 45–53 s, her one-sided landings ranked. Base main 63aa0c0, beside the
Liino and the Tangtang / Last Rite agents.

**Found:**
- **Test 33: `first` ruled out, `press` fits all but one touch.** `first` (the window's first opener, a reaction's
  applied element) fixed e30b (−9.3 → −0.6%) but broke c627 (plain 451 → 265, −1.0 → −10.4%) and 489c: windows refreshed
  by a later Cryst whose touch gave Cryst. 9a80 explained `applied`'s failure: its Corrosions land after her press and
  counted through windowSourceAt's "since the cast began" branch. `press` (the latest event before the press, a
  reaction's applied element, nothing after the press where a window was open) fits 9a80, fc63, e30b's second touch,
  2495, c627 and 489c; e30b's first touch is against it because its Corrosion is at the logged press's ms and before
  the replay's placed cast (0.14 s later).
- **2495 45–53 s:** the 48.83 s Nature burst is her 44.07 s array's, held past Liino's 46.17 s ultimate stop (the game
  took 1.30 s of world time, the replay 0.82 s, across three combo slow-downs): no Nature before her 46.01 s touch,
  no Tower 24 conversion needed (none can happen there: no Vulnerable consumed). The 52.07 s Corrosion needs the touch's
  Cryst (the 45.47 s Solidification, `press`), and Hot Work's Nature DMG on 27 hits follows from it.
- **Solemn Phalanx's INT buffs run once** in 00ae, a7a7 and d7fb (each from its first firing for its 20 s, never
  refreshed though the triggers keep firing), refreshed in af7c and 8915; the listener's maxTriggerCnt 1 and its
  re-creation on abilityEvent 155 (unread) are the candidate. In-game test 118.
- Ranked (open-problems "Arcane's remaining error"): beside those, bursts at one ms in another order (00ae 65.83 s),
  Kay's missing Combustion (543f), a Nature stack before af7c's 4.28 s battle skill, her INT lasers (unchanged).

**Done:** engine assumption `window-reaction` reading `press` (landing.ts windowSourceAt; actions.ts windowSourceOf
gives a reaction's applied element under every reading but `consumed`), its evidence in docs/design/assumptions.md, a
test (tests/buffreplay-fixtures.test.ts: 2495's 52.07 s Corrosion and 9a80's Cryst under `press`); in-game test 118;
test 33's text; scripts/probes/arcane/listed-runs.ts.

**Measured** (measure --base 63aa0c0 --variant): `press` development plain 83.6 → 83.5%, mismatch 3.9 → 3.6%, mean
|damage error| 1.5 → 1.7% (2495 −4.2 → −2.8%, fc63 mismatch 179 → 94, e30b −9.3 → −19.6%); hold-out 1 better, 2 mixed
(plain −77), plain 73.3 → 72.5%, |damage error| 7.0 → 6.9%. `applied`: as round 30 (e30b −19.6%, 9a80 worse, a hold-out
plain −316). `first`: above. `burst-stops` `every` (her own combo slow-down holds her bursts): 2495 −4.2 → −3.1%, e82d
plain 22 → 21, one hold-out better by totals.

**Decisions:** no reading becomes the default: `press` explains the most touches, but e30b's first touch and two
hold-outs say the placed cast's moment isn't the game's press where they tie (one ms); the default replays as at the
base (identity at the final commit). `first`, `every` dropped to docs/tried/. Test 33 stays ready (its simpler case,
consumed or applied after a reaction, now decides). The INT weapon lead isn't built: a once-per-fight rule fits three
logs and breaks two, and what re-arms the listener no file says.

**Scoreboard** (snapshots:update at the final code): every group unchanged, "No log's verdicts moved" (the default
readings replay as at the base; no snapshot file changed).

**Dead ends / problems:** the first measure queued behind other worktrees' runs for 20–40 min each; `zmdlogs
replay --against-starts` shows only a buff's distinct since values, so a refresh the game skipped hides there (the
listing's last hit, `--kit-buff … --against-lanes`, showed it).
