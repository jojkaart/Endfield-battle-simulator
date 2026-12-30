## 2026-12-30: Round 167: What Corrosion is worth to Typhoeus, Perlica, Liino and Arcane

**Goal.** The owner's question: how much better is a rotation that applies Corrosion than the best one that doesn't?

**What was done.** All 30 of datafield.cc's rotations for this team use Corrosion, so there was nothing to compare with, and leaving
its steps out says only what the site's rotation loses. So both kinds were searched for.

- *66 s, one Stagger* (the site's fight; expected crits, the Stagger bar fixed at what the site's rotation deals by its Finisher): random
  changes to a hand-built rotation, kept by simulated annealing, 20 to 24 minutes a search. One arm may do anything, the other scores 0 once
  Corrosion stands on the enemy. With: 132,664 DPS (four searches, 125,301 to 132,664; the site's own 118,281). Without: 104,788 (eight searches,
  76,600 to 104,788; more of them, as this arm kept climbing). **+27%.**
- *300 s, rule lists*: Corrosion rules added to the casual list lose 9 to 11%, timed by the Stagger bar 6 to 10%; on the fast list timed
  18 to 23%. Guided searches starting from a list with the rules dropped them in the first rounds and ended without: −0.8% ± 0.5
  against the casual list, and the fast list again but for one condition.

Both on [explained-rotations.md](../explained-rotations.md#is-the-corrosion-worth-it), with the reason: one Corrosion covers a window with
nearly three quarters of a short fight's damage, set up while SP has little else to do.

**Decisions.** No list changes. The better rotation the search found (+12% on the site's) isn't published as one to play: it is tuned to one
fight at expected crits and one Stagger bar.

**Problems.** The first searches managed 10 to 30 rotations a minute. Most of it was one bug in `play.ts`: an ultimate without energy is given
it, and where the kit empties the bar again on the way (Arcane's array) the player refilled it for ever, until the call stack was full. One
refill now; the site's rotation plays as before. The rest was waiting for presses that can't come.

**Left.** The arms may both rise with more search, and simple rules may miss a place a planning person would find for Corrosion in a long
fight. A short fight as a second one to search lists for is in [roadmap-details.md](../roadmap-details.md#the-searches).
