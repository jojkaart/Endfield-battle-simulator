## 2026-12-06: Round 51 energy: team energy from a spawned entity outlives a cut

Goal (round 51, base fe7c1b7): why the replay lacks ultimate energy at some logged ultimates (measure's `energy
short`), and whether any operator gains energy too slowly in every fight; fix what has a mechanism in the data.

Done:

- **The later shorts, one by one** (development, 6 casts / 225 at the base): none is an energy mechanism. f00d's
  Laevatain 115.43 s: her 89.83 s empowered extra's 116 energy blocked by show_weapon, which the replay runs to
  90.20 s while the FORCED plain battle skill at 88.03 s proves Twilight over (the Twilight model's question). 2ffa's
  virtual Endministrator 35.20 / 52.13 s: placement (without her first two, placed from originum_frozen hits, the
  52.13 s press has 81.2 of 80). fc63's Gilberta 84.23 s: her combo's 18 energy lands 1–2 frames after the placed
  press (the ultimate's frame-60 hit puts it at 84.18 s at the latest). 9090's Arcane and 9847's Perlica: about 1.
- **Bias** (`scripts/probes/resources/energy-bias.ts`, new): no operator short in every fight; the least ratio of bar
  plus overflow over cost is 0.98–1.08 for 19 of 29 operators, below 1 only at the cases above. Upper bounds of an
  overstated gain: Wulfgard 1.18, Xaihi 1.19, Last Rite 1.17, Zhuang Fangyi 1.13.
- **Fixed: detached team energy** (6d7f79c Arcane, 923328b Laevatain, eeba3bd Si; one kit node per commit): their
  battle skills' buff_common_obtain_ultimate_sp sits in a spawned entity's file, which compileSkill marks
  `detached`, and the kits' explicit teamEnergy dropped the flag (kitMatch compares frame and ratio only). fc63
  35.56 s: Arcane's combo cut her battle skill at frame ~10, the frame-20 grant was lost and the team's three first
  ultimates after it lacked exactly it. `zmdlogs resources --all`: first ultimates short 19 by 261 → 16 by 234,
  later 7 by 226 unchanged; only fc63 moved. `scripts/probes/resources/team-energy-detached.ts --flagged` (new)
  lists the rest: Xaihi's and Last Rite's spawned buffs end with the next skill (finishWithNextSkillIfNotInherited:
  rightly not detached), Whiten's and Camille's sit at their launch frame (moot).
- `zmdlogs replay --sp` (d62a58b): two casts at one frame each spend from what the one before left (9847 64.53 s
  printed Gilberta spending Avywenna's 100).

Measured (eeba3bd against fe7c1b7, `--split commits`): no log's verdicts moved in any group; totals, bias, time
gates, SP and energy lines unchanged (the fix pays first ultimates, which the energy line leaves out). Smoke passed.
team-ab (32 rules seeds; simulate and the 60 s timelines the same): Estella-Si-Akekuri-Arcane +0.21% full energy
(sd 1,309 → 1,893), −0.06% zero; Typhoeus-Arcane-Liino-Perlica −0.01% full, +0.03% zero: within the noise.

Dropped: natural SP spent before returned SP (casting.ts; docs/tried/2026-12-06-natural-sp-first.diff): no verdict
moved, energy short development 6 / 225 → 4 / 220, hold-outs 5 / 250 → 5 / 245, earlier +1 (04d4): no data decides
the order. Left: a pre-fight press's SP and team energy (replayrun.ts withCastBeforeLog keeps neither, by design):
e30b's Xaihi battle skill at −1.27 s would pay Arcane's first ultimate, 25db's leaves Gilberta 6.4 short; first
ultimates only, so weak evidence; not mine to change (open-problems "Resources").
