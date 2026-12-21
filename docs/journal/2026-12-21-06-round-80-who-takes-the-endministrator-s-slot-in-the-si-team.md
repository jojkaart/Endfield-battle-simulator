## 2026-12-21: Round 80: who takes the Endministrator's slot in the Si team

**Goal.** The owner: "there's other operators Endmin can be swapped with who will give significant boosts for both
Rossi and Si." Which of the owner's operators in the Endministrator's slot of the owner-gear Si, Mimino, Rossi team
gives the most damage.

**Done.** 26 candidates (every kit the owner has), each on its example build (4★ and 5★ at P5, 6★ at P0, Gilberta
P2, the owner's 2026-12-21 roster), placeholder gear (the build's own; the logs' most common loadout for the five
builds without gear or with T3), a starting list (the example's with the candidate's ultimate when ready, combo when
lit, battle skill from 200 SP) and one guided search each, the same budget for all and for the current list (4 rounds
of 14 edits, 4 screen and 16 confirm seeds, both starts). The final lists against the current team on seeds from 1001,
the top five on 48 from 2001 and under the casual player, the top three's contribution reports. Write-up:
docs/teams/si-mimino-rossi-endmin.md "Who could take the Endministrator's slot (round 80)"; the top three's
scenarios and lists in examples/variants/si-mimino-rossi-{akekuri,perlica,arcane}.*; the pairing probe
scripts/probes/teams/slot-swap.ts.

**Result.** Akekuri +12.01% ± 0.82 (32 seeds), +11.77% ± 0.80 (48 from 2001), casual +10.44% ± 0.94: her SP (combo on
Stagger, ultimate flares: +17% of the team's income) buys Rossi five more battle skills (seed 1: 30 against 25), and Thermite Cutter's
team ATK per skill SP is 5.6% of the team's damage. Perlica, Arcane and Pogranichnik +2–3% (a tie), Da Pan ties the
Endministrator, the other 21 lose 2–35%. Each of the top three raises both Rossi's and Si's own damage.

**Decisions.** Akekuri's list guards her combo outside her ultimate by hand: the search's list pressed it inside her
ultimate (+13.63%), which the example checks refuse (squad_atk, zone_hold cut). Laevatain was also played without her
ultimate (it keeps her controlled to the end: no swap back in the rule driver). Alesh's search's final list failed the
example checks, so his input list stayed.

**Gaps, named for the lead.** `efsim rules` has no `--player` (the casual numbers came through the probe, which
builds the rules jobs itself) and pairs lists only on one scenario (another team's list can't be compared: the
probe). On the owner-gear scenario the example checks flag Rossi's combo and battle skill as cutting ult_crit_damage
in about a third of runs at seeds 1001+, the current list included (11 of 32). The checks flag Da Pan's combo
spending Prep Ingredients and Avywenna's battle skill pulling back her Thunderlance EX, both by design. The
simulated enemy attacks no one, so the combos of Ember, Snowshine, Catcher and Purrchena never light. Every list's
robustness line has the bot (no delay) 25–35% below the 0.3 s player (not followed).
