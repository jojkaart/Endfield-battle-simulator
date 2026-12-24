## 2026-12-24: Round 111: the guided search's rollouts play on the lean core

**Goal.** Build round 111's plan: the rollouts, two thirds of a gear loop's CPU, on the lean core instead of the old engine
([how](../design/rules.md#rollouts-on-the-lean-core-round-111)).

**What was done.** The core plays the list's fight once more and goes on from chosen moments with copies of the fight and the
player (tries.rs and player.rs, 109 lines more). packages/lean/src/rollouts.ts chooses the moments and hands the gains to the same
`proposeRules` as before. Then the old engine's rollouts were deleted, with the parts of the rule driver only they used and the
two probes about them.

**Proof, before the deletion.**

- The old engine's rollouts and the core's at the same moments give the same 24 edits in the same order in 9 of 10 cases (five
  teams, two players). The tenth had 14 of 24 in place: two rules held back change nothing there, and the old engine's rounding
  made that a gain of 1e-18, so an edit. With gains cut to 9 decimals all are the same.
- The core's own moments are as good as the old ones: the best edit of a draw gains −0.02 ± 0.15% of DPS against theirs (50
  draws, 8 to 12 a team). The runs were stopped there: planned were 100, and the limit of −1% was more than six standard errors
  away.
- One horizon of 90 s instead of 20, 30 and 45 s: 0.79 ± 0.35% worse. The three stay.
- A whole guided search of two rounds (Typhoeus, Arcane, Liino, Kay, casual): 358 s of CPU before, 179 s now, the same edit
  kept (one run each). In an earlier pair at other code the old one kept an edit the new one didn't propose: which moments are
  tried is chance, and only the draws above can judge that.

**Decisions.**

- The cues at a moment are still looked at by a list of their own in the core. The review's shorter way, the first run's notes
  before each press, has no rule that is looked at and never followed. A cue that counts presses is refused by name, and the
  part goes when the analysis does.
- The core's ceiling goes up by those 109 lines, no kinds and no state.

**The review** found the port right and made it simpler: the branches begin from the fight itself, brought to the moment's
frame, not from a copy. A tried press now counts as following its rule, for the Final Strikes counted since. It also found why
two gains of Ink Melt differed by up to 1.3% of a fight: the old player's known error, which overlooks a way on after a jump
([open problems](../open-problems.md)). The Typhoeus teams' gains differed by up to 0.25% for another reason, found after the
merge: the old gain left out the damage landing on the moment's own frame, which the core counts. With both errors put right
in a copy of the old engine all 25,688 gains of the five teams and two players agree within 1e-6.

**Found on the way.** `node scripts/lean.ts break` showed a line no test held: that a button is tried as it is on the moment's
own frame, not the one before. It has a test now.

**Next.** What a guided search still needs the old engine for is `guideRules` (stage 4).
