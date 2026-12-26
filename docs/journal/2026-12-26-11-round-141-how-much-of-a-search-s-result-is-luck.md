## 2026-12-26: Round 141: how much of a search's result is luck

Goal: a search always ends the same way, and nobody knew how far another run of luck would have ended. So which gaps
between teams, operators and lists mean anything?

**How it was measured.** `GuidedOptions.luck` moves every seed a search decides on, never those of its confirmation; 0
is the search of before, bit for bit (one whole walked search at both commits: the same edits, list and DPS on every seed). Some 40 whole
searches of ten questions and five runs of `efsim slot`, about six hours of one thread, scored on seeds nothing was chosen on.

**What came out** (docs/design/rules.md "How much of it is luck"):

- From a finished list a search ends within 1.4% whatever the luck (spread 0.6%). From nothing the spread is 1.8% for the
  casual player and 4.4% at 0.3 s, where two ends were up to 12.8% apart.
- A row's gap in `efsim slot` moves by 2.7% (casual) and 5.4% (0.3 s) when it is asked again. Its margin is twice that:
  5% stays for the casual player, 10% for any other.
- Paired numbers of given lists (a page's "-stronger" rows, a rule left out) don't depend on it.
- One of the lists found is 11% better than the page's: Akekuri's in Wulfgard's slot at 0.3 s, which brings her level with
  Arcane and Liino. It is in scripts/probes/planning/found-round-141/; the page names it and keeps its numbers, for its
  lists are searched again after round 138.

**One improvement of the search.** From nothing it now goes twice from the three best simple lists, with other luck: 1.2%
short of the best found instead of 2.6%, for 616 s instead of 426. Six lists once cost 553 s and gained nothing. The
numbers are of three lucks a question, the pairs of them not independent.

**Not done:** the same for `efsim slot`'s close rows, which would double its hour.

**Problem on the way:** twice three of my jobs ran side by side where the brief allowed two (`with-lock --each` starts up
to three, and later I started a second chain too soon). The extra ones were stopped and run again after the others.
