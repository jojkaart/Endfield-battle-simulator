## 2026-12-26: Round 144: the Typhoeus teams' fast lists by a start made by hand, and three pieces worth farming

Goal: the rotations and the gear of the owner's team (Typhoeus, Arcane, Liino, Kay) and of the one with Perlica,
searched again under today's rules and today's player. Round 134 had cost their fast lists 2 to 3%.

**The lists** (512 seeds nothing was chosen on, both starts):

| List | Before | After | Complexity |
|---|---|---|---|
| Kay, fast reactions | 90,867 | 93,090 (+2.45% ± 0.13) | 68 → 73 |
| Perlica, fast reactions | 76,923 | 79,159 (+2.91% ± 0.11) | 57 → 53 |
| Kay, casual and its stronger one | 73,323, 74,472 | the same play | 56 → 53, 62 → 59 |
| Perlica, casual and its stronger one | 62,140, 63,046 | unchanged | 46, 53 |

- **From the finished lists the search found little** (nothing beside Kay, Perlica's ultimate at once for +1.9%), and from
  nothing it ended 2 to 5% short at 0.3 s and 5 to 8% short for the casual player.
- **What helped were changes the search can't find**, put in by hand: beside Kay her ultimate as a rule of its own instead of right behind
  Liino's (+1.1%; the search has no such edit), beside Perlica two changes that each lose alone and gain together. Two searches from each
  such form gave the new lists, the other luck one 1 to 1.5% behind. The order of the rules, which I first thought it was, gives nothing. In docs/design/rules.md "How much
  of it is luck".
- The new lists are for fast reactions alone: the casual player loses 1.9% (Kay) and 0.9% (Perlica) with them.

**The gear** (`efsim gear-loop`, casual, then single changes paired on 256 fresh seeds, both players): a second Deep Rampart
Comms and Rift Trekker HVY Gauntlets for Typhoeus, +2.4% in both teams; one Eternal Xiranite Bracing Slab for Arcane, +2.0%
beside Kay and +1.4% beside Perlica; together +4.6% and +3.8%. The list stays the same on them. Perlica's Qingbo set gains 3.3% for a
casual player and costs a fast one 2.4%; Kay's and Liino's gear isn't worth changing. What a change must gain to be seen: 0.5% where
it moves the timing, a hundredth where it doesn't. The examples keep their gear, of which only Arcane's is known to be the owner's; the pages have a section "Gear: what to farm
next", played live from `build:` lines of their `.forms`, instead of the tables of November and December.

**Arcane in INT mode beside Kay**, the roadmap's open question: −2 to −5%, with their combo and battle skill waiting as in the
INT list too.

**Decisions.** The casual list asks for "4 Hunting Arrows", one number the player sees, instead of "on the ground and an arrow left", since the
two play alike (+0.01% ± 0.01). Combos stand on the pages as one rule. A tried casual list 0.6% ahead for three points of
complexity stayed out.

**Main while I worked:** rounds 138, 143 and 145 moved none of these lists' numbers.

**On the way:** the first searches from nothing were queued as one long job each and had to be stopped and cut smaller; some
4.2 hours of one thread in all.
