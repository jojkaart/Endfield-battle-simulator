## 2026-12-23: Round 108: a gear search that plays less, planned

Goal: the owner finds the gear search too much like brute force and named
two types of gear switches, those that move the rotation and those that
don't. Find out what is true of that, then plan
([gear.md](../design/gear.md#a-gear-search-that-plays-less-round-108-planned)).
No simulator code changed.

Done: three probes (scripts/probes/gear: frozen-presses, what-gear-changes,
loop-phases) on the two Si teams, then on Kay and Ink Melt, which the scheme
wasn't made on.

- Main's loop spends 83% of its CPU on the old engine: the list search's
  rollouts 66%, analyses 17%. The whole gear step is 11%. So the rollouts on
  the lean core come first.
- The lean core already plays the same presses in other gear, exact to the
  last bit wherever a switch moves no press. Times a curve of five amounts
  of efficiency per operator, one seed of that finds finalists as good as 16
  played seeds of every loadout do, for 1,360 fights instead of 6,170.
- Whole damage-only switches: hardly any set builds, a quarter to all of the
  swaps. Which it is can be read off two compiled models, no list by hand.

Decisions: the presses and not a sum over grouped landings (0.3 to 7 points
wrong where a crit is rolled, damage is recorded or ATK is kept, and 2 of 17
seconds to save); no panel-only compile (0.7 of 17 s at round 109's 4 ms).
The plain rival, 2 seeds of everything and then the best eight, picks a
little worse for a quarter more fights: the plan's proof runs it beside the
scheme, and takes it if they end level.

Dead end: drawing the player's delays by the press's number instead of its
frame hardly lowers the noise of a paired gain (1.93 to 1.56, 1.19 to 1.26,
1.28 to 1.13 points at 16 seeds) and plays another player.

Problem: a queue behind a premerge took 40 min of the round; the fourth team
to judge on (Estella) was left out for it.
