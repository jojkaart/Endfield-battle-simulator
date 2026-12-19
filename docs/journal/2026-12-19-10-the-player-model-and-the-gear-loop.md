## 2026-12-19: The player model and the gear loop

**Goal** (round 71 agent G, the owner's request of 2026-12-19): an
iterative gear optimiser that re-searches the rotation with the new gear
until gear and list settle, played by a simulated casual player (reaction
and noticing delays) rather than a perfect one.

**Done.**

- **Player profiles** (engine planning/policyplayer.ts, PolicyOptions.player;
  policy.ts's delay draw reads it, one function, agent D's file): each
  cue class (icon, ultimate, gauge, corner, stagger, status, mental,
  timer) a lognormal body plus a share missed at first with a slower
  lognormal, the mixture's quantile at the rule onset's common random
  draw (monotone, so lists and loadouts stay paired); a `since` timer
  perceived with a symmetric error. `tight` (no profile, the old 0.3 s ±
  50%) stays every command's default: no example, test or team-ab number
  moves. `--player tight|logs|casual|<profile.json>` on `gear --rules`,
  `diagnose`, guided search (GuidedOptions.player) and `gear-loop`;
  `efsim player` prints the profiles and a list's rules by class.
- **Calibration** (scripts/probes/player/reaction-delays.ts, 103
  development logs, 3781 presses): per logged press, the first frame of
  the run the engine's startsNow allowed it; icon p50 0.87 s (n 1039),
  ultimate 1.87 s (177), SP-gated battle skill 2.00 s (53, 38% past 5 s:
  holds), finisher after a break 0.98 s (38). `logs` is that fit;
  `casual` is judgement on top (medians ×1.3, misses where the owner
  says they don't look), from the owner's account of the HUD
  (docs/design/rules.md "The player model": the table, the cue classes
  with their words, the example lists by class).
- **Candidates per slot** (gearrules.ts slotPicks, set screens split
  into own and team gain) and **`efsim gear-loop`** (gearloop.ts):
  gear ascent → guided re-search (kept only when verified on fresh
  seeds) → repeat until settled or a cycle; final comparison and
  runner-ups on seeds from 3001; one clear best or the tied set.
- **Results** (casual): Si–Mimino–Rossi–Endministrator, placeholder gear
  → MI Security on Si, Eternal Xiranite on Mimino, Type 50 Yinglung on
  the Endministrator, list unchanged: +12.36% ± 1.34, five tied
  runner-ups (3 rounds, 19 min). Typhoeus–Kay: the round-61 gear
  advice again, plus a last rule "Arcane's battle skill at 200 SP":
  +12.90% ± 1.01 (2 rounds, 20 min). Pages: docs/teams/.

**Decisions.** The calibration's delay is measured from the engine's
earliest start, so engine timing errors and deliberate holds count as
delay: the ultimate and gauge classes are upper bounds, said in the doc.
A visible buff (each has a button or world sign) is the gauge's class,
the owner's "comparable to the SP bar". The loop's outputs are refused
inside examples/.

**Not done / open.** Dodging and an enemy that moves (the owner's
Inksoul and Gilberta remarks) aren't modelled, so a corner-bar cue costs
nothing but its delay and Initial Stroke has no damage case; enemy-status
miscounts that press early aren't modelled; `rules --guided` itself
takes no `--player` (rules.ts is agent D's; gear-loop passes it).
