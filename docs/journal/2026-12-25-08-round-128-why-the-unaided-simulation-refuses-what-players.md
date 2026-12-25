## 2026-12-25: Round 128: why the unaided simulation refuses what players pressed

**Goal:** played by its own rules, the simulation deals 21.3% less than the
97 logged fights. Which rule refuses or delays what the game let players do?

**What came out:** no single wrong rule. The refused presses, sorted by cause
(open-problems "Round 128: which refusals cost, and why"), split into nine
kinds of shut window, and each of the largest single losses is its own
fight's story. Three things were wrong in the engine or the kits, and a
stage's rule was missing:

- *An ultimate's stop holds what its own operator has thrown.* A projectile
  in the air, a bomb on its fuse went on through its caster's own
  stop, up to two seconds early. The logs: of 151 hits due inside such a stop
  149 come after it. In both engines; reviewed, the findings in a commit of
  their own.
- *Projectiles that fly.* The data has a projectile's launch and no speed, so
  some kits landed them at launch. Measured from casts whose start something
  else gives: Yvonne's, Kay's and Zhuang Fangyi's attack 3, Liino's battle
  skill (her stance itself comes at the data's frame 15).
- *Tower 22's extra Stagger* (5 for each skill hit) is read from its stage.

**Numbers.** The unaided mean, all of it together: −21.3 → −20.5% (mean size
21.9 → 20.9), 47 of 97 fights moved; the own stop alone −21.1. Most comes from
three fights: 5082 −71.0 → −41.8% by Yvonne's flight, Tower 22's two −23.0 →
−7.1%; Liino alone moves nothing. So the question's gap stands nearly whole.
The log check: verified logs 82.8 → 83.7% plain, development as before (85.0% plain, mean error 1.2%, 9 logs
better and 5 worse). **The hold-outs: plain 75.3% → 75.6%, but the mean error 2.6 →
2.9%:** all from the stage fights (3.5 → 4.1%), with the own stop. It stays, for
the logs decide it 149 to 2; what goes wrong there isn't known.
Teams (32 seeds, against the base): five of five within the noise, four of them
lower by 0.4% (± 0.3 to 0.4).

**Two examples repaired** for the own stop, which cost them presses: Estella
3,548,272 → 3,529,716, Si-Laevatain-Liino-Gilberta 2,054,729 → 1,486,642. The
second is a hand-made timeline that lost a chain of steps, not a team that
got weaker: it wants a new search.

**How much of the 21% is a simulation's own error?** Perhaps 3 to 6 points,
an estimate and no measurement; the rest is replaying a log (a press placed a
few frames before our gate opens costs its fight 10 to 30 points, and all that
follows). Team comparisons suffer from the first only.

**Dead ends:**
- Zhuang Fangyi's attack 2 flies too (58 casts, 22 frames), but the hold-outs
  get worse by it (plain 75.3 → 74.9%, mean error 2.9 → 3.5%). 154 altered copies
  of her development fights don't show why: totals within 0.4 points, the
  ultimates the same. Held back on the hold-outs' word alone
  (docs/tried/2026-12-25-zhuangfy-attack2-flight.diff).
- Two tail rules beside the own stop, dropped with their diffs.
- A combo trigger kept in the cooldown's last half second: +3.7 points in one half
  of the fights, −27.0 in the other.
- Arcane's fourth attack hits twice while Si's Inksoul is out, against the
  skill's text, in 30 of 43 casts. Neither the time in the Inksoul nor who is
  controlled separates them, so no kit change: in-game-tests.md "Oddities to
  think about with the owner" 5.


**Three checks that were right:** Liino's change had cost 8915 a press, for the
replay recognised a press by its first hit only; it now reads what the cast
itself gives, too. And the negative control went over its bound in 0eef: her stance's
volley, which I had written off as unmeasurable, flies 15 frames as her waves
do, and without that the replay missed it. It has its flight now; one already in
the air is still dropped by her combo (open-problems "Known model errors" 7).
Last, the double-count screen found the check trying Yvonne's talent DMG on a
shot already flying; the kit now names the Final Strike it belongs to, as the
game's data does.

**An older fault the premerge met:** tests/slot.test.ts left its stand-in for the
example checks in its worker, and tests/rule-searches.test.ts failed six tests
whenever it ran there next, at the base too. It gives them back now.

**A lesson:** a landing frame taken from the placement confirms itself, for the
placement puts the cast where the kit's frame says. A flight can only be measured from
a cast whose start something else gives.
