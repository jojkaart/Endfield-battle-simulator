## 2026-12-24: The simulated player notices a gauge by where they look (round 119)

Goal: the owner's answer to how soon they notice that there is SP: almost at
once where a battle skill is what they want next, seconds where it isn't. Until
now a gauge took one delay (median 3.6 s for `casual`) whatever the player was
doing, and round 117 found that this number decides between lists.

- **The rule**: while no rule calls for a combo the player looks at the gauges and
  notices a change after the icon's delay; while one does, after the gauge's own,
  as before. What a combo itself waits for is always seen at a glance. No new number, one field, both engines. With both of the owner's
  sentences, the evidence and what it changes: docs/design/rules.md "Where the
  player looks".
- **Two reviews of the plan's kind of thing paid off**: a fresh agent found that
  with SP alone at a glance two wordings of one sign (Si's button) were up to
  2.4% apart, and that a ready ultimate, unseen, kept the player busy for a
  fifth of the fight. So the whole class is seen at a glance and only a combo
  takes the attention.
- **The code review** found the same rule in both engines, and two things of
  weight: a combo that waits for a gauge had slowed that gauge by its own call,
  and the probe behind "the logs fit it better than before" counted presses
  that hadn't waited for SP.
- **What it is worth**: casual lists +2 to +14%, `logs` +1 to +12%, the lists
  made for a precise player most; Gilberta's precise list is now her best in
  that gear under both. The three best teams stay. Lists searched under `casual` or `logs` before
  this are to be searched again.
- **The logs** (50 presses held up by SP) are nearer to the old player: a
  median 2.4 s and 40% over 5 s, the `logs` player's 2.6 and 25% before, 1.0
  and 10% now. They can't tell a wait from SP saved on purpose; the rule stands
  on the owner's account of their own play.
- **Sequences** (the owner's "single cohesive unit"): a rule's later presses
  already need no look, the wait for SP included. The logs ask for no more:
  a skill after the press it usually follows comes 0.53 s after it could, elsewhere
  0.57 s (433 and 196 presses), and is the quicker in 55 ± 3% of the pairs inside
  one log. Five presses as two rules (3 + 2, the second's cue `since` the third
  press) came to 0.0 to +1.1% ± 0.8 against one rule of five on Gilberta's embers list,
  so the limit of three presses a rule stays.
- wordings.ts gained the wording by the button, and its "lower SP beside the
  cost" is now lower than what the rule itself asks for: 99 beside a skill that
  costs 25 had changed the list.

Beware: the timing tests of the player are written against a glance (10 frames
of the test's player) now. Where a real skill lasts longer than a glance a test
needs a slower one to see it (tests/noticing.test.ts `slow`).
