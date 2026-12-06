## 2026-12-06: Round 53: combo windows, Liino's own bomb and Typhoeus's kept Signs

Goal (round 53, base 2c04861, beside the Laevatain and stage agents): Typhoeus's seven shut presses, and Liino's
and Perlica's unused windows (open-problems "Time gates" items 5 and 6).

Done:
- **The probes.** scripts/probes/timing/kept-triggers.ts counted the window a shut press opens (replayCast's forced
  window: no source, no trigger) as a fresh trigger; corrected, Typhoeus has 7 presses after a kept Sign with no
  fresh one (a median 1.27 s past her cooldown's end) against 5, every other operator 4 against 36: round 49's
  ruling against `ready` stands for the others. unused-windows.ts names a stretch that ran out inside the cooldown.
- **Liino (b8b1162).** Her own Cosmovoice bomb opened 24 window stretches and none was used (d774's one Cosmovoice
  combo came after Perlica's 17.03 s reaction refreshed it); her trial buff's TriggerComboSkillAction is an aura with
  excludeOwner. combo_on_reaction is `by: teammate`. Her windows 172 → 159 stretches (251 → 219 openings), used 100
  and shut 5 unchanged; no verdict moved. The rest of her unused windows (65 pressable before the fix) and Perlica's
  30 come from events the game fires, other fights pressing off each kind: noise, no kit change.
- **Typhoeus.** No Sign source in the data or the log before the seven. Her openCombo is the only one gated on a
  stack threshold, her combo_trigger_combo the only combo-trigger buff without a TriggerComboSkillAction. Made a
  kit assumption typhoeus-combo-kept (default `trigger`; `ready`: a Sign at 8 inside her cooldown opens the window
  at its end), through a new openCombo field `onCooldown` (events.ts, actions.ts, the kit schema) and the
  TriggerAction reading on each of her four window triggers, one node per commit. In-game test 127 asks the owner
  (first in the queue).

Measured (every log, against 2c04861): the plain tree unchanged (no verdict, total or bias moved; Time gates as the
base: development shut 20 of 1202, hold-outs 10 of 566). Under typhoeus-combo-kept `ready`: development 20 → 13,
hold-outs 10 → 9, no verdict moved; her own shut presses 10 → 3 (`zmdlogs gates --operator Typhoeus`). The engine
reading combo-window-cooldown `ready` for every operator, again: 20 → 11, 10 → 6, one hold-out worse by its totals.
team-ab --base 2c04861: unchanged (Typhoeus's team first, then Estella's: same fights, the 32-seed runs skipped).
team-ab --variant typhoeus-combo-kept=ready: Typhoeus's team's sustained DPS −0.68% full (59,154 → 58,752), −1.88%
from zero (59,188 → 58,074), the 60 s timelines the same; Estella's team unchanged. Smoke found two examples whose
Liino combo her own bomb had opened: liino-laevatain lost it (`efsim repair`, 583,299 → 559,366: Laevatain makes no
reaction), si-laevatain-liino-gilberta its 6.33 s combo, the steps after it freed of the search's times (2,669,289 →
2,658,064); kit-camille's Golden Age test reads the Typhoeus team's example instead.

Decisions: the default stays `trigger` (the brief: never `ready` for her alone without the data's reason; the data
has none, the logs fit it): test 127 decides. 9c6e 26.13 s stays: Ardelia's three presses in that fight are shut
too (the several-targets assignment).

Problems: a measure with both `--variant` and `--variant-patch` failed at its end (`EISDIR: illegal operation on a
directory, read`) after printing the first variant; the second variant's summary was lost (the kit reading's measure
replaced it). The test lock queue (four tickets of this worktree behind others) cost about an hour of waiting.
