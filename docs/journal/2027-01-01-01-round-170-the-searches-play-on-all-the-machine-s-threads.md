## 2027-01-01: Round 170: the searches play on all the machine's threads

**Goal** (the owner): "Speed up rule search"; on the way, the owner's idea for searches with more effort: first
concentrate the damage in a small window, then make gear and rotation place it where the boss takes more.

**Done**
- A search hands the fights it will ask for to a pool of threads and reads the answers in its own order
  (packages/lean `pool.ts`, `poolthread.ts`, `loaded.ts`; cli `SearchRuns.each`, `CorePlayer.each`): `rules --guided`, `slot`, the gear
  search and the tables of `rules`. The same result to the last digit on 1, 2 and 4 threads; a guided search 58 s → 19 s, a pass
  of the gear search 35 s → 18 s on four. `EFSIM_THREADS` limits it; `with-lock` and the tests do.
- The Stagger idea measured in five ways, [with the numbers](../design/rules.md#concentrating-the-damage-in-the-stagger-round-170): alignment
  is worth about 9% in a finished rotation, and searches on the whole fight's damage find it without being told. Holding
  for the Stagger, as a rule, a start or a goal, ends no better; gear and holding only add up.
- [Lessons from the friction reports](../lessons-learned.md) for other projects, by an agent (the owner's wish).

**Decisions**
- Threads, not a cleverer calculation: a changed list parts from its parent after a tenth of the fight, and compiling is 0.3 ms of some
  10, so there is little to work out beforehand.
- A tally of damage to a Staggered enemy was built into the core and taken out again: nothing that was kept reads it.

**Review** (a fresh agent): no wrong result; four things mended: a short locked job still took every thread, a list twice in a batch undid the batch, a list with
hundreds of seeds kept all its records in memory, and a dead thread left answers for the next batch.

**Dead ends**: random changes to whole lists (no better than today's search in the same time), a fixed repeating order (worse),
every ultimate and battle skill held for the Stagger (worse), a window searched alone with full bars (its ceiling is never reached in a fight).

**Open**: a goal for a short fight with a single Stagger, as datafield.cc plays it (roadmap-details).
