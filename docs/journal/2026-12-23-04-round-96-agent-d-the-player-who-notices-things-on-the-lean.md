## 2026-12-23: Round 96, agent D: the player who notices things, on the lean core

Goal: the lean core's player follows a rule list as the engine's does since round 93 ([rules.md
"Noticing"](../design/rules.md#noticing-round-93-2026-12-22)), and since rounds 97 and 98: he takes his operator back
after a teammate's ultimate, and `tight` is an ordinary player.

**Done.** [lean-core.md "The player"](../design/lean-core.md#the-player), planned and reviewed before the code, and the
code reviewed once: its eight points are settled but one (`ring()` counts a skill's casts by going through the presses;
left as it is). What a rule reads and what is a thing is said once, by the engine's `readThings`; delays are tables of
frames both sides read, so no draw rounds differently. The comparison by rules is back for every example team.

**What the ports found.**
- *Who is controlled is, for a cast's hits, who was as the cast began* (engine `controlledAtCast`, engine-rules.md S5). The
  core asked as they landed, and gave no SP and no Stagger for a Final Strike still on its way when Laevatain's ultimate
  came. `tight` never pressed it then; `logs` and `casual` did.
- Who is let go on the fight's first frame begins as late as every teammate does at its start.
- No finisher while a buff makes the attack button another attack: missing in the core for every team, met by none.
- The random teams started without ultimate energy, so that in their minute nobody's control ever changed. They start with
  their ultimates ready now, and found the second of these at once.

**What the review of the two changes to the fight found**, all of it settled:
- *A buff that makes the attack button one of the ordinary chain* (Yvonne's first talent) counted as an attack her ultimate
  brings: no finisher while it was on, and no swap back from her. The core asks one compiled condition now, whether an
  attack a battle skill or an ultimate brings is available.
- Of two such buffs the first given counts, as in the engine; the core took the first the kit names. No source says which
  the game takes (engine-rules.md K39).
- No random team had met either (200 with Yvonne play alike at the code before): of 100 of them, 24 have the player swap and 54 a finisher, but 5 that buff, none
  together. `random --made-up --control` makes kits of just that: at the code before, 3 of its first 5 fights differ;
  now none of 1000.
- Who is let go is one function, for the fight's start too; two of the four kinds of a teammate's next attack went.
- A trigger on the controlled operator's cast, in a team where one takes control, is refused by name.
- Written down as open: a trigger on the controlled operator's Final Strike asks who that is as it lands; and the wait of
  who is let go runs on in the stop of the ultimate that took control.

**An engine error found on the way:** a buff that acts on all its operator does while a cast runs isn't held with the cast
by a teammate's stop, so it ends too early ([Changes on their way](../design/lean-core.md)). It parted two builds in the
state at one look, not in a landing, since the new player's presses put that look between the two ends.
tests/slow/lean-builds.test.ts had failed for it from the player's port on, unseen: `lint:changed` names the tests of
tests/slow a change reaches and doesn't run them, and I had read that line as a pass.

**What still differs, by the rules and by the same presses alike:** a Corrosion applied inside a stop ([Changes on their
way](../design/lean-core.md)). Of 216 fights (every example and variant list, both starts, three players, two seeds) 19 have
it; with the engine's held-back line
(docs/tried's corrosion-held-by-both-stops, adopted in round 101) all are equal. In the comparison test it is Ink Melt's
fight at seed 1001.

**What it costs.** A landing takes 45,375 instructions on the example team where it took 30,355, and 6.77 µs where it took
5.52 (`node scripts/lean.ts speed --player tight --against 6ca2caba~1`, ×1.20 to ×1.26): the player looks at each
of the 20 to 31 things of a list on every frame, where he had looked at a rule's first missing one. Working out what the
rules call for only on frames on which something changed saves 4.5% of it and needs one more field of state; measured and
left out.

**Dead ends.** The first form of the port waited for rounds 97 and 98, which changed the same functions of the engine; the
[friction report](../friction-done/2026-12-23-round-96-d-player.md) says how to give such work out.
