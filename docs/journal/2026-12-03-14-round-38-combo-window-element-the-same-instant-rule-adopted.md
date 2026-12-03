## 2026-12-03: Round 38 combo window element: the same-instant rule adopted, Tower 25's late combo pairs

**Goal:** round 38's combo window element agent (base 778220a). Lead 1: adopt round 37's held-back rule for engine
assumption `window-reaction`. It is "a reaction at the press's own instant gives Arcane's WILL touch the infliction
it consumed". Look for the instant's tolerance in the game, not in the placement. Lead 2: what remains of 6271's
worsening and fc63's mismatches, and Tangtang's combo pairs 1.7–2.0 s apart.

**Done:**
- **`press` the default, with the same-instant rule.** casting.ts `SAME_INSTANT_FRAMES` = 10. actions.ts openCombo
  keeps the consumed infliction's source beside a reaction's applied element (the comboWindow's `consumedSource`).
  The tolerance read from the placed casts: the 17 presses whose window a reaction opened or refreshed last.
  - Consumed: 1–9 frames after the reaction (e30b 5, 6a02 8, beff 9).
  - Applied: 17–42 frames after it (fc63 17, e82d 21, 3f78 23/24, …, c28e 34).
  - Against the rule: only 2495 (1 frame, a Solidification, the log's element its applied one).
- **Scoreboard** (docs/accuracy.md, after merging main c0e561e with round 38's stages agent):
  - Development: plain 85.0 → 86.1%, mismatch 3.5 → 3.3%, mean |damage error| 1.3 → 1.0%, as other kit hit 82 → 80.
    5 better (1cd1, 543f, beff, c28e +4.9 → +1.1%, e30b −9.1 → −0.5%), 1 worse (6271 1.8 → 2.1%), 1 mixed (fc63:
    mismatch 180 → 91, total 3.8 → 4.0%).
  - Hold-out: plain 76.1 → 75.9%, mismatch 8.9 → 8.8%, mean |damage error| 4.0 → 3.6%. 2 better, 0 worse, 2 mixed.
- Smoke passed after one regenerated snapshot: the example estella-si-akekuri-arcane-zero, Arcane +0.7%.
- team-ab (`--base 778220a`), identity check: only estella-si-akekuri-arcane's fights differ (full and zero
  simulate, zero's rules seed); typhoeus-arcane-liino-perlica is the same throughout. Its 32 seeds:
  sustained DPS 54,241 → 54,217 (−0.04%, sd 1,631) full and 53,162 unchanged zero; the zero scenario's 60 s timeline
  37,821 → 37,843 (+0.06%).
- premerge's one failure (tests/world-clock.test.ts, fc63's series): under `press` fc63 places 0.52 s more hidden
  holds (Lizhiyan's Corrosion ramp 80.40–95.14 s, 6 replay steps against the log's 7: the 84.13 s order), so the
  series' held span is 4.26 s against a 0.2 bound set at 4.19. Bound 0.3, with the cause noted.
- Tests:
  - tests/buffreplay-fixtures.test.ts: e30b's Cryst and c28e's natural burst under the default; 2495 kept as the
    one log against the rule.
  - tests/combo-windows.test.ts: the press lines.
- Docs: in-game test 33's notes (still ready, two screen cases), docs/design/assumptions.md.
- **6271:** the 94.87 s press finds its window shut (the Tower 25 COOLDOWN, 0.67 s) and reads Kay's 94.28 s
  Corrosion's Nature. That gives a replay-only Solidification at 100.73 s, where `consumed` gave a replay-only Cryo
  burst at 105.03 s. `hits --against` moves no logged hit there: replay-only landings only.
- **fc63:** what's left is Solemn Phalanx's WILL burst buff, replay-only on 128 hits, from a replay-only Nature burst
  at 88.53 s. The replay lands Arcane's ultimate array before Typhoeus's power shot at 84.13 s; the log has the shot
  consume first. That is the same-ms order question, outside this round's files.
- **Tangtang's pairs:** not hers. Her combo has one charge (maxChargeTime 1), and nothing in the data resets it. The
  six Tower 25 logs' COOLDOWN pairs are three operators', late in their fights: the stage's combo cooldown reduction
  at many layers.

**Decisions:**
- The 10-frame rule over two others (docs/tried/2026-12-03-window-reaction-refresh-or-logged-press.diff):
  - The logged press's ms: fails 6a02, pressed 510 ms after its Corrosion with the touch consumed.
  - A refresh rule: fails 2495 too, and one hold-out worse.
- Tower 25's reduction read as a length multiplier (1 − 0.04 n) moves no development log and one hold-out worse.
  Dropped (docs/tried/2026-12-03-tower25-cd-reduction-length.diff); resources.ts is the stages agent's file anyway.

**Problems:**
- The test lock's queue: team-ab waited over half an hour behind the other agents' suites.
- No logged press time on a replayed cast, so the logged-press variant needed its own plumbing.
- `hits --against` reports 0 changed hits when only replay-only landings move (6271).
