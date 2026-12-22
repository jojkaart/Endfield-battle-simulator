## 2026-12-21: Round 84 C: the example checks' false cuts, team cases for efsim rules, the guided search's and rule-runs' proofs

**Goal.** Friction round 84, agent C: nine points of the round-80-slot-swap, round-81-c-search-speed,
round-78-b-rule-run-speed and round-81-a-buffs-per-hit reports, in the rule tools.

**Done.**
- Checks (slot-swap 3). On the owner-gear Si team 11 of 32 runs (seeds 1001–1032) "cut" Rossi's ult_crit_damage, 13
  presses 155–260 frames after her ultimate: all 13 were the check's error, none a real cut. Its run without the press
  stopped at the first later press that needed it (the combo its hit lit, her combo's second stage) and called that a
  hit lost; such a press is left out alone now. A buff the pressed skill spends by design (`spentByPress`: Da Pan's,
  Avywenna's, and by the same shapes Zhuang Fangyi's, Mi Fu's, Camille's) is no cut. Akekuri's unguarded combo is
  still caught (3 of 8 runs). The owner's grey combo icon during Rossi's ultimate is the channel, which the engine
  refuses too: none of 290 combos within her ultimate's 311 frames starts before 155.
- The guided search guards an input list's own cuts before round 1 (slot-swap 4, guided.ts `repairInput`), whatever
  they cost, and names what the final list still fails.
- `efsim rules <scenario>:<rules> <scenario>:<rules>…` pairs lists on different teams, and `rules` takes `--player`
  (slot-swap 1); scripts/probes/teams/slot-swap.ts is gone (the same numbers to the last digit).
- guided-ab (search-speed 1, 2): a weakened list per example team (`--weak`), whose known edit each side should keep;
  each side's CPU and runs.
- The guide record counts a buff's application by its value (rule-run-speed 3): the same digest under both steppings,
  and the same directed edits on the five example teams.
- rule-runs: the CPU of play, checks and guide apart (rule-run-speed 4), the play's µs per landing (buffs-per-hit 3, new
  `PolicyRun.landings`: 379 µs over the five lists, both starts, 2 seeds, under load), and the part a difference is in;
  measure `--with-rule-runs` runs it with `--check --guide` (rule-run-speed 1).

**Decisions.** The guards of a failing input list are kept at a loss: a list that fails the checks is refused in the
end anyway, so the search should start from one that passes. The `--out` gate stays at three example runs a side beside
the verify runs: the noise that flipped it was the false cut. `--with-rule-runs` takes both flags always, not by the
files a change touches: a rule about files would be the thing to forget.

**Found, for a later round.** 47 of those 290 combos start on frame 155 itself, the frame her channel ends: the combo
was lit during the ultimate, its reaction delay ran out behind the greyed icon, and the simulated player presses at once
when the icon comes back. A player holding the key does too; one who watches for it needs their delay again.

**Dead ends.** A weakening written by operator name changes nothing in a resolved list (ids): six trial weak lists
came back unchanged after an hour in the queue. CPU ratios of `rule-runs --base` moved ±20% between runs under this
round's load, the second side as often slower as faster: the digests are exact, the CPU needs a quiet machine.
