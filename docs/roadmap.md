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

- **Round 138**: the comparison of step 1.

## Next steps

Rules come before lists, lists before the pages: a changed rule makes both old.

1. **The log check on the new core** ([lean core, stage 5](design/lean-core.md#the-migration)):
   the finest check against the game should judge the core we use, and until then every rule
   is written twice. One round plays every log on both engines and names the first state they
   part at, then a decision by numbers ([the plan](design/lean-core-stage5.md#5-the-round)).
2. **Dodging, what is left of it**: a failed dodge isn't worth a mechanism
   ([2% of DPS for one a minute, 3 to 4% with Laevatain](design/failed-dodge.md)). Open is
   what a dodge that works gives and costs, and an enemy that moves
   ([details](roadmap-details.md#dodges-that-work-and-an-enemy-that-moves)).
3. **Errors that shift one operator's teams alike in every fight**: combo cooldowns that end
   too late, Laevatain's lock after her combo and Twilight's length, a boss rush's starting SP,
   Rossi's crit window ([details](roadmap-details.md#engine-and-kit-leads)).
4. **The team pages' slots, with the new search**: `efsim slot` says who would be better in a
   slot. Two rows it still finds too weak: Liino in Wulfgard's slot, Gilberta
   in Mimino's ([details](roadmap-details.md#the-team-pages-slots)).
5. **Laevatain in Mimino's slot of the Si team**: her number there is an artefact of the old
   player, who made no basic attacks any more after her ultimate
   ([details](roadmap-details.md#the-team-pages-slots)).
6. **The gear loop under today's player**, with today's lists: the Typhoeus teams' gear was
   last searched in November and December, before the player and the rules changed
   ([details](roadmap-details.md#the-gear-loop-under-todays-player)).
7. **A search whose luck is known**: how far two searches of one team end apart decides which
   gaps between teams mean anything ([the backlog](friction/2026-12-26-backlog-after-round-133.md),
   point 4; what else the search misses: [details](roadmap-details.md#the-searches)). After
   round 134 the fast lists of Typhoeus-Perlica and Typhoeus-Kay are the ones to search again.
8. **New content**: a kit for Argent Flow, the only playable operator without one (every other
   operator, weapon and gear set has its kit); Mimino's open tests; new logs at each patch
   ([details](roadmap-details.md#new-content-and-game-versions)).
9. **The friction backlog**: [16 points](friction/2026-12-26-backlog-after-round-133.md), the
   first nine about numbers that can be wrong without a word.

After these: the README's rows without a cause, the errors only a log's replay has, and the
longer list ([details](roadmap-details.md#errors-only-a-logs-replay-has)).

## Waiting for the owner

- Whether the stronger precise list for the Gilberta team replaces the one on its page
  (scripts/probes/planning/found-round-133/); which other teams should have a plainer
  version of their list beside the strong one.
- How often an attack puts the owner on the ground in a boss fight: three times a minute or
  more would make failed dodges worth simulating ([why](design/failed-dodge.md)).
- The in-game tests, ranked: [in-game-tests.md](in-game-tests.md).
