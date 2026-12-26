## 2026-12-26: Round 137: a failed dodge costs 2% of a team's DPS, and isn't built

**Goal.** Every rules run dodges every attack at no cost. What does a
failed dodge cost, and should a simulation have it? A study, no engine code.

**Answer** ([failed-dodge.md](../design/failed-dodge.md)). Down for 2 s once
a minute costs a team about 2% of its DPS, a team that plays through
Laevatain 3 to 4%. The logs' players go down less than once a minute.
At that rate no comparison moves by the 5% our numbers can tell, so nothing
is built; the numbers are quoted instead (rules.md, the team pages' index).

**How.**

- The enemies' skill files: 344 of 607 reactions throw the operator down. How
  long the player has no control is in the game's code, so the cost was
  played for 0.5, 1, 2 and 4 s. A shield doesn't stop a blow, an ultimate
  does, an operator's armor sometimes.
- No export and no raw battle shows a hit taken. The new probe
  `enemy/controlled-idle.ts` measures how late the controlled operator's next
  press comes, outside a Stagger against inside one, where no enemy attacks:
  0.68 ± 0.23 more stretches of 2 s a minute. That is a ceiling: walking is
  in it.
- The cost: a throwaway patch of the core on a copy
  ([diff](../tried/2026-12-26-knocked-down.diff)), ten teams, the casual
  player, 128 seeds, both starts (`enemy/knocked-down.ts`).

**What surprised.** The share of basic attacks doesn't matter: Typhoeus deals
three quarters of her team's damage with hers and loses what Si does. What
matters is whether the damage comes in long sequences a hit can break.

**Not done, and why.** No in-game test was added: the length and the dash out
of a knock-down change the sizes, not the verdict. What would change it is
how often the owner goes down, a question for the owner (the roadmap).
[Test 53](../in-game-tests.md#test-53) has its "Investigated" line: the logs
can't decide it. The lists weren't searched again under hits, and the armor
isn't in the patch.
