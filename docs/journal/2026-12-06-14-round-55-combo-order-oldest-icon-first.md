## 2026-12-06: Round 55 combo order: oldest icon first

Agent D of round 55. Goal: the owner's answer to [in-game test 126](../in-game-tests.md#test-126) (one press of the
shared combo key fires the oldest icon up; icons that come up together by team order, which the game's combo
priority setting changes) as the simulation's rule, the log check unmoved.

**Done.**
- Engine assumption `combo-queue` defaults to `queue` (packages/engine/src/assumptions.ts). A tie (the same
  queueFrame) now goes by `TimelineScenario.comboPriority` (new, optional: the game's setting, operator IDs first to
  last, the unlisted after in team order), else team slot order (timing.ts comboRank; windowsAhead). createContext
  refuses a priority naming an operator outside the team or twice; the scenario schema, readScenario and scenarioDoc
  carry it. `free` and `stack` read no tie order. tests/combo-queue.test.ts: oldest first as the default, a tie by
  slot order, a tie by the priority (which never puts an older icon behind), the refusals, `free` / `stack` unchanged.
- **The log check:** identity at eea9c69 first said c77c differed: the replay's button-variant and kit-gate checks
  reach gatesFrom through earliestStart (Typhoeus's combo_skillfloating at 135.13 s SKIPped instead of MADE, ten
  INSIDE lines). windowsAhead now orders nothing in a replayed fight (TimelineContext.replayed): the log decides the
  presses and the replay's windows aren't the game's icons. Identity after: the same for every log (0 of 100
  development logs, 0 of 29 hold-outs).
- **Examples:** six stopped playing (a combo waiting behind an older icon until its own window closed). Each by the
  older icon's combo first where that plays (antal-focus 625,771 → 618,160; endministrator-crystals 291,040 → 330,159;
  ink-melt-zero 2,856,415 → 2,766,448), the combo priority (si-laevatain-liino-gilberta: Si, Gilberta, Laevatain:
  Gilberta's and Laevatain's icons come up together; total unchanged, 2,658,064), or a reorder with efsim repair's
  later starts (typhoeus-arcane-liino-perlica 5,447,772 → 5,584,023; its zero companion 4,861,534 → 4,332,014, no
  priority better). A scratch search (each failing step moved later, or a later step moved before it, then repair)
  beat plain `efsim repair` everywhere it differed; each description names both. Antal's swap moved before Gilberta's
  combo gives 716,721: the old rotation missed it (not taken: not a repair).
- **Kit tests:** five files' hand-made rotations press a combo with an older icon up (the Endministrator's sealed
  opening, Pogranichnik's Da Pan paths, Yvonne's Navigator, Aspirant on Estella, Antal's Lift repeat): they pin
  `free` with why, being about kits. The Endministrator example's P2 check reads Estella's next basic attack (her
  combo now comes before the battle skill).
- **Team numbers** (team-ab against eea9c69, 32 seeds from 1001, sustained DPS, full / zero energy):
  Estella-Si-Akekuri-Arcane +0.25% / +0.90% (63,794 → 63,953; 60,466 → 61,009); Typhoeus-Arcane-Liino-Perlica
  −0.30% / −1.12% (59,154 → 58,979; 59,188 → 58,527): within one to two standard errors (sd 1,500–2,200 over 32
  seeds: a standard error near 0.6% of the mean). The owner's other team, Typhoeus-Arcane-Liino-Kay, loses
  clearly: −4.37% / −7.90% (75,524 → 72,224; 73,932 → 68,090; Kay's share 20.3% → 17.4% at seed 1001), and Ink Melt
  −8.99% / −5.07% (61,306 → 55,795; 58,483 → 55,517). Their rules lists were written under `free` ("combos when
  lit"): a press now waits behind an older icon, and its own window can close meanwhile. Re-tuning them under
  `queue` (`efsim rules --guided`, or a combo priority in the scenario) is the next step for those pages.

**Decisions.** The owner's words read as a tiebreak: the priority setting orders icons of one frame, never an older
icon behind a newer one (open to the owner's confirmation). `stack` keeps "a tie no order" (a counter-reading, left
as it was). The replay guard sits in windowsAhead, not in the replay's callers: every route from the log check to
gatesFrom (button variants, INSIDE's kit gate) stays unordered.

**Open.** The logs' 236 of 603 presses with an older icon up now say the replay's windows are wrong there: windows the
game shows no icon for (a trigger inside the cooldown, test 127 for Typhoeus), events the game doesn't count, icons
kept up longer (open-problems "Time gates" item 9). The tie order isn't checked against the logs' 254 tie-only
presses.
