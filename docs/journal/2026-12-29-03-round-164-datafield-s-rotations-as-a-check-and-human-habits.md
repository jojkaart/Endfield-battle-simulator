## 2026-12-29: Round 164: Datafield's rotations as a check, and human habits as starting lists

**Goal.** Two questions of the owner's: do datafield.cc's teams, played with its own rotations and gear, come out in the same order
here, as a source of leads for our bugs; and can those hand-built rotations be distilled into rules that bring a list close with
little search.

**Datafield** ([datafield-comparison.md](../datafield-comparison.md)). 255 rotations of 28 teams converted and played. Each
team's best: where at least 95% of the steps play (14 teams) ours is 0.97 of the site's DPS and the order agrees at 0.91; over all
28 it is 0.87 and 0.74. The big differences were mostly the conversion's (a swap before the Final Strike had hit, Purrchena's
headbutt left out, Arcane's mode, a fight of twice the length), not the engine's. Leads left: Last Rite, whom the logs
show too low as well, then Rossi, Yvonne, Kay.

**The habits** ([rules.md](../design/rules.md) "What hand-built rotations share"). `plainLists` is now written by them: one
operator gets the SP, up to two others set up every 15 or 30 s, combos and ultimates as they are ready. Without any search the
best of the 52 deals 88.6% of a searched list's damage, the old ones 83.3%. A whole search ends level with before (+0.4 ± 1.0%),
so the gain is the time to a good list, not a better end. Dropped: ultimates as one block at the Stagger (better before a
search, not after one at its complexity and CPU), a rule for a full gauge, the attacker's ultimate only inside the Stagger.

**A defect of the searches.** Their check for an ultimate cut short blamed Avywenna's combo for the lance her next battle skill
recalls. The search guarded against it, at 22% of the damage, and then dropped her ultimate: lists ended at 42,000 DPS from a start
of 51,800. Fixed in `RuleFight.cutsOwnUltimate`, with a test that fails on the old code. Round 163's Electric results
with Avywenna are too low and are searched again.

**Skills broken off by a dodge.** Followed from the Last Rite lead: the site's hardest rotations cancel her combo, and so does one
log (b6aa), where it keeps the Cryo for Arcane's Corrosion. Over 97 logs players attack again before our rules free them after
205 of 3171 battle skills, combos and ultimates, a median 0.7 s early, mostly once the last hit is out
([open-problems.md](../open-problems.md) "What it is worth in all"; `scripts/probes/timing/cut-skills.ts`). Our simulated player
can't; for one who doesn't dodge out of skills the rules are right.
