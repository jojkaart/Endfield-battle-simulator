## 2026-12-26: Round 148: an enemy that moves costs everyone about alike, and nothing is built

**Goal:** a simulated enemy stands still and every hit lands. If the real one's walking cost melee operators 15% and ranged
ones 3%, our team comparisons would lean. Does it?

**Answer:** hardly ([moving-enemy.md](../design/moving-enemy.md)). 97 development fights, each number outside a Stagger
against the same one inside, where the enemy can't move:

- Hits seldom miss: 1.9 ± 0.6% of a melee operator's damage, 1.2 ± 0.3% of a ranged one's, 0.3 ± 0.1% of a far one's.
- Time: the controlled operator pauses 8.5 ± 1.0% (melee), 6.9 ± 1.6% (ranged) and 3.5 ± 2.4% (far: Typhoeus alone) more
  of the time before its next attack. Dodges and hits taken are in it, so it is a ceiling.
- Played on ten teams (a throwaway): −0.6 to −5.3% of DPS for a casual player, Laevatain's teams the most. The gap of two
  teams moves by 6 points at most, only a tie turns, no slot gets another best operator. For fast reactions one pair ends
  7% apart after a tie, once its list is searched with the walks: "can't tell" there.

**Decisions:** no mechanism. Typhoeus walks least but three quarters of the damage is her basic attacks, so she loses as
much as Si. The notes of failed-dodge.md are corrected (below), its answer stands.

**An error of ours found on the way:** Rossi seemed to pause 22% of the time, twice the others. The lock `zmdlogs gates`
gives after her battle skill lies 5 s before the cast: its jump goes past the frame that frees her. Eight pauses had
it, round 137's table too; controlled-idle.ts now counts from her last landing, and she is like the others (14.5%). The
view itself is in the roadmap's small ones.

**Done:** scripts/probes/enemy/missed-hits.ts (the logs' tables) and walking.ts (the teams, with
docs/tried/2026-12-26-walking.diff).

**Limits:** the far class is one operator, and the players are good ones. How much of a pause is walking, no log says.
