## 2026-12-05: Round 49 held-back fixes: a finisher as control evidence, Rossi's perfect path after the ring

Goal: apply the round-49 statuses agent's two held-back diffs (its files weren't castassembly.ts or logcasts.ts),
measure each at the current code (main had since merged the missed-hits change, which moves fight totals), keep the
ones that still hold. Base 6b22adc.

Done:
- Both diffs refreshed on 6b22adc (`node scripts/tried.ts refresh`, clean) and measured in one run
  (`measure --variant-patch` ×2, scratch/measure/2026-12-05T20-35-17), each against the plain tree:
  - **A finisher shows its operator controlled** (castassembly.ts controlSwaps, controlledFromLog; buffreplay.ts and
    query.ts pass `data`; ControlEvidence.finisher, `zmdlogs control` prints "a finisher"): a finisher cast's
    (skillSpecification 8) first logged hit is control evidence, Staggered or not, as a basic hit with Stagger is.
    Development c627 plain 451 → 455 (−1.6 → −0.7%), earlier b6aa 264 → 268 (−1.7 → −1.4%), hold-outs 3 better, 0
    worse (plain +12, mismatch −8, fallback −4); bias unchanged. The moves are the cases it was built on (Arcane's
    Finisher-path lasers after Tangtang's and Si's finishers). Kept; tests/control-path-and-crits.test.ts pins c627
    61.56 s (Tangtang controlled, the four lasers land; fails before, verify-at).
  - **Rossi's sequence 2 not perfect before the ring** (logcasts.ts skipNeeds, read by jumpedFirst and
    pathAlternatives): the no-jump start of a conditional jump whose kit condition is `not buffActive B` is allowed
    only from the delay of the operator's own trigger giving B on the previous cast (qte_ring, combo_2 frame 52). A
    rule read from the kit, not a log's: cli-ab --placement moves 3 casts, all Rossi's combo_3 perfect → late, each a
    perfect start before its ring (4a64 57.55 s, 9a80 7.81 s, c7dd 40.04 s). Development 4a64 damage 1 → 0.5% (the
    65.55 s Susceptibility reads 3 Vulnerable stacks as listed), c7dd plain 407 → 408 (hidden holds placed again);
    hold-outs 1 better, 0 worse; development bias +0.01 → +0.00%. Kept; tests/logcasts-landings.test.ts pins 4a64
    57.55 s late and 9.90 s perfect (fails before).
- The adopted diffs deleted (docs/tried/README.md "Adopted later"); open-problems' paragraphs (round 31 Arcane item 6,
  the Avywenna item's 4a64 read) shrunk to a line naming this entry.
- Scoreboard (snapshots:update after merging main, combo-gates included): development plain 87.2 → 87.3%, mean
  |damage error| 0.9 → 0.8%, 3 better 0 worse; hold-outs plain 76.0 → 76.1%, matched 88.3 → 88.4%, mismatch 8.8 →
  8.7%, mean |damage error| 3.5% unchanged, 4 better 0 worse; earlier pending 1 better (b6aa); all but the hold-outs
  plain 87.5 → 87.6%.

Problems:
- `snapshots:update --from-measure` can't take a variant run's tree, so the kept variants cost a second full run
  (friction report point 1). tests/clockview.test.ts pins 9a80's combo_crit instance, which starts with the moved
  7.81 s cast (6.83 → 7.30 s): no verdict of 9a80 moved, so neither the related run nor snapshots:update's fixture
  tests named it, and the first premerge failed on it (point 3). logcasts-landings' d572 test timed out at 60 s
  under load again (45 s alone).
