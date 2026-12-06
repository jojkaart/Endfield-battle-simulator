## 2026-12-06: Round 51 combo queue: the shared key's order is an open reading, the logs against the owner's

Goal: the owner's description of the shared combo key (2026-12-05: icons in the order they became available, one press
fires the oldest) checked against every development log's presses, then modelled for simulations behind an engine
assumption, and its cost per team.

Done (base fe7c1b7):

- The logs (scripts/probes/timing/combo-order.ts; `zmdlogs gates` per-operator "order:" lines and an "All operators"
  line, GateRow.icons; `zmdlogs replay --windows` names the other icons up at each press): of 1708 combo presses, 603
  had another operator's icon up, 937 none, 108 shut, 60 again from a window a press ran in. With an icon's place its
  window's latest opening or refresh (or its combo's ready frame if later): 254 ties only, 236 with an older icon up
  (against oldest-first), 122 with a newer one (against newest-first, 23 of them only Liino's or Rossi's windows). For
  93 of the 236 the older combo was pressed 0.1–0.6 s later from the same window, no refresh between: two presses in
  a row, newest first (Arclight then Perlica or Zhuang Fangyi 14 times, Liino then Perlica or Zhuang Fangyi 11). Under
  `combo-window-cooldown=shut`: 127 against 74, shut presses 108 → 170. With a refresh keeping the icon's place
  (`--first`): 292 against 172, so a refresh moves the icon. Second presses without a new trigger exist (20 outside
  Rossi's sequences): a used icon comes back at its combo's cooldown end.
- Engine assumption `combo-queue` (assumptions.ts, docs/design/assumptions.md, in-game test 126): `free` (default,
  the engine until now), `queue` (oldest first), `stack` (newest first). timeline/timing.ts `queueFrame` (an icon's
  place), `iconQueue` (the icons up at a frame), `windowsAhead` (the other operators' icons that come first);
  gatesFrom waits a windowed combo until those windows shut. An operator's own windows don't queue; a tie is no order.
- Where it matters in planning: gatesFrom serves earliestStart, so the search's apply and the rule driver's
  startsNow/canStartAt both see it; a combo held back is pressed after the windows ahead shut, or not at all. No new
  TimelineState field (the order reads comboWindow and readyAt), so no STATE_KEY rule. The replay places its casts
  through replayCast, not gatesFrom: no log moves under any reading (measure: "No log's verdicts moved").
- Team cost, the team pages' rules runs at bcaf4da (32 seeds from 1001, `--assume combo-queue=…`):

| Team | Energy | free | queue | stack |
|---|---|---|---|---|
| Estella-Si-Akekuri-Arcane | full | 63,663 (sd 1,309) | −0.20% | −0.14% |
| Estella-Si-Akekuri-Arcane | zero | 60,505 (sd 1,468) | +0.00% | +0.16% |
| Typhoeus-Arcane-Liino-Perlica | full | 59,158 (sd 2,106) | −1.33% | +0.15% |
| Typhoeus-Arcane-Liino-Perlica | zero | 59,169 (sd 1,769) | −1.53% | −0.47% |

  The typhoeus example's rotation stops playing under `queue` and `stack` (its floating combo at frame 256 waits
  behind an older icon until her hover has ended).

Decisions: the default stays `free`. The owner's order is contradicted by 236 presses, and newest-first fits better
but not cleanly, so test 126 decides; then the default, the examples (`repair`) and the team pages follow.

Measures: `npm run measure -- --base fe7c1b7` no verdict moved (scoreboard unchanged: development |error| 0.9%,
holdout 3.5%); `npm run smoke` passed.

Problems: team-ab takes no `--assume` and its identity step fails once an example stops playing under a reading, so
the team cost came from a scratch loop over `efsim rules --assume` under with-lock. A view reading a replay's
windows needs the timeline's kits and own-window skills, which BuffReplay doesn't expose (gatesview.ts
queueContextOf rebuilds them).
