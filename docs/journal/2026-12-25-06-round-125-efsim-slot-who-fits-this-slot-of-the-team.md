## 2026-12-25: Round 125: efsim slot, who fits this slot of the team

**Goal.** The plan of [the entry before](2026-12-25-04-round-125-the-plan-efsim-slot-who-fits-this-slot-of-the-team.md)
built: one command for "who would be better here?".

**Done.** `efsim slot` (cli slot.ts; docs/design/rules.md "Who fits this slot"), with the owner's 30 operators
in examples/roster.json. The guided search, `SearchRuns`, the example checks and `rulesTable` are used as they were.
In guided.ts, whether a search's list is refused is now said in one place, and `keptList` gives the list to go on with.

**The proof**, on the two slots answered by hand, with every list known for them kept out of the command's sight: the
found lists were 4.7% short of the best known at most (Arcane beside Si), and beat it for Akekuri, Arcane, Wulfgard and
nobody in Ink Melt. Whole roster: 42 min on Ink Melt, 36 on the Si team for the casual player. The order at the top is the
hand-made one: Liino, Akekuri, then Perlica above Gilberta, whose hand-made list had been the weak one; Gilberta, then
Pogranichnik. No team page quotes these yet: round 124 may change a rule on ultimates that overlap.

**What the first full runs showed**, both mended before the second:
- A refused search went back to its input as written, without the guards the search itself had put in so that no press cuts
  an ultimate short. Liino's list beside Si came back failing the example checks.
- The second search often began with the first one's start in other words (a rule elsewhere, a condition that never
  matters). A start is now told by what it deals, seed by seed.

**Worth knowing.** On a finished list a guided search mostly keeps nothing (Si team, first pass: 25 of 28), so the row is
the list carried over; it is the pool and the second search that find more. And the search may sell DPS for plainness:
Arcane's list beside Si lost 5% for 48 points of complexity. The table shows both numbers.

**Not found by a test, older than this round:** in tests/lean-rulefight.test.ts "names no press after which nothing would
have read the buff, though it ends it" passes with its own rule broken; another test of the file notices.

**Not done:** both players in one run (one a run, as settled), a cheap first pass that drops candidates (Da Pan was 21st
of 28 after the first pass on Ink Melt and is 12th at the end).
