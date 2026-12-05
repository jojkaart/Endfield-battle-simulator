## 2026-12-05: Round 49 combo gates: max Signs and presses that keep their window

Goal: the combo windows the replay finds shut at a logged press (82 over the 100 non-hold-out fights after round 47):
in-game test 60's rest (`trigger` against `ready`), Typhoeus's Sign windows, the rest by opener.

Done (docs/open-problems.md "Time gates" item 5):

- **`ready` ruled out for the event triggers, test 60 closed.** A probe (scripts/probes/timing/kept-triggers.ts)
  replays every development log under `shut` and takes each press after a kept trigger whose 6 s ran out inside the
  cooldown, within 6 s of its end: every operator but Typhoeus has 36 pressed after a fresh trigger (a median 2.90 s
  past the cooldown's end, 0.57 s after the trigger) against 4 before any. Under `ready` those buttons were lit for
  seconds. Typhoeus's 7 are the next point.
- **Typhoeus's max Signs hold her window** (kit buff max_signs, openCombo whileBuff, ended at the combo's frame 35
  where it converts the Signs). Her trigger is a state: arrow_energy makes the 0.2 s combo_trigger_combo whenever a
  Sign is added at 8, and her logs press 7–15 s after the last Sign at 8 with no Sign between, with and without a
  cooldown between (fc63 35.24 s, 9c6e 26.17 s: no cooldown, so `ready` can't open them). In-game test 124 asks
  whether the button stays lit. A first form ended the buff on the combo's hits: its Barrage Array ticks are hits of
  the combo skill, and the window closed at 1d91 14.43 s.
- **A press leaves its window open** (engine assumption combo-window-press, default `kept`): 6271's Kay at a 3 s
  Tower 25 cooldown presses again inside the window her previous press ran in, and Wulfgard presses
  twice from one window across a cooldown reset (8056 after Si's ultimate, a7a7; his four P5 presses). The window
  stays open to its end with its count used (1), its source dropped, replaced by the next event; openerAhead treats
  it as shut (a replay function no agent held, one commit). The first form kept the count and source: the hold-outs'
  plain 76.0 → 75.8% (docs/tried/2026-12-05-combo-window-press-count-kept.diff).
- `zmdlogs gates --operator` lists every shut press; `replay --windows` says a press left its window open.

Measured: no verdict, total or bias moved in any group (the presses are placed from the log; the windows feed the
gates and the simulation). Shut presses development 31 → 12 of 1202, hold-outs 23 → 9 of 566, earlier 45 → 43;
over the 100 non-hold-out fights 82 → 60, 37 of them 04d4's enemy-hit combos. team-ab against 742795d (32 rules
seeds): Estella-Si-Akekuri-Arcane +2.88% full energy, +0.97% zero (Si's ultimate resets the team's combos, pressed
again from their windows); Typhoeus-Arcane-Liino-Perlica +0.05% full, −1.58% zero (sd 1,664: max Signs alone, the
same before the press reading). The zhuangfy-solo example's Empyrean combos moved (+1.1% of their damage).

Left by opener: Ardelia 4 (1cd1's opening, 9c6e several targets), Liino 5 (placement inside her own slow-down),
1a77's Si (a Heat absorb the replay lacks: Laevatain's Melting Flame one too many, her 60.46 s battle skill shows no
empowered hit), cb92's Arcane (a second combo the placement made), ten single presses unexamined. Laevatain's combo
lock (test 121) and 9c13's Kay cooldown (slack −0.13 s, the grain): no mechanism showed, untouched.
