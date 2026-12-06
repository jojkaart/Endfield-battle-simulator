## 2026-12-05: Round 50 Typhoeus's Signs: max_signs undone, no Sign source before seven presses

Goal: in-game test 124, answered by the owner (2026-12-05): "Typhoeus is the DPS for the main team I currently
play, so I can say that her combo never comes up unless something happens that'd trigger an extra sign, even if she
was already at full signs." (How combos show: no button to watch; an on-screen icon per available combo, the single
shared combo key triggering them in the order they became available.) Undo round 49's `max_signs` and find what added
the Sign before each press the ordinary window leaves shut.

Done:

- **max_signs undone** (round 49's kit buff, its triggers' buff actions, max_signs_spent, openCombo's `whileBuff`):
  each Sign added at 8 opens the ordinary window again (arrow_energy makes the 0.2 s combo_trigger_combo then, at 8
  too). Round 49's combo-window-press `kept` and combo-window-cooldown stay. tests/buffreplay-typhoeus.test.ts pins
  the owner's rule on 1d91 (8.6 s open; 28.7 and 70.2 s shut). Test 124 closed in docs/in-game-tests.md.
- **The Sign sources, from the data:** `gamedata who` on her Sign buffers: only her floating shots' Nature
  consumption (floating_attack1/5_01_projhit, buffer_2), any Nature burst on the enemy (the talent's listener,
  buffer_1/3) and the fight start; no teammate's file, not her grounded chain, battle-skill volley or Final Strike.
  The export never lists her Signs (no arrow_energy key in any fixture): "the last Sign at 8" is the replay's.
- **Per press** (her 10 shut ones now; 1 at the base): seven with **no source** in the 6 s before, in the log or the
  replay: 1d91 28.57 and 70.29 s, af7c 50.30 s, fc63 35.24, 55.10 and 78.68 s (her grounded basic chain, 8–20 s after
  the replay's last Sign; five 0.3–1.3 s after its Final Strike, which opens Perlica's and Ardelia's combos) and 9c6e
  26.17 s (the enemy back after a 13 s away stretch, Ardelia's combo at the same ms, hers shut too). 9090 60.63 s: a
  source only if the enemy held Nature at her 57.62 s plain shot (the replay's last stack went at 48.73 s). 9c6e
  53.98 s: the source is there (her 5th shot's burst), the replay holds 7 Signs (two targets). 00ae 53.47 s: inside
  the window from 45.77 s, placed 1.49 s late after Arcane's ultimate. No kit change for any: those presses stay shut.
- Same-ms pairs (for the lead's order brief): 1d91 70.29 s (Ardelia, Typhoeus), fc63 35.24 s (Perlica, Typhoeus),
  9c6e 26.17 s (Ardelia, Typhoeus): the teammate first in the log's cast order each time; the teammate's window opened
  by Typhoeus's Final Strike (Ardelia's at 69.03 s, Perlica's refreshed at 34.30 s), hers shut in the replay.

Measured (against 180812b): no log's verdicts moved, no total, bias, SP or energy line; Time gates' shut combo
windows development 12 → 20 of 1202, hold-outs 10 of 566 (from 9), several targets 5 → 6 of 55: round 49's max_signs
move exactly back. Smoke passed (no example moved). team-ab (32 rules seeds) Typhoeus-Arcane-Liino-Perlica −0.05%
full energy (sd 2,106), +1.61% zero (sd 1,769), against round 49's +0.05% / −1.58%; Estella's team the same.

Decisions: no `ready` for her alone (it would open five of the six grounded presses, each 0.1–4.8 s after her
cooldown's end with a Sign at 8 inside it, but round 49 ruled it out for every other operator and the owner's answer
reads against it); no per-press fudge. Dead end: `zmdlogs raw` tried to fetch the uncached raw detail (a 504; the
round runs offline): friction report point 1.
