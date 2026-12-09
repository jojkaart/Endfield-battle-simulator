## 2026-12-09: Round 67 agent C: combo windows the unaided simulation lost

**Goal** (brief: round 65's unaided point 3, 193 logged combos whose window neither the log check nor the
simulation opens: Laevatain 33, Liino 26, Arclight 15, Ember 14, Purrchena 14): per operator why the window is
shut, and fix the kit triggers the data and the logs prove.

**Found.** The 193 were a miscount: round 65 took an opener's words with "forced" in them (`reaction combustion
forced by self`, a forced reaction) for the check's forced window. By UnaidedPress.opener's kind the check had the
event at the press for 703 of the 786 held or dropped combos and neither side for 83 (the check's own shut presses,
"Time gates" item 5). For the five operators no kit trigger is missing or read wrongly: where the check opens the
window its event is at the press, and the simulation's lack of it follows its own state. Three of those were the
unaided run's own gaps (packages/logs unaided.ts unaidedRun, agent A's file: one function, the commits name A):

- the replay's pre-fight press (BuffReplay.beforeLog: Liino's Vocalist Stance in ten fights, Xaihi's battle skill
  in three) was never made, so Liino's stance-gated combo trigger never fired in those fights;
- a combo the icon queue held behind an older icon whose combo is its operator's next press was dropped for good
  (the check's placement putting the newer of two combos inside one slow-down first): f978 5.17 s, Ardelia behind
  Si, took her forced Corrosion, Laevatain's combo, Melting Flame and the empowered battle skill's forced
  Combustion with it;
- a window only an enemy's attack opens (Ember, Purrchena, Snowshine, Catcher) had no opener at all; it is opened
  at each logged combo of hers, as the check forces it. First built as an enemy attack: it opened Snowshine's
  window too (her kit's interim HP reading takes any attack) and her unpressed icon held Ember's in the queue
  (2fd9 −64.8% → −83.0%), so the window alone.

**Numbers** (`zmdlogs unaided --all --json`, a302c03 against this branch, 94 one-target fights): a fight's total
−35.0% → −23.1% on average, mean |·| 36.1% → 25.2%; combos held or dropped by a window or the queue 786 → 654;
Ember 14 → 1, Purrchena 14 → 0, Catcher 7 → 0, Liino 82 → 70, Laevatain 41 → 33, Arclight 25 → 25. With main
merged (round 67 A's log pauses on by default): −22.4%, mean |·| 24.6%. What is left
for the five is the simulation's own chains (open-problems, the round-65 unaided section's point 3): Laevatain's
battle skill not empowered (Melting Flame short) or pressed plain in a Twilight the simulation keeps longer;
Kay's forced Combustion short of 3 Naives after her own combo was held (c77c), which Liino's window needs;
Arclight's openers held by locks or the queue. The scoreboard doesn't read unaided.ts: `npm run measure -- --base a302c03` says "No log's verdicts moved", every
group unchanged.

**Ruled out:** the tie order of icons that come up on one frame as a log-visible order (new probe
scripts/probes/timing/tie-order.ts: 307 pairs, 96 in slot order and 211 against, 176 of those within 1 s, the
placement's order; beyond 1 s 33 against 35). **Dropped:** a battle skill or ultimate the kit makes unavailable
pressed as the skill its button casts then (8555 −21.6 → −26.4%, 4d60 −11.5 → −13.4%: Liino's End Stance outside
her stance enters it, Arcane's Gloompurge Arcana becomes her array); a three-fight probe, no diff kept.

No kit or engine file changed, so no smoke or team-ab; no in-game test (nothing here only the game can answer).
For the lead: docs/for-the-lead/round-67-c.md (the unaided entry in CLAUDE.md's diagnosis views).
