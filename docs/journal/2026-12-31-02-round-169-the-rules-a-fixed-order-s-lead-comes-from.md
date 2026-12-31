## 2026-12-31: Round 169: the rules a fixed order's lead comes from

Goal (the owner: "Find the missing rules"): the fewest rules that, played faithfully, reach the best repeating rotation
of Typhoeus, Perlica, Liino and Arcane (99,980 DPS with datafield.cc's builds; our best lists 81,000).

- The lead isn't pace: lists played with no reaction time at all stay at 72,000 to 86,000. It is what falls inside the Stagger:
  three quarters of the fixed order's damage there, a quarter of our usual list's.
- Fifteen rules that save arrows and SP for the Stagger
  (`scripts/probes/planning/found-round-169/saving.rules.json`): 89,500 DPS at 0.1 s and 83,800 at 0.3 s against the
  usual list's 82,700 and 78,700, a quarter to two fifths of the lead. What each rule is for and worth:
  [explained-rotations.md](../explained-rotations.md#is-the-corrosion-worth-it). The rest is the exact order.
- It depends on the fight: at a bar of 265 they lose 5 to 13%. With the owner's builds they lose 28 to 31%, tuned
  for them 3 to 11%: no list of the owner's changes.
- Tried and dropped: a rule that stops the attack until the song is ready, in both engines
  (`docs/tried/2026-12-31-wait-step.diff`). One search with it against one without looked like a win; four against four,
  judged where none was tuned, and the best plain list pruned, took it back.
- New: `scripts/probes/planning/prune-list.ts`. On the owner's list for this team it finds nothing to cut.
- Dead end: lists tuned on one Stagger bar and one reaction time gained 8 to 10% there and lost everywhere else.
