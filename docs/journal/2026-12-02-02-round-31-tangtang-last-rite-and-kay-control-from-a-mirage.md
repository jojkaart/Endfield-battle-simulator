## 2026-12-02: Round 31, Tangtang, Last Rite and Kay: control from a Mirage, stares on the world's clock, the early wave out of the realignment

**Goal:** accuracy round 31's lead "what round 30 left on Tangtang, Last Rite and Kay": 94e2's Last Rite (her Mirage
never fired), Tangtang's one-sided error by fight and cause, Kay's 2495 values. Base main 63aa0c0, beside the Liino and
Arcane agents.

**Found:**
- **94e2's Mirage: control, not her kit.** 94e2 is the only development log with no hit carrying Stagger (Ruan Yi's
  guard), so the replay made every basic cast's operator controlled, and all four operators attack on their own: Si
  was "controlled" at Arcane's 23.73 s attack 5, and the Mirage (`by: controlled`, on a Final Strike) never fired. The
  log's Mirage at 24.05 s is `_phantom` (another holder's, frame 9): Arcane's attack 5 was the controlled Final Strike.
  With it the Mirage lands, its Cryo makes the combo's 4 stacks (talent1_vul 0.16, the log's), and her set's and
  weapon's Cryo buffs come: Last Rite 30 of 30 matched.
- **Tangtang's one-sided error, ranked** (the snapshots' `share own one-sided`): 9c13 26%, c703 14%, 94e2 10%, 7910
  4.5%, 2495 3.3%. 9c13's and c703's were placement: the early rogue wave (×17.5 a stare) joined her ultimate's cast and
  the realignment by value took it for the plain wave's slot, putting the ultimate 2.2 s (9c13) and 3 s (c703 128.20 s)
  before its press, its stares replay-only; and the stares themselves are held by her own stop (the entity spawns at
  frame 76 inside the 82-frame stop: in six logs the first stare is logged at the stop's end, the second 0.41–0.58 s
  later; scripts/probes/tangtang/stare-spacing.ts); and 9c13's battle skill's twelfth spout tick, across that stop,
  opened a new battle skill that used up her Whirlpool (Riot Bringer spouts came as one, not two).
- **2495's spout Susceptibility listing:** each Waterspout tick creates it while its cast has none on the target
  (limitSkillCastId), so the weaker instance comes right after the stronger ends (9c13 45.65 s, 2495 50.31 s, c703
  89.33 s); the replay's stronger instances run 4–12 s long because her stare's freeze holds them its 4 s where a dive
  ended it after 1.1–1.4 s (`--trace-buff`: +120 frames at the stare). Ending a control early needs an engine action
  (not this round's files): docs/open-problems.md "Tangtang, Last Rite and Kay: what round 31 left".
- **Kay's 2495 values:** her Bottomless Arsenal layer from a touch salvage at 9.95 s (G1; three such in her nine logs:
  scripts/probes/kay/touch-salvages.ts) on every teammate to 42 s; Sweet Deal's listing fits the replay more often
  than the log (twin lanes); her 58.17 s burst is the Stages question's Nature chain.

**Done:** castassembly.ts controlSwaps: in a log where no hit with Stagger names anyone, a logged landing of a kit
trigger only the controlled operator's Final Strike fires names the Final Strike nearest its firing (four frames)
controlled (`zmdlogs control` says which). logcasts.ts realignByValue leaves out the logged hits valuefirings.ts
triggerValueHits takes for a decorated-hit trigger's (logged dive or not); ownStopLoggedFrame logs a world-clock entity
hit launched inside its cast's stop after the stop's end; placeWith's toCome counts an entity landing's own operator's
ultimate stop. Tangtang's kit: stares and plain wave `world` (from their launch), every spout tick tries the
Susceptibility (moves nothing until the freeze ends early). Tests: control-path-and-crits (94e2's Mirage),
value-firings (9c13's and c703's ultimates at their presses, 9c13's last tick its battle skill's).

**Measured** (`measure --base 63aa0c0 --split commits`, at 2bde1af): development plain 83.6 → 83.9%, mean |damage
error| 1.5 → 1.4%, as other kit hit 85 → 69; hold-out unchanged; 94e2 −6.0 → +1.7% (plain 300 → 349, mismatch 1 → 0);
9c13 plain 388 → 404, mismatch 14 → 10, +0.1 → −1.5% (offset undone: its replay-only stares and spouts had offset
Liino's −4.1% and Kay's −1.9% matched); c703 plain 683 → 697, −0.6 → −1.1%; 7910 +1.7 → +2.0% (the stares: Tangtang
+4.6 → +3.8%, Ardelia's matched +1.2 points through Arcane's t1_susceptibility at 65.23 s); 2495, c627 mixed by one or
two hits. The scoreboard (snapshots:update at c837cd0, the same verdicts): development plain 83.6 → 83.9%, matched
93.4 → 93.5%, mean |damage error| 1.5 → 1.4%, within 5% 48 → 49, as other kit hit 85 → 69, |matched| 1.6 → 1.4%;
all but the hold-outs plain 84.1 → 84.3%, mean |damage error| 1.6 → 1.5%; Last Rite plain 67.2 → 71.5%, mean |own
error| 4.2 → 1.4%, own matched 2.9 → 1.1%, own one-sided 2.4 → 1.4%; Tangtang plain 72.4 → 74.6%, as other kit hit
14 → 0, mean |own error| 6.3 → 4.6%, own one-sided 8.6 → 3.9%; Kay unchanged but own matched 2.8 → 2.4%. team-ab:
every team's own fight unchanged; smoke passed.

**Decisions:** the trigger evidence first ran beside the Stagger evidence: Arcane's Gloompurger lasers (held by stops,
off their firing's frame) and teammates' own Final Strikes named Kay, Ardelia and Arcane against it (2ca3, 5082, 9090,
f4d7, f978 worse), so it applies only where no Stagger hit names anyone. Kay's touch salvages stay unmodelled: a
log-driven salvage needs an event step for her salvage trigger alone (open-problems).

**Dead ends:** the spout ticks' Susceptibility alone moves no log (the freeze keeps the stronger instance past the
spouts). 543f's 22.53 s bash cut would give the 30.02 s bash its naives but moves 140 hits.
