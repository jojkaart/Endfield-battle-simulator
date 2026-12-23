## 2026-12-23: Round 108: a gear search that plays less, planned

Goal: the owner finds the gear search too much like brute force and named
two types of gear switches, those that move the rotation and those that
don't. Find out what is true of that, then plan
([gear.md](../design/gear.md#a-gear-search-that-plays-less-round-108-planned)).
No simulator code changed.

Found (scripts/probes/gear: frozen-presses, loop-phases; designed on the two
Si teams, judged on Kay and Ink Melt too):

- Main's loop spent 83% of its CPU on the old engine: the list search's
  rollouts 66%, analyses 17%. The whole gear step was 11%.
- Damage-only switches: of the set builds hardly any (nearly every one has
  another amount of Ultimate Gain Efficiency), of the swaps 11 of 48 to 45
  of 45 a team.
- The presses of a fight made again in other gear give the played damage to
  the last bit where the list presses the same (161 loadouts). Times a curve
  over efficiency they shortlist as well as 6 to 16 played seeds do.
- That lead is lost in the final pick, whose noise is most of what every way
  falls short by: 0.30 points for the scheme, 0.29 for 2 seeds of every
  loadout, 1.04 for doing nothing.

Decided after the plan's review: the rollouts first (round 111), then 2 seeds
of everything and the best eight into round 104's race; the presses and
the curve only if the gear step is still worth cutting after that. The
review also found that predictions can't be compared with the gear worn, and
that a proof needs teams in poor gear: Ink Melt's has nothing to gain.

Dropped:

- Drawing the player's delays by the press's number instead of its frame: it
  hardly lowers the noise of a paired gain (1.93 to 1.56, 1.19 to 1.26, 1.28
  to 1.13 points at 16 seeds) and plays another player.
- Adding up a fight's landings for another panel, no fight at all: up to 7
  points wrong where a crit is rolled, damage recorded or ATK kept.
- Compiling only the panel anew: 0.7 of 17 s a gear step at 4 ms a compile.

Problem: a queue behind a premerge took 40 min of the round; a fifth team
(Estella) was left out for it.
