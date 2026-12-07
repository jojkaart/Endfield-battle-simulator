## 2026-12-07: Round 59 agent B: combo windows the game may not show, Liino's Cosmovoice

**Goal (base 1ce3b19, beside agents A and C):** windows the engine opens that the game may show no icon for
(open-problems "Time gates" items 6 and 9's "others"): Liino's first, then Gilberta, Xaihi and Kay; fix a hidden
opener in the kit, or make an in-game test.

**Done:**
- scripts/probes/timing/window-openers.ts: an operator's window openings by kind (the kit trigger, her own state
  buffs with `--state`, the event and its maker); each opening holds the icon to the next opening, the first press
  or the end (a segment); per kind the segments a press ended, and those "passed over" (another operator's newer
  icon pressed while it was up, which the oldest-first key of test 126 can't do with this icon there).
- Liino, 36 development logs: Vocalist 153 segments, 90 pressed, 5 passed over; Cosmovoice 58, 1 pressed, 12
  passed over. The one is d774 21.37 s, the only Cosmovoice combo in the logs and in-game test 27's evidence that
  her combo opens there; its window opened at 8.90 s in Vocalist and stays open to the press without the Cosmovoice
  refresh. The data agrees with the logs: the text names Vocalist alone, and her trial's TriggerComboSkillAction
  checks the Vocalist tag, which Cosmovoice's buff doesn't carry. Her Vocalist kinds (a teammate's reaction, a
  consumption) are all pressed.
- Kit assumption liino-combo-cosmovoice (`opens`, the default; `vocalist-only`), an openCombo twin per trigger
  gated on vocalist_stance (tests/kit-liino-log.test.ts, d774 under both). In-game test 129, second in the queue;
  test 27's paragraph points to it.
- The scatter: Gilberta's Combustion windows 14, 1 pressed, 0 passed over (mostly at fights' ends); Xaihi 25, 21,
  3; Kay's burst windows 204, 59, 4: no hidden kind. combo-order.ts at 33d4865: 228 presses with an older icon up
  (80 one slow-down, 84 in the cooldown, 64 other: Liino 18, Perlica 10, Kay, Rossi, Gilberta 6 each).

**Measured:** `vocalist-only` beside 1ce3b19 (every log): no verdict moved in any group, development or hold-outs;
totals, bias, whiffs and combo-window shut presses unchanged (development 20 of 1202, hold-outs 10 of 566).
combo-order: older icon up 228 → 215, other 64 → 49 (Liino 18 → 1). team-ab --variant: the Kay team −1.81% sustained
DPS full, −2.46% zero; the Perlica team −2.02%, −2.57%; Estella's and Ink Melt unchanged. The plain tree (default
`opens`) moved nothing.

**Decisions:** the default stays `opens`. `vocalist-only` is the likely reading (data and logs), but the Perlica
team's example (examples/, not this agent's) stops playing under it (its Liino combo at 14.23 s, in Cosmovoice), and
`efsim repair` drops 18 of its steps. The flip is docs/tried/2026-12-07-liino-combo-vocalist-only.diff, held back for
test 129 or for the lead with the example rebuilt. Round 57's "+15% from pressing Liino's combo whenever lit" in the
Kay team's page includes Cosmovoice presses: under `vocalist-only` that team's number is about 2% lower.

**Dead ends:** a stretch-level split (a stretch filed by its openings when all share a kind) left most of Liino's
stretches "mixed"; the per-opening segments separate the stances.
