## 2026-12-30: Round 166: What each step of a hand-built rotation is for

**Goal.** The owner's: datafield.cc lists rotations with hardly a word on why, and they remember a rotation by its purpose, not by
rote. The simulator should say what each step is for.

**What was done.** `scripts/probes/datafield/play.ts --explain`: the rotation is played at expected crits, then once more without each
step (a run of shots is one step), every other step at the frame it had. It prints what the team loses, which later steps lose
it, through which buffs and states, the combos the step lights, its Stagger, the energy then missing, and what the enemy and
the team's stacks were before it. For a team with Kay also what is lost when only her battle skill picks her weapons up.
First page: [explained-rotations.md](../explained-rotations.md), Typhoeus, Perlica, Liino and Arcane (49 of 49 steps, 98% of the site's
damage). It comes down to preparations (four Electric turned into one level 4 Corrosion, Nature put back) for nine shots with 56% of
the damage.

**Decisions.** The others keep their frames, so a loss is what this rotation uses the step for, not what a better one without it would do; the
page says so. The warnings on the page were played, not inferred: eight altered orders, none better.

**A check that paid.** `--explain` first plays the rotation again with nothing left out, which has to lose nothing ("Nothing left out:
0.0%"). At first it lost 7.1% on a second team (Arcane, Perlica, Liino, Akekuri): the wait before a Finisher counted twice, late combos
came at other moments, and a Stagger bar fitted afresh moved the marks that light Akekuri's combo. On the first team it hid
behind 0.2%, yet one step read −44% where it is −3% (Arcane's skill at 36 s, whose work her next one does as well). Now 0.0% on
all three teams tried.

**A wrong reason, found by the owner.** The page first said the first volley is there to get the arrows for the last one ("spend arrows
to save arrows?"). She starts with four arrows and four Signs, so without the volley she would have them anyway. Played without
volley and combo: −9%, the volley's own damage and little else; with a second volley in the middle, from 0 Signs, the combo never
lights. Leaving out one step at a time can't show that: the combo alone reads −26% only because the volley before it
spent the arrows. A step that undoes what another did has to be left out together with it.

**Dead ends.** With one crit seed a later combo looked 4.5% better than the site's order; at expected crits it is 1% worse. `--expected` is
there for such comparisons.

**Left.** The phases and the wording are still made by hand from the printout; the rotations with steps that don't play here
([roadmap-details.md](../roadmap-details.md#the-searches)).
