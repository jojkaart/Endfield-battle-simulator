# Roadmap

Only what's next, about one screen: what, and why it matters. Each step's leads and
open questions: [roadmap-details.md](roadmap-details.md) (same order). What's done:
the [journal](journal.md). No numbers of the team pages here:
[they have them](teams/README.md).

**Focus (the owner, 2026-12-04):** the accuracy that matters for
simulating teams in the general case, finding their rotations and
comparing them with each other, not replicating every log. A round
first takes what a simulation reads (a kit's values, its resources and
cast lengths, one operator's consistent bias); log-only reconstruction
(placement, twins, whiffs, several-target assignment, hidden holds)
only where it hides such a mechanism.

## In progress

- **Round 157**: steps 3 and 6, a deeper search for whoever a sweep left 10 to 20% behind, and the open friction reports.
- **Round 158**: a search that first asks who to control and who stands in slot 1, then that question for the owner's teams.
- **Round 159**: a team built around Estella, whom the owner likes and wants to make use of: good, and with her kit mattering in it.

## Next steps

Rules come before lists, lists before the pages: a changed rule makes both old.

1. **Dodging, what is left of it**: neither a failed dodge
   ([2% of DPS for one a minute, 3 to 4% with Laevatain](design/failed-dodge.md)) nor an enemy
   that moves ([1 to 5% for a casual player, no order turned](design/moving-enemy.md)) is worth a
   mechanism. Open is what a dodge that works gives and costs
   ([details](roadmap-details.md#dodges-that-work-and-an-enemy-that-moves)).
2. **Errors that shift one operator's teams alike in every fight**: Laevatain's lock
   after her combo and Twilight's length, a boss rush's starting SP ([details](roadmap-details.md#engine-and-kit-leads)).
3. **Two new operators in one team at once**: every page's slots are ranked, one at a time, for both players.
   Not tried: two stand-ins together (but for Estella's team), and a search from simple lists for whoever a sweep left more than 10%
   behind ([details](roadmap-details.md#the-team-pages-slots)).
4. **The owner's own weapons** ([examples/owned-weapons.json](../examples/owned-weapons.json), 2026-12-28): stand-ins that wear a
   weapon the owner doesn't have ([details](roadmap-details.md#the-owners-weapons)). Then
   **what the gear loop hasn't looked at**: every page's team, and the better ones beside Estella, have
   been through it; left are foods, and loops from lists that wait for the ultimates
   ([details](roadmap-details.md#the-gear-loop-under-todays-player)).
5. **New content**: a kit for Argent Flow, the only playable operator without one (every other
   operator, weapon and gear set has its kit); Mimino's open tests; new logs at each patch
   ([details](roadmap-details.md#new-content-and-game-versions)).
6. **The friction backlog**: one report open (round 155's, two points), [two points](friction/2026-12-27-backlog-after-round-155.md) parked.

After these: the README's rows without a cause, the errors only a log's replay has, and the
longer list ([details](roadmap-details.md#errors-only-a-logs-replay-has)).

## Waiting for the owner

- Whether the better fast list for the Gilberta team replaces the two on its page
  (scripts/probes/planning/found-round-151/: +11% on the plain one, for 5 points of
  complexity); which other teams should have a plainer version of their list beside the
  strong one.
- How often an attack puts the owner on the ground in a boss fight: three times a minute or
  more would make failed dodges worth simulating ([why](design/failed-dodge.md)).
- The in-game tests, ranked: [in-game-tests.md](in-game-tests.md).
